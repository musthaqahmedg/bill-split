// 🔤 Every Text / TextInput in the app goes through here so it uses Sora, the font from the final designs (17 Dec).
// fontWeight picks the matching Sora file (custom fonts don't get real bold from fontWeight on Android).
import React from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput } from 'react-native';

export const SORA = {
  100: 'Sora_300Light', 200: 'Sora_300Light', 300: 'Sora_300Light',
  400: 'Sora_400Regular', normal: 'Sora_400Regular',
  500: 'Sora_500Medium', 600: 'Sora_600SemiBold',
  700: 'Sora_700Bold', bold: 'Sora_700Bold', 800: 'Sora_800ExtraBold', 900: 'Sora_800ExtraBold',
};

export function soraStyle(style) {
  const s = StyleSheet.flatten(style) || {};
  if (s.fontFamily && !String(s.fontFamily).startsWith('Sora')) return style; // emoji/pixel/serif kept as asked
  const fam = s.fontFamily || SORA[String(s.fontWeight || 'normal')] || SORA.normal;
  return [style, { fontFamily: fam, fontWeight: 'normal' }];
}

export function Text(props) {
  return <RNText {...props} style={soraStyle(props.style)} />;
}
export function TextInput(props) {
  return <RNTextInput {...props} style={soraStyle(props.style)} />;
}
