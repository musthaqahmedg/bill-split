import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import GlowBg from '../components/GlowBg';
import TabHeader from '../components/TabHeader';
import { listParties } from '../services/parties';
import { listBills } from '../services/bills';
import { getProfile } from '../services/profile';
import { C } from '../services/theme';
import { countdown, planBucket, sortPlans } from '../services/when';

// 🪩 Night Mode tab = page 11 of the final designs (17 Dec):
// tonight's timeline (time · dot · stop · pill), the bill so far with your share, and a big pink "Get me home safe".
const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const DOTS = [C.cyan, C.violet, C.pink, C.lime];
const timeOf = (t) => String(t || '').trim().replace(/:00\b/, '').toUpperCase();

export default function NightTabScreen({ onStart, onOpen, onPlan, onProfile }) {
  const [plans, setPlans] = useState(null);
  const [bills, setBills] = useState([]);
  const [myName, setMyName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const load = () =>
    Promise.all([
      listParties().then(setPlans).catch(() => setPlans([])),
      listBills().then((b) => setBills(b || [])).catch(() => {}),
    ]);
  useEffect(() => {
    load();
    getProfile().then((p) => setMyName((p && p.name) || '')).catch(() => {});
  }, []);

  if (!plans) {
    return (
      <View style={[styles.page, { justifyContent: 'center' }]}>
        <ActivityIndicator color={C.lime} />
      </View>
    );
  }
  const live = sortPlans(plans.filter((p) => planBucket(p) === 'live'), 'upcoming');
  const next = sortPlans(plans.filter((p) => planBucket(p) === 'upcoming'), 'upcoming');
  const tonight = live[0] || next[0];
  const going = (p) => (p.party_members || []).filter((m) => m.rsvp !== 'out').length;
  const stops = tonight && Array.isArray(tonight.stops) && tonight.stops.length
    ? tonight.stops.filter((s) => s && s.name)
    : tonight ? [{ name: tonight.place || tonight.title, time: '' }] : [];
  const tBills = tonight ? bills.filter((b) => b.party_id === tonight.id) : [];
  const total = tBills.reduce((s, b) => s + (Number(b.total) || 0), 0);
  const mine = tBills.reduce((s, b) => s + (Number(((b.bill_participants || []).find((x) => x.name === 'Me') || {}).amount_due) || 0), 0);

  return (
    <View style={styles.page}>
      <GlowBg />
      <ScrollView
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.lime} />}
      >
        <TabHeader title="Night Mode 🪩" sub="Everything for tonight in one place" initial={myName} onAvatar={onProfile} />

        {tonight ? (
          <>
            {stops.map((s, i) => (
              <TouchableOpacity key={i} style={styles.row} onPress={() => onOpen(tonight.id)} activeOpacity={0.85}>
                <Text style={styles.time}>{timeOf(s.time) || (i ? '' : countdown(tonight))}</Text>
                <View style={[styles.dot, { backgroundColor: DOTS[i % DOTS.length] }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{s.name}</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>{s.done ? 'Done ✓' : s.booked || s.booking ? 'Table booked' : `${going(tonight)} going`}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: s.booked || s.booking ? C.cyan : C.violet }]}>
                  <Text style={styles.pillText}>{s.booked || s.booking ? 'Booked' : s.done ? 'Done' : 'Going'}</Text>
                </View>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.row} onPress={() => onStart(tonight.id)} activeOpacity={0.85}>
              <Text style={styles.time}>LATER</Text>
              <View style={[styles.dot, { backgroundColor: C.pink }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Ride home</Text>
                <Text style={styles.rowSub}>Share live location</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: C.pink }]}>
                <Text style={styles.pillText}>Set</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.bill}>
              <Text style={styles.billLabel}>Bill so far</Text>
              <View style={styles.billRow}>
                <Text style={styles.billBig}>{inr(total)}</Text>
                <Text style={styles.billMine}>Your share {inr(mine)}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${total ? Math.max(6, Math.min(100, Math.round((mine / total) * 100))) : 6}%` }]} />
              </View>
            </View>

            <TouchableOpacity style={styles.home} onPress={() => onStart(tonight.id)} activeOpacity={0.85}>
              <Text style={styles.homeText}>🏠 Get me home safe</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌙</Text>
            <Text style={styles.emptyTitle}>No night on yet</Text>
            <Text style={styles.emptySub}>Plan one and Night Mode lights up here on the day.</Text>
            <TouchableOpacity style={styles.start} onPress={onPlan} activeOpacity={0.85}>
              <Text style={styles.startText}>Plan a night →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // sizes measured from the final design (page 11) at 390 x 844
  page: { flex: 1, backgroundColor: C.bg },
  pad: { paddingTop: 60, paddingHorizontal: 22, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', height: 58, borderRadius: 18, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, marginBottom: 14 },
  time: { width: 46, color: C.sub, fontSize: 11 },
  dot: { width: 9, height: 9, borderRadius: 5, marginRight: 12 },
  rowTitle: { color: C.text, fontSize: 14, fontWeight: '700' },
  rowSub: { color: C.sub, fontSize: 11, marginTop: 1 },
  pill: { height: 22, borderRadius: 11, paddingHorizontal: 10, justifyContent: 'center' },
  pillText: { color: C.onLime, fontSize: 10.5, fontWeight: '700' },
  bill: { borderRadius: 18, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, marginBottom: 14 },
  billLabel: { color: C.sub, fontSize: 11 },
  billRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  billBig: { color: C.lime, fontSize: 28, fontWeight: '800', marginTop: 2 },
  billMine: { color: C.text, fontSize: 12, fontWeight: '700', marginTop: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: '#2A1946', overflow: 'hidden', marginTop: 10 },
  fill: { height: 6, borderRadius: 3, backgroundColor: C.lime },
  home: { height: 54, borderRadius: 27, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' },
  homeText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 10 },
  emptySub: { color: C.sub, fontSize: 14, textAlign: 'center', marginTop: 8 },
  start: { backgroundColor: C.lime, borderRadius: 26, height: 52, paddingHorizontal: 28, justifyContent: 'center', marginTop: 20 },
  startText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
});
