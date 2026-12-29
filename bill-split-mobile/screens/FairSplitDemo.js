import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import GlowBg from '../components/GlowBg';
import { DEMO, demoNumbers } from '../services/fairDemo';
import { C, F, HUES, R, S, T } from '../services/theme';

// ⚖️ First open, before the welcome slides (28–29 Dec, idea from two beta testers on Reddit):
// "show one equal split, then let each person tap their actual items and reveal the difference".
// The sample bill and its numbers live in services/fairDemo.js (worked out by the real split engine).

function Row({ name, i, from, to, t, hero, on }) {
  const shown = Math.round(from + (to - from) * t);
  const up = on && to > from, down = on && to < from; // colours only after the fair split is shown
  return (
    <View style={[styles.row, hero && styles.rowHero]}>
      <View style={[styles.avatar, { backgroundColor: HUES[i % HUES.length] }]}>
        <Text style={styles.avatarText}>{name[0]}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.had}>{name === 'Asha' ? 'pizza + 1 mocktail' : 'pizza + 1 cocktail'}</Text>
      </View>
      <Text style={[styles.amount, down && { color: C.green }, up && { color: C.pink }]}>₹{shown}</Text>
    </View>
  );
}

export default function FairSplitDemo({ onDone }) {
  const { total, equal, fair, saves } = demoNumbers();
  const [fairOn, setFairOn] = useState(false);
  const [t, setT] = useState(0); // 0 = equal split, 1 = fair split (numbers count across)
  const pop = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  const showFair = () => {
    if (fairOn) return;
    setFairOn(true);
    try { Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {}); } catch (e) {}
    const start = Date.now();
    timer.current = setInterval(() => {
      const k = Math.min(1, (Date.now() - start) / 900);
      setT(1 - Math.pow(1 - k, 3)); // ease out
      if (k >= 1) {
        clearInterval(timer.current);
        Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
      }
    }, 30);
  };

  return (
    <View style={styles.page}>
      <GlowBg />
      <ScrollView contentContainerStyle={styles.wrap}>
        <TouchableOpacity onPress={onDone} style={styles.skip} hitSlop={12} accessibilityRole="button">
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        <Text style={styles.kicker}>{fairOn ? 'THE FAIR WAY' : 'THE USUAL WAY'}</Text>
        <Text style={styles.title}>{fairOn ? 'Everyone pays\nfor what they had.' : '"Let\'s just split\nit equally."'}</Text>

        <View style={styles.bill}>
          {DEMO.items.map((it) => (
            <View key={it.name} style={styles.billLine}>
              <Text style={styles.billItem}>{it.name}</Text>
              <Text style={styles.billPrice}>₹{it.price}</Text>
            </View>
          ))}
          <View style={styles.billLine}>
            <Text style={styles.billItem}>Tax (5%)</Text>
            <Text style={styles.billPrice}>₹{DEMO.bill.tax}</Text>
          </View>
          <View style={[styles.billLine, styles.billTotal]}>
            <Text style={styles.billTotalText}>Total</Text>
            <Text style={styles.billTotalText}>₹{total}</Text>
          </View>
        </View>

        {DEMO.people.map((n, i) => (
          <Row key={n} name={n} i={i} from={equal} to={fair[n]} t={t} on={fairOn} hero={fairOn && n === 'Asha'} />
        ))}

        <Animated.View style={[styles.callout, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
          <Text style={styles.calloutText}>Asha only had a mocktail.{'\n'}Splitting equally made her pay ₹{saves} for other people's drinks.</Text>
        </Animated.View>

        {fairOn ? (
          <TouchableOpacity style={styles.btn} onPress={onDone} accessibilityRole="button">
            <Text style={styles.btnText}>Try it with your bill →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.btn} onPress={showFair} accessibilityRole="button">
            <Text style={styles.btnText}>✨ Split it fairly</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  wrap: { padding: S.xl, paddingTop: 64, paddingBottom: 48 },
  skip: { position: 'absolute', top: 24, right: S.xl, padding: S.sm },
  skipText: { color: C.faint, fontSize: T.body, fontFamily: F.semi },
  kicker: { color: C.lime, fontSize: T.tiny, fontFamily: F.pixel, letterSpacing: 1.5 },
  title: { color: C.text, fontSize: T.h1, fontFamily: F.display, marginTop: S.sm, marginBottom: S.lg, lineHeight: 34 },
  bill: { backgroundColor: C.glass, borderColor: C.border, borderWidth: 1, borderRadius: R.lg, padding: S.lg, marginBottom: S.lg },
  billLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  billItem: { color: C.sub, fontSize: T.body },
  billPrice: { color: C.sub, fontSize: T.body, fontFamily: F.semi },
  billTotal: { borderTopColor: C.border, borderTopWidth: 1, marginTop: S.sm, paddingTop: S.sm },
  billTotalText: { color: C.text, fontSize: T.bodyL, fontFamily: F.bold },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: R.md, padding: S.md, marginBottom: S.sm, minHeight: 56 },
  rowHero: { borderColor: C.lime },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: S.md },
  avatarText: { color: C.onLime, fontSize: T.body, fontFamily: F.bold },
  name: { color: C.text, fontSize: T.bodyL, fontFamily: F.semi },
  had: { color: C.faint, fontSize: T.small },
  amount: { color: C.text, fontSize: T.title, fontFamily: F.display },
  callout: { backgroundColor: C.greenBg, borderColor: C.green, borderWidth: 1, borderRadius: R.md, padding: S.md, marginTop: S.sm },
  calloutText: { color: C.text, fontSize: T.body, lineHeight: 22 },
  btn: { backgroundColor: C.lime, borderRadius: R.pill, paddingVertical: S.lg, alignItems: 'center', marginTop: S.xl, minHeight: 52, justifyContent: 'center' },
  btnText: { color: C.onLime, fontSize: T.bodyL, fontFamily: F.display },
});
