import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import GlowBg from '../components/GlowBg';
import TabHeader from '../components/TabHeader';
import KeyboardDone, { DONE_ID } from './KeyboardDone';
import { EMOJI, directionsUrl, findPlaces, getMyLocation, openStatus, placeDetails, showKm } from '../services/places';
import { eventsNear } from '../services/events';
import { getProfile } from '../services/profile';
import { C } from '../services/theme';

// 🧭 Discover tab = page 9 of the final designs (17 Dec):
// search, small chips, big colour event cards with a black "Book" button, then "Nearby" places as round rows.
const AGE_KEY = 'vibeout.ageOk';
const CHIPS = [
  ['all', 'All', 'cafes'],
  ['parties', 'Parties', null],
  ['cafes', 'Cafes', 'cafes'],
  ['clubs', 'Clubs', 'pubs'],
  ['music', 'Live music', 'restobars'],
];
const ADULT = ['pubs', 'restobars'];
const CARD = [C.pink, C.violet, C.cyan, C.lime];
const ICON = { cafe: C.cyan, bar: C.lime, pub: C.lime, nightclub: C.violet, restaurant: C.pink };
const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const when = (e) => {
  const d = new Date(e.start_at);
  if (isNaN(d)) return '';
  const day = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  const t = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(':00', '').toUpperCase();
  return `${day} · ${t}`;
};

export default function DiscoverScreen({ onPlanHere, onPlanEvent, onProfile }) {
  const [chip, setChip] = useState('all');
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState(null);
  const [events, setEvents] = useState([]);
  const [places, setPlaces] = useState([]);
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const [ageOk, setAgeOk] = useState(false);
  const [myName, setMyName] = useState('');
  const timer = useRef(null);

  const cat = (CHIPS.find((c) => c[0] === chip) || [])[2];
  const blocked = cat && ADULT.includes(cat) && !ageOk;

  const loadEvents = () => eventsNear().then((l) => setEvents(l || [])).catch(() => {});
  useEffect(() => {
    getMyLocation({ ask: false }).then(setLoc);
    loadEvents();
    AsyncStorage.getItem(AGE_KEY).then((v) => setAgeOk(v === 'yes')).catch(() => {});
    getProfile().then((p) => setMyName((p && p.name) || '')).catch(() => {});
  }, []);

  useEffect(() => {
    if (!loc || !cat || blocked) {
      setPlaces([]);
      return;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const list = (await findPlaces(loc.coords, q.trim().length >= 2 ? q.trim() : '', cat)).slice(0, 12);
        setPlaces(list);
        placeDetails(list.map((p) => p.id)).then((d) => setDetails((x) => ({ ...x, ...d }))).catch(() => {});
      } catch (e) {
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer.current);
  }, [loc, cat, q, blocked]);

  const text = q.trim().toLowerCase();
  const shownEvents = chip === 'all' || chip === 'parties' || chip === 'music'
    ? events.filter((e) => (chip !== 'music' || /music|live|gig|concert|dj/i.test(`${e.category} ${e.title}`)) && (!text || `${e.title} ${e.venue_name}`.toLowerCase().includes(text)))
    : [];

  const book = (e) => {
    if (e.booking_url) Linking.openURL(e.booking_url).catch(() => {});
    else if (onPlanEvent) onPlanEvent(e);
  };
  const openPlace = (p) =>
    Alert.alert(p.name, p.area || '', [
      onPlanHere ? { text: 'Plan a night here', onPress: () => onPlanHere(p.area ? `${p.name}, ${p.area}` : p.name) } : null,
      { text: 'Directions', onPress: () => Linking.openURL(directionsUrl(p)).catch(() => {}) },
      { text: 'Close', style: 'cancel' },
    ].filter(Boolean));

  return (
    <View style={styles.page}>
      <GlowBg />
      <ScrollView
        contentContainerStyle={styles.pad}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={loadEvents} tintColor={C.lime} />}
      >
        <TabHeader title="Discover" sub="Big events and places near you" initial={myName} onAvatar={onProfile} />

        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={styles.search}
          value={q}
          onChangeText={setQ}
          placeholder="🔍 Search events, cafes, clubs"
          placeholderTextColor={C.sub}
          keyboardAppearance="dark"
          returnKeyType="search"
        />

        <View style={styles.chips}>
          {CHIPS.map(([k, label]) => (
            <TouchableOpacity key={k} style={[styles.chip, chip === k && styles.chipOn]} onPress={() => setChip(k)} activeOpacity={0.85}>
              <Text style={[styles.chipText, chip === k && { color: C.onLime }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {shownEvents.map((e, i) => (
          <TouchableOpacity key={e.id} style={[styles.event, { backgroundColor: CARD[i % CARD.length] }]} onPress={() => book(e)} activeOpacity={0.9}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.eventTitle} numberOfLines={1}>{e.title}</Text>
              <Text style={styles.eventMeta} numberOfLines={1}>{[when(e), e.venue_name].filter(Boolean).join(' · ')}</Text>
              {e.price_from ? <Text style={styles.eventPrice}>From {inr(e.price_from)} per person</Text> : <Text style={styles.eventPrice}>Free entry</Text>}
            </View>
            <View style={styles.book}>
              <Text style={[styles.bookText, { color: CARD[i % CARD.length] }]}>Book</Text>
            </View>
          </TouchableOpacity>
        ))}

        {cat ? <Text style={styles.section}>Nearby</Text> : null}
        {blocked ? (
          <TouchableOpacity
            style={styles.place}
            onPress={() => { AsyncStorage.setItem(AGE_KEY, 'yes').catch(() => {}); setAgeOk(true); }}
            activeOpacity={0.85}
          >
            <View style={[styles.icon, { backgroundColor: C.pink }]}><Text style={styles.iconText}>🔞</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.placeName}>For 18+ only</Text>
              <Text style={styles.placeSub}>Tap to confirm you're of legal drinking age</Text>
            </View>
          </TouchableOpacity>
        ) : null}
        {loading && !places.length ? <ActivityIndicator color={C.lime} style={{ marginTop: 10 }} /> : null}
        {places.map((p) => {
          const st = openStatus((details[p.id] || {}).hours);
          const kind = (p.kind || '').replace(/_/g, ' ');
          return (
            <TouchableOpacity key={p.id} style={styles.place} onPress={() => openPlace(p)} activeOpacity={0.85}>
              <View style={[styles.icon, { backgroundColor: ICON[p.kind] || C.lime }]}>
                <Text style={styles.iconText}>{p.emoji || EMOJI[p.kind] || '📍'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.placeName} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.placeSub} numberOfLines={1}>{[kind ? kind[0].toUpperCase() + kind.slice(1) : null, st ? st.label.toLowerCase() : p.area].filter(Boolean).join(' · ')}</Text>
              </View>
              {typeof p.km === 'number' ? <Text style={styles.km}>{showKm(p.km)}</Text> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <KeyboardDone />
    </View>
  );
}

const styles = StyleSheet.create({
  // sizes measured from the final design (page 9) at 390 x 844
  page: { flex: 1, backgroundColor: C.bg },
  pad: { paddingTop: 60, paddingHorizontal: 22, paddingBottom: 40 },
  search: { height: 52, borderRadius: 26, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 18, color: C.text, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10, marginBottom: 10 },
  chip: { height: 22, borderRadius: 11, paddingHorizontal: 10, backgroundColor: '#2A1946', justifyContent: 'center' },
  chipOn: { backgroundColor: C.lime },
  chipText: { color: C.text, fontSize: 10.5, fontWeight: '700' },
  event: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12 },
  eventTitle: { color: C.onLime, fontSize: 19, fontWeight: '800' },
  eventMeta: { color: C.onLime, fontSize: 11, fontWeight: '600', marginTop: 3 },
  eventPrice: { color: C.onLime, fontSize: 11, fontWeight: '700', marginTop: 6 },
  book: { width: 68, height: 44, borderRadius: 22, backgroundColor: '#0E0321', alignItems: 'center', justifyContent: 'center' },
  bookText: { fontSize: 13, fontWeight: '800' },
  section: { color: C.text, fontSize: 13, fontWeight: '700', marginTop: 4, marginBottom: 10 },
  place: { flexDirection: 'row', alignItems: 'center', height: 53, borderRadius: 27, backgroundColor: 'rgba(31,15,54,0.92)', borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, marginBottom: 12 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  iconText: { fontSize: 16 },
  placeName: { color: C.text, fontSize: 13, fontWeight: '700' },
  placeSub: { color: C.sub, fontSize: 11, marginTop: 1 },
  km: { color: C.lime, fontSize: 11, fontWeight: '700', marginLeft: 8 },
});
