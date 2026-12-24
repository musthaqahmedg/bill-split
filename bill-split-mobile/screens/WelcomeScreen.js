import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Text } from '../services/SoraText';
import { LinearGradient } from '../components/SafeGradient';
import { C, BRAND } from '../services/theme';

// 👋 First open = pages 3–5 of the final designs (17 Dec, "follow exactly").
// Glowing ring with a big emoji, emoji tiles and stickers on top; headline, line, chips; dots; lime NEXT button.
// Sizes are measured from the designs at 390 x 844. Last slide: "GET IN" = start as a guest (no sign-up).
const BG = require('../assets/images/welcome-bg.jpg');
const EIGHT = require('../assets/images/eight.png');

const SLIDES = [
  {
    key: 'night', pill: 'Your night, sorted', center: '🤟', tiles: ['😎', '✨', '🪩'], pullUp: true,
    title: 'WHERE THE NIGHT\nCOMES ALIVE.',
    sub: 'Plan the night, move as a squad, split the damage and get home safe. All with your people.',
    chips: [['💬', 'no group chat chaos'], ['🧾', 'bills split in seconds'], ['🏠', 'get home safe']],
  },
  {
    key: 'split', pill: 'No awkward maths', center: '🧾', tiles: ['📸', '💸', '🧮'],
    title: 'SNAP IT.\nTAP IT.\nSPLIT IT.',
    sub: "Don't split equally. Scan the bill, everyone taps what they had, and tax is shared fairly. Only pay for what you owe.",
    chips: [['📸', 'scan any bill'], ['👆', 'tap your items'], ['💸', 'settle by UPI']],
  },
  {
    key: 'privacy', pill: 'Private by design', center: '🔒', tiles: ['🙅', '🗑️', '🛡️'],
    title: 'YOUR NIGHT.\nYOUR DATA.\nNO DRAMA.',
    sub: 'Try it with no sign-up. We never sync your contacts, never hold your money, and you can delete everything anytime.',
    chips: [['🙅', 'no contact sync'], ['💳', 'no wallet'], ['🗑️', 'delete anytime']],
  },
];

// The hero, laid out on a 390-wide frame and scaled to the phone
function Hero({ s }) {
  return (
    <View style={styles.hero}>
      <LinearGradient colors={['#9B5CFF', '#E33CF0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ring}>
        <LinearGradient colors={['#4C1680', '#2A0A4E']} style={styles.inner}>
          <Text style={styles.centerEmoji}>{s.center}</Text>
        </LinearGradient>
      </LinearGradient>
      <View style={[styles.tile, { left: 35, top: 96, transform: [{ rotate: '-8deg' }] }]}><Text style={styles.tileEmoji}>{s.tiles[0]}</Text></View>
      <View style={[styles.tile, { left: 50, top: 176, transform: [{ rotate: '6deg' }] }]}><Text style={styles.tileEmoji}>{s.tiles[1]}</Text></View>
      <View style={[styles.tile, { left: 296, top: 176, transform: [{ rotate: '-6deg' }] }]}><Text style={styles.tileEmoji}>{s.tiles[2]}</Text></View>
      <View style={[styles.sticker, { backgroundColor: C.cyan, left: 22, top: 16, transform: [{ rotate: '-4deg' }] }]}>
        <Text style={styles.stickerText}>Join the squad? :)</Text>
      </View>
      <View style={[styles.sticker, { backgroundColor: C.pink, left: 268, top: 48, transform: [{ rotate: '6deg' }] }]}>
        <Text style={styles.stickerText}>THAT'S LIT!</Text>
      </View>
      {s.pullUp ? (
        <View style={[styles.sticker, styles.white, { left: 78, top: 154, transform: [{ rotate: '-9deg' }] }]}>
          <Text style={styles.stickerText}>pull up? 😎</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function WelcomeScreen({ onGuest, onSignIn }) {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const last = page === SLIDES.length - 1;
  const k = Math.min(1, width / 390); // small phones: shrink the hero a little

  const goTo = (p) => {
    setPage(p);
    ref.current && ref.current.scrollTo({ x: p * width, animated: true });
  };
  const next = async () => {
    try {
      Haptics.selectionAsync();
    } catch (e) {}
    if (!last) return goTo(page + 1);
    setBusy(true);
    try {
      await onGuest();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.page}>
      <Image source={BG} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
      >
        {SLIDES.map((s) => (
          <ScrollView key={s.key} style={{ width }} contentContainerStyle={styles.slide} showsVerticalScrollIndicator={false}>
            <View style={styles.top}>
              <Image source={EIGHT} style={styles.eight} accessibilityLabel={BRAND.name} />
              <View style={styles.pill}>
                <Text style={styles.pillText}>⚡ {s.pill}</Text>
              </View>
              <View style={{ flex: 1 }} />
              <TouchableOpacity onPress={onSignIn} hitSlop={10} accessibilityRole="button">
                <Text style={styles.account}>I have an account</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 250 * k, marginTop: 22 }}>
              <View style={{ width: 390, transform: [{ scale: k }], transformOrigin: 'top left', marginLeft: -24 }}>
                <Hero s={s} />
              </View>
            </View>
            <Text style={styles.h1}>{s.title}</Text>
            <Text style={styles.sub}>{s.sub}</Text>
            <View style={styles.chips}>
              {s.chips.map(([e, t]) => (
                <View key={t} style={styles.chip}>
                  <Text style={styles.chipText}>{e} {t}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
        <TouchableOpacity style={styles.button} onPress={next} disabled={busy} activeOpacity={0.85} accessibilityRole="button">
          {busy ? <ActivityIndicator color={C.onLime} /> : <Text style={styles.buttonText}>{last ? 'GET IN →' : 'NEXT →'}</Text>}
        </TouchableOpacity>
        <Text style={styles.foot}>PLAN · PARTY · SPLIT · REPEAT{last ? ' · NO SIGN-UP NEEDED' : ''}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#14042E', overflow: 'hidden' },
  slide: { paddingHorizontal: 24, paddingTop: 50, paddingBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', height: 40 },
  eight: { width: 32, height: 32, marginLeft: -2, marginRight: 12 },
  pill: { height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  pillText: { color: C.text, fontSize: 11, fontWeight: '700' },
  account: { color: C.text, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
  hero: { width: 390, height: 250 },
  ring: { position: 'absolute', left: 101, top: 36, width: 194, height: 194, borderRadius: 97, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 142, height: 142, borderRadius: 71, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  centerEmoji: { fontSize: 64, lineHeight: 80 },
  tile: { position: 'absolute', width: 60, height: 60, borderRadius: 16, backgroundColor: 'rgba(38,18,66,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 28, lineHeight: 36 },
  sticker: { position: 'absolute', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  white: { backgroundColor: '#FFFFFF' },
  stickerText: { color: C.onLime, fontSize: 13, fontWeight: '800' },
  h1: { color: C.text, fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.4, marginTop: 18 },
  sub: { color: '#DACCEF', fontSize: 15, lineHeight: 21, marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  chip: { height: 38, borderRadius: 19, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  chipText: { color: C.text, fontSize: 13, fontWeight: '700' },
  bottom: { paddingHorizontal: 22, paddingBottom: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 28 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#6E6283' },
  dotOn: { width: 32, height: 7, backgroundColor: C.lime },
  button: { height: 60, borderRadius: 29, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5, borderBottomColor: C.pink },
  buttonText: { color: C.onLime, fontSize: 16, fontWeight: '800' },
  foot: { color: C.sub, fontSize: 11, letterSpacing: 2, textAlign: 'center', marginTop: 14 },
});
