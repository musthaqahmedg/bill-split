import { useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import GlowBg from '../components/GlowBg';
import { listParties } from '../services/parties';
import { listBills } from '../services/bills';
import { listExpenses } from '../services/expenses';
import { getBudgets } from '../services/budget';
import { getProfile } from '../services/profile';
import { getNights, stats as nightStats } from '../services/safety';
import { billBalance } from '../services/settle';
import { todaySummary } from '../services/money';
import { C } from '../services/theme';

// 👤 Me tab = page 12 of the final designs (17 Dec): you + night streak, 3 numbers, and 5 rows to everything personal.
const EIGHT = require('../assets/images/eight.png');
const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const ROWS = [
  ['money', '💸', 'My money and budget'],
  ['memories', '📸', 'Memories'],
  ['bills', '🧾', 'Past bills'],
  ['notifications', '🔔', 'Notifications'],
  ['privacy', '🔒', 'Privacy and security'],
];

export default function MeScreen({ onGo }) {
  const [name, setName] = useState('');
  const [streak, setStreak] = useState(0);
  const [plans, setPlans] = useState(0);
  const [left, setLeft] = useState(null);
  const [due, setDue] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    getProfile().then((p) => setName((p && p.name) || '')).catch(() => {});
    getNights().then((n) => setStreak(nightStats(n).current || 0)).catch(() => {});
    listParties().then((l) => setPlans((l || []).length)).catch(() => {});
    try {
      const [bills, exp, b] = await Promise.all([listBills().catch(() => []), listExpenses().catch(() => []), getBudgets().catch(() => ({}))]);
      const active = (bills || []).filter((x) => x.status !== 'archived');
      setDue(active.filter((x) => { const r = billBalance(x); return r.owe > 0 || r.open; }).length);
      const t = todaySummary(bills || [], exp || [], b.month || 0, new Date(), b.tonight || 0);
      setLeft(b.month || b.tonight ? t.left : null);
    } catch (e) {}
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <View style={styles.page}>
      <GlowBg />
      <ScrollView
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.lime} />}
      >
        <View style={styles.head}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(name || '🙂').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{name || 'You'}</Text>
            <Text style={styles.streak}>🔥 {streak} night streak</Text>
          </View>
          <Image source={EIGHT} style={styles.eight} />
        </View>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={[styles.statBig, { color: C.violet }]}>{plans}</Text>
            <Text style={styles.statLabel}>Plans</Text>
          </View>
          <TouchableOpacity style={styles.stat} onPress={() => onGo('money')} activeOpacity={0.85}>
            <Text style={[styles.statBig, { color: C.lime }]} numberOfLines={1} adjustsFontSizeToFit>{left === null ? 'Set' : inr(left)}</Text>
            <Text style={styles.statLabel}>Left tonight</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.stat} onPress={() => onGo('bills')} activeOpacity={0.85}>
            <Text style={[styles.statBig, { color: C.pink }]}>{due}</Text>
            <Text style={styles.statLabel}>Bills due</Text>
          </TouchableOpacity>
        </View>

        {ROWS.map(([k, e, label]) => (
          <TouchableOpacity key={k} style={styles.row} onPress={() => onGo(k)} activeOpacity={0.85}>
            <Text style={styles.rowEmoji}>{e}</Text>
            <Text style={styles.rowText}>{label}</Text>
            <Text style={styles.chev}>›</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // sizes measured from the final design (page 12) at 390 x 844
  page: { flex: 1, backgroundColor: C.bg },
  pad: { paddingTop: 56, paddingHorizontal: 22, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: C.onLime, fontSize: 24, fontWeight: '800' },
  name: { color: C.text, fontSize: 20, fontWeight: '800' },
  streak: { color: C.lime, fontSize: 12.5, marginTop: 4 },
  eight: { width: 38, height: 38 },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: { flex: 1, height: 72, borderRadius: 16, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, justifyContent: 'center' },
  statBig: { fontSize: 24, fontWeight: '800' },
  statLabel: { color: C.sub, fontSize: 11, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: 27, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, marginBottom: 12 },
  rowEmoji: { fontSize: 18, width: 32 },
  rowText: { flex: 1, color: C.text, fontSize: 13.5, fontWeight: '700' },
  chev: { color: C.sub, fontSize: 18 },
});
