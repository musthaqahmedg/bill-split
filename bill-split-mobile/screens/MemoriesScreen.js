import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { getParty, listParties } from '../services/parties';
import { kindOf } from '../services/partyKinds';
import { C, F } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import { nightsStats } from '../services/when';
import { show } from '../services/names';
import MorningRecap from './MorningRecap';
import StreakCard from './StreakCard';
import { listAllPhotos } from '../services/photos';
import { eventWhen, myGoingEvents } from '../services/events';

// 📸 Memories (v12): every night you've had, as a highlight reel. Tap one to replay its story.
export default function MemoriesScreen({ onOpenPlan, onBack }) {
  const [plans, setPlans] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [recap, setRecap] = useState(null);
  const [tab, setTab] = useState('all'); // all · photos · events
  const [photos, setPhotos] = useState(null);
  const [going, setGoing] = useState(null);
  useEffect(() => {
    if (tab === 'photos' && photos === null) listAllPhotos().then(setPhotos).catch(() => setPhotos([]));
    if (tab === 'events' && going === null) myGoingEvents().then(setGoing).catch(() => setGoing([]));
  }, [tab]);

  const load = useCallback(async () => {
    try {
      setPlans(await listParties());
    } catch (e) {
      setPlans([]);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const play = async (id) => {
    try {
      setRecap(await getParty(id));
    } catch (e) {}
  };

  if (plans === null) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={C.accentSoft} />
      </View>
    );
  }

  const [top, ...rest] = plans;
  const people = (p) => (p.party_members || []).filter((m) => m.rsvp === 'in' || m.name === 'Me').length;

  // Poster cards (Final UX): solid neon blocks with dark text, colour rotates per night
  const POSTERS = [C.lime, C.violet, C.pink, C.cyan];
  const Poster = ({ p, big, i = 0 }) => {
    const k = kindOf(p.kind);
    const bg = POSTERS[i % POSTERS.length];
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => play(p.id)} onLongPress={() => onOpenPlan && onOpenPlan(p.id)} style={[big ? styles.reel : styles.tile, { backgroundColor: bg }]}>
        <Text style={big ? styles.reelEmoji : styles.tileEmoji}>{k.emoji}</Text>
        {big ? <Text style={styles.reelKicker}>HIGHLIGHT REEL</Text> : null}
        <Text style={big ? styles.reelTitle : styles.tileTitle} numberOfLines={2}>{p.title}</Text>
        <Text style={styles.meta} numberOfLines={1}>{[p.party_date, `${people(p)} ${people(p) === 1 ? 'person' : 'people'}`].filter(Boolean).join(' · ')}</Text>
        {big ? (
          <View style={styles.play}>
            <Text style={styles.playText}>☀️ Open the recap</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.page}>
      <GlowBg />
      <FlatList
        key={tab}
        data={tab === 'photos' ? photos || [] : tab === 'events' ? going || [] : rest}
        keyExtractor={(p) => p.id}
        numColumns={tab === 'events' ? 1 : tab === 'photos' ? 3 : 2}
        columnWrapperStyle={tab === 'events' ? undefined : { justifyContent: tab === 'photos' ? 'flex-start' : 'space-between' }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.accentSoft} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={
          <View>
            {onBack ? (
              <TouchableOpacity onPress={onBack} hitSlop={10}>
                <BackDot />
              </TouchableOpacity>
            ) : null}
            <Text style={styles.logo}>● MEMORY VAULT</Text>
            <Text style={styles.bigTitle}>MEMORIES</Text>
            <View style={styles.tabs}>
              {[['all', 'All'], ['photos', 'Photos'], ['events', 'Events']].map(([k, label]) => (
                <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabOn]} onPress={() => setTab(k)} activeOpacity={0.85}>
                  <Text style={[styles.tabText, tab === k && { color: C.onLime }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {tab === 'photos' ? (
              photos === null ? <ActivityIndicator color={C.lime} style={{ marginTop: 20 }} /> : !photos.length ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyEmoji}>📷</Text>
                  <Text style={styles.emptyText}>No photos yet</Text>
                  <Text style={styles.lead}>Add photos inside any room and they collect here.</Text>
                </View>
              ) : null
            ) : tab === 'events' ? (
              going === null ? <ActivityIndicator color={C.lime} style={{ marginTop: 20 }} /> : !going.length ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyEmoji}>🎟️</Text>
                  <Text style={styles.emptyText}>No events yet</Text>
                  <Text style={styles.lead}>Tap 🙋 I'm going on a big event and it's saved here.</Text>
                </View>
              ) : null
            ) : (
            <>
            <Text style={styles.lead}>Every night, saved. Tap to replay the story.</Text>
            <StreakCard refreshKey={0} />
            {(() => {
              const st = nightsStats(plans);
              if (!st.nights) return null;
              const max = Math.max(1, ...st.week.map((w) => w.count));
              return (
                <View style={styles.stats}>
                  <View style={styles.statsTop}>
                    <Text style={styles.statsKicker}>📊 YOUR NIGHTS</Text>
                    <Text style={styles.statsMeta}>{st.month} this month</Text>
                  </View>
                  <View style={styles.statsRow}>
                    <View>
                      <Text style={styles.statsBig}>{st.nights}</Text>
                      <Text style={styles.statsLabel}>nights out</Text>
                    </View>
                    {st.favDay ? (
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.statsBig, { color: C.lime }]}>{st.favDay}</Text>
                        <Text style={styles.statsLabel}>your night</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.week}>
                    {st.week.map((w) => (
                      <View key={w.day} style={styles.weekCol}>
                        <View style={styles.weekTrack}>
                          <View style={[styles.weekBar, { height: `${Math.max(w.count ? 10 : 0, (w.count / max) * 100)}%` }, w.day === st.favDay && { backgroundColor: C.lime }]} />
                        </View>
                        <Text style={[styles.weekDay, w.day === st.favDay && { color: C.lime }]}>{w.day[0]}</Text>
                      </View>
                    ))}
                  </View>
                  {st.squad.length ? (
                    <Text style={styles.squad}>👯 Out most with <Text style={styles.squadNames}>{st.squad.map((x) => `${show(x.name)} (${x.count})`).join(', ')}</Text></Text>
                  ) : null}
                </View>
              );
            })()}
            {top ? <Poster p={top} big /> : (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>📸</Text>
                <Text style={styles.emptyText}>No nights yet</Text>
                <Text style={styles.lead}>Plan something, and the night's story lands here.</Text>
              </View>
            )}
            {rest.length ? <Text style={styles.section}>All nights</Text> : null}
            </>
            )}
          </View>
        }
        renderItem={({ item, index }) =>
          tab === 'photos' ? (
            <Image source={{ uri: item.url }} style={styles.photo} />
          ) : tab === 'events' ? (
            <View style={styles.ticket}>
              <View style={styles.ticketPoster}>
                {item.poster_url ? <Image source={{ uri: item.poster_url }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Text style={{ fontSize: 28 }}>🎉</Text>}
              </View>
              <View style={{ flex: 1, padding: 12 }}>
                <Text style={styles.ticketKicker}>{new Date(item.start_at) < new Date() ? 'WENT' : "I'M GOING"}</Text>
                <Text style={styles.ticketTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.ticketMeta} numberOfLines={1}>{eventWhen(item)} · {item.venue_name}</Text>
              </View>
            </View>
          ) : (
            <Poster p={item} i={index + 1} />
          )
        }
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
      />
      {recap ? <MorningRecap visible onClose={() => setRecap(null)} party={recap} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bigTitle: { fontFamily: F.display, color: C.text, fontSize: 40, marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: C.glass, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: C.border, marginTop: 12, marginBottom: 12 },
  tab: { flex: 1, borderRadius: 12, paddingVertical: 9, alignItems: 'center' },
  tabOn: { backgroundColor: C.lime },
  tabText: { color: C.sub, fontSize: 15, fontWeight: '800' },
  photo: { width: '32%', aspectRatio: 1, borderRadius: 16, marginRight: '2%', marginBottom: 6, backgroundColor: C.glass, borderWidth: 1, borderColor: C.border },
  ticket: { flexDirection: 'row', backgroundColor: C.glass, borderRadius: 18, overflow: 'hidden', marginBottom: 10, borderWidth: 2, borderColor: C.lime, borderStyle: 'dashed' },
  ticketPoster: { width: 86, backgroundColor: C.cardHi, alignItems: 'center', justifyContent: 'center' },
  ticketKicker: { fontFamily: F.pixel, color: C.lime, fontSize: 11 },
  ticketTitle: { fontFamily: F.bold, color: C.text, fontSize: 16, marginTop: 4 },
  ticketMeta: { color: C.sub, fontSize: 13, marginTop: 4 },
  page: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  pad: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 30 },
  back: { color: C.lime, fontSize: 16, fontWeight: '600', marginBottom: 12 },
  stats: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 16, marginBottom: 14 },
  statsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statsKicker: { fontFamily: F.pixel, color: C.text, fontSize: 11, letterSpacing: 1.2 },
  statsMeta: { color: C.faint, fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  statsBig: { fontFamily: F.display, color: C.text, fontSize: 28 },
  statsLabel: { color: C.sub, fontSize: 13, fontWeight: '600' },
  week: { flexDirection: 'row', height: 80, marginTop: 12 },
  weekCol: { flex: 1, alignItems: 'center' },
  weekTrack: { flex: 1, width: 18, justifyContent: 'flex-end' },
  weekBar: { width: '100%', borderRadius: 5, backgroundColor: C.violet, borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  weekDay: { color: C.faint, fontSize: 11, fontWeight: '800', marginTop: 4 },
  squad: { color: C.sub, fontSize: 13, marginTop: 12 },
  squadNames: { color: C.text, fontWeight: '800' },
  logo: { color: C.lime, fontSize: 11, fontWeight: '900', letterSpacing: 2 },
  title: { marginTop: 14 },
  titleItalic: { fontFamily: F.display, color: C.text, fontSize: 28 },
  lead: { color: C.sub, fontSize: 15, marginTop: 4, marginBottom: 14 },
  reel: { height: 220, borderRadius: 24, padding: 18, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 6 },
  reelEmoji: { position: 'absolute', right: 16, top: 12, fontSize: 70 },
  reelKicker: { fontFamily: F.pixel, color: C.onLime, fontSize: 11, letterSpacing: 1.5, opacity: 0.7 },
  reelTitle: { fontFamily: F.display, color: C.onLime, fontSize: 28, marginTop: 4 },
  meta: { color: C.onLime, opacity: 0.75, fontSize: 13, fontWeight: '700', marginTop: 4 },
  play: { alignSelf: 'flex-start', backgroundColor: C.onLime, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14, marginTop: 10 },
  playText: { color: C.lime, fontSize: 13, fontWeight: '900' },
  section: { fontFamily: F.display, color: C.text, fontSize: 18, marginTop: 16, marginBottom: 10 },
  tile: { width: '48.5%', height: 170, borderRadius: 20, padding: 12, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 10 },
  tileEmoji: { position: 'absolute', right: 10, top: 8, fontSize: 40 },
  tileTitle: { fontFamily: F.display, color: C.onLime, fontSize: 15 },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 46 },
  emptyText: { fontFamily: F.display, color: C.text, fontSize: 18, marginTop: 8 },
});
