import React, { useRef, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { apiPost, apiPut } from '../services/apiClient';
import { ENDPOINTS } from '../constants/api';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'PhotoCapture'>;

export default function PhotoCaptureScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { entityType, entityId, photoType, onCapture } = route.params;

  const camera = useRef<Camera>(null);
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();

  const [flash, setFlash] = useState<'off' | 'on'>('off');
  const [capturing, setCapturing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleCapture = useCallback(async () => {
    if (!camera.current) return;

    setCapturing(true);
    try {
      const photo = await camera.current.takePhoto({
        flash,
        qualityPrioritization: 'balanced',
      });

      setCapturing(false);
      setUploading(true);

      // Get presigned upload URL
      const { upload_url, photo_id, cdn_url } = await apiPost<{
        upload_url: string;
        photo_id: string;
        cdn_url: string;
      }>(ENDPOINTS.PHOTO_UPLOAD_URL, {
        entity_type: entityType,
        entity_id: entityId,
        photo_type: photoType,
        content_type: 'image/jpeg',
        filename: `${uuid.v4()}.jpg`,
      });

      // Upload directly to blob storage
      const fileContent = await fetch(`file://${photo.path}`).then(r => r.blob());
      await apiPut(upload_url, fileContent, 'image/jpeg');

      // Confirm upload
      await apiPost(ENDPOINTS.PHOTO_CONFIRM(photo_id), {
        entity_type: entityType,
        entity_id: entityId,
        photo_type: photoType,
      });

      onCapture(photo_id, cdn_url);
      navigation.goBack();
    } catch (error: unknown) {
      Alert.alert('Upload Failed', 'Photo could not be uploaded. Please try again.');
    } finally {
      setCapturing(false);
      setUploading(false);
    }
  }, [flash, entityType, entityId, photoType, onCapture, navigation]);

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.permText}>Camera permission required</Text>
          <TouchableOpacity style={styles.grantBtn} onPress={requestPermission}>
            <Text style={styles.grantText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!device) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.permText}>No camera found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        photo={true}
      />

      {/* Top controls */}
      <SafeAreaView style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.photoTypeLabel}>{photoType.replace('_', ' ').toUpperCase()}</Text>
        <TouchableOpacity onPress={() => setFlash(f => f === 'off' ? 'on' : 'off')} style={styles.flashBtn}>
          <Text style={styles.flashBtnText}>{flash === 'on' ? '⚡' : '⚡'}</Text>
          <Text style={styles.flashLabel}>{flash === 'on' ? 'ON' : 'OFF'}</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* Viewfinder guide */}
      <View style={styles.guide}>
        <View style={styles.corner} />
      </View>

      {/* Bottom controls */}
      <View style={styles.bottomBar}>
        {uploading ? (
          <View style={styles.uploadingBox}>
            <ActivityIndicator color="#FFFFFF" size="large" />
            <Text style={styles.uploadingText}>Uploading…</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.captureBtn, capturing && styles.captureBtnPressed]}
            onPress={handleCapture}
            disabled={capturing}
          >
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  // Permission/error fallback screens — themed
  safe: { flex: 1, backgroundColor: c.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  permText: { fontSize: 16, color: c.textPrimary },
  grantBtn: { paddingHorizontal: 24, paddingVertical: 14, backgroundColor: c.primary, borderRadius: 12 },
  grantText: { fontSize: 15, fontWeight: '700', color: c.textInverse },
  // Camera overlay UI — hardcoded black/white intentionally (live viewfinder)
  container: { flex: 1, backgroundColor: '#000' },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  closeBtn: { padding: 8 },
  closeBtnText: { fontSize: 20, color: '#FFFFFF' },
  photoTypeLabel: { fontSize: 13, fontWeight: '700', color: '#FFFFFF', letterSpacing: 1 },
  flashBtn: { alignItems: 'center', padding: 8 },
  flashBtnText: { fontSize: 20, color: '#FFFFFF' },
  flashLabel: { fontSize: 10, color: '#FFFFFF', fontWeight: '700' },
  guide: { flex: 1, margin: 40, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  corner: { position: 'absolute', width: 30, height: 30, top: -2, left: -2, borderTopWidth: 3, borderLeftWidth: 3, borderColor: c.primary, borderRadius: 4 },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 140, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  captureBtn: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'transparent', borderWidth: 4, borderColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
  },
  captureBtnPressed: { opacity: 0.7 },
  captureBtnInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' },
  uploadingBox: { alignItems: 'center', gap: 12 },
  uploadingText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
