import { LinearGradient } from '../components/SafeGradient';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Alert, AppState, Modal, Platform, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { C, F, G } from '../services/theme';
import QuickAdd from './QuickAdd';
import { addExpense } from '../services/expenses';
import { EXPENSE_CATS } from '../services/money';
import { checkBudgetWarning } from '../services/budgetWarn';
import { onSpend } from '../services/quickSpend';
import { listParties } from '../services/parties';
import { planBucket } from '../services/when';

// 📱 Bottom tabs (new UX, Nov): Tonight · Discover · Squad · Night · Me
// Split a bill lives on the Split Bills tile on Tonight.
const TABS = [
  { key: 'home', icon: '🌙', label: 'Tonight' },
  { key: 'discover', icon: '🧭', label: 'Discover' },
  { key: 'squad', icon: '👯', label: 'Squad', also: ['parties'] },
  { key: 'night', icon: '🪩', label: 'Night Mode' },
  { key: 'me', icon: '👤', label: 'Me', also: ['money', 'memories'] },
];

const tap = () => {
  try {
    Haptics.selectionAsync();
  } catch (e) {}
};

export default function TabBar({ current, onTab, onPlan, onBill }) {
  const [menu, setMenu] = useState(false);
  const [spend, setSpend] = useState(false); // 💸 quick add
  const [spendInit, setSpendInit] = useState({ cat: null, note: '' });
  // 🪩 a Space is live tonight → Night Mode tab glows (checked on open, when the app comes back, every 5 min)
  const [liveNight, setLiveNight] = useState(false);
  useEffect(() => {
    const check = () => listParties().then((ps) => setLiveNight((ps || []).some((p) => planBucket(p) === 'live'))).catch(() => {});
    check();
    const app = AppState.addEventListener('change', (st) => st === 'active' && check());
    const timer = setInterval(check, 5 * 60 * 1000);
    return () => {
      app.remove();
      clearInterval(timer);
    };
  }, []);
  // ⚡ from Back Tap / Shortcuts: with an amount it saves now, without one it opens Quick add
  useEffect(
    () =>
      onSpend(async (req) => {
        if (req.amount > 0) {
          try {
            await addExpense({ category: req.cat, amount: req.amount, note: req.note });
            try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (e) {}
            const c = EXPENSE_CATS[req.cat] || EXPENSE_CATS.other;
            Alert.alert('✅ Saved', `₹${Math.round(req.amount)} · ${c.emoji} ${c.label}${req.note ? ` · ${req.note}` : ''}`);
            setTimeout(checkBudgetWarning, 600);
          } catch (e) {
            Alert.alert("Couldn't save", e.message);
          }
        } else {
          setSpendInit({ cat: req.cat, note: req.note || '' });
          setSpend(true);
        }
      }),
    []
  );
  const on = (t) => t.key === current || (t.also || []).includes(current);
  const bottom = Math.max((initialWindowMetrics && initialWindowMetrics.insets.bottom) || 0, Platform.OS === 'ios' ? 20 : 10);

  return (
    <View style={[styles.bar, { paddingBottom: bottom }]}>
      {TABS.map((t) =>
        t.key === 'plus' ? (
          <View key="plus" style={styles.slot}>
            <TouchableOpacity
              style={styles.plus}
              activeOpacity={0.85}
              onPress={() => {
                tap();
                onBill();
              }}
              onLongPress={() => {
                tap();
                setMenu(true);
              }}
            >
              <Text style={styles.plusText}>📷</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            key={t.key}
            style={styles.slot}
            activeOpacity={0.7}
            onPress={() => {
              if (t.key !== current) tap();
              onTab(t.key);
            }}
          >
            <Text style={styles.icon}>{t.icon}</Text>
            {t.key === 'night' && liveNight ? <View style={styles.liveDot} testID="night-live" accessibilityLabel="A night is live" /> : null}
            <Text style={[styles.label, on(t) && styles.labelOn]}>{t.label}</Text>
          </TouchableOpacity>
        )
      )}

      {/* ➕ What do you want to start? */}
      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={styles.overlay} onPress={() => setMenu(false)}>
          <View style={[styles.sheet, { paddingBottom: bottom + 14 }]}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Start something</Text>
            <TouchableOpacity
              style={styles.option}
              activeOpacity={0.85}
              onPress={() => {
                setMenu(false);
                onPlan();
              }}
            >
              <Text style={styles.optEmoji}>🎉</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.optTitle}>Plan something</Text>
                <Text style={styles.optSub}>Parties, trips, movies, dinners and more</Text>
              </View>
              <Text style={styles.chev}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.option}
              activeOpacity={0.85}
              onPress={() => {
                setMenu(false);
                onBill();
              }}
            >
              <Text style={styles.optEmoji}>🧾</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.optTitle}>Split a bill</Text>
                <Text style={styles.optSub}>Scan the receipt, tag who had what</Text>
              </View>
              <Text style={styles.chev}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.option}
              activeOpacity={0.85}
              onPress={() => {
                setMenu(false);
                setTimeout(() => setSpend(true), 250);
              }}
            >
              <Text style={styles.optEmoji}>💸</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.optTitle}>Add a spend</Text>
                <Text style={styles.optSub}>Cab, snacks, entry… goes into your Vault</Text>
              </View>
              <Text style={styles.chev}>›</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
      <QuickAdd visible={spend} onClose={() => { setSpend(false); setSpendInit({ cat: null, note: '' }); }} initialCat={spendInit.cat} initialNote={spendInit.note} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: '#120624', borderTopWidth: 1, borderTopColor: '#4B1E8A', paddingTop: 10 }, // as in the final designs
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 22, lineHeight: 32, paddingTop: 2 }, // 24 Dec: 26 cut the tops off iPhone emojis
  iconOff: { opacity: 0.45 },
  label: { color: C.sub, fontSize: 11, fontWeight: '700', marginTop: 4 },
  liveDot: { position: 'absolute', top: 6, right: '30%', width: 9, height: 9, borderRadius: 5, backgroundColor: C.lime, shadowColor: C.lime, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  labelOn: { color: C.lime },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.lime, marginTop: 3 },
  plus: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center', marginTop: -18, borderWidth: 4, borderColor: C.bg, overflow: 'hidden' },
  plusText: { color: '#fff', fontSize: 22 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 14 },
  sheetTitle: { fontFamily: F.bold, color: C.text, fontSize: 18, marginBottom: 12 },
  option: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.cardHi, borderRadius: 16, padding: 14, marginBottom: 10 },
  optEmoji: { fontSize: 28, marginRight: 12 },
  optTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  optSub: { color: C.sub, fontSize: 13, marginTop: 2 },
  chev: { color: C.faint, fontSize: 22, marginLeft: 8 },
});
