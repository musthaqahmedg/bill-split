import { useEffect, useRef, useState } from 'react';
import NumberWheel from './NumberWheel';
import { Alert, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { KINDS, kindOf } from '../services/kinds';
import { show } from '../services/names';
import { C, F } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import { getNoAlcohol } from '../services/profile';

// 🎨 page 8: people go lime, pink, violet, cyan (then orange, mint)
const FACES = [C.lime, C.pink, C.violet, C.cyan, C.orange, '#7CFFB2'];
const initials = (n) => show(n).slice(0, 2).toUpperCase();

export default function ItemsScreen({ items, people, initialClaims, initialNonDrinkers, initialJoinedAt = null, onBack, onNext, bill = null }) {
  const [nonDrinkers, setNonDrinkers] = useState(
    (initialNonDrinkers || []).filter((p) => people.includes(p))
  );
  const [claims, setClaims] = useState(
    items.map((_, i) => ((initialClaims && initialClaims[i]) || []).filter((p) => people.includes(p)))
  );

  // 🥤 "I don't drink" (Profile setting): you start as not drinking on every new split
  useEffect(() => {
    if (initialNonDrinkers && initialNonDrinkers.length) return;
    if (!people.includes('Me')) return;
    getNoAlcohol().then((no) => { if (no) toggleDrinking('Me'); }).catch(() => {});
  }, []);

  // 🔁 Rounds: each item remembers its round; late joiners skip earlier rounds by default (tap to add them anyway)
  const roundOf = (i) => Math.max(1, Number(items[i] && items[i].round) || 1);
  const rounds = items.reduce((m, _, i) => Math.max(m, roundOf(i)), 1);
  const [joinedAt, setJoinedAt] = useState(initialJoinedAt || {}); // person -> round they arrived at
  const late = (i, person) => roundOf(i) < (joinedAt[person] || 1);
  const cycleJoin = (person) =>
    setJoinedAt((prev) => {
      const nextR = ((prev[person] || 1) % rounds) + 1;
      // arriving later → take them off earlier rounds' items
      setClaims((cl) => cl.map((list, i) => (roundOf(i) < nextR ? list.filter((p) => p !== person) : list)));
      return { ...prev, [person]: nextR };
    });

  // "What's this?" pop-up: which item is open (-1 = none)
  const [info, setInfo] = useState(-1);

  const isAlcohol = (i) => kindOf(items[i]) === 'alcohol';
  const canHave = (i, person) => !(isAlcohol(i) && nonDrinkers.includes(person));
  const eligible = (i) => people.filter((p) => canHave(i, p) && !late(i, p));

  const toggleDrinking = (person) => {
    const nowDry = !nonDrinkers.includes(person);
    setNonDrinkers((prev) => (nowDry ? [...prev, person] : prev.filter((p) => p !== person)));
    if (nowDry) {
      // Take them off every alcohol item
      setClaims((prev) => prev.map((list, i) => (isAlcohol(i) ? list.filter((p) => p !== person) : list)));
    }
  };

  const toggle = (i, person) => {
    if (!canHave(i, person)) return;
    setClaims((prev) => prev.map((list, idx) => {
      if (idx !== i) return list;
      return list.includes(person) ? list.filter((p) => p !== person) : [...list, person];
    }));
  };

  // 🍺 How many of this item a person had (each name appears once per drink/peg)
  const unitsOf = (i, person) => claims[i].filter((p) => p === person).length;
  const setUnits = (i, person, n) => {
    if (n < 1 || n > 99) return;
    setClaims((prev) => prev.map((list, idx) => (idx !== i ? list : [...list.filter((p) => p !== person), ...Array(n).fill(person)])));
  };

  // 🤷 Nobody remembers who had what → everyone shares everything equally (non-drinkers still skip alcohol)
  const splitEqually = () =>
    Alert.alert('Split everything equally?', 'Every item is shared by everyone. Non-drinkers still skip alcohol 🥤', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Split equally', onPress: () => setClaims(items.map((_, i) => eligible(i))) },
    ]);

  // "All": if everyone's already on it → clear; otherwise add whoever is missing (keeps counts)
  const toggleAll = (i) => {
    const ok = eligible(i);
    setClaims((prev) => prev.map((list, idx) => {
      if (idx !== i) return list;
      const everyone = ok.every((p) => list.includes(p));
      return everyone ? [] : [...list, ...ok.filter((p) => !list.includes(p))];
    }));
  };

  // 💰 running total per person (items only, before tax & service)
  const cutOf = (person) =>
    items.reduce((sum, it, i) => {
      const list = claims[i];
      const u = list.filter((p) => p === person).length;
      return list.length ? sum + ((Number(it.price) || 0) * u) / list.length : sum;
    }, 0);
  const colorOf = (person) => FACES[Math.max(0, people.indexOf(person)) % FACES.length];

  const claimed = claims.filter((c) => c.length > 0).length;
  const allDone = claimed === items.length;
  const left = items.length - claimed;
  const listRef = useRef(null);
  const cardY = useRef({});
  const next = () => {
    if (allDone) return onNext(claims, nonDrinkers);
    const first = claims.findIndex((c) => c.length === 0);
    if (listRef.current && cardY.current[first] != null) listRef.current.scrollTo({ y: Math.max(0, cardY.current[first] - 8), animated: true });
  };

  // 👤 one person at a time ("What did Alina have?"), tick your items, next person
  const [cur, setCur] = useState(0);
  const person = people[cur] || people[0];
  const isMe = person === 'Me';
  const late1 = rounds > 1;

  // 🧾 Page 8: what the picked person owes, incl. their share of tax / service / discount (same proportional rule as the final split)
  const itemsSum = items.reduce((t, it) => t + (Number(it.price) || 0), 0);
  const factor = bill && Number(bill.total) > 0 && itemsSum > 0 ? Number(bill.total) / itemsSum : 1;
  const owe = Math.round(cutOf(person) * factor);
  const [why, setWhy] = useState(false);
  const nameOf = (p) => (p === 'Me' ? 'You' : show(p));
  const first = (p) => (p === 'Me' ? 'G' : initials(p).slice(0, 1));
  // the little line under each item, worded as on page 8
  const lineOf = (i) => {
    const on = [...new Set(claims[i])];
    const ok = eligible(i);
    const skipped = people.filter((p) => late(i, p) && !on.includes(p));
    const skipNote = skipped.length ? ` · ${skipped.map(nameOf).join(', ')} skipped (not there)` : '';
    if (!on.length) return null;
    if (on.length === 1) return (on[0] === 'Me' ? 'Only you' : `Only ${show(on[0])}`) + (claims[i].length > 1 ? ` · ${claims[i].length} of them` : '');
    const each = `₹${Math.round((Number(items[i].price) || 0) / claims[i].length).toLocaleString('en-IN')} each`;
    if (items[i].qty > 1 && claims[i].length === on.length && on.length === Number(items[i].qty)) return `1 each${skipNote}`;
    return (on.length === ok.length ? 'Shared' : `Shared by ${on.length}`) + ` · ${each}`;
  };
  const joinedIn = (r) => people.filter((p) => (joinedAt[p] || 1) === r && r > 1).map(nameOf);

  return (
    <View style={styles.container}>
      <GlowBg />
      {/* ← · Split Bills · place */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <BackDot inline />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.title}>Split Bills</Text>
          <Text style={styles.sub} numberOfLines={1}>{(bill && bill.restaurant) || 'Tap a face, then tap what they had'}</Text>
        </View>
      </View>

      {/* people: tap a face, then tap the items they had */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.faces} contentContainerStyle={{ paddingRight: 6 }}>
        {people.map((p, i) => {
          const on = i === cur;
          return (
            <TouchableOpacity key={p} style={styles.face} onPress={() => setCur(i)} activeOpacity={0.8} accessibilityLabel={`Pick items for ${nameOf(p)}`}>
              <View style={[styles.faceRing, on && { borderColor: colorOf(p) }]}>
                <View style={[styles.faceDot, { backgroundColor: colorOf(p) }]}>
                  <Text style={styles.faceInit}>{first(p)}</Text>
                </View>
              </View>
              <Text style={[styles.faceName, on && { color: C.text, fontWeight: '800' }]} numberOfLines={1}>{nameOf(p)}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <View style={styles.optRow}>
        <TouchableOpacity style={[styles.opt, nonDrinkers.includes(person) && styles.optOn]} onPress={() => toggleDrinking(person)}>
          <Text style={[styles.optText, nonDrinkers.includes(person) && styles.optTextOn]}>
            🥤 {nonDrinkers.includes(person) ? `${isMe ? "You're" : `${show(person)} is`} not drinking` : 'Not drinking?'}
          </Text>
        </TouchableOpacity>
        {late1 ? (
          <TouchableOpacity style={[styles.opt, (joinedAt[person] || 1) > 1 && styles.optLate]} onPress={() => cycleJoin(person)}>
            <Text style={[styles.optText, (joinedAt[person] || 1) > 1 && styles.optTextOn]}>⏰ {(joinedAt[person] || 1) > 1 ? `Joined round ${joinedAt[person]}` : 'Came late?'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView style={styles.list} ref={listRef} contentContainerStyle={{ paddingBottom: 12 }}>
        {items.map((item, i) => {
          const mine = claims[i].includes(person);
          const blocked = !canHave(i, person);
          const notThere = late(i, person) && !mine;
          const on = [...new Set(claims[i])];
          const nobody = claims[i].length === 0;
          const line = lineOf(i);
          const newRound = rounds > 1 && (i === 0 || roundOf(i) !== roundOf(i - 1));
          const joined = joinedIn(roundOf(i));
          return (
            <View key={i} onLayout={(e) => (cardY.current[i] = e.nativeEvent.layout.y)}>
              {newRound ? <Text style={styles.roundHead}>Round {roundOf(i)}{joined.length ? ` · ${joined.join(', ')} joined` : ''}</Text> : null}
              <TouchableOpacity
                style={[styles.tick, nobody && styles.tickNobody, mine && styles.tickOn, (blocked || notThere) && styles.tickOff]}
                onPress={() => toggle(i, person)} onLongPress={() => setInfo(i)} disabled={blocked} activeOpacity={0.85}
                accessibilityLabel={`${item.name}, ₹${Math.round(item.price)}${mine ? ', picked' : ''}`}
              >
                <View style={styles.tickTop}>
                  <Text style={styles.tickName} numberOfLines={2}>{item.name}{item.qty > 1 ? ` ×${item.qty}` : ''}</Text>
                  <Text style={styles.tickPrice}>₹{Math.round(item.price).toLocaleString('en-IN')}</Text>
                </View>
                {blocked ? (
                  <Text style={styles.tickNote}>🥤 Not drinking, so this one's skipped</Text>
                ) : nobody ? (
                  <Text style={styles.nobodyNote}>Nobody yet · tap to claim</Text>
                ) : (
                  <View style={styles.alsoRow}>
                    {on.slice(0, 5).map((o) => (
                      <View key={o} style={[styles.alsoDot, { backgroundColor: colorOf(o) }]}>
                        <Text style={styles.alsoInit}>{first(o)}</Text>
                      </View>
                    ))}
                    <Text style={styles.alsoText} numberOfLines={1}>{on.length > 5 ? `+${on.length - 5} · ` : ''}{line}</Text>
                  </View>
                )}
                {notThere && !blocked ? <Text style={styles.tickNote}>{nameOf(person)} wasn't there for this round</Text> : null}
                {mine && item.qty > 1 && on.length > 1 ? (
                  <View style={styles.howMany}>
                    <Text style={styles.howManyText}>How many did {isMe ? 'you' : show(person)} have?</Text>
                    <NumberWheel value={unitsOf(i, person)} min={1} max={item.qty} onChange={(n) => setUnits(i, person, n)} />
                  </View>
                ) : null}
              </TouchableOpacity>
            </View>
          );
        })}
        <TouchableOpacity style={styles.equalLink} onPress={splitEqually}>
          <Text style={styles.equalText}>🤷 Can’t remember? Split everything equally</Text>
        </TouchableOpacity>
        <Text style={styles.hintLong}>Long-press an item to see what it is 🔍</Text>
      </ScrollView>

      {/* You owe ₹473 · Why? ›  then Finalize (greyed until every item has someone) */}
      <View style={styles.bottom}>
        <View style={styles.oweRow}>
          <View>
            <Text style={styles.oweLabel}>{isMe ? 'You owe' : `${show(person)} owes`}{factor !== 1 ? ' (incl. tax)' : ''}</Text>
            <Text style={styles.oweBig}>₹{owe.toLocaleString('en-IN')}</Text>
          </View>
          <TouchableOpacity onPress={() => setWhy(true)} accessibilityLabel="Why this amount">
            <Text style={styles.why}>Why? ›</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.button, !allDone && styles.buttonOff]} onPress={next} activeOpacity={0.85}>
          <Text style={[styles.buttonText, !allDone && styles.buttonTextOff]}>
            {allDone ? 'Finalize →' : `Finalize · ${left} item${left === 1 ? '' : 's'} unclaimed`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 🤔 Why? — how the amount adds up */}
      <Modal visible={why} transparent animationType="fade" onRequestClose={() => setWhy(false)}>
        <TouchableOpacity style={styles.infoOverlay} activeOpacity={1} onPress={() => setWhy(false)}>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Why ₹{owe.toLocaleString('en-IN')}?</Text>
            {items.map((it, i) => {
              const u = claims[i].filter((x) => x === person).length;
              if (!u || !claims[i].length) return null;
              const share = ((Number(it.price) || 0) * u) / claims[i].length;
              return (
                <View key={i} style={styles.whyRow}>
                  <Text style={styles.whyItem} numberOfLines={1}>{it.name}{claims[i].length > 1 ? ` · ${u} of ${claims[i].length} shares` : ''}</Text>
                  <Text style={styles.whyAmt}>₹{Math.round(share).toLocaleString('en-IN')}</Text>
                </View>
              );
            })}
            {factor !== 1 ? (
              <View style={styles.whyRow}>
                <Text style={styles.whyItem}>Tax, service & discount (your part)</Text>
                <Text style={styles.whyAmt}>{owe - Math.round(cutOf(person)) >= 0 ? '' : '−'}₹{Math.abs(owe - Math.round(cutOf(person))).toLocaleString('en-IN')}</Text>
              </View>
            ) : null}
            <Text style={styles.infoNote}>Shared items are split between everyone on them. Tax and service follow what you had.</Text>
            <TouchableOpacity style={styles.infoBtn} onPress={() => setWhy(false)}>
              <Text style={styles.buttonText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* What's this? — a private pop-up about one item */}
      <Modal visible={info >= 0} transparent animationType="fade" onRequestClose={() => setInfo(-1)}>
        <TouchableOpacity style={styles.infoOverlay} activeOpacity={1} onPress={() => setInfo(-1)}>
          {info >= 0 && (() => {
            const it = items[info];
            const kind = kindOf(it);
            const tag = kind === 'alcohol'
              ? { text: '🍺 Contains alcohol', style: styles.tagAlcohol }
              : kind === 'soft'
                ? { text: '🥤 No alcohol', style: styles.tagSoft }
                : { text: '🍽️ Food', style: styles.tagFood };
            return (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>{it.name}</Text>
                <View style={[styles.infoTag, tag.style]}>
                  <Text style={styles.infoTagText}>{tag.text}</Text>
                </View>
                <Text style={styles.infoAbout}>
                  {it.about ? it.about : "We don't have a description for this one yet."}
                </Text>
                <Text style={styles.infoNote}>AI's best guess from the bill. Ask the staff if you're not sure.</Text>
                <TouchableOpacity style={styles.infoBtn} onPress={() => setInfo(-1)}>
                  <Text style={styles.buttonText}>Got it</Text>
                </TouchableOpacity>
              </View>
            );
          })()}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  faces: { flexGrow: 0, marginBottom: 8 },
  face: { alignItems: 'center', width: 64, marginRight: 6 },
  faceRing: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  faceDot: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  faceInit: { color: C.onLime, fontSize: 18, fontWeight: '800' },
  faceTick: { position: 'absolute', top: 0, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  faceTickText: { color: C.onLime, fontSize: 11, fontWeight: '900' },
  faceName: { color: C.sub, fontSize: 11, fontWeight: '700', marginTop: 4, maxWidth: 62 },
  faceAmt: { color: C.faint, fontSize: 11, fontWeight: '700' },
  optRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  opt: { height: 32, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: C.cardHi },
  optOn: { backgroundColor: C.cyan, borderColor: C.cyan },
  optLate: { backgroundColor: C.violet, borderColor: C.violet },
  optText: { color: C.sub, fontSize: 11, fontWeight: '700' },
  optTextOn: { color: C.onLime },
  tick: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, marginBottom: 10 },
  tickOn: { borderColor: C.lime },
  tickOff: { opacity: 0.45 },
  box: { width: 34, height: 34, borderRadius: 10, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  boxOn: { backgroundColor: C.lime, borderColor: C.lime },
  boxTick: { color: C.onLime, fontSize: 18, fontWeight: '900' },
  tickName: { flex: 1, color: C.text, fontSize: 15, fontWeight: '800', marginRight: 10 },
  tickKind: { fontSize: 13 },
  tickNote: { color: C.faint, fontSize: 11, marginTop: 6 },
  tickPrice: { color: C.text, fontSize: 15, fontWeight: '800' },
  alsoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  alsoDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  alsoInit: { color: C.onLime, fontSize: 11, fontWeight: '800' },
  alsoText: { flex: 1, color: C.sub, fontSize: 11, marginLeft: 2 },
  nobodyNote: { color: C.pink, fontSize: 11, fontWeight: '600', marginTop: 8 },
  howMany: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  howManyText: { color: C.sub, fontSize: 13, fontWeight: '700', marginRight: 8 },
  equalLink: { alignSelf: 'center', paddingVertical: 10 },
  skipLink: { color: C.sub, fontSize: 15, fontWeight: '700', textDecorationLine: 'underline' },
  hintLong: { color: C.faint, fontSize: 13, textAlign: 'center', marginBottom: 8 },
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 56, paddingHorizontal: 18 },
  back: { color: C.lime, fontSize: 16, marginBottom: 10 },
  title: { fontFamily: F.display, fontSize: 18, color: C.text },
  cuts: { flexGrow: 0, marginBottom: 12 },
  cut: { alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 10, marginRight: 8, minWidth: 72 },
  cutFace: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  cutInit: { color: C.onLime, fontSize: 11, fontWeight: '900' },
  cutName: { color: C.sub, fontSize: 11, fontWeight: '700', marginTop: 4, maxWidth: 64 },
  cutAmt: { fontFamily: F.bold, color: C.lime, fontSize: 13, marginTop: 1 },
  av: { alignItems: 'center', width: 58, marginRight: 4, marginBottom: 6 },
  avBlocked: { opacity: 0.4 },
  avFace: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  avOff: { backgroundColor: C.cardHi, borderColor: C.border, borderStyle: 'dashed' },
  avInit: { color: C.onLime, fontSize: 13, fontWeight: '900' },
  avBadge: { position: 'absolute', right: -6, top: -6, backgroundColor: C.onLime, borderRadius: 9, paddingHorizontal: 4, borderWidth: 1, borderColor: C.lime },
  avBadgeText: { color: C.lime, fontSize: 11, fontWeight: '900' },
  avName: { color: C.faint, fontSize: 11, fontWeight: '700', marginTop: 4, maxWidth: 56 },
  avAll: { backgroundColor: 'transparent', borderColor: C.lime },
  avAllText: { color: C.lime, fontSize: 11, fontWeight: '900' },
  sub: { color: C.sub, fontSize: 11, marginTop: 2 },
  dryBox: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 12, marginBottom: 12 },
  dryLabel: { fontSize: 13, fontWeight: '900', letterSpacing: 1, color: C.cyan, marginBottom: 8 },
  dryChip: { borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 5, paddingHorizontal: 11, marginRight: 8, marginBottom: 6, backgroundColor: C.bg },
  dryChipOn: { backgroundColor: C.cyan, borderColor: C.cyan },
  dryText: { color: C.sub, fontSize: 13 },
  dryTextOn: { color: C.onLime, fontWeight: '800' },
  list: { flex: 1 },
  card: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 14, marginBottom: 10 },
  mysteryCard: { borderColor: C.red, borderWidth: 2, backgroundColor: 'rgba(255,80,80,0.08)' },
  nobody: { color: C.red, fontSize: 13, fontWeight: '800', marginTop: 6 },
  roundHead: { color: C.sub, fontSize: 13, fontWeight: '700', marginTop: 6, marginBottom: 8 },
  lateChipOn: { backgroundColor: C.violet, borderColor: C.violet },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  nameTap: { flex: 1, marginRight: 10 },
  itemName: { fontSize: 16, fontWeight: '700', color: C.text },
  infoIcon: { fontSize: 15 },
  itemPrice: { fontFamily: F.bold, fontSize: 15, color: C.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: C.accent, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: C.lime },
  chipBlocked: { borderColor: C.border, backgroundColor: C.bg },
  chipText: { color: C.accentSoft, fontSize: 15 },
  chipTextOn: { color: C.onLime, fontWeight: '700' },
  chipTextBlocked: { color: C.faint },
  chipAll: { borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginBottom: 8 },
  chipAllText: { color: C.sub, fontSize: 15 },
  shared: { color: C.faint, fontSize: 13, marginTop: 2 },
  equalBtn: { alignSelf: 'flex-start', backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12, marginBottom: 12 },
  equalText: { color: C.sub, fontSize: 13, fontWeight: '600' },
  countBox: { backgroundColor: C.bg, borderRadius: 12, padding: 10, marginTop: 2 },
  countTitle: { color: C.sub, fontSize: 13, fontWeight: '700', marginBottom: 4 },
  countSum: { color: C.green, fontWeight: '600' },
  countOff: { color: C.amber },
  countRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  countName: { flex: 1, color: C.text, fontSize: 15 },
  step: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.cardHi, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: C.text, fontSize: 18 },
  countNum: { color: C.text, fontSize: 15, fontWeight: '800', width: 30, textAlign: 'center' },
  countAmt: { color: C.faint, fontSize: 13, width: 64, textAlign: 'right' },
  count: { color: C.faint, textAlign: 'center', marginVertical: 10 },
  button: { height: 54, borderRadius: 27, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  disabled: { backgroundColor: C.disabled },
  buttonText: { color: C.onLime, fontSize: 15, fontWeight: '800' },

  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  tickTop: { flexDirection: 'row', alignItems: 'flex-start' },
  tickNobody: { borderStyle: 'dashed', borderColor: C.pink, backgroundColor: 'transparent' },
  bottom: { borderTopWidth: 1, borderTopColor: C.border, marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 30, backgroundColor: C.bg },
  oweRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 },
  oweLabel: { color: C.sub, fontSize: 11 },
  oweBig: { color: C.lime, fontSize: 28, fontWeight: '800', marginTop: 2 },
  why: { color: C.lime, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  buttonOff: { backgroundColor: C.cardHi },
  buttonTextOff: { color: C.faint },
  whyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border },
  whyItem: { flex: 1, color: C.sub, fontSize: 13, marginRight: 10 },
  whyAmt: { color: C.text, fontSize: 13, fontWeight: '800' },
  infoOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 28 },
  infoCard: { backgroundColor: C.card, borderRadius: 22, padding: 22, borderWidth: 1, borderColor: C.border },
  infoTitle: { fontSize: 22, fontWeight: '800', marginBottom: 12, color: C.text },
  infoTag: { alignSelf: 'flex-start', borderRadius: 14, paddingVertical: 6, paddingHorizontal: 12, marginBottom: 14 },
  tagAlcohol: { backgroundColor: C.amberBg },
  tagSoft: { backgroundColor: C.greenBg },
  tagFood: { backgroundColor: C.cardHi },
  infoTagText: { fontSize: 15, fontWeight: '700', color: C.text },
  infoAbout: { fontSize: 16, color: C.sub, lineHeight: 22 },
  infoNote: { fontSize: 13, color: C.faint, marginTop: 14 },
  infoBtn: { backgroundColor: C.lime, padding: 14, borderRadius: 999, alignItems: 'center', marginTop: 18},
});