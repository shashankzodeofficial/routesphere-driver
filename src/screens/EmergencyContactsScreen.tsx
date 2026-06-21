import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { getEmergencyContacts, saveEmergencyContact, deleteEmergencyContact, callEmergencyContact } from '../services/safetyService';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { EmergencyContact } from '../types';

export default function EmergencyContactsScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName]       = useState('');
  const [phone, setPhone]     = useState('');
  const [relation, setRelation] = useState('');

  useEffect(() => {
    getEmergencyContacts().then(c => { setContacts(c); setLoading(false); });
  }, []);

  const handleSave = async () => {
    if (!name.trim() || !phone.trim() || !relation.trim()) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }
    setSaving(true);
    const c = await saveEmergencyContact({
      name: name.trim(),
      phone: phone.trim(),
      relation: relation.trim(),
      is_primary: contacts.length === 0,
    });
    setContacts(prev => [...prev, c]);
    setName(''); setPhone(''); setRelation('');
    setAdding(false);
    setSaving(false);
  };

  const handleDelete = (id: string, cname: string) => {
    Alert.alert('Remove Contact', `Remove ${cname}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        await deleteEmergencyContact(id);
        setContacts(prev => prev.filter(c => c.id !== id));
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Emergency Contacts</Text>
        <TouchableOpacity onPress={() => setAdding(!adding)} style={styles.addBtn}>
          <Text style={styles.addText}>{adding ? '✕' : '+ Add'}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Info banner */}
          <View style={styles.infoBanner}>
            <Text style={styles.infoIcon}>ℹ️</Text>
            <Text style={styles.infoText}>These contacts will be notified automatically when you trigger an SOS alert.</Text>
          </View>

          {/* Add form */}
          {adding && (
            <View style={styles.addForm}>
              <Text style={styles.formTitle}>New Contact</Text>
              <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textMuted} value={name} onChangeText={setName} />
              <TextInput style={styles.input} placeholder="Phone number" placeholderTextColor={colors.textMuted} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <TextInput style={styles.input} placeholder="Relation (e.g. Spouse, Parent)" placeholderTextColor={colors.textMuted} value={relation} onChangeText={setRelation} />
              <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveBtnText}>Save Contact</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Contact list */}
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : contacts.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyTitle}>No emergency contacts</Text>
              <Text style={styles.emptySub}>Tap "+ Add" to add someone who should be notified during an SOS.</Text>
            </View>
          ) : (
            contacts.map(c => (
              <View key={c.id} style={styles.contactCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{c.name[0].toUpperCase()}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.contactName}>{c.name}</Text>
                    {c.is_primary && <View style={styles.primaryBadge}><Text style={styles.primaryText}>Primary</Text></View>}
                  </View>
                  <Text style={styles.contactRelation}>{c.relation}</Text>
                  <Text style={styles.contactPhone}>{c.phone}</Text>
                </View>
                <View style={styles.contactActions}>
                  <TouchableOpacity onPress={() => callEmergencyContact(c.phone)} style={styles.callBtn}>
                    <Text style={styles.callIcon}>📞</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(c.id, c.name)} style={styles.deleteBtn}>
                    <Text style={styles.deleteIcon}>🗑</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: c.textPrimary },
  addBtn: { backgroundColor: c.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addText: { fontSize: 13, fontWeight: '700', color: c.textInverse },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  infoBanner: { flexDirection: 'row', gap: 10, backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border },
  infoIcon: { fontSize: 16 },
  infoText: { flex: 1, fontSize: 13, color: c.textSecondary, lineHeight: 18 },
  addForm: { backgroundColor: c.card, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: c.primary },
  formTitle: { fontSize: 14, fontWeight: '700', color: c.textPrimary, marginBottom: 2 },
  input: { backgroundColor: c.inputBackground, borderRadius: 10, borderWidth: 1, borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 13, fontSize: 14, color: c.textPrimary },
  saveBtn: { backgroundColor: c.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: c.textInverse },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
  emptySub: { fontSize: 13, color: c.textSecondary, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18 },
  contactCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: c.textInverse },
  contactInfo: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contactName: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  primaryBadge: { backgroundColor: c.primary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  primaryText: { fontSize: 10, fontWeight: '700', color: c.textInverse },
  contactRelation: { fontSize: 12, color: c.textSecondary },
  contactPhone: { fontSize: 13, color: c.textMuted },
  contactActions: { gap: 8 },
  callBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,180,0,0.1)', alignItems: 'center', justifyContent: 'center' },
  callIcon: { fontSize: 16 },
  deleteBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(204,0,0,0.1)', alignItems: 'center', justifyContent: 'center' },
  deleteIcon: { fontSize: 16 },
});
