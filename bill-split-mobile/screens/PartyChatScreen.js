import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import { REACTIONS, REPORT_REASONS, reportMessage, createPoll, getPolls, getReactions, listMessages, markChatSeen, onNewMessage, react, sendMessage, votePoll, postPayRequest } from '../services/chat';
import FloatUp from './FloatUp';
import NewPollSheet from './NewPollSheet';
import PollCard from './PollCard';
import { getParty } from '../services/parties';
import { addPhotos, signPhotos } from '../services/photos';
import { STATUS, partyBooking } from '../services/bookings';
import { getProfile } from '../services/profile';
import { C, F } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import { useFriendsActive } from '../services/active';
import { blockSender, blockedMembers } from '../services/blocks';

const TABS = [['chat', '💬 Chat'], ['plan', '📋 Plan'], ['booking', '🍽️ Booking'], ['bills', '🧾 Bills']];
const initial = (n) => ([...(n || '?').trim()][0] || '?').toUpperCase();

const time = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

// Colour for each friend's name, so the chat is easy to follow
// 🎨 page 7: friends' circles use the four palette colours
const NAME_COLORS = [C.lime, C.pink, C.violet, C.cyan];
const colorFor = (name) => NAME_COLORS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % NAME_COLORS.length];

export default function PartyChatScreen({ partyId, onBack, onOpenBill, onOpenBooking, onOpenTab }) {
  const [pinned, setPinned] = useState(null); // 📌 this Space's table booking, pinned on top
  useEffect(() => {
    partyBooking(partyId).then(setPinned).catch(() => {});
  }, [partyId]);
  const activeOf = useFriendsActive();
  const [party, setParty] = useState(null);
  const [messages, setMessages] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [myName, setMyName] = useState('');
  const [polls, setPolls] = useState({}); // poll id -> poll
  const [pollOpen, setPollOpen] = useState(false);
  const [uploading, setUploading] = useState(null); // 📸 "1/3" while photos upload
  const [viewer, setViewer] = useState(null); // 📸 full-screen photo
  const [photoUrls, setPhotoUrls] = useState({}); // 🔐 photo path -> short-lived signed link
  const photoKey = (messages || []).flatMap((m) => (m.ref && m.ref.type === 'photos' && Array.isArray(m.ref.paths) ? m.ref.paths.slice(0, 4) : [])).join('|');
  useEffect(() => {
    if (!photoKey) return;
    let live = true;
    signPhotos(photoKey.split('|')).then((u) => live && setPhotoUrls((old) => ({ ...old, ...u }))).catch(() => {});
    return () => { live = false; };
  }, [photoKey]);
  const [more, setMore] = useState(false); // ➕ the tray behind the + button
  const listRef = useRef(null);

  useEffect(() => {
    getProfile().then((p) => setMyName((p && p.name) || '')).catch(() => {});
    getParty(partyId).then(setParty).catch(() => {});
    listMessages(partyId).then(setMessages).catch(() => setMessages([]));
    markChatSeen(partyId); // 💬 clears the "new" badge on Home
    // Live: add new messages as they arrive (skip ones we already have)
    const stop = onNewMessage(partyId, (m) => {
      markChatSeen(partyId);
      setMessages((list) => (list && !list.some((x) => x.id === m.id) ? [...list, m] : list));
      if (m.kind === 'system') getParty(partyId).then(setParty).catch(() => {}); // e.g. someone paid
    });
    return () => {
      stop && stop();
      markChatSeen(partyId);
    };
  }, [partyId]);

  const me = party && (party.party_members || []).find((m) => m.name === 'Me');
  // 🎨 page 7: circles go in member order (you = lime, then pink, violet, cyan); "Me" shows your own initial
  const order = party ? (party.party_members || []).map((m) => m.name) : [];
  const tint = (name) => (order.indexOf(name) >= 0 ? NAME_COLORS[order.indexOf(name) % NAME_COLORS.length] : colorFor(name || '?'));
  const letter = (name) => initial(name === 'Me' ? myName || 'Me' : name);
  const token = party && party.share_token;

  const loadPolls = async () => {
    if (!token) return;
    try {
      const list = await getPolls(token);
      setPolls(Object.fromEntries(list.map((p) => [p.id, p])));
    } catch (e) {}
    try {
      const rs = await getReactions(token);
      const byMsg = {};
      rs.forEach((r) => {
        (byMsg[r.message_id] = byMsg[r.message_id] || []).push(r);
      });
      setReactions(byMsg);
    } catch (e) {}
  };

  // 😂 Long-press a message → pick a reaction → emojis float up
  const [reactions, setReactions] = useState({});
  const [picker, setPicker] = useState(null); // message id showing the reaction bar
  const floater = useRef(null);
  // 🚩 report sheet: the message being reported (someone else's)
  const [reporting, setReporting] = useState(null);
  // 🚫 people I blocked: their messages are hidden for me
  const [hidden, setHidden] = useState([]);
  useEffect(() => { let on = true; blockedMembers(partyId).then((ids) => on && setHidden(ids)); return () => { on = false; }; }, [partyId]);
  const askBlock = () => {
    const msg = reporting;
    setReporting(null);
    Alert.alert(`Block ${msg.sender_name}?`, 'You won’t see their messages, and you won’t be friends any more. They won’t be told. You can unblock in Profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: async () => {
        try {
          await blockSender(msg.id);
          setHidden((h) => (h.includes(msg.member_id) ? h : [...h, msg.member_id]));
        } catch (e) {
          Alert.alert('Could not block', 'Please try again.');
        }
      } },
    ]);
  };
  const sendReport = async (reason) => {
    const msg = reporting;
    setReporting(null);
    try {
      await reportMessage(msg.id, reason);
      Alert.alert('Thanks for telling us 🙏', 'Our team will look at this message. If someone is in danger, call 112.');
    } catch (e) {
      Alert.alert('Could not send the report', 'Please try again, or write to us in Help → Chat with us.');
    }
  };

  const doReact = async (messageId, emoji) => {
    setPicker(null);
    if (!me) return;
    try {
      const added = await react({ token, memberId: me.id, messageId, emoji });
      if (added && floater.current) floater.current.burst(emoji);
      loadPolls();
    } catch (e) {}
  };

  // Keep vote counts fresh while the chat is open
  useEffect(() => {
    if (!token) return;
    loadPolls();
    const t = setInterval(loadPolls, 5000);
    return () => clearInterval(t);
  }, [token, messages && messages.length]);

  const vote = async (pollId, option) => {
    if (!me) return;
    try {
      await votePoll({ token, memberId: me.id, pollId, option });
      loadPolls();
    } catch (e) {}
  };

  const send = async (quick) => {
    const body = (typeof quick === 'string' ? quick : text).trim();
    if (!body || sending) return;
    setSending(true);
    if (typeof quick !== 'string') setText('');
    try {
      const saved = await sendMessage({ partyId, memberId: me && me.id, senderName: myName || 'Host', body });
      if (saved) setMessages((list) => (list.some((x) => x.id === saved.id) ? list : [...list, saved]));
    } catch (e) {
      if (typeof quick !== 'string') setText(body);
    } finally {
      setSending(false);
    }
  };

  // 💸 Settle-up card: everyone sees "Pay ₹X" on the invite link, you see who has paid
  const askToPay = () => {
    const owing = (party.party_members || []).filter((m) => m.name !== 'Me' && Number(m.share) > 0);
    if (party.split_mode === 'treat' || party.split_mode === 'free' || !owing.length) {
      return Alert.alert('Nothing to collect', 'This plan is a treat or has no shares to pay.');
    }
    Alert.alert('Ask everyone to pay? 💸', 'A pay card goes into the chat. Friends tap it to pay you by UPI.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send',
        onPress: async () => {
          try {
            await postPayRequest(party.id);
            getParty(partyId).then(setParty).catch(() => {});
          } catch (e) {
            Alert.alert("Couldn't send", e.message);
          }
        },
      },
    ]);
  };

  const isMine = (m) => me && m.member_id === me.id && m.kind !== 'system';

  // 📸 Send photos into the chat (they also land in the Space's Memories)
  const sendPhotos = () => {
    const go = async (cam) => {
      try {
        setUploading('…');
        const n = await addPhotos(partyId, cam, (i, total) => setUploading(`${i}/${total}`));
        if (n) listMessages(partyId).then(setMessages).catch(() => {});
      } catch (e) {
        Alert.alert("Couldn't send the photo", e.message);
      }
      setUploading(null);
    };
    Alert.alert('Send a photo', null, [
      { text: '📷 Camera', onPress: () => go(true) },
      { text: '🖼️ Gallery', onPress: () => go(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderItem = ({ item }) => {
    if (item.is_pay) return <PayCard party={party} />;
    // 📸 photos sent to the group
    if (item.ref && item.ref.type === 'photos' && Array.isArray(item.ref.paths) && item.ref.paths.length) {
      const mine = me && item.member_id === me.id;
      const paths = item.ref.paths;
      const shown = paths.slice(0, 4);
      return (
        <View style={[styles.bubble, mine ? styles.mine : styles.theirs, { padding: 6 }]}>
          {!mine ? <Text style={[styles.sender, { color: colorFor(item.sender_name), marginLeft: 4 }]}>{item.sender_name}</Text> : null}
          <View style={styles.photoGrid}>
            {shown.map((pth, i) => (
              <TouchableOpacity key={pth} onPress={() => photoUrls[pth] && setViewer(photoUrls[pth])} activeOpacity={0.85}
                style={[styles.photoCell, shown.length === 1 && styles.photoOne]}>
                {photoUrls[pth] ? <Image source={{ uri: photoUrls[pth] }} style={styles.photoImg} resizeMode="cover" /> : <View style={styles.photoImg} />}
                {i === 3 && paths.length > 4 ? (
                  <View style={styles.photoMore}><Text style={styles.photoMoreText}>+{paths.length - 4}</Text></View>
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.time, { marginRight: 4 }]}>{time(item.created_at)}</Text>
        </View>
      );
    }
    if (item.kind === 'system') {
      return <Text style={styles.system}>{item.body}</Text>;
    }
    // 🗂️ bill / booking cards posted into the Space chat: tap to open
    if (item.kind === 'card') {
      const r = item.ref || {};
      const go = r.type === 'bill' && onOpenBill ? () => onOpenBill(r.id) : r.type === 'booking' && onOpenBooking ? onOpenBooking : null;
      return (
        <TouchableOpacity style={[styles.card, { borderLeftColor: r.type === 'bill' ? C.pink : C.cyan }]} onPress={go || undefined} disabled={!go} activeOpacity={0.85}>
          <Text style={styles.cardKicker}>{r.type === 'bill' ? '🧾 Bill split ready' : '🍽️ Booking'}</Text>
          <Text style={styles.cardBody}>{item.body}</Text>
          {go ? <Text style={[styles.cardOpen, { color: r.type === 'bill' ? C.pink : C.lime }]}>{r.type === 'bill' ? 'Open Bills ›' : 'Open ›'}</Text> : null}
        </TouchableOpacity>
      );
    }
    if (item.poll_id) {
      return <PollCard poll={polls[item.poll_id]} myId={me && me.id} sender={isMine(item) ? 'You' : item.sender_name} onVote={vote} />;
    }
    const mine = isMine(item);
    const rs = reactions[item.id] || [];
    const counts = REACTIONS.map((e) => [e, rs.filter((r) => r.emoji === e).length]).filter(([, n]) => n);
    const myR = me && rs.find((r) => r.member_id === me.id);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
        {!mine ? (
          <View style={[styles.face, styles.msgFace, { backgroundColor: tint(item.sender_name) }]} accessibilityLabel={item.sender_name}>
            <Text style={styles.faceText}>{letter(item.sender_name)}</Text>
          </View>
        ) : null}
        <View style={{ flexShrink: 1 }}>
        {picker === item.id ? (
          <View style={[styles.picker, mine ? { alignSelf: 'flex-end' } : null]}>
            {REACTIONS.map((e) => (
              <TouchableOpacity key={e} onPress={() => doReact(item.id, e)} style={[styles.pickBtn, myR && myR.emoji === e && styles.pickOn]} hitSlop={4}>
                <Text style={styles.pickEmoji}>{e}</Text>
              </TouchableOpacity>
            ))}
            {!mine ? (
              <TouchableOpacity onPress={() => { setPicker(null); setReporting(item); }} style={styles.pickBtn} hitSlop={4} accessibilityLabel="Report this message">
                <Text style={styles.pickEmoji}>🚩</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        <TouchableOpacity activeOpacity={0.85} onLongPress={() => setPicker(picker === item.id ? null : item.id)} delayLongPress={250} style={[styles.bubble, mine ? styles.mine : styles.theirs, { maxWidth: '100%', alignSelf: 'auto' }]}>
          <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
        </TouchableOpacity>
        {counts.length ? (
          <View style={[styles.reacts, mine ? { alignSelf: 'flex-end' } : null]}>
            {counts.map(([e, n]) => (
              <TouchableOpacity key={e} style={[styles.reactChip, myR && myR.emoji === e && styles.reactMine]} onPress={() => doReact(item.id, e)}>
                <Text style={styles.reactText}>{e}{n > 1 ? ` ${n}` : ''}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <GlowBg />
      {/* 🎨 Page 7 of the final designs: ← · title + details · friends' circles, then the Space tabs */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <BackDot inline />
        </TouchableOpacity>
        <View style={styles.headText}>
          <Text style={styles.title} numberOfLines={2}>{party ? party.title : 'Party chat'}</Text>
          <Text style={styles.sub} numberOfLines={1}>
            {party ? [`${(party.party_members || []).length} people`, party.place, party.party_date].filter(Boolean).join(' · ') : ''}
          </Text>
        </View>
        <View style={styles.faces}>
          {(party ? party.party_members || [] : []).slice(0, 3).map((m) => (
            <View key={m.id} style={[styles.face, { backgroundColor: tint(m.name) }, m.name !== 'Me' && (activeOf(m) || {}).now && styles.faceOn]}>
              <Text style={styles.faceText}>{letter(m.name)}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.tabs}>
        {TABS.map(([k, label]) => (
          <TouchableOpacity key={k} style={[styles.tab, k === 'chat' && styles.tabOn]} disabled={k === 'chat' || !onOpenTab} onPress={() => onOpenTab && onOpenTab(k)} activeOpacity={0.85}>
            <Text style={[styles.tabText, k === 'chat' && styles.tabTextOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {pinned ? (
        <TouchableOpacity style={styles.pin} onPress={onOpenBooking || undefined} disabled={!onOpenBooking} activeOpacity={0.85}>
          <Text style={styles.pinText} numberOfLines={1}>📌 {(STATUS[pinned.status] || STATUS.pending).icon} {pinned.place_name} · {pinned.booking_time} · {pinned.guests} guests</Text>
          {onOpenBooking ? <Text style={styles.pinOpen}>Open ›</Text> : null}
        </TouchableOpacity>
      ) : null}

      {messages === null ? (
        <ActivityIndicator color={C.accentSoft} style={styles.loading} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages.filter((m) => !m.member_id || !hidden.includes(m.member_id))}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current && listRef.current.scrollToEnd({ animated: true })}
          keyboardDismissMode="interactive"
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🎉</Text>
              <Text style={styles.emptyText}>Say hi and start planning!</Text>
              <Text style={styles.emptySub}>Who's bringing what? Where are we going?</Text>
              <Text style={styles.vanish}>🔒 Only people in this plan can read it · 🔥 disappears 30 days after the last message</Text>
            </View>
          }
        />
      )}

      <NewPollSheet
        visible={pollOpen}
        onClose={() => setPollOpen(false)}
        onCreate={(question, options) => createPoll({ token, memberId: me && me.id, question, options })}
      />

      {/* ➕ Page 7: extras live behind the + button, so the bar is just  +  ·  message  ·  ↑ */}
      {more ? (
        <View style={styles.tray}>
          <View style={styles.trayRow}>
            <TouchableOpacity style={styles.trayBtn} onPress={() => { setMore(false); setPollOpen(true); }} disabled={!token}>
              <Text style={styles.trayText}>📊 Poll</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.trayBtn} onPress={() => { setMore(false); askToPay(); }} disabled={!party}>
              <Text style={styles.trayText}>💸 Ask to pay</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.trayBtn} onPress={() => { setMore(false); sendPhotos(); }} disabled={!!uploading} accessibilityLabel="Send a photo">
              <Text style={styles.trayText}>📷 Photo</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.trayRow}>
            {[['HOT! 🔥', C.lime], ['OK! 👌', C.cyan], ['THANKS 🙌', C.violet], ["THAT'S LIT! 🤟", C.pink]].map(([t, col]) => (
              <TouchableOpacity key={t} style={[styles.stick, { backgroundColor: col }]} onPress={() => { setMore(false); send(t); }} disabled={sending} activeOpacity={0.8}>
                <Text style={styles.stickText}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}
      <View style={styles.inputRow}>
        <TouchableOpacity style={[styles.plusBtn, more && styles.plusOn]} onPress={() => setMore(!more)} accessibilityLabel="More: poll, ask to pay, photo, stickers">
          {uploading ? <Text style={styles.upText}>{uploading}</Text> : <Text style={[styles.plusText, more && styles.plusTextOn]}>{more ? '×' : '+'}</Text>}
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Message the squad"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
          multiline
          maxLength={1000}
        />
        <TouchableOpacity style={[styles.sendBtn, !text.trim() && styles.sendOff]} onPress={() => send()} disabled={!text.trim() || sending} accessibilityLabel="Send">
          <Text style={styles.sendText}>↑</Text>
        </TouchableOpacity>
      </View>
      <FloatUp ref={floater} />
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <TouchableOpacity style={styles.viewer} activeOpacity={1} onPress={() => setViewer(null)}>
          {viewer ? <Image source={{ uri: viewer }} style={styles.viewerImg} resizeMode="contain" /> : null}
          <Text style={styles.viewerHint}>Tap to close</Text>
        </TouchableOpacity>
      </Modal>
      <Modal visible={!!reporting} transparent animationType="fade" onRequestClose={() => setReporting(null)}>
        <TouchableOpacity style={styles.reportBg} activeOpacity={1} onPress={() => setReporting(null)}>
          <TouchableOpacity activeOpacity={1} style={styles.reportSheet}>
            <Text style={styles.reportTitle}>🚩 Report or block</Text>
            <Text style={styles.reportSub} numberOfLines={2}>{reporting ? `${reporting.sender_name}: “${reporting.body}”` : ''}</Text>
            {REPORT_REASONS.map(([k, label]) => (
              <TouchableOpacity key={k} style={styles.reportRow} onPress={() => sendReport(k)} activeOpacity={0.85}>
                <Text style={styles.reportRowText}>{label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.reportRow, styles.blockRow]} onPress={askBlock} activeOpacity={0.85}>
              <Text style={[styles.reportRowText, { color: C.pink }]}>🚫 Block {reporting ? reporting.sender_name : ''}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setReporting(null)} style={styles.reportCancel}>
              <Text style={styles.reportCancelText}>Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderLeftWidth: 3, borderRadius: 16, padding: 14, marginVertical: 6, marginLeft: 38 },
  cardKicker: { color: C.text, fontSize: 15, fontWeight: '800' },
  cardBody: { color: C.sub, fontSize: 13, marginTop: 4 },
  cardOpen: { fontSize: 13, fontWeight: '800', marginTop: 10 },
  pin: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, marginHorizontal: 18, marginBottom: 6 },
  pinText: { flex: 1, color: C.text, fontSize: 13, fontWeight: '700' },
  pinOpen: { color: C.lime, fontSize: 13, fontWeight: '800', marginLeft: 8 },
  reportBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  reportSheet: { backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: 34, borderWidth: 1, borderColor: C.border },
  reportTitle: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 6 },
  reportSub: { color: C.sub, fontSize: 13, marginBottom: 14 },
  reportRow: { backgroundColor: C.glass, borderRadius: 16, borderWidth: 1, borderColor: C.border, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 8 },
  reportRowText: { color: C.text, fontSize: 15, fontWeight: '600' },
  blockRow: { borderColor: C.pink, marginTop: 6 },
  reportCancel: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
  reportCancelText: { color: C.sub, fontSize: 15, fontWeight: '700' },
  picker: { flexDirection: 'row', backgroundColor: C.cardHi, borderRadius: 22, paddingHorizontal: 6, paddingVertical: 4, marginBottom: 4, borderWidth: 1, borderColor: C.border },
  pickBtn: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 14 },
  pickOn: { backgroundColor: C.lime + '55' },
  pickEmoji: { fontSize: 22 },
  reacts: { flexDirection: 'row', flexWrap: 'wrap', marginTop: -2, marginBottom: 6 },
  reactChip: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 7, paddingVertical: 2, marginRight: 4 },
  reactMine: { borderColor: C.accentSoft },
  reactText: { color: C.text, fontSize: 13 },
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 56 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 14 },
  back: { color: C.accentSoft, fontSize: 16, marginBottom: 8 },
  vanish: { color: C.faint, fontSize: 11, marginTop: 14, textAlign: 'center', paddingHorizontal: 20 },
  title: { fontFamily: F.display, color: C.text, fontSize: 18, lineHeight: 22 },
  sub: { color: C.sub, fontSize: 11, marginTop: 3 },
  loading: { marginTop: 40 },
  list: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8 },
  bubble: { borderRadius: 18, paddingVertical: 10, paddingHorizontal: 16, marginBottom: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: C.lime },
  theirs: { alignSelf: 'flex-start', backgroundColor: C.cardHi },
  sender: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  body: { color: C.text, fontSize: 15 },
  time: { color: C.faint, fontSize: 11, alignSelf: 'flex-end', marginTop: 2 },
  system: { alignSelf: 'center', color: C.sub, fontSize: 13, backgroundColor: C.cardHi, borderRadius: 12, paddingVertical: 5, paddingHorizontal: 12, marginVertical: 6, overflow: 'hidden' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 44 },
  emptyText: { color: C.text, fontSize: 18, fontWeight: '800', marginTop: 8 },
  emptySub: { color: C.faint, fontSize: 15, marginTop: 4 },
  stickers: { flexDirection: 'row', paddingHorizontal: 10, paddingTop: 8, backgroundColor: C.bg },
  stick: { flex: 1, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  stickText: { fontFamily: F.pixel, color: C.onLime, fontSize: 11 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 220 },
  photoCell: { width: 106, height: 106, margin: 2, borderRadius: 12, overflow: 'hidden', backgroundColor: C.cardHi },
  photoOne: { width: 216, height: 216 },
  photoImg: { width: '100%', height: '100%' },
  photoMore: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  photoMoreText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  upText: { color: C.text, fontSize: 11, fontWeight: '800' },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '80%' },
  viewerHint: { color: C.sub, fontSize: 13, marginTop: 14 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 30 },
  input: { flex: 1, minHeight: 48, backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 24, paddingHorizontal: 18, paddingTop: 13, paddingBottom: 13, fontSize: 15, color: C.text, maxHeight: 120 },
  pollBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.cardHi, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  pollText: { fontSize: 22 },
  sendBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  sendOff: {},
  headText: { flex: 1, marginLeft: 12, marginRight: 8 },
  faces: { flexDirection: 'row' },
  face: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  faceOn: { borderWidth: 2, borderColor: C.green },
  faceText: { color: C.onLime, fontSize: 11, fontWeight: '800' },
  msgFace: { marginLeft: 0, marginRight: 8, marginBottom: 10 },
  bodyMine: { color: C.onLime, fontWeight: '800' },
  tabs: { flexDirection: 'row', paddingHorizontal: 18, gap: 8, marginBottom: 12 },
  tab: { height: 44, borderRadius: 22, paddingHorizontal: 13, backgroundColor: C.cardHi, justifyContent: 'center' },
  tabOn: { backgroundColor: C.lime },
  tabText: { color: C.text, fontSize: 13, fontWeight: '700' },
  tabTextOn: { color: C.onLime, fontWeight: '800' },
  tray: { paddingHorizontal: 18, paddingTop: 10, gap: 8 },
  trayRow: { flexDirection: 'row', gap: 8 },
  trayBtn: { flex: 1, height: 40, borderRadius: 20, backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  trayText: { color: C.text, fontSize: 13, fontWeight: '700' },
  plusBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.cardHi, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  plusOn: { backgroundColor: C.lime },
  plusText: { color: C.text, fontSize: 22, fontWeight: '600' },
  plusTextOn: { color: C.onLime },
  sendText: { color: C.onLime, fontSize: 22, fontWeight: '800' },
});

const inrPay = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
function PayCard({ party }) {
  if (!party) return null;
  const owing = (party.party_members || []).filter((m) => m.name !== 'Me' && Number(m.share) > 0);
  const paid = owing.filter((m) => m.paid_at);
  const total = owing.reduce((a, m) => a + Number(m.share), 0);
  const got = paid.reduce((a, m) => a + Number(m.share), 0);
  return (
    <View style={payStyles.card}>
      <Text style={payStyles.title}>💸 Settle up</Text>
      <Text style={payStyles.big}>{inrPay(got)} <Text style={payStyles.of}>of {inrPay(total)}</Text></Text>
      <View style={payStyles.track}>
        <View style={[payStyles.fill, { width: `${total ? (got / total) * 100 : 0}%` }]} />
      </View>
      {owing.map((m) => (
        <Text key={m.id} style={[payStyles.row, m.paid_at && payStyles.paid]}>
          {m.paid_at ? '✅' : '⏳'} {m.name} · {inrPay(m.share)}
        </Text>
      ))}
      <Text style={payStyles.hint}>Friends pay you by UPI from the invite link, then tap “I’ve paid”.</Text>
    </View>
  );
}
const payStyles = StyleSheet.create({
  card: { alignSelf: 'center', width: '88%', backgroundColor: 'rgba(52,211,153,0.1)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)', borderRadius: 18, padding: 14, marginVertical: 8 },
  title: { color: C.green, fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  big: { color: C.text, fontSize: 22, fontWeight: '800', marginTop: 4 },
  of: { color: C.faint, fontSize: 15, fontWeight: '600' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 8, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: C.green },
  row: { color: C.sub, fontSize: 15, marginTop: 3 },
  paid: { color: C.text },
  hint: { color: C.faint, fontSize: 11, marginTop: 8 },
});
