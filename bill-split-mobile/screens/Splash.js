import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BRAND, F } from '../services/theme';

// 🤝 Opening moment (final W8UP brand, 15 Dec): two hands reaching for each other with the W8UP logo between them.
// The picture fades in with a slow push-in, a sparkle lands on the glowing 8, then "Your social life, sorted."
// and "PLAN · PARTY · SPLIT · REPEAT". ~3 s, tap anywhere to skip. All motion on the native driver.
// The image spells the name: if BRAND changes, swap assets/images/splash-hands.jpg too.
const HANDS = require('../assets/images/splash-hands.jpg');
const IMG_W = 900;
const IMG_H = 1600;
const LOGO_Y = 0.506; // where the logo sits in the picture (0 = top, 1 = bottom)
const EIGHT = { x: 0.512, y: 0.445 }; // top of the glowing 8
const DONE_AT = 3000;

const t = (v, to, ms, delay = 0, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(v, { toValue: to, duration: ms, delay, easing, useNativeDriver: true });

export default function Splash({ onDone }) {
  const { width: W, height: H } = useWindowDimensions();
  // The picture covers the screen; work out where its logo lands so the words sit right under it
  const scale = Math.max(W / IMG_W, H / IMG_H);
  const imgW = IMG_W * scale;
  const imgH = IMG_H * scale;
  const left = (W - imgW) / 2;
  const top = (H - imgH) / 2;
  const textTop = top + (LOGO_Y + 0.055) * imgH;

  const show = useRef(new Animated.Value(0)).current;
  const push = useRef(new Animated.Value(0)).current;
  const spark = useRef(new Animated.Value(0)).current;
  const words = useRef(new Animated.Value(0)).current;
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone && onDone();
  };

  useEffect(() => {
    Animated.parallel([
      t(show, 1, 700),
      t(push, 1, 2600, 0, Easing.out(Easing.quad)),
      Animated.sequence([Animated.delay(900), t(spark, 1, 240), t(spark, 0, 420, 0, Easing.in(Easing.quad))]),
      t(words, 1, 550, 1300),
    ]).start();
    const done = setTimeout(finish, DONE_AT);
    return () => clearTimeout(done);
  }, []);

  return (
    <Pressable style={styles.page} onPress={finish} accessibilityLabel={`${BRAND.name}. ${BRAND.tagline} ${BRAND.line}. Tap to skip`}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { opacity: show, transform: [{ scale: push.interpolate({ inputRange: [0, 1], outputRange: [1.07, 1] }) }] },
        ]}
      >
        <Image source={HANDS} style={{ position: 'absolute', left, top, width: imgW, height: imgH }} resizeMode="cover" testID="splash-logo" />
        <Animated.Text
          pointerEvents="none"
          style={[
            styles.spark,
            {
              left: left + EIGHT.x * imgW - 13,
              top: top + EIGHT.y * imgH - 16,
              opacity: spark,
              transform: [{ scale: spark.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.3] }) }, { rotate: '45deg' }],
            },
          ]}
        >
          ✦
        </Animated.Text>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.words, { top: textTop, opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}
      >
        <Text style={styles.tagline}>{BRAND.tagline}</Text>
        <View style={styles.lineRow}>
          <View style={styles.rule} />
          <Text style={styles.line}>{BRAND.line}</Text>
          <View style={styles.rule} />
        </View>
      </Animated.View>
      <Text style={styles.skip}>tap to skip</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#12052A', overflow: 'hidden' },
  spark: { position: 'absolute', color: '#FFFFFF', fontSize: 26, textShadowColor: '#E9B8FF', textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  words: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 24 },
  tagline: { color: '#FFFFFF', fontFamily: F.display, fontSize: 20, textAlign: 'center' },
  lineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  rule: { width: 28, height: 1.5, backgroundColor: '#A855F7' },
  line: { color: '#E6DBFF', fontSize: 11, fontWeight: '700', letterSpacing: 2.4 },
  skip: { position: 'absolute', bottom: 46, alignSelf: 'center', fontFamily: F.pixel, color: 'rgba(232,232,240,0.45)', fontSize: 10, letterSpacing: 2 },
});
