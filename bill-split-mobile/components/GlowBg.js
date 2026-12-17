// 🌌 The night background from the final designs (17 Dec): deep purple with a soft glow bottom-left.
// Put it as the first child of a screen whose own background is transparent.
import React from 'react';
import { Image, StyleSheet } from 'react-native';

const BG = require('../assets/images/night-bg.jpg');

export default function GlowBg() {
  return <Image source={BG} style={StyleSheet.absoluteFill} resizeMode="cover" pointerEvents="none" />;
}
