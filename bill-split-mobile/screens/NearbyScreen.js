import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Linking, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import BookTable from './BookTable';
import MenuSheet from './MenuSheet';
import KeyboardDone, { DONE_ID } from './KeyboardDone';
import {
  EMOJI, NEARBY, directionsUrl, findPlaces, getMyLocation, listSaved, openPhoneSettings, openStatus, placeDetails,
  savePlace, showKm, unsavePlace,
} from '../services/places';
import { C, F } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';

const AGE_KEY = 'vibeout.ageOk';

// 📍 Nearby: restobars, pubs, cafés, restaurants, supermarkets (no alcohol/tobacco shops: Play Store policy)
export default function NearbyScreen({ onBack, initialCategory = 'restobars', title, bookFor, onBooked, discover = false, onPlanHere, pickLabel = null }) {
  const [category, setCategory] = useState(initialCategory);
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState(null);
  const [places, setPlaces] = useState([]);
  const [details, setDetails] = useState({});
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState(null); // null | 'open' | 'late'
  const [ageOk, setAgeOk] = useState(false);
  const timer = useRef(null);
  const [booking, setBooking] = useState(null); // place we're booking a table at
  const [menuFor, setMenuFor] = useState(null); // place whose menu is open
  const going = bookFor ? (bookFor.party_members || []).filter((m) => m.rsvp !== 'out').length : 2;

  useEffect(() => {
    getMyLocation().then(setLoc);
    listSaved().then(setSaved).catch(() => {});
    AsyncStorage.getItem(AGE_KEY).then((v) => setAgeOk(v === 'yes')).catch(() => {});
  }, []);

  const cat = NEARBY.find((c) => c.key === category);
  const blocked = cat && cat.adult && !ageOk;

  // Load places for the chosen chip (0.4s after typing stops)
  useEffect(() => {
    if (!loc || category === 'saved' || blocked) return;
    clearTimeout(timer.current);
    const text = q.trim();
    timer.current = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const list = await findPlaces(loc.coords, text.length >= 2 ? text : '', category);
        setPlaces(list);
        // Phone + hours, 40 at a time
        const ids = list.map((p) => p.id);
        const parts = await Promise.all([placeDetails(ids.slice(0, 40)), ids.length > 40 ? placeDetails(ids.slice(40, 80)) : {}]);
        setDetails((d) => ({ ...d, ...parts[0], ...parts[1] }));
      } catch (e) {
        setPlaces([]);
        setError("Couldn't load places right now. Pull down or try again in a moment.");
      } finally {
        setLoading(false);
      }
    }, text.length >= 2 ? 400 : 0);
    return () => clearTimeout(timer.current);
  }, [loc, category, q, blocked]);

  const choose = (key) => {
    const c = NEARBY.find((x) => x.key === key);
    if (c && c.adult && !ageOk) {
      return Alert.alert(
        'Age check 🔞',
        "Are you of legal drinking age where you live? (In Kerala it's 23+)",
        [
          { text: 'No', style: 'cancel' },
          {
            text: "Yes, I'm of age",
            onPress: () => {
              setAgeOk(true);
              AsyncStorage.setItem(AGE_KEY, 'yes').catch(() => {});
              setCategory(key);
            },
          },
        ]
      );
    }
    setCategory(key);
  };

  const toggleSave = async (p) => {
    const isSaved = saved.some((s) => s.id === p.id);
    try {
      if (isSaved) {
        await unsavePlace(p.id);
        setSaved((list) => list.filter((s) => s.id !== p.id));
      } else {
        await savePlace(p, category);
        setSaved((list) => [{ ...p, place_id: p.id }, ...list]);
      }
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
    }
  };

  const fixLocation = async () => {
    if (loc && (loc.status === 'blocked' || loc.status === 'off')) return openPhoneSettings();
    setLoc(await getMyLocation({ ask: true }));
  };

  // What to show
  let shown = category === 'saved' ? saved : places;
  if (category === 'saved' && loc) {
    shown = shown.map((p) => ({ ...p, km: p.km != null ? p.km : distance(loc.coords, p) }));
  }
  if (filter) {
    shown = shown.filter((p) => {
      const st = openStatus((details[p.id] || {}).hours);
      return st && (filter === 'open' ? st.open : st.open && st.late);
    });
  }

  // 🎨 poster colour per kind of place (Gautham's "Trending" cards, without photos)
  const POSTER = {
    restaurant: C.pink, fast_food: C.orange, food_court: C.orange, bar: C.amber, pub: C.amber, nightclub: C.accent,
    cafe: C.amber, hotel: C.violet, cinema: C.pink, resort: C.cyan, guest_house: C.cyan, attraction: C.green,
    viewpoint: C.green, beach: C.cyan, waterfall: C.cyan, park: C.green, museum: C.violet, fort: C.faint,
  };
  // Final UX: solid neon poster blocks with dark text, colour rotates down the list
  const NEON = [C.lime, C.violet, C.pink, C.cyan, '#FFD84D'];
  const renderPlace = ({ item: p, index }) => {
    const d = details[p.id] || {};
    const st = openStatus(d.hours);
    const isSaved = saved.some((s) => s.id === p.id);
    const canBook = ['restobars', 'pubs', 'cafes', 'food', 'saved'].includes(category);
    return (
      <View style={styles.card}>
        <View style={[styles.poster, { backgroundColor: NEON[index % NEON.length] }]}>
          <Text style={styles.posterEmoji}>{p.emoji || EMOJI[p.kind] || '📍'}</Text>
          <View style={styles.posterTags}>
            {p.km != null ? (
              <View style={styles.tag}>
                <Text style={styles.tagText}>📍 {showKm(p.km)}</Text>
              </View>
            ) : null}
            {st ? (
              <View style={[styles.tag, { backgroundColor: st.soon ? C.amber : st.open ? C.bg : C.red }]}>
                <Text style={[styles.tagText, { color: st.open && !st.soon ? C.lime : C.onLime }]}>{st.soon ? 'Closing soon' : st.open ? 'Open now' : 'Closed'}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.posterName} numberOfLines={2}>{p.name}</Text>
          {p.area ? <Text style={styles.posterArea} numberOfLines={1}>{p.area}</Text> : null}
        </View>
        {st ? (
          <Text style={[styles.status, st.soon ? styles.soon : st.open ? styles.open : styles.closed]}>
            {st.soon ? '🟠' : st.open ? '🟢' : '🔴'} {st.label}
          </Text>
        ) : null}
        {onPlanHere || canBook ? (
          <View style={styles.bigBtns}>
            {onPlanHere ? (
              <TouchableOpacity style={styles.planBtn} onPress={() => onPlanHere(p.area ? `${p.name}, ${p.area}` : p.name)} activeOpacity={0.85}>
                <Text style={styles.planText}>{pickLabel || '＋ ADD TO PLAN'}</Text>
              </TouchableOpacity>
            ) : null}
            {canBook && !pickLabel ? (
              <TouchableOpacity style={styles.reserveBtn} onPress={() => setBooking({ ...p, phone: d.phone || null })} activeOpacity={0.85}>
                <Text style={styles.reserveText}>🍽️ RESERVE TABLE</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.btn} onPress={() => Linking.openURL(directionsUrl(p))}>
            <Text style={styles.btnText}>🧭 Directions</Text>
          </TouchableOpacity>
          {d.phone ? (
            <TouchableOpacity style={styles.btn} onPress={() => Linking.openURL(`tel:${d.phone.split(';')[0].replace(/[^\d+]/g, '')}`)}>
              <Text style={styles.btnText}>📞 Call</Text>
            </TouchableOpacity>
          ) : null}
          {['restobars', 'pubs', 'cafes', 'food', 'saved'].includes(category) ? (
            <TouchableOpacity style={styles.btn} onPress={() => setMenuFor(p.name)}>
              <Text style={styles.btnText}>📋 Menu</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={[styles.btn, isSaved && styles.btnOn]} onPress={() => toggleSave(p)}>
            <Text style={[styles.btnText, isSaved && styles.btnTextOn]}>{isSaved ? '⭐ Saved' : '☆ Save'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <GlowBg />
      {onBack ? (
        <TouchableOpacity onPress={onBack}>
          <BackDot />
        </TouchableOpacity>
      ) : null}
      {discover ? (
        <>
          <Text style={styles.kicker}>● LIVE NEAR YOU</Text>
          <Text style={styles.bigTitle}>Discover</Text>
          <Text style={styles.lead}>Tap a poster to plan it, or reserve a table for the crew.</Text>
        </>
      ) : (
        <Text style={styles.title}>{title || '📍 Nearby'}</Text>
      )}

      <FlatList
        data={blocked ? [] : shown}
        keyExtractor={(p) => p.id}
        renderItem={renderPlace}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={[...NEARBY, { key: 'saved', label: `⭐ Saved${saved.length ? ` (${saved.length})` : ''}` }]}
              keyExtractor={(c) => c.key}
              style={styles.chips}
              renderItem={({ item: c }) => (
                <TouchableOpacity style={[styles.chip, category === c.key && styles.chipOn]} onPress={() => choose(c.key)}>
                  <Text style={[styles.chipText, category === c.key && styles.chipTextOn]}>{c.label}</Text>
                </TouchableOpacity>
              )}
            />
            {category !== 'saved' && (
              <TextInput
                inputAccessoryViewID={DONE_ID}
                style={styles.search}
                value={q}
                onChangeText={setQ}
                placeholder={`🔍 Search ${cat ? cat.label.replace(/^\S+\s/, '').toLowerCase() : 'places'}`}
                placeholderTextColor={C.faint}
                keyboardAppearance="dark"
                returnKeyType="search"
              />
            )}
            <View style={styles.filters}>
              {[['open', '🟢 Open now'], ['late', '🌙 Open late']].map(([k, label]) => (
                <TouchableOpacity key={k} style={[styles.filter, filter === k && styles.chipOn]} onPress={() => setFilter(filter === k ? null : k)}>
                  <Text style={[styles.chipText, filter === k && styles.chipTextOn]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {filter ? <Text style={styles.note}>Only places that list their hours on the map show here.</Text> : null}
            {category === 'beverages' && !blocked ? (
              <Text style={styles.note}>🗓️ Beverage shops close on dry days and have fixed hours. Check before you go.</Text>
            ) : null}
            {loc && loc.status !== 'granted' ? (
              <TouchableOpacity style={styles.locBox} onPress={fixLocation}>
                <Text style={styles.locTitle}>📍 Turn on location for places near you</Text>
                <Text style={styles.locSub}>Showing Palakkad for now. Tap to fix.</Text>
              </TouchableOpacity>
            ) : null}
            {(loading || !loc) && category !== 'saved' ? <ActivityIndicator color={C.accentSoft} style={styles.loading} /> : null}
            {!!error && <Text style={styles.note}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={
          blocked ? (
            <Text style={styles.empty}>🔞 This list is only for people of legal drinking age.</Text>
          ) : loading || !loc ? null : (
            <Text style={styles.empty}>
              {category === 'saved'
                ? 'No saved places yet. Tap ☆ Save on any place.'
                : filter
                ? 'No places with hours found. Try without the filter.'
                : 'Nothing found nearby. Try searching by name.'}
            </Text>
          )
        }
        contentContainerStyle={styles.listPad}
      />
      <KeyboardDone />
      <MenuSheet place={menuFor} onClose={() => setMenuFor(null)} />
      <BookTable
        visible={!!booking}
        onClose={() => setBooking(null)}
        place={booking}
        party={bookFor}
        guestsDefault={going}
        onBooked={(b) => onBooked && onBooked(b)}
      />
    </KeyboardAvoidingView>
  );
}

function distance(a, b) {
  const R = 6371;
  const r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 60, paddingHorizontal: 22 },
  back: { color: C.lime, fontSize: 16, marginBottom: 10 },
  title: { fontFamily: F.display, fontSize: 22, color: C.text, marginBottom: 12 },
  kicker: { fontFamily: F.pixel, color: C.lime, fontSize: 11, letterSpacing: 1.5 },
  bigTitle: { fontFamily: F.display, fontSize: 40, color: C.text, marginTop: 4 },
  lead: { color: C.sub, fontSize: 15, marginTop: 2, marginBottom: 14 },
  bigBtns: { flexDirection: 'row', marginTop: 10 },
  planBtn: { flex: 1, borderWidth: 1.5, borderColor: C.text, borderRadius: 14, paddingVertical: 11, alignItems: 'center', marginRight: 8 },
  planText: { color: C.text, fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
  reserveBtn: { flex: 1, backgroundColor: C.lime, borderRadius: 14, paddingVertical: 11, alignItems: 'center', borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  reserveText: { color: C.onLime, fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
  chips: { marginBottom: 10 },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 7, paddingHorizontal: 12, marginRight: 8 },
  chipOn: { backgroundColor: C.lime, borderColor: C.lime },
  chipText: { color: C.sub, fontSize: 15, fontWeight: '700' },
  chipTextOn: { color: C.onLime },
  search: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 12, fontSize: 16, color: C.text, marginBottom: 10 },
  filters: { flexDirection: 'row', marginBottom: 6 },
  filter: { borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 5, paddingHorizontal: 11, marginRight: 8 },
  note: { color: C.faint, fontSize: 13, marginBottom: 8 },
  locBox: { backgroundColor: C.amberBg, borderRadius: 10, padding: 10, marginBottom: 8 },
  locTitle: { color: C.amber, fontSize: 15, fontWeight: '800' },
  locSub: { color: C.sub, fontSize: 13, marginTop: 2 },
  loading: { marginVertical: 16 },
  listPad: { paddingBottom: 40 },
  card: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 10, marginBottom: 12 },
  poster: { borderRadius: 18, padding: 16, minHeight: 150, justifyContent: 'flex-end', overflow: 'hidden', borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  posterEmoji: { position: 'absolute', right: 12, top: 10, fontSize: 70 },
  posterTags: { position: 'absolute', left: 12, top: 12, flexDirection: 'row' },
  tag: { backgroundColor: C.onLime, borderRadius: 10, paddingVertical: 3, paddingHorizontal: 8, marginRight: 6 },
  tagText: { color: C.text, fontSize: 11, fontWeight: '800' },
  posterName: { fontFamily: F.display, color: C.onLime, fontSize: 22, lineHeight: 26, marginTop: 40, marginRight: 70 },
  posterArea: { color: C.onLime, opacity: 0.75, fontSize: 13, fontWeight: '700', marginTop: 3 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { color: C.text, fontSize: 16, fontWeight: '800', flex: 1, marginRight: 8 },
  km: { color: C.accentSoft, fontSize: 13, fontWeight: '800' },
  area: { color: C.faint, fontSize: 13, marginTop: 3 },
  status: { fontSize: 13, fontWeight: '700', marginTop: 6 },
  open: { color: C.green },
  soon: { color: C.amber },
  closed: { color: C.pink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  btn: { borderWidth: 1, borderColor: C.border, backgroundColor: C.cardHi, borderRadius: 12, paddingVertical: 7, paddingHorizontal: 11, marginRight: 6, marginBottom: 4 },
  bookBtn: { backgroundColor: C.lime, borderColor: C.lime, borderRadius: 26 },
  bookText: { color: '#fff' },
  btnOn: { backgroundColor: C.amberBg, borderColor: C.amber },
  btnText: { color: C.text, fontSize: 13, fontWeight: '700' },
  btnTextOn: { color: C.amber },
  empty: { color: C.faint, fontSize: 15, textAlign: 'center', marginTop: 30 },
});
