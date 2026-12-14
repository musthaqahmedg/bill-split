import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from '../components/SafeGradient';
import { BRAND, F } from '../services/theme';

// 💎 Opening moment (Gautham's crystal W8UP logo, 14 Dec): the glass logo fades in, a shine sweeps across it,
// a few sparkles twinkle, then the tagline. ~3 s, tap anywhere to skip. All motion on the native driver.
// The logo image spells the name: if BRAND changes, swap assets/images/crystal-logo.jpg too.
const LOGO = require('../assets/images/crystal-logo.jpg');
const RATIO = 950 / 1254; // image height / width
const DONE_AT = 3000;
const SPARKS = [
  { x: 0.12, y: 0.13, at: 700 },  // tip of the W
  { x: 0.74, y: 0.17, at: 950 },  // top of the 8
  { x: 0.90, y: 0.47, at: 1200 }, // end of the ring
  { x: 0.34, y: 0.88, at: 1450 }, // bottom of the UP
];

const t = (v, to, ms, delay = 0, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(v, { toValue: to, duration: ms, delay, easing, useNativeDriver: true });

export default function Splash({ onDone }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - 24, 420);
  const h = size * RATIO;
  const logo = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const sparks = useRef(SPARKS.map(() => new Animated.Value(0))).current;
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone && onDone();
  };

  useEffect(() => {
    Animated.parallel([
      t(logo, 1, 800),
      t(shine, 1, 900, 650, Easing.inOut(Easing.quad)),
      ...sparks.map((v, i) => Animated.sequence([Animated.delay(SPARKS[i].at), t(v, 1, 220), t(v, 0, 380, 0, Easing.in(Easing.quad))])),
      t(tag, 1, 500, 1500),
    ]).start();
    const done = setTimeout(finish, DONE_AT);
    return () => clearTimeout(done);
  }, []);

  const sweep = shine.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.9, size * 1.1] });

  return (
    <Pressable style={styles.page} onPress={finish} accessibilityLabel={`${BRAND.name}. Tap to skip`}>
      <Animated.View
        style={{
          width: size,
          height: h,
          opacity: logo,
          transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
        }}
      >
        <Image source={LOGO} style={{ width: size, height: h }} resizeMode="contain" accessibilityIgnoresInvertColors testID="crystal-logo" />
        {/* ✨ one light sweep across the glass */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
          <Animated.View style={[styles.shine, { height: h * 1.6, top: -h * 0.3, transform: [{ translateX: sweep }, { rotate: '18deg' }] }]}>
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
        {SPARKS.map((s, i) => (
          <Animated.Text
            key={i}
            pointerEvents="none"
            style={[
              styles.spark,
              {
                left: s.x * size - 11,
                top: s.y * h - 14,
                opacity: sparks[i],
                transform: [{ scale: sparks[i].interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.25] }) }, { rotate: '45deg' }],
              },
            ]}
          >
            ✦
          </Animated.Text>
        ))}
      </Animated.View>

      <Animated.Text style={[styles.tagline, { opacity: tag, transform: [{ translateY: tag.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
        {BRAND.tagline}
      </Animated.Text>
      <Text style={styles.skip}>tap to skip</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shine: { position: 'absolute', left: 0, width: 90 },
  spark: { position: 'absolute', color: '#FFFFFF', fontSize: 22, textShadowColor: '#BFD8FF', textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } },
  tagline: { fontFamily: F.pixel, color: '#E8E8F0', fontSize: 12, letterSpacing: 4, lineHeight: 22, marginTop: 18, textAlign: 'center' },
  skip: { position: 'absolute', bottom: 60, fontFamily: F.pixel, color: 'rgba(232,232,240,0.45)', fontSize: 10, letterSpacing: 2 },
});
