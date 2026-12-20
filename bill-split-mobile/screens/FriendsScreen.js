import * as Contacts from 'expo-contacts/legacy';
import { contactHash } from '../services/hash';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import FriendButton from './FriendButton';
import BirthdayPicker from './BirthdayPicker';
import FriendCard from './FriendCard';
import { bdayText, friendsBirthdays, myBirthday, planTheTreat, whenText } from '../services/birthday';
import Pulse from './Pulse';
import { activeLabel } from '../services/active';
import { findUser, friendsAtParties, myFriends, removeFriend, respond } from '../services/friends';
import { avatarUrl } from '../services/profile';
import { supabase } from '../services/supabaseClient';
import { C, F, BRAND } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';

const INVITE = `Join me on ${BRAND.name} 🎉 Plan parties, split bills, no fights → ${BRAND.site}`;

// 👫 Your circle: who's vibing now, all friends, requests, and ＋ Add friends
export default function FriendsScreen({ onBack, startAdding = false, onOpenPlan }) {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('now');
  const [adding, setAdding] = useState(false);
  const [card, setCard] = useState(null); // friend whose profile is open
  const [atParty, setAtParty] = useState({});
  const [bdays, setBdays] = useState([]);
  const [mine, setMine] = useState(undefined); // my birthday (undefined = loading, null = not set)
  const [picking, setPicking] = useState(false);
  const [treating, setTreating] = useState(null);

  const load = useCallback(() => {
    friendsAtParties().then(setAtParty).catch(() => {});
    friendsBirthdays().then(setBdays).catch(() => {});
    myBirthday().then(setMine).catch(() => setMine(null));
    return myFriends().then((l) => setList(l || [])).catch(() => setList([]));
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const all = list || [];
  const friends = all.filter((f) => f.status === 'accepted').map((f) => ({ ...f, st: activeLabel(f.last_seen), party: atParty[f.user_id] && atParty[f.user_id].label }));
  const vibing = friends.filter((f) => f.st && f.st.now);
  const recent = friends.filter((f) => f.st && !f.st.now);
  const incoming = all.filter((f) => f.status === 'pending' && f.incoming);
  const sent = all.filter((f) => f.status === 'pending' && !f.incoming);

  // Opened with "＋"? Add friends straight away (or birthday first)
  useEffect(() => {
    if (startAdding && mine !== undefined) {
      if (mine === null) setPicking(true);
      else setAdding(true);
    }
  }, [mine === undefined]);

  useEffect(() => {
    if (list && incoming.length && tab === 'now' && !vibing.length) setTab('requests');
  }, [list]);

  const act = async (fn) => {
    try {
      await fn();
      load();
    } catch (e) {
      Alert.alert('Something went wrong', e.message);
    }
  };

  const TABS = [
    ['now', `🟢 Vibing${vibing.length ? ` ${vibing.length}` : ''}`],
    ['all', `👫 Circle${friends.length ? ` ${friends.length}` : ''}`],
    ['requests', `📨 Requests${incoming.length ? ` ${incoming.length}` : ''}`],
  ];

  return (
    <View style={styles.container}>
      <GlowBg />
      {onBack ? (
        <TouchableOpacity onPress={onBack}>
          <BackDot />
        </TouchableOpacity>
      ) : null}
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>Your people 💜</Text>
          <Text style={styles.title}>Your circle</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => (mine === null ? setPicking(true) : setAdding(true))}>
          <Text style={styles.addText}>＋ Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {TABS.map(([k, label]) => (
          <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabOn]} onPress={() => setTab(k)}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={list === null} onRefresh={load} tintColor={C.accentSoft} />} contentContainerStyle={styles.pad}>
        {mine === null && (
          <TouchableOpacity style={styles.bdayGate} onPress={() => setPicking(true)}>
            <Text style={styles.bdayGateTitle}>🎂 Add your birthday to join the circle</Text>
            <Text style={styles.faint}>Needed to add or accept friends. Your circle gets reminded… treat incoming 😎</Text>
          </TouchableOpacity>
        )}

        {tab === 'now' && bdays.filter((b) => b.days_until <= 30).length > 0 && (
          <>
            <Text style={styles.section}>🎂 UPCOMING BIRTHDAYS</Text>
            {bdays.filter((b) => b.days_until <= 30).map((b) => (
              <View key={b.user_id} style={[styles.row, b.days_until === 0 && styles.bdayToday]}>
                <Pulse name={b.name} uri={avatarUrl(b.avatar_path)} size={44} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{b.name}</Text>
                  <Text style={[styles.faint, b.days_until <= 7 && styles.party]}>🎂 {bdayText(b.day, b.month)} · {whenText(b.days_until)}</Text>
                </View>
                {onOpenPlan ? (
                  <TouchableOpacity
                    style={styles.treatBtn}
                    disabled={treating === b.user_id}
                    onPress={async () => {
                      setTreating(b.user_id);
                      try {
                        const p = await planTheTreat(b);
                        onOpenPlan(p.id);
                      } catch (e) {
                        Alert.alert("Couldn't create the plan", e.message);
                      } finally {
                        setTreating(null);
                      }
                    }}
                  >
                    <Text style={styles.treatText}>{treating === b.user_id ? '…' : '🎉 Plan the treat'}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </>
        )}

        {tab === 'now' && (
          <>
            {vibing.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>🌙</Text>
                <Text style={styles.emptyTitle}>Nobody’s vibing right now</Text>
                <Text style={styles.faint}>{friends.length ? `Your friends show up here when they open ${BRAND.name}.` : 'Add friends to see when they’re around.'}</Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {vibing.map((f) => (
                  <TouchableOpacity key={f.user_id} style={styles.tile} onPress={() => setCard(f.user_id)}>
                    <Pulse name={f.name} uri={avatarUrl(f.avatar_path)} on size={64} />
                    <Text style={styles.tileName} numberOfLines={1}>{f.name.split(' ')[0]}</Text>
                    <Text style={styles.tileNow} numberOfLines={2}>{f.party ? `🎉 ${f.party}` : 'Active now'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {recent.length > 0 && (
              <>
                <Text style={styles.section}>RECENTLY ACTIVE</Text>
                {recent.map((f) => (
                  <Row key={f.user_id} f={f} onPress={() => setCard(f.user_id)} />
                ))}
              </>
            )}
          </>
        )}

        {tab === 'all' && (
          <>
            {friends.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>👫</Text>
                <Text style={styles.emptyTitle}>Your circle is empty</Text>
                <TouchableOpacity style={[styles.addBtn, styles.mt]} onPress={() => setAdding(true)}>
                  <Text style={styles.addText}>＋ Add friends</Text>
                </TouchableOpacity>
              </View>
            ) : (
              friends.map((f) => (
                <Row
                  key={f.user_id}
                  f={f}
                  onPress={() => setCard(f.user_id)}
                  onLongPress={() =>
                    Alert.alert(`Remove ${f.name}?`, undefined, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => act(() => removeFriend(f.user_id)) },
                    ])
                  }
                />
              ))
            )}
            {friends.length > 0 && <Text style={styles.hint}>Tap a friend to see their profile · hold to remove.</Text>}
          </>
        )}

        {tab === 'requests' && (
          <>
            {incoming.length === 0 && sent.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyEmoji}>📨</Text>
                <Text style={styles.emptyTitle}>No requests</Text>
              </View>
            )}
            {incoming.map((f) => (
              <View key={f.user_id} style={styles.row}>
                <Pulse name={f.name} size={44} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{f.name}</Text>
                  <Text style={styles.faint}>wants to join your circle</Text>
                </View>
                <TouchableOpacity style={styles.accept} onPress={() => act(() => respond(f.user_id, true))}>
                  <Text style={styles.acceptText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => act(() => respond(f.user_id, false))} hitSlop={8}>
                  <Text style={styles.decline}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            {sent.length > 0 && <Text style={styles.section}>SENT</Text>}
            {sent.map((f) => (
              <View key={f.user_id} style={styles.row}>
                <Pulse name={f.name} size={44} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{f.name}</Text>
                  <Text style={styles.faint}>Waiting for them…</Text>
                </View>
                <TouchableOpacity onPress={() => act(() => removeFriend(f.user_id))}>
                  <Text style={styles.cancel}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <FriendCard userId={card} onClose={() => setCard(null)} />
      <BirthdayPicker
        visible={picking}
        required
        onClose={() => setPicking(false)}
        onSaved={(b) => {
          setMine(b);
          setPicking(false);
        }}
      />
      <AddSheet visible={adding} onClose={() => { setAdding(false); load(); }} />
    </View>
  );
}

function Row({ f, onPress, onLongPress }) {
  return (
    <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={onPress} onLongPress={onLongPress}>
      <Pulse name={f.name} uri={avatarUrl(f.avatar_path)} on={f.st && f.st.now} size={44} />
      <View style={styles.rowText}>
        <Text style={styles.name}>{f.name}</Text>
        <Text style={[styles.faint, f.st && f.st.now && styles.green]}>{f.st ? f.st.text : 'Not active recently'}</Text>
        {f.party ? <Text style={styles.party} numberOfLines={1}>🎉 {f.party}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

// ＋ Add friends: search by number / email, or see which contacts are on Vibe Out
function AddSheet({ visible, onClose }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [onApp, setOnApp] = useState(null); // contacts already on Vibe Out
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setQ('');
    setFound(undefined);
  }, [visible]);

  const search = async () => {
    const text = q.trim();
    if (!text.includes('@') && text.replace(/\D/g, '').length < 10) {
      return Alert.alert('Check the number', 'Type the full 10-digit phone number or an email.');
    }
    setBusy(true);
    try {
      setFound(await findUser(text));
    } catch (e) {
      Alert.alert("Couldn't search", e.message);
    } finally {
      setBusy(false);
    }
  };

  // Look through phone contacts for people already on Vibe Out
  const scanContacts = async () => {
    setScanning(true);
    try {
      const perm = await Contacts.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        setScanning(false);
        return Alert.alert('Contacts are off', 'Allow contacts in Settings to find friends, or search by number above.');
      }
      const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails] });
      const byKey = {};
      for (const c of data || []) {
        for (const p of c.phoneNumbers || []) {
          const d = String(p.number || '').replace(/\D/g, '');
          if (d.length >= 10) byKey[d.slice(-10)] = c.name;
        }
        for (const e of c.emails || []) if (e.email) byKey[e.email.trim().toLowerCase()] = c.name;
      }
      // 🔒 Contacts never leave the phone: we send scrambled codes only, and nothing is stored
      const back = {};
      for (const k of Object.keys(byKey)) back[contactHash(k)] = k;
      const hashes = Object.keys(back);
      const seen = {};
      for (let i = 0; i < hashes.length; i += 1000) {
        const { data: rows } = await supabase.rpc('app_users_hashed', { p_hashes: hashes.slice(i, i + 1000) });
        for (const r of rows || []) if (!seen[r.user_id]) seen[r.user_id] = { ...r, key: back[r.key], contactName: byKey[back[r.key]] };
      }
      setOnApp(Object.values(seen));
    } catch (e) {
      Alert.alert("Couldn't read contacts", e.message);
    } finally {
      setScanning(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.sheet} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheetTop}>
          <Text style={styles.sheetTitle}>Add friends</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.done}>Done</Text>
          </TouchableOpacity>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={styles.searchRow}>
            <TextInput
              style={styles.search}
              value={q}
              onChangeText={(t) => {
                setQ(t);
                setFound(undefined);
              }}
              placeholder="Phone number or email"
              placeholderTextColor={C.faint}
              keyboardAppearance="dark"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={search}
            />
            <TouchableOpacity style={styles.findBtn} onPress={search}>
              <Text style={styles.addText}>Find</Text>
            </TouchableOpacity>
          </View>
          {busy && <ActivityIndicator color={C.accentSoft} style={styles.mt} />}
          {found === null && (
            <View style={styles.notFound}>
              <Text style={styles.name}>Not on {BRAND.name} yet</Text>
              <Text style={styles.faint}>Send them an invite. You can add them once they join.</Text>
              <TouchableOpacity style={[styles.findBtn, styles.inviteBtn]} onPress={() => Share.share({ message: INVITE })}>
                <Text style={styles.addText}>📨 Invite</Text>
              </TouchableOpacity>
            </View>
          )}
          {found && (
            <View style={styles.row}>
              <Pulse name={found.name} size={44} />
              <Text style={[styles.name, styles.rowText]}>{found.name}</Text>
              <FriendButton key={found.user_id} user={found} />
            </View>
          )}

          <Text style={styles.section}>FROM YOUR CONTACTS</Text>
          {onApp === null ? (
            <TouchableOpacity style={styles.scanBtn} onPress={scanContacts} disabled={scanning}>
              <Text style={styles.scanTitle}>{scanning ? 'Looking…' : '📇 Find friends from contacts'}</Text>
              <Text style={styles.faint}>We check which of your contacts already use {BRAND.name}.</Text>
              <Text style={styles.safe}>🔒 Your contacts never leave your phone. We only check scrambled codes, and nothing is saved.</Text>
            </TouchableOpacity>
          ) : onApp.length === 0 ? (
            <Text style={styles.faint}>None of your contacts are on {BRAND.name} yet. Invite them 👇</Text>
          ) : (
            onApp.map((u) => (
              <View key={u.user_id} style={styles.row}>
                <Pulse name={u.contactName} size={44} />
                <Text style={[styles.name, styles.rowText]} numberOfLines={1}>{u.contactName}</Text>
                <FriendButton user={u} />
              </View>
            ))
          )}

          <TouchableOpacity style={styles.shareRow} onPress={() => Share.share({ message: INVITE })}>
            <Text style={styles.scanTitle}>📨 Invite friends to {BRAND.name}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 60, paddingHorizontal: 22 },
  headRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  back: { color: C.accentSoft, fontSize: 18, marginBottom: 10 },
  kicker: { color: C.sub, fontSize: 15, fontWeight: '500' },
  addBtn: { backgroundColor: C.lime, borderRadius: 22, height: 44, paddingHorizontal: 18, justifyContent: 'center', borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  addText: { color: C.onLime, fontSize: 15, fontWeight: '700' },
  title: { fontFamily: F.display, fontSize: 22, color: C.text, marginTop: 2 },
  tabs: { flexDirection: 'row', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  tabOn: { backgroundColor: C.cardHi },
  tabText: { color: C.sub, fontSize: 13, fontWeight: '600' },
  tabTextOn: { color: C.text },
  pad: { paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '31%', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingVertical: 18, marginBottom: 10 },
  tileName: { color: C.text, fontSize: 15, fontWeight: '600', marginTop: 10 },
  tileNow: { color: C.green, fontSize: 11, fontWeight: '600', marginTop: 2, textAlign: 'center', paddingHorizontal: 4 },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: '600', marginTop: 8 },
  section: { color: C.sub, fontSize: 13, fontWeight: '700', letterSpacing: 0.8, marginTop: 20, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  rowText: { flex: 1, marginLeft: 12 },
  name: { color: C.text, fontSize: 16, fontWeight: '600' },
  faint: { color: C.faint, fontSize: 13, marginTop: 2, textAlign: 'left' },
  green: { color: C.green, fontWeight: '600' },
  party: { color: C.pink, fontSize: 13, fontWeight: '600', marginTop: 2 },
  bdayGate: { backgroundColor: 'rgba(236,72,153,0.12)', borderWidth: 1, borderColor: 'rgba(236,72,153,0.5)', borderRadius: 16, padding: 14, marginBottom: 10 },
  bdayGateTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  bdayToday: { backgroundColor: 'rgba(236,72,153,0.1)', borderRadius: 14, paddingHorizontal: 8 },
  treatBtn: { backgroundColor: C.pink, borderRadius: 12, paddingVertical: 7, paddingHorizontal: 10, borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  treatText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  accept: { backgroundColor: C.lime, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 12, marginRight: 10, borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  acceptText: { color: C.onLime, fontSize: 13, fontWeight: '600' },
  decline: { color: C.faint, fontSize: 16 },
  cancel: { color: C.faint, fontSize: 13, fontWeight: '600' },
  hint: { color: C.faint, fontSize: 11, marginTop: 10 },
  safe: { color: C.green, fontSize: 13, marginTop: 6, lineHeight: 17 },
  mt: { marginTop: 12 },
  sheet: { flex: 1, backgroundColor: C.bg, padding: 18 },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle: { fontFamily: F.bold, color: C.text, fontSize: 22 },
  done: { color: C.accentSoft, fontSize: 16, fontWeight: '600' },
  searchRow: { flexDirection: 'row' },
  search: { flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 12, padding: 12, fontSize: 16, color: C.text },
  findBtn: { backgroundColor: C.lime, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center', marginLeft: 8, borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  notFound: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14, marginTop: 10 },
  inviteBtn: { alignSelf: 'flex-start', marginLeft: 0, marginTop: 10, paddingVertical: 8 },
  scanBtn: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14 },
  scanTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  shareRow: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14, marginTop: 16, alignItems: 'center' },
});
