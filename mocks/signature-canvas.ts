import React from 'react';
import { View, Text } from 'react-native';
const SignatureCanvas = React.forwardRef((_props: any, _ref: any) =>
  React.createElement(View, { style: { flex: 1, backgroundColor: '#1A2332', alignItems: 'center', justifyContent: 'center' } },
    React.createElement(Text, { style: { color: '#8B949E' } }, 'Signature pad (preview mode)')));
export default SignatureCanvas;
