import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { C, F, BRAND } from '../services/theme';

// 👋 First open: 5 slides in Gautham's 11 Dec design — dark canvas, tilted lime ticker, purple moon,
// big white headline + emoji, then one visual per slide. Slides 3 (Plan) and 5 (Privacy) are his;
// 1, 2 and 4 follow the same style. Last slide: "Get in" = start as a guest (no sign-up).
const ROWS_SPLIT = [
  { icon: '📸', bg: C.lime, title: 'Snap the bill', sub: 'Any receipt, read in seconds' },
  { icon: '👆', bg: C.violet, title: 'Tap what you had', sub: 'Tax and service shared fairly' },
  { icon: '💸', bg: C.cyan, title: 'Settle by UPI', sub: 'Everyone gets their own link' },
];
const ROWS_PLAN = [
  { icon: '💬', bg: C.lime, title: 'Squad chat', sub: 'No group chat chaos' },
  { icon: '🗳️', bg: C.violet, title: 'Vote the spot', sub: 'Decide together' },
  { icon: '🍽️', bg: C.cyan, title: 'Book a table', sub: 'Cafe Zoe · Sun 8 PM' },
  { icon: '🏠', bg: C.pink, title: 'Get home safe', sub: 'Check in when you reach' },
];
const TILES = [
  { icon: '🙅', bg: C.lime, title: 'No contact\nsync', sub: 'Your contacts stay yours' },
  { icon: '💳', bg: C.violet, title: 'No\nwallet', sub: 'We never hold money' },
  { icon: '🗑️', bg: C.pink, title: 'Delete\nanytime', sub: 'Remove everything' },
  { icon: '⚡', bg: C.cyan, title: 'No\nsign-up', sub: 'Just try it' },
];

const SLIDES = [
  { key: 'idea', lines: ["Don't split", 'equally.', 'Split fairly.'], emoji: '⚖️', sub: 'Only pay for what you owe.', label: 'SAME BILL, 4 FRIENDS' },
  { key: 'split', lines: ['Snap it.', 'Tap it.', 'Split it.'], emoji: '🧾', sub: 'No awkward maths at the table.', label: 'HOW IT WORKS' },
  { key: 'plan', lines: ['Where the', 'night comes', 'alive.'], emoji: '🪩', sub: 'Everything for one plan stays in one space.', label: 'ONE PLAN' },
  { key: 'money', lines: ['Know where', 'the night', 'went.'], emoji: '💸', sub: 'A money tracker made for nights out.', label: 'YOUR MONEY' },
  { key: 'privacy', lines: ['Your night.', 'Your data.', 'No drama.'], emoji: '🔒', sub: 'Try it with no sign-up.', label: null },
];

// ✦ Tilted lime ticker across the top, scrolling forever (moves by exactly one copy, so the loop is seamless)
function Ticker({ width }) {
  const x = useRef(new Animated.Value(0)).current;
  const [run, setRun] = useState(0);
  const text = `${BRAND.upper} ✦ PULL UP ✦ LINK UP ✦ SPLIT FAIR ✦ `;
  useEffect(() => {
    if (!run) return;
    x.setValue(0);
    const a = Animated.loop(Animated.timing(x, { toValue: 1, duration: run * 28, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [run]);
  return (
    <View pointerEvents="none" style={[styles.ticker, { width: width + 60 }]}>
      <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, -(run || 1)] }) }] }}>
        {[0, 1, 2, 3].map((i) => (
          <Text key={i} style={styles.tickerText} onLayout={i === 0 ? (e) => setRun(Math.round(e.nativeEvent.layout.width)) : undefined}>
            {text}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

function Row({ r }) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: r.bg }]}>
        <Text style={styles.rowEmoji}>{r.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{r.title}</Text>
        <Text style={styles.rowSub}>{r.sub}</Text>
      </View>
    </View>
  );
}

// 1️⃣ Same ₹1,995 bill as the website demo (5% tax shared fairly): equal split vs what each person actually had
function IdeaCard() {
  const people = [
    { n: 'Alina', fair: '₹483', c: C.lime },
    { n: 'Ravi', fair: '₹556.50', c: C.violet },
    { n: 'Sam', fair: '₹609', c: C.cyan },
    { n: 'Kiran', fair: '₹346.50', c: C.pink },
  ];
  return (
    <View style={styles.idea}>
      <View style={styles.ideaHead}>
        <Text style={styles.ideaHeadText}>Split equally</Text>
        <Text style={[styles.ideaHeadText, styles.strike]}>₹499 each</Text>
      </View>
      {people.map((p) => (
        <View key={p.n} style={styles.ideaRow}>
          <View style={[styles.dot2, { backgroundColor: p.c }]} />
          <Text style={styles.ideaName}>{p.n}</Text>
          <Text style={styles.ideaAmt}>{p.fair}</Text>
        </View>
      ))}
      <View style={styles.ideaFoot}>
        <Text style={styles.ideaFootText}>Kiran skipped the pizza 🍕 and saves ₹152</Text>
      </View>
    </View>
  );
}

// 4️⃣ Mini "Me" money card
function MoneyCard() {
  return (
    <View>
      <View style={styles.money}>
        <Text style={styles.moneyLabel}>Spent this month</Text>
        <Text style={styles.moneyBig}>₹4,250</Text>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: '71%' }]} />
        </View>
        <Text style={styles.moneySub}>71% of your ₹6,000 Night Budget · 6 nights out</Text>
      </View>
      <Row r={{ icon: '🎯', bg: C.lime, title: 'Night Budget', sub: 'A heads-up before you overspend' }} />
      <Row r={{ icon: '⚡', bg: C.cyan, title: 'Add in 2 taps', sub: 'Or from a payment screenshot' }} />
    </View>
  );
}

function Tiles() {
  return (
    <View style={styles.tiles}>
      {TILES.map((t) => (
        <View key={t.title} style={[styles.tile, { backgroundColor: t.bg }]}>
          <Text style={styles.tileEmoji}>{t.icon}</Text>
          <Text style={styles.tileTitle}>{t.title}</Text>
          <Text style={styles.tileSub}>{t.sub}</Text>
        </View>
      ))}
    </View>
  );
}

function Visual({ k }) {
  if (k === 'idea') return <IdeaCard />;
  if (k === 'split') return <View>{ROWS_SPLIT.map((r) => <Row key={r.title} r={r} />)}</View>;
  if (k === 'plan') return <View>{ROWS_PLAN.map((r) => <Row key={r.title} r={r} />)}</View>;
  if (k === 'money') return <MoneyCard />;
  return <Tiles />;
}

export default function WelcomeScreen({ onGuest, onSignIn }) {
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const last = page === SLIDES.length - 1;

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
      <View pointerEvents="none" style={styles.moon} />
      <Ticker width={width} />
      <View style={styles.top}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
        <TouchableOpacity onPress={onSignIn} hitSlop={10} accessibilityRole="button">
          <Text style={styles.account}>I HAVE AN ACCOUNT</Text>
        </TouchableOpacity>
      </View>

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
            <Text style={styles.h1}>
              {s.lines.slice(0, -1).join('\n')}
              {'\n'}
              {s.lines[s.lines.length - 1]} <Text style={styles.h1Emoji}>{s.emoji}</Text>
            </Text>
            <Text style={styles.sub}>{s.sub}</Text>
            {s.label ? <Text style={styles.label}>{s.label}</Text> : <View style={{ height: 20 }} />}
            <Visual k={s.key} />
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.button} onPress={next} disabled={busy} activeOpacity={0.85} accessibilityRole="button">
          {busy ? <ActivityIndicator color={C.onLime} /> : <Text style={styles.buttonText}>{last ? 'Get in' : 'Next'}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  moon: { position: 'absolute', top: -90, right: -120, width: 360, height: 360, borderRadius: 180, backgroundColor: '#3A1838' },
  ticker: { marginTop: 52, marginLeft: -30, backgroundColor: C.lime, paddingVertical: 9, transform: [{ rotate: '-3deg' }], overflow: 'hidden' },
  tickerText: { flexShrink: 0, color: C.onLime, fontFamily: F.display, fontSize: 15, letterSpacing: 0.5 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginTop: 26 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3A3A4A' },
  dotOn: { width: 34, backgroundColor: C.lime },
  account: { color: C.lime, fontFamily: F.pixel, fontSize: 12, letterSpacing: 1, textDecorationLine: 'underline' },
  slide: { paddingHorizontal: 24, paddingTop: 26, paddingBottom: 16 },
  h1: { color: C.text, fontFamily: F.display, fontSize: 36, lineHeight: 42, letterSpacing: -0.5 },
  h1Emoji: { fontSize: 32 },
  sub: { color: C.sub, fontSize: 16, lineHeight: 22, marginTop: 14 },
  label: { color: C.sub, fontFamily: F.pixel, fontSize: 12, letterSpacing: 3, marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#16161D', borderWidth: 1.5, borderColor: '#2A2A36', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 10 },
  rowIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rowEmoji: { fontSize: 20 },
  rowTitle: { color: C.text, fontSize: 16, fontWeight: '800' },
  rowSub: { color: C.sub, fontSize: 14, marginTop: 2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: { width: '48%', borderRadius: 26, padding: 16, minHeight: 168, borderTopWidth: 3, borderTopColor: C.text, justifyContent: 'flex-end' },
  tileEmoji: { fontSize: 30, marginBottom: 12 },
  tileTitle: { color: C.onLime, fontFamily: F.display, fontSize: 18, lineHeight: 22 },
  tileSub: { color: C.onLime, fontSize: 13, fontWeight: '700', marginTop: 6 },
  idea: { backgroundColor: '#16161D', borderWidth: 1.5, borderColor: '#2A2A36', borderRadius: 24, padding: 16 },
  ideaHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  ideaHeadText: { color: C.faint, fontSize: 14, fontWeight: '700' },
  strike: { textDecorationLine: 'line-through' },
  ideaRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#24242E' },
  dot2: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  ideaName: { flex: 1, color: C.text, fontSize: 16, fontWeight: '700' },
  ideaAmt: { color: C.lime, fontFamily: F.display, fontSize: 17 },
  ideaFoot: { marginTop: 8, backgroundColor: '#2A1530', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10 },
  ideaFootText: { color: C.pink, fontSize: 13, fontWeight: '700' },
  money: { backgroundColor: '#16161D', borderWidth: 1.5, borderColor: '#2A2A36', borderRadius: 24, padding: 16, marginBottom: 10 },
  moneyLabel: { color: C.sub, fontSize: 14, fontWeight: '700' },
  moneyBig: { color: C.lime, fontFamily: F.display, fontSize: 34, marginTop: 4 },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#2A2A36', marginTop: 12, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5, backgroundColor: C.lime },
  moneySub: { color: C.sub, fontSize: 13, marginTop: 8 },
  bottom: { paddingHorizontal: 24, paddingBottom: 34, paddingTop: 8 },
  button: { backgroundColor: C.lime, borderRadius: 999, paddingVertical: 18, alignItems: 'center' },
  buttonText: { color: C.onLime, fontFamily: F.display, fontSize: 18 },
});
