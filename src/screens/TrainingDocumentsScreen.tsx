import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import {
  getTrainingModules, getTrainingProgress, markModuleComplete,
  getDocuments, uploadDocument, DOCUMENT_LABELS,
} from '../services/riderIntelligenceService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { TrainingModule, TrainingProgress, RiderDocument, DocumentStatus } from '../types';

type Tab = 'training' | 'documents';

const DOC_STATUS_LABEL: Record<DocumentStatus, string> = {
  not_uploaded:         'Upload Required',
  pending_verification: 'Under Review',
  verified:             'Verified',
  expired:              'Expired',
  rejected:             'Rejected',
};

const TRAINING_STATUS_LABEL: Record<string, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed:   'Completed',
};

export default function TrainingDocumentsScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [progress, setProgress] = useState<TrainingProgress[]>([]);
  const [documents, setDocuments] = useState<RiderDocument[]>([]);
  const [tab, setTab] = useState<Tab>('training');
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);

  const DOC_STATUS_COLOR: Record<DocumentStatus, string> = {
    not_uploaded:         colors.textMuted,
    pending_verification: colors.warning,
    verified:             colors.success,
    expired:              colors.error,
    rejected:             colors.error,
  };

  const TRAINING_CATEGORY_COLORS: Record<string, string> = {
    onboarding:       colors.info,
    safety:           colors.error,
    customer_service: colors.success,
    returns:          colors.warning,
    compliance:       colors.textMuted,
  };

  useEffect(() => {
    if (!user) return;
    Promise.all([getTrainingModules(), getTrainingProgress(user.id), getDocuments(user.id)]).then(([m, p, d]) => {
      setModules(m);
      setProgress(p);
      setDocuments(d);
      setLoading(false);
    });
  }, [user]);

  const getModuleProgress = (moduleId: string) => progress.find(p => p.module_id === moduleId);

  const completedCount = progress.filter(p => p.status === 'completed').length;
  const mandatoryDone  = modules.filter(m => m.is_mandatory && getModuleProgress(m.id)?.status === 'completed').length;
  const mandatoryTotal = modules.filter(m => m.is_mandatory).length;

  const handleStartModule = async (moduleId: string) => {
    setCompleting(moduleId);
    try {
      const updated = await markModuleComplete(moduleId);
      setProgress(prev => {
        const idx = prev.findIndex(p => p.module_id === moduleId);
        if (idx >= 0) return prev.map((p, i) => i === idx ? updated : p);
        return [...prev, updated];
      });
      Alert.alert('Module Complete!', 'Well done — your progress has been saved.');
    } catch {
      Alert.alert('Error', 'Could not complete module. Try again.');
    } finally {
      setCompleting(null);
    }
  };

  const handleUpload = async (doc: RiderDocument) => {
    if (!user) return;
    Alert.alert(
      'Upload Document',
      `Upload ${DOCUMENT_LABELS[doc.type] ?? doc.type}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Upload',
          onPress: async () => {
            try {
              const updated = await uploadDocument(user.id, doc.type, `${doc.type}.pdf`);
              setDocuments(prev => prev.map(d => d.type === doc.type ? updated : d));
              Alert.alert('Uploaded', 'Document submitted for verification.');
            } catch {
              Alert.alert('Error', 'Upload failed. Try again.');
            }
          },
        },
      ],
    );
  };

  const docsExpiringSoon = documents.filter(d => {
    if (!d.expires_at || d.status !== 'verified') return false;
    const daysLeft = (new Date(d.expires_at).getTime() - Date.now()) / 86400000;
    return daysLeft <= 30;
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Training & Documents</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'training' && styles.tabActive]} onPress={() => setTab('training')}>
          <Text style={[styles.tabText, tab === 'training' && styles.tabTextActive]}>
            Training ({completedCount}/{modules.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'documents' && styles.tabActive]} onPress={() => setTab('documents')}>
          <Text style={[styles.tabText, tab === 'documents' && styles.tabTextActive]}>
            Documents {docsExpiringSoon.length > 0 ? `⚠ ${docsExpiringSoon.length}` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />
      ) : (
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

          {tab === 'training' && (
            <>
              {/* Progress banner */}
              <View style={styles.progressBanner}>
                <View style={styles.progressBarTrack}>
                  <View style={[styles.progressBarFill, { width: `${modules.length > 0 ? (completedCount / modules.length) * 100 : 0}%` as unknown as number }]} />
                </View>
                <Text style={styles.progressText}>
                  {completedCount} of {modules.length} modules completed · {mandatoryDone}/{mandatoryTotal} mandatory ✓
                </Text>
              </View>

              {modules.map(m => {
                const prog = getModuleProgress(m.id);
                const status = prog?.status ?? 'not_started';
                const isDone = status === 'completed';
                const catColor = TRAINING_CATEGORY_COLORS[m.category] ?? colors.textMuted;
                const isLoading = completing === m.id;

                return (
                  <View key={m.id} style={[styles.moduleCard, isDone && styles.moduleCardDone]}>
                    <View style={styles.moduleTop}>
                      <View style={[styles.moduleCatDot, { backgroundColor: catColor }]} />
                      <View style={styles.moduleInfo}>
                        <View style={styles.moduleTitleRow}>
                          <Text style={styles.moduleTitle} numberOfLines={2}>{m.title}</Text>
                          {m.is_mandatory && <Text style={styles.mandatoryBadge}>REQUIRED</Text>}
                        </View>
                        <Text style={styles.moduleDesc} numberOfLines={2}>{m.description}</Text>
                        <View style={styles.moduleMeta}>
                          <Text style={styles.moduleDuration}>⏱ {m.duration_minutes} min</Text>
                          <Text style={[styles.moduleStatus, { color: isDone ? colors.success : status === 'in_progress' ? colors.warning : colors.textMuted }]}>
                            {TRAINING_STATUS_LABEL[status]}
                          </Text>
                          {prog?.score !== undefined && <Text style={styles.moduleScore}>Score: {prog.score}%</Text>}
                        </View>
                      </View>
                    </View>
                    {!isDone && (
                      <TouchableOpacity
                        style={[styles.startBtn, isLoading && { opacity: 0.6 }]}
                        onPress={() => handleStartModule(m.id)}
                        disabled={isLoading || completing !== null}
                        activeOpacity={0.8}
                      >
                        {isLoading
                          ? <ActivityIndicator color={colors.textInverse} size="small" />
                          : <Text style={styles.startBtnText}>{status === 'in_progress' ? 'Continue →' : 'Start Module →'}</Text>}
                      </TouchableOpacity>
                    )}
                    {isDone && <View style={styles.doneBadge}><Text style={styles.doneText}>✓ Complete</Text></View>}
                  </View>
                );
              })}
            </>
          )}

          {tab === 'documents' && (
            <>
              {docsExpiringSoon.length > 0 && (
                <View style={styles.expiryAlert}>
                  <Text style={styles.expiryAlertIcon}>⚠</Text>
                  <Text style={styles.expiryAlertText}>
                    {docsExpiringSoon.length} document{docsExpiringSoon.length !== 1 ? 's' : ''} expiring within 30 days. Renew soon.
                  </Text>
                </View>
              )}

              {documents.map(doc => {
                const daysLeft = doc.expires_at
                  ? Math.ceil((new Date(doc.expires_at).getTime() - Date.now()) / 86400000)
                  : null;
                const statusColor = DOC_STATUS_COLOR[doc.status];

                return (
                  <View key={doc.id} style={styles.docCard}>
                    <View style={styles.docLeft}>
                      <Text style={styles.docName}>{DOCUMENT_LABELS[doc.type] ?? doc.type}</Text>
                      {doc.file_name && <Text style={styles.docFileName}>{doc.file_name}</Text>}
                      {doc.verified_at && <Text style={styles.docDate}>Verified {new Date(doc.verified_at).toLocaleDateString()}</Text>}
                      {daysLeft !== null && (
                        <Text style={[styles.docExpiry, { color: daysLeft <= 30 ? colors.error : colors.textMuted }]}>
                          {daysLeft > 0 ? `Expires in ${daysLeft} days` : 'Expired'}
                        </Text>
                      )}
                      {doc.rejection_reason && <Text style={styles.docRejected}>{doc.rejection_reason}</Text>}
                    </View>
                    <View style={styles.docRight}>
                      <View style={[styles.docStatusBadge, { backgroundColor: statusColor + '22' }]}>
                        <Text style={[styles.docStatusText, { color: statusColor }]}>{DOC_STATUS_LABEL[doc.status]}</Text>
                      </View>
                      {(doc.status === 'not_uploaded' || doc.status === 'expired' || doc.status === 'rejected') && (
                        <TouchableOpacity style={styles.uploadBtn} onPress={() => handleUpload(doc)} activeOpacity={0.8}>
                          <Text style={styles.uploadBtnText}>Upload</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 8, backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: c.card },
  tabText: { fontSize: 13, fontWeight: '600', color: c.textMuted },
  tabTextActive: { color: c.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12, paddingBottom: 24 },
  progressBanner: { backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border, gap: 8 },
  progressBarTrack: { height: 8, backgroundColor: c.surfaceElevated, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: c.success, borderRadius: 4 },
  progressText: { fontSize: 12, color: c.textSecondary },
  moduleCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 10 },
  moduleCardDone: { borderColor: c.success + '60' },
  moduleTop: { flexDirection: 'row', gap: 10 },
  moduleCatDot: { width: 4, borderRadius: 2, alignSelf: 'stretch', minHeight: 50 },
  moduleInfo: { flex: 1, gap: 4 },
  moduleTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  moduleTitle: { flex: 1, fontSize: 13, fontWeight: '700', color: c.textPrimary },
  mandatoryBadge: { fontSize: 9, fontWeight: '700', color: c.error, backgroundColor: c.error + '20', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  moduleDesc: { fontSize: 12, color: c.textSecondary },
  moduleMeta: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  moduleDuration: { fontSize: 11, color: c.textMuted },
  moduleStatus: { fontSize: 11, fontWeight: '600' },
  moduleScore: { fontSize: 11, color: c.info, fontWeight: '600' },
  startBtn: { backgroundColor: c.primary, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  startBtnText: { fontSize: 13, fontWeight: '700', color: c.textInverse },
  doneBadge: { backgroundColor: c.success + '20', borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  doneText: { fontSize: 13, fontWeight: '700', color: c.success },
  expiryAlert: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.warning + '18', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.warning, gap: 10 },
  expiryAlertIcon: { fontSize: 20 },
  expiryAlertText: { flex: 1, fontSize: 13, color: c.warning, fontWeight: '600' },
  docCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  docLeft: { flex: 1, gap: 3 },
  docName: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
  docFileName: { fontSize: 11, color: c.textMuted },
  docDate: { fontSize: 11, color: c.textSecondary },
  docExpiry: { fontSize: 11, fontWeight: '600' },
  docRejected: { fontSize: 11, color: c.error },
  docRight: { alignItems: 'flex-end', gap: 8 },
  docStatusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  docStatusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  uploadBtn: { backgroundColor: c.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  uploadBtnText: { fontSize: 12, fontWeight: '700', color: c.textInverse },
});
