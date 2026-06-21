import React from 'react';
import { Text } from 'react-native';
const Icon = ({ name: _name, size = 24, color = '#fff', style }: any) =>
  React.createElement(Text, { style: [{ fontSize: size, color }, style] }, '•');
export default Icon;
export const MaterialCommunityIcons = Icon;
export const Ionicons = Icon;
export const FontAwesome = Icon;
export const MaterialIcons = Icon;
export const AntDesign = Icon;
export const Feather = Icon;
