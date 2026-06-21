import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const MapView = ({ style, children }: any) =>
  React.createElement(View, { style: [styles.map, style] },
    React.createElement(Text, { style: styles.label }, '🗺️ Map Preview'),
    React.createElement(Text, { style: styles.sub }, 'Bengaluru, Karnataka'),
    children
  );

MapView.Animated = MapView;
(MapView as any).animateToRegion = () => {};
(MapView as any).animateCamera = () => {};
export default MapView;
export const Marker = (_props: any) => null;
export const Polyline = (_props: any) => null;
export const Circle = (_props: any) => null;
export const Callout = (_props: any) => null;
export const PROVIDER_GOOGLE = 'google';
export const PROVIDER_DEFAULT = null;

const styles = StyleSheet.create({
  map: { flex: 1, backgroundColor: '#1A2332', alignItems: 'center', justifyContent: 'center' },
  label: { color: '#F5A623', fontSize: 32, marginBottom: 8 },
  sub: { color: '#8B949E', fontSize: 14 },
});
