import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import GlowBg from '../components/GlowBg';
import TabHeader from '../components/TabHeader';
import { latestPerSpace } from '../services/chat';
import { kindOf } from '../services/partyKinds';
import { show } from '../services/names';
import { listParties, liveOf, partyLink, setRsvp } from '../services/parties';
import { getProfile } from '../services/profile';
import { C, F, STICK } from '../services/theme';
import { countdown, planBucket, sortPlans } from '../services/when';

// 👥 Squad tab (new UX): who's pulling up tonight and what they're up to, live.
// Shows tonight's room (or the next one), each friend's status, and your own quick status buttons.
const HUES = [C.pink, C.violet, C.cyan, C.lime];
const hue = (name) => HUES[((name || '?').charCodeAt(0) || 0) % HUES.length];

function statusOf(m) {
  const live = liveOf(m);
  if (live === 'home') return '🏠 home safe';
  if (live === 'here') return '📍 here!';
  if (live === 'omw') return '🚶 on my way';
  if (m.is_driver) return '🚗 sober driver tonight';
  if (m.rsvp === 'in') return '🙌 coming';
  if (m.rsvp === 'late') return '⏰ running late';
  if (m.rsvp === 'maybe') return '🤔 maybe';
  if (m.rsvp === 'out') return "😢 can't make it";
  return '⏳ hasn’t replied yet';
}

const RSVP = [
  ['in', "I'm in 🔥"],
  ['maybe', 'Maybe'],
  ['out', "Can't"],
];
// right-hand pill on each friend (design: Pulling up = lime, Late = cyan, Maybe = violet)
function pillOf(m) {
  const live = liveOf(m);
  if (live === 'omw') return { label: 'Pulling up', bg: C.lime };
  if (live === 'here') return { label: 'Here', bg: C.lime };
  if (live === 'home') return { label: 'Home safe', bg: C.cyan };
  if (m.rsvp === 'late') return { label: 'Late', bg: C.cyan };
  if (m.rsvp === 'in') return { label: 'Going', bg: C.lime };
  if (m.rsvp === 'maybe') return { label: 'Maybe', bg: C.violet };
  if (m.rsvp === 'out') return { label: "Can't", bg: C.pink };
  return { label: 'Invited', bg: '#9384B3' };
}

export default function SquadScreen({ onOpen, onOpenChat, onRooms, onMemories, onPlan, onProfile }) {
  const [myName, setMyName] = useState('');
  useEffect(() => {
    getProfile().then((p) => setMyName((p && p.name) || '')).catch(() => {});
  }, []);
  const [plans, setPlans] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [inbox, setInbox] = useState({}); // 💬 latest message per Space
  const load = () =>
    listParties()
      .then((l) => {
        setPlans(l);
        latestPerSpace((l || []).map((p) => p.id)).then(setInbox).catch(() => {});
      })
      .catch(() => setPlans([]));
  useEffect(() => {
    load();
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
  const room = live[0] || next[0];
  const members = room ? room.party_members || [] : [];
  const me = members.find((m) => m.name === 'Me');

  const pending = members.filter((m) => m.name !== 'Me' && !m.rsvp).length;
  const friends = members.filter((m) => m.name !== 'Me').length;
  const setMine = async (answer) => {
    try {
      await setRsvp(room, me.id, answer);
      load();
    } catch (e) {
      Alert.alert("Couldn't update", e.message);
    }
  };
  const invite = () => Share.share({ message: `Pull up 🤟 ${room.title}${room.place ? ` at ${room.place}` : ''}. Join here: ${partyLink(room)}` }).catch(() => {});
  const when = room ? (live[0] ? 'Tonight · live now' : countdown(room)) : '';

  // 🎨 Page 10 of the final designs
  return (
    <View style={styles.page}>
      <GlowBg />
      <ScrollView
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.lime} />}
      >
        <TabHeader title="Squad" sub={room ? `${friends} friend${friends === 1 ? '' : 's'}${pending ? ` · ${pending} invite${pending === 1 ? '' : 's'} pending` : ''}` : 'Your crew, live on the night'} initial={myName} onAvatar={onProfile} />

        {room ? (
          <>
            <TouchableOpacity style={styles.hero} onPress={() => onOpen(room.id)} activeOpacity={0.9}>
              <Text style={styles.heroTitle}>Who's pulling up?</Text>
              <Text style={styles.heroSub} numberOfLines={1}>{[room.title, when].filter(Boolean).join(' · ')}</Text>
            </TouchableOpacity>

            {me ? (
              <View style={styles.rsvpRow}>
                {RSVP.map(([k, label]) => {
                  const on = me.rsvp === k || (k === 'in' && me.rsvp === 'late');
                  return (
                    <TouchableOpacity key={k} style={[styles.rsvp, on && styles.rsvpOn]} onPress={() => setMine(k)} activeOpacity={0.85} accessibilityState={{ selected: on }}>
                      <Text style={[styles.rsvpText, on && { color: C.lime }]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
            {/* ⏰ Late pill (24 Dec): once you're in, one small link to tell the squad you're running late */}
            {me && (me.rsvp === 'in' || me.rsvp === 'late') ? (
              <TouchableOpacity style={styles.lateLink} onPress={() => setMine(me.rsvp === 'late' ? 'in' : 'late')} accessibilityRole="button">
                <Text style={[styles.lateText, me.rsvp === 'late' && { color: C.cyan }]}>
                  {me.rsvp === 'late' ? "⏰ You're running late · on time after all?" : '⏰ Running late?'}
                </Text>
              </TouchableOpacity>
            ) : null}

            {members.filter((m) => m.name !== 'Me').map((m) => {
              const pill = pillOf(m);
              return (
                <View key={m.id} style={styles.member}>
                  <View style={[styles.face, { backgroundColor: hue(m.name) }]}>
                    <Text style={styles.faceText}>{show(m.name).slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>{show(m.name)}</Text>
                    <Text style={styles.status} numberOfLines={1}>{m.note || statusOf(m)}</Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: pill.bg }]}>
                    <Text style={styles.pillText}>{pill.label}</Text>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity style={styles.member} onPress={invite} activeOpacity={0.85}>
              <View style={[styles.face, { backgroundColor: '#2A1946' }]}>
                <Text style={[styles.faceText, { color: C.sub }]}>+</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>Invite a friend</Text>
                <Text style={styles.status}>Share your plan link</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: C.pink }]}>
                <Text style={styles.pillText}>Invite</Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>👯</Text>
            <Text style={styles.emptyTitle}>No squad out yet</Text>
            <Text style={styles.emptySub}>Start a plan, add your people, and you'll see who's pulling up here.</Text>
            <TouchableOpacity style={styles.start} onPress={onPlan} activeOpacity={0.85}>
              <Text style={styles.startText}>Start a plan →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // sizes measured from the final design (page 10) at 390 x 844
  page: { flex: 1, backgroundColor: C.bg },
  pad: { paddingTop: 60, paddingHorizontal: 22, paddingBottom: 40 },
  hero: { backgroundColor: C.lime, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 16, marginBottom: 12 },
  heroTitle: { color: C.onLime, fontSize: 18, fontWeight: '800' },
  heroSub: { color: C.onLime, fontSize: 13, marginTop: 4 },
  rsvpRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  lateLink: { alignSelf: 'center', marginTop: -4, marginBottom: 12, paddingVertical: 4, paddingHorizontal: 10 },
  lateText: { color: C.sub, fontSize: 13, fontWeight: '700' },
  rsvp: { flex: 1, height: 44, borderRadius: 22, backgroundColor: '#2A1946', alignItems: 'center', justifyContent: 'center' },
  rsvpOn: { backgroundColor: '#0E0321' },
  rsvpText: { color: C.text, fontSize: 13, fontWeight: '700' },
  member: { flexDirection: 'row', alignItems: 'center', height: 62, borderRadius: 31, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, marginBottom: 12 },
  face: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  faceText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  name: { color: C.text, fontSize: 15, fontWeight: '700' },
  status: { color: C.sub, fontSize: 11, marginTop: 2 },
  pill: { borderRadius: 11, height: 22, paddingHorizontal: 10, justifyContent: 'center' },
  pillText: { color: C.onLime, fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { color: C.text, fontSize: 22, fontWeight: '800', marginTop: 10 },
  emptySub: { color: C.sub, fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  start: { backgroundColor: C.lime, borderRadius: 26, height: 52, paddingHorizontal: 28, justifyContent: 'center', marginTop: 20 },
  startText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
});
