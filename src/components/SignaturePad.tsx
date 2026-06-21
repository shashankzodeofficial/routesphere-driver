import React, { useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';

interface SignaturePadProps {
  onCapture: (base64: string) => void;
  label?: string;
}

export default function SignaturePad({ onCapture, label = 'Sign here' }: SignaturePadProps): React.JSX.Element {
  const ref = useRef<SignatureCanvas>(null);
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const handleOK = (signature: string) => {
    // react-native-signature-canvas returns data:image/png;base64,...
    onCapture(signature);
  };

  const handleClear = () => {
    ref.current?.clearSignature();
  };

  const handleConfirm = () => {
    ref.current?.readSignature();
  };

  const webStyle = `
    .m-signature-pad { box-shadow: none; border: none; }
    .m-signature-pad--body { border: none; }
    .m-signature-pad--footer { display: none; }
    body, html { background: ${colors.surfaceElevated}; }
  `;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pad}>
        <SignatureCanvas
          ref={ref}
          onOK={handleOK}
          webStyle={webStyle}
          backgroundColor={colors.surfaceElevated}
          penColor={colors.textPrimary}
          descriptionText=""
          clearText=""
          confirmText=""
          autoClear={false}
        />
        <Text style={styles.hint}>Draw signature above</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
          <Text style={styles.clearText}>Clear</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmText}>Confirm Signature</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { gap: 12 },
  label: { fontSize: 14, color: c.textSecondary, fontWeight: '600' },
  pad: {
    height: 180,
    backgroundColor: c.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
    position: 'relative',
  },
  hint: {
    position: 'absolute',
    top: '50%',
    alignSelf: 'center',
    color: c.textMuted,
    fontSize: 13,
    pointerEvents: 'none',
  },
  actions: { flexDirection: 'row', gap: 12 },
  clearBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
  },
  clearText: { color: c.textSecondary, fontSize: 14, fontWeight: '600' },
  confirmBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: c.surfaceElevated,
    alignItems: 'center',
  },
  confirmText: { color: c.primary, fontSize: 14, fontWeight: '700' },
});
