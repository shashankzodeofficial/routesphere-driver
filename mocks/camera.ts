import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// Always grant permission in preview so the camera screen is reachable
export const useCameraPermission = () => ({
  hasPermission: true,
  requestPermission: async () => true,
});

export const useCameraDevice = (_pos?: string) => ({ id: 'preview-cam', position: _pos ?? 'back' });
export const useCameraDevices = () => ({});
export const useCodeScanner = (_opts: any) => _opts;

// Camera renders a preview placeholder with a "Simulate Photo" button
export const Camera = React.forwardRef((props: any, _ref: any) =>
  React.createElement(View, { style: [styles.camera, props.style] },
    React.createElement(Text, { style: styles.icon }, '📷'),
    React.createElement(Text, { style: styles.label }, 'Camera Preview Mode'),
    React.createElement(Text, { style: styles.sub }, 'Tap the shutter button below')
  )
);
(Camera as any).displayName = 'Camera';
(Camera as any).takePhoto = async () => ({ path: 'mock-photo.jpg', width: 1280, height: 720 });

export default Camera;

const styles = StyleSheet.create({
  camera: { flex: 1, backgroundColor: '#0A1628', alignItems: 'center', justifyContent: 'center', gap: 12 },
  icon: { fontSize: 64 },
  label: { color: '#F5A623', fontSize: 18, fontWeight: '700' },
  sub: { color: '#8B949E', fontSize: 13 },
});
