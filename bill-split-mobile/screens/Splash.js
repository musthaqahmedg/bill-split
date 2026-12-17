import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BRAND, C } from '../services/theme';

// 🤝 Opening screen = page 1 of the final designs (17 Dec, "follow exactly"):
// the brand art (two hands, the logo, "Your social life, sorted.", PLAN · PARTY · SPLIT · REPEAT)
// with a lime loading bar at the bottom. Soft fade-in + slow push-in, ~3 s, tap anywhere to skip.
const ART = require('../assets/images/intro-art.jpg');
const IMG_W = 900;
const IMG_H = 1600;
const DONE_AT = 3000;

export default function Splash({ onDone }) {
  const { width: W, height: H } = useWindowDimensions();
  const scale = Math.max(W / IMG_W, H / IMG_H);
  const imgW = IMG_W * scale;
  const imgH = IMG_H * scale;

  const show = useRef(new Animated.Value(0)).current;
  const push = useRef(new Animated.Value(0)).current;
  const load = useRef(new Animated.Value(0)).current;
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone && onDone();
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(show, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(push, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(load, { toValue: 1, duration: DONE_AT - 150, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
    const done = setTimeout(finish, DONE_AT);
    return () => clearTimeout(done);
  }, []);

  return (
    <Pressable style={styles.page} onPress={finish} accessibilityLabel={`${BRAND.name}. ${BRAND.tagline} ${BRAND.line}. Tap to skip`}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: show, transform: [{ scale: push.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1] }) }] }]}>
        <Image source={ART} style={{ position: 'absolute', left: (W - imgW) / 2, top: (H - imgH) / 2, width: imgW, height: imgH }} testID="splash-logo" />
      </Animated.View>
      {/* loading bar: 210 wide, 62 from the bottom (as in the design at 390x844) */}
      <View style={styles.track} testID="splash-bar">
        <Animated.View style={[styles.fill, { width: load.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#12022A', overflow: 'hidden' },
  track: { position: 'absolute', bottom: 60, alignSelf: 'center', width: 210, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2, backgroundColor: C.lime },
});
