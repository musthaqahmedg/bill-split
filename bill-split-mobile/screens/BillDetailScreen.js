import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import { applySelfClaims, archiveBill, billToFlow, deleteBill, dismissSelfClaims, getBill, getBillPhones, getSelfClaims, setBillsSent, setNote, setSentAmount, setPaid, setPayer, listViewRequests, answerViewRequest } from '../services/bills';
import { buildBillMessage, payLink, personLines, unclaimed, waUrl } from '../services/billMessage';
import { savedPaidMap, transfers } from '../services/settle';
import PayUpiSheet from './PayUpiSheet';
import { getProfile } from '../services/profile';
import { show } from '../services/names';
import KeyboardDone, { DONE_ID } from './KeyboardDone';
import LoadError from '../components/LoadError';
import { C, F, BRAND } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import ItemInfo from './ItemInfo';
import RecapCard from './RecapCard';
import PocketPicker from '../components/PocketPicker';
import BillQR from '../components/BillQR';
import { alertAfterSpend, billPocketOf, getPockets, suggestBillPocket, tagBill } from '../services/pockets';
import { kindOf } from '../services/kinds';

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const money = (n) => '₹' + Number((Number(n) || 0).toFixed(2)).toLocaleString('en-IN');

export default function BillDetailScreen({ billId, onBack, onDeleted, onEdit, onAddRound }) {
  const [loadErr, setLoadErr] = useState(false);
  const [loadTry, setLoadTry] = useState(0);
  const [bill, setBill] = useState(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [infoItem, setInfoItem] = useState(null); // "What's this?" pop-up
  const [myUpi, setMyUpi] = useState('');
  const [payTo, setPayTo] = useState(null); // 💸 { to, amount, participantId } → Pay with UPI sheet // your UPI ID, added to Remind messages
  const [note, setNoteText] = useState(''); // a short note on the bill
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    getProfile().then((p) => setMyUpi((p && p.upi_id) || '')).catch(() => {});
  }, []);

  // 💰 which pocket your share comes out of
  const [pk, setPk] = useState(null); // { pockets, current }
  const [pkOpen, setPkOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false); // 📲 show QR to the table
  useEffect(() => {
    Promise.all([getPockets(), billPocketOf(billId)])
      .then(([st, current]) => st.setup && st.pockets.length && setPk({ pockets: st.pockets, current }))
      .catch(() => {});
  }, [billId]);

  // 🙋 friends who tagged their own items on the share link
  const [picks, setPicks] = useState([]);
  const [phones, setPhones] = useState({}); // 📤 name → WhatsApp number (from the plan's guest list)
  const [sendQ, setSendQ] = useState(null); // 📤 Send all: { ids, at }
  useEffect(() => {
    getSelfClaims(billId).then(setPicks).catch(() => {});
  }, [billId]);

  // 👀 "Can I see the full bill?" requests from friends on the QR page. You're the leader: you decide.
  const [viewReqs, setViewReqs] = useState([]);
  useEffect(() => {
    listViewRequests(billId).then(setViewReqs).catch(() => {});
  }, [billId, loadTry]);
  const answerView = async (r, ok) => {
    setViewReqs((list) => list.map((x) => (x.id === r.id ? { ...x, status: ok ? 'ok' : 'no' } : x)));
    try {
      await answerViewRequest(r.id, ok);
    } catch (e) {
      Alert.alert("Couldn't save that", 'Check your connection and try again.');
      listViewRequests(billId).then(setViewReqs).catch(() => {});
    }
  };

  useEffect(() => {
    getBill(billId)
      .then((b) => {
        setBill(b);
        setNoteText(b.note || '');
        setLoadErr(false);
      })
      .catch(() => setLoadErr(true));
  }, [billId, loadTry]);

  useEffect(() => {
    if (bill && bill.party_id) getBillPhones(bill.party_id).then(setPhones).catch(() => {});
  }, [bill && bill.party_id]);

  if (!bill && loadErr) return <LoadError what="this bill" onRetry={() => { setLoadErr(false); setLoadTry((n) => n + 1); }} onBack={onBack} />;
  if (!bill) {
    return (
      <View style={[styles.container, styles.center]}>
        <GlowBg />
        <ActivityIndicator size="large" color={C.accentSoft} />
      </View>
    );
  }

  const items = bill.bill_items || [];
  const participants = bill.bill_participants || [];
  const people = [...participants].sort((a, b) => b.amount_due - a.amount_due);
  const nameOf = Object.fromEntries(participants.map((p) => [p.id, p.name]));
  const myPart = Number((participants.find((p) => p.name === 'Me') || {}).amount_due) || 0;
  const itemsTotal = items.reduce((s, it) => s + Number(it.price), 0);
  const extras = Number(bill.total) - itemsTotal;
  const ratio = itemsTotal > 0 ? Number(bill.total) / itemsTotal : 0; // share incl. tax & service

  // Items this person had, and who paid for their part
  const itemsOf = (pid) =>
    items
      .map((it) => {
        const claim = (it.item_claims || []).find((c) => c.participant_id === pid);
        if (!claim) return null;
        const total = it.item_claims.reduce((s, c) => s + (c.units || 1), 0) || 1;
        const units = claim.units || 1;
        return { ...it, ways: it.item_claims.length, units, totalUnits: total, counted: total !== it.item_claims.length, share: (Number(it.price) * units) / total, paidBy: claim.paid_by || pid };
      })
      .filter(Boolean);

  // Friends this person covered, and how much (incl. tax & service)
  const coversOf = (pid) => {
    const out = {};
    items.forEach((it) => {
      const ways = (it.item_claims || []).reduce((s, c) => s + (c.units || 1), 0) || 1;
      (it.item_claims || []).forEach((c) => {
        if (c.paid_by === pid && c.participant_id !== pid) {
          out[c.participant_id] = (out[c.participant_id] || 0) + ((Number(it.price) * (c.units || 1)) / ways) * ratio;
        }
      });
    });
    return Object.entries(out);
  };

  // ---- 💳 Settle up: who paid the bill → who pays whom ----
  const notPaidYet = bill.paid_mode === 'unpaid';
  const dues = Object.fromEntries(participants.map((p) => [p.name, Number(p.amount_due) || 0]));
  const moves = notPaidYet ? [] : transfers(dues, savedPaidMap(bill, participants));
  const byName = Object.fromEntries(participants.map((p) => [p.name, p]));
  const outOf = (name) => moves.filter((m) => m.from === name);
  const inOf = (name) => moves.filter((m) => m.to === name);
  const owes = (p) => outOf(p.name).length > 0;
  const toCollect = people.filter(owes);
  const paidList = toCollect.filter((p) => p.paid_at);
  const stillToCollect = moves.filter((m) => !(byName[m.from] && byName[m.from].paid_at)).reduce((s, m) => s + m.amount, 0);
  const who = (n) => (n === 'Me' ? 'you' : n);

  const markPayer = async (name) => {
    try {
      await setPayer(bill.id, participants, name, bill.total);
      setBill(await getBill(bill.id));
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
    }
  };

  const togglePaid = async (p) => {
    const paid = !p.paid_at;
    const stamp = paid ? new Date().toISOString() : null;
    // Update the screen straight away, then save
    setBill((b) => ({
      ...b,
      bill_participants: b.bill_participants.map((x) => (x.id === p.id ? { ...x, paid_at: stamp } : x)),
    }));
    try {
      await setPaid(p.id, paid);
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
      setBill((b) => ({
        ...b,
        bill_participants: b.bill_participants.map((x) => (x.id === p.id ? { ...x, paid_at: p.paid_at } : x)),
      }));
    }
  };

  const remind = (p) => {
    const lines = outOf(p.name).map((m) =>
      m.to === 'Me'
        ? `${inr(m.amount)} to me${myUpi ? ` (UPI: ${myUpi})` : ''}`
        : `${inr(m.amount)} to ${m.to}`
    );
    Share.share({
      message: `Hey ${p.name}! 👋 For ${bill.title || 'last night'}, please pay ${lines.join(' and ')} 🙏`,
    });
  };

  // 💸 One message for everyone who still owes, with the link to pay
  const requestAll = () => {
    const due = moves.filter((m) => !(byName[m.from] && byName[m.from].paid_at));
    if (!due.length) return;
    Share.share({
      message:
        `💸 ${bill.title || 'Last night'}: settle-up time 🙏\n` +
        due.map((m) => `• ${show(m.from)} → ${m.to === 'Me' ? 'me' : show(m.to)}: ${inr(m.amount)}`).join('\n') +
        (myUpi ? `\n\nUPI: ${myUpi}` : '') +
        `\n\nSee your share and pay here 👇\n${BRAND.site}/b/${bill.share_token}`,
    });
  };

  // ---- 📤 Send each friend their own bill on WhatsApp ----
  const owedToMe = (p) => Math.round(outOf(p.name).filter((m) => m.to === 'Me').reduce((s, m) => s + m.amount, 0) * 100) / 100;
  const sendable = bill.paid_mode === 'unpaid' ? [] : people.filter((p) => p.name !== 'Me' && !p.paid_at && owedToMe(p) > 0);
  const left = unclaimed(items);
  const dateShort = new Date(bill.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const phoneOf = (p) => phones[String(p.name).trim().toLowerCase()] || '';
  const messageFor = (p) =>
    buildBillMessage({
      title: bill.title || bill.restaurant,
      date: dateShort,
      name: show(p.name),
      lines: personLines(items, p.id),
      total: owedToMe(p),
      link: payLink(p.id),
      upi: myUpi,
    });
  const markSent = () => {
    if (bill.sent_at) return;
    setBill((b) => ({ ...b, sent_at: new Date().toISOString() }));
    setBillsSent(bill.id, true).catch(() => {});
  };
  const saveAmount = (p) => setSentAmount(p.id, owedToMe(p)).catch(() => {});
  const copyBill = (p) => { saveAmount(p); Share.share({ message: messageFor(p) }); markSent(); };
  const sendBill = (p) => {
    saveAmount(p);
    const text = messageFor(p);
    Linking.openURL(waUrl(phoneOf(p), text)).catch(() => Share.share({ message: text }));
    markSent();
  };
  const askUpiFirst = (go) =>
    myUpi ? go() : Alert.alert('Add your UPI ID first?', 'So friends can pay you straight away. You can still send without it.', [
      { text: 'Send anyway', onPress: go },
      { text: 'Add UPI ID', onPress: () => setQrOpen(true) },
    ]);
  const startSendAll = () => askUpiFirst(() => setSendQ({ ids: sendable.map((p) => p.id), at: 0 }));
  const sendNext = () => {
    const p = participants.find((x) => x.id === sendQ.ids[sendQ.at]);
    if (p) sendBill(p);
    setSendQ((q) => (q.at + 1 < q.ids.length ? { ...q, at: q.at + 1 } : null));
  };

  // Guest link: friends open it in the browser, see their share and pay with UPI
  const shareLink = () =>
    Share.share({
      message: `🌙 ${bill.title || 'Our night out'}: see what you had and pay your share here 👇\n${BRAND.site}/b/${bill.share_token}\n\nSomething wrong? Tap your name → 🙋 Tag what you had`,
    });

  const confirmDelete = () =>
    Alert.alert('Delete this bill?', "This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteBill(bill.id);
            onDeleted();
          } catch (e) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);

  // Once anyone has paid, the bill is a money record: archive instead of delete
  const archived = bill.status === 'archived';
  const anyPaid = participants.some((p) => p.paid_at);

  const confirmArchive = () =>
    Alert.alert(
      'Archive this bill?',
      'It moves off your home screen into Archived. Nothing is deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          onPress: async () => {
            try {
              await archiveBill(bill.id, true);
              onDeleted();
            } catch (e) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ]
    );

  const unarchive = async () => {
    try {
      await archiveBill(bill.id, false);
      setBill((b) => ({ ...b, status: 'split' }));
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  // Note: save only when it changed
  const noteChanged = note.trim() !== (bill.note || '');
  const saveNote = async () => {
    setSavingNote(true);
    try {
      await setNote(bill.id, note);
      setBill((b) => ({ ...b, note: note.trim() || null }));
    } catch (e) {
      Alert.alert("Couldn't save note", e.message);
    } finally {
      setSavingNote(false);
    }
  };

  const doEdit = () => onEdit(billToFlow(bill), bill.id);
  // 🔒 Bills already sent: unlock first, then resend after editing
  const startEdit = () =>
    bill.sent_at
      ? Alert.alert('Bills already sent 🔒', "Friends already have their amounts. Unlock and edit? You'll need to send the bills again.", [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Unlock & edit', onPress: async () => { try { await setBillsSent(bill.id, false); } catch (e) {} doEdit(); } },
        ])
      : doEdit();
  const taggers = [...new Set(picks.map((p) => (participants.find((x) => x.id === p.participant_id) || {}).name).filter(Boolean))];
  const reviewPicks = () => onEdit(applySelfClaims(billToFlow(bill), bill, picks), bill.id, 'items');
  const dismissPicks = () =>
    Alert.alert('Ignore their picks?', 'The bill stays as it is.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Ignore', style: 'destructive', onPress: () => dismissSelfClaims(bill.id).then(() => setPicks([])).catch((e) => Alert.alert('Error', e.message)) },
    ]);

  const when = new Date(bill.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <GlowBg />
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onBack}>
          <BackDot inline />
        </TouchableOpacity>
        {!archived && (
          <TouchableOpacity onPress={startEdit}>
            <Text style={styles.edit}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.title}>{bill.title || 'Night out'}</Text>
      <Text style={styles.meta}>
        {when}{bill.bill_no ? `  ·  Bill ${bill.bill_no}` : ''}
      </Text>

      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {archived && (
          <View style={styles.archivedBox}>
            <Text style={styles.archivedText}>📦 Archived</Text>
            <TouchableOpacity onPress={unarchive}>
              <Text style={styles.unarchive}>Move back to home</Text>
            </TouchableOpacity>
          </View>
        )}

        {taggers.length > 0 && !archived ? (
          <View style={styles.tagBox}>
            <Text style={styles.tagTitle}>🙋 {taggers.map(show).join(', ')} tagged what they had</Text>
            <Text style={styles.tagSub}>Review it, and the split updates with their picks. Nothing changes until you save.</Text>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <TouchableOpacity style={styles.markBtn} onPress={reviewPicks}>
                <Text style={styles.markText}>Review & update</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.remindBtn} onPress={dismissPicks}>
                <Text style={styles.remindText}>Ignore</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={styles.summary}>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Items</Text>
            <Text style={styles.sumLabel}>{money(itemsTotal)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Tax, service & round-off</Text>
            <Text style={styles.sumLabel}>{money(extras)}</Text>
          </View>
          <View style={[styles.sumRow, styles.sumTotal]}>
            <Text style={styles.sumBold}>Bill total</Text>
            <Text style={styles.sumBold}>{money(bill.total)}</Text>
          </View>
        </View>

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>📝 Note</Text>
          <TextInput
          inputAccessoryViewID={DONE_ID}
            style={styles.noteInput}
            value={note}
            onChangeText={setNoteText}
            placeholder="e.g. Arun's birthday 🎂, pay by Sunday"
            placeholderTextColor={C.faint}
            keyboardAppearance="dark"
            multiline
            maxLength={300}
          />
          {noteChanged && (
            <TouchableOpacity style={styles.noteSave} onPress={saveNote} disabled={savingNote}>
              <Text style={styles.noteSaveText}>{savingNote ? 'Saving…' : 'Save note'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {pk && myPart > 0 ? (() => {
          const cur = pk.pockets.find((p) => p.id === pk.current);
          return (
            <TouchableOpacity style={styles.pocketRow} onPress={() => setPkOpen(true)} activeOpacity={0.8}>
              <Text style={styles.pocketText}>💰 {cur ? `Your ₹${Math.round(myPart).toLocaleString('en-IN')} came out of ${cur.emoji} ${cur.name}` : `Put your ₹${Math.round(myPart).toLocaleString('en-IN')} in a pocket`}</Text>
              <Text style={styles.pocketGo}>{cur ? 'Change ›' : 'Pick ›'}</Text>
            </TouchableOpacity>
          );
        })() : null}

        {bill.share_token && participants.some((p) => p.name !== 'Me') ? (
          <TouchableOpacity style={styles.qrBtn} onPress={() => setQrOpen(true)} activeOpacity={0.85}>
            <Text style={styles.qrBtnText}>📲 SHOW QR TO THE TABLE</Text>
            <Text style={styles.qrBtnSub}>Friends scan, see their share and pay. No app needed.</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.recapBtn, styles.half]} onPress={shareLink}>
            <Text style={styles.recapText}>🔗 Share link</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.recapBtn, styles.half, styles.recapAlt]} onPress={() => setRecapOpen(true)}>
            <Text style={styles.recapText}>🎉 Recap card</Text>
          </TouchableOpacity>
        </View>

        {!archived && (
          <TouchableOpacity style={styles.roundBtn} onPress={() => onAddRound(billToFlow(bill), bill.id)}>
            <Text style={styles.roundText}>➕ Add a round</Text>
            <Text style={styles.roundHint}>Scan another receipt from the same night</Text>
          </TouchableOpacity>
        )}

        {notPaidYet ? (
          <View style={styles.settle}>
            <Text style={styles.settleTitle}>⏳ Not paid yet</Text>
            <Text style={styles.settleNote}>Once the bill is paid, tap who paid it:</Text>
            <View style={styles.payerChips}>
              {participants.map((p) => (
                <TouchableOpacity key={p.id} style={styles.payerChip} onPress={() => markPayer(p.name)}>
                  <Text style={styles.payerChipText}>💳 {show(p.name)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : toCollect.length > 0 ? (
          <View style={styles.settle}>
            <View style={styles.settleTop}>
              <Text style={styles.settleTitle}>💸 Settle up</Text>
              <Text style={styles.settleCount}>{paidList.length} of {toCollect.length} settled</Text>
            </View>
            <View style={styles.segs}>
              {toCollect.map((p) => (
                <View key={p.id || p.name} style={[styles.seg, p.paid_at && styles.segOn]} />
              ))}
            </View>
            {moves.map((m) => {
              const done = byName[m.from] && byName[m.from].paid_at;
              return (
                <Text key={m.from + m.to} style={[styles.move, done && styles.moveDone]}>
                  {done ? '✅' : '⏳'} {show(m.from)} → {who(m.to)} · {inr(m.amount)}
                </Text>
              );
            })}
            <Text style={styles.settleNote}>
              {stillToCollect > 0 ? `${inr(stillToCollect)} still to settle` : "Everyone's settled 🎉"}
            </Text>
            {stillToCollect > 0 && bill.share_token ? (
              <TouchableOpacity style={styles.requestBtn} onPress={requestAll} activeOpacity={0.85}>
                <Text style={styles.requestText}>💸 SEND REQUESTS</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {viewReqs.filter((r) => r.status === 'new').length > 0 ? (
          <View style={styles.sendCard} testID="view-requests">
            <Text style={styles.sendTitle}>👀 WANT TO SEE THE FULL BILL</Text>
            <Text style={styles.sendSub}>You paid, so you decide. Yes = they see everyone's share.</Text>
            {viewReqs.filter((r) => r.status === 'new').map((r) => (
              <View key={r.id} style={styles.reqRow}>
                <Text style={styles.reqName}>{r.name}</Text>
                <TouchableOpacity style={styles.reqYes} onPress={() => answerView(r, true)} activeOpacity={0.85} accessibilityRole="button">
                  <Text style={styles.reqYesText}>Allow</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.reqNo} onPress={() => answerView(r, false)} activeOpacity={0.85} accessibilityRole="button">
                  <Text style={styles.reqNoText}>Not now</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        {sendable.length > 0 ? (
          <View style={styles.sendCard}>
            <Text style={styles.sendTitle}>📤 SEND EACH FRIEND THEIR BILL</Text>
            <Text style={styles.sendSub}>{bill.sent_at ? '🔒 Sent · amounts locked' : 'Each friend gets only their own amount, with your UPI ID'}</Text>
            {left.count > 0 ? (
              <Text style={styles.unclaimed}>⚠️ {inr(left.amount)} not claimed by anyone ({left.count} item{left.count > 1 ? 's' : ''})</Text>
            ) : null}
            {sendQ ? (
              <View style={styles.queueRow}>
                <TouchableOpacity style={styles.sendAllBtn} onPress={sendNext} activeOpacity={0.85}>
                  <Text style={styles.sendAllText}>Next: {show(nameOf[sendQ.ids[sendQ.at]])} → Send ({sendQ.at + 1}/{sendQ.ids.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSendQ(null)}><Text style={styles.queueStop}>Stop</Text></TouchableOpacity>
              </View>
            ) : sendable.length > 1 ? (
              <TouchableOpacity style={styles.sendAllBtn} onPress={startSendAll} activeOpacity={0.85}>
                <Text style={styles.sendAllText}>📲 SEND ALL ON WHATSAPP</Text>
              </TouchableOpacity>
            ) : null}
            {sendable.map((p) => (
              <View key={'send' + p.id} style={styles.sendRow}>
                <Text style={styles.sendName} numberOfLines={1}>{show(p.name)} · {inr(owedToMe(p))}</Text>
                {phoneOf(p) ? null : (
                  <TouchableOpacity style={styles.copyBtn} onPress={() => copyBill(p)}>
                    <Text style={styles.copyText}>Copy message</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.sendBtn} onPress={() => askUpiFirst(() => sendBill(p))}>
                  <Text style={styles.sendText}>Send bill</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.tapHint}>Tap any item to see what it is 🔍</Text>

        {people.map((p) => {
          const mine = itemsOf(p.id);
          const covers = coversOf(p.id);
          const fullyCovered = mine.length > 0 && mine.every((it) => it.paidBy !== p.id);
          return (
            <View key={p.id} style={[styles.card, fullyCovered && styles.coveredCard]}>
              <View style={styles.cardTop}>
                <Text style={styles.name}>{show(p.name)}{p.joined_by_link ? '  🙋 joined by QR' : ''}</Text>
                {fullyCovered && Number(p.amount_due) === 0
                  ? <Text style={styles.coveredPay}>Covered 💛</Text>
                  : <Text style={styles.pay}>{inr(p.amount_due)}</Text>}
              </View>

              {Number(p.tip_amount) > 0 ? <Text style={styles.gets}>💁 Adds a {inr(p.tip_amount)} tip for the staff</Text> : null}
              {inOf(p.name).length > 0 ? (
                <Text style={styles.gets}>💳 Paid the bill · gets back {inr(inOf(p.name).reduce((a, m) => a + m.amount, 0))}</Text>
              ) : null}
              {outOf(p.name).map((m) => (
                <Text key={m.to} style={styles.owesLine}>→ {p.name === 'Me' ? 'You pay' : 'Pays'} {who(m.to)} {inr(m.amount)}</Text>
              ))}

              {mine.map((it) => (
                <Text key={it.id} style={styles.line} onPress={() => setInfoItem(it)}>
                  {it.quantity > 1 ? `${it.quantity} × ` : ''}{it.name}
                  {it.counted ? `  (had ${it.units} of ${it.totalUnits})` : it.ways > 1 ? `  (shared ${it.ways} ways)` : ''}  ·  {money(it.share)}
                  {it.paidBy !== p.id && nameOf[it.paidBy]
                    ? <Text style={styles.paidBy}>{`  ${show(nameOf[it.paidBy])} ${nameOf[it.paidBy] === 'Me' ? 'pay' : 'pays'} 💛`}</Text>
                    : null}
                </Text>
              ))}
              {mine.length === 0 && <Text style={styles.line}>Didn't claim anything</Text>}

              {covers.map(([fid, amt]) => (
                <Text key={fid} style={styles.covering}>
                  💛 Covering {show(nameOf[fid])}  ·  +{money(amt)}
                </Text>
              ))}

              {owes(p) && (
                <View style={styles.payRow}>
                  {p.paid_at ? (
                    <TouchableOpacity style={styles.paidBtn} onPress={() => togglePaid(p)}>
                      <Text style={styles.paidText}>✅ Paid</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      {p.name === 'Me' ? outOf('Me').map((m) => (
                        <TouchableOpacity key={'pay' + m.to} style={styles.upiBtn} onPress={() => setPayTo({ to: m.to, amount: m.amount, participantId: byName[m.to] ? byName[m.to].id : null })} activeOpacity={0.85}>
                          <Text style={styles.upiText}>💸 Pay {inr(m.amount)}{outOf('Me').length > 1 ? ` to ${show(m.to)}` : ''} with UPI</Text>
                        </TouchableOpacity>
                      )) : null}
                      {p.paid_claimed_at && p.name !== 'Me' ? <Text style={styles.saysPaid}>💸 Says paid</Text> : null}
                      <TouchableOpacity style={[styles.markBtn, p.paid_claimed_at && p.name !== 'Me' && styles.receivedBtn]} onPress={() => togglePaid(p)}>
                        <Text style={[styles.markText, p.paid_claimed_at && p.name !== 'Me' && { color: C.onLime }]}>{p.name === 'Me' ? "I've paid" : p.paid_claimed_at ? 'Received ✓' : 'Mark paid'}</Text>
                      </TouchableOpacity>
                      {p.name !== 'Me' ? (
                        <TouchableOpacity style={styles.remindBtn} onPress={() => remind(p)}>
                          <Text style={styles.remindText}>Remind</Text>
                        </TouchableOpacity>
                      ) : null}
                    </>
                  )}
                </View>
              )}
            </View>
          );
        })}

        {archived ? null : anyPaid ? (
          <TouchableOpacity onPress={confirmArchive} style={styles.deleteBtn}>
            <Text style={styles.archiveText}>Archive this bill</Text>
            <Text style={styles.archiveHint}>Someone has paid, so this bill can't be deleted</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={confirmDelete} style={styles.deleteBtn}>
            <Text style={styles.deleteText}>Delete this bill</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      <PayUpiSheet
        visible={!!payTo}
        onClose={() => setPayTo(null)}
        to={payTo ? payTo.to : ''}
        amount={payTo ? payTo.amount : 0}
        note={bill.restaurant || 'Bill split'}
        participantId={payTo ? payTo.participantId : null}
        shareToken={bill.share_token}
        isCreator={false}
        onPaid={() => { const me = byName.Me; if (me && !me.paid_at) togglePaid(me); }}
      />

      <RecapCard bill={bill} visible={recapOpen} onClose={() => setRecapOpen(false)} />
      <BillQR visible={qrOpen} token={bill.share_token} title={bill.title || bill.restaurant} byItems={items.length > 0} mePaid={(bill.paid_mode || 'me') === 'me'} onClose={() => { setQrOpen(false); getProfile().then((p) => setMyUpi((p && p.upi_id) || '')).catch(() => {}); }} />
      {pk ? (
        <PocketPicker
          visible={pkOpen} amount={myPart} pockets={pk.pockets} current={pk.current}
          suggested={suggestBillPocket({ title: bill.title || '', items: items.map((it) => ({ price: it.price, kind: kindOf(it) })) }, pk.pockets)}
          onPick={async (id) => { try { await tagBill(billId, id); setPk({ ...pk, current: id }); if (id !== pk.current) alertAfterSpend(id, myPart); } catch (e) { Alert.alert("Couldn't save", e.message); } setPkOpen(false); }}
          onSkip={async () => { if (pk.current) { try { await tagBill(billId, null); setPk({ ...pk, current: null }); } catch (e) {} } setPkOpen(false); }}
        />
      ) : null}
      <ItemInfo item={infoItem} onClose={() => setInfoItem(null)} />
      <KeyboardDone />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  reqName: { flex: 1, color: C.text, fontSize: 16, fontWeight: '800' },
  reqYes: { backgroundColor: C.lime, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 16 },
  reqYesText: { color: C.onLime, fontWeight: '800', fontSize: 15 },
  reqNo: { borderWidth: 1, borderColor: C.border, backgroundColor: C.glass, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14 },
  reqNoText: { color: C.sub, fontWeight: '700', fontSize: 15 },
  sendCard: { backgroundColor: C.glass, borderRadius: 20, padding: 16, marginTop: 14, borderWidth: 1, borderColor: C.lime },
  sendTitle: { color: C.lime, fontSize: 13, fontWeight: '700' },
  sendSub: { color: C.sub, fontSize: 13, marginTop: 4 },
  unclaimed: { color: C.amber, fontFamily: F.bold, fontSize: 13, marginTop: 8 },
  sendAllBtn: { flex: 1, backgroundColor: C.lime, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  sendAllText: { color: C.onLime, fontFamily: F.display, fontSize: 15 },
  queueRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  queueStop: { color: C.sub, fontFamily: F.bold, fontSize: 15, marginTop: 10 },
  sendRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  sendName: { flex: 1, color: C.text, fontFamily: F.bold, fontSize: 15 },
  sendBtn: { backgroundColor: '#25D366', height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14 },
  sendText: { color: C.onLime, fontFamily: F.display, fontSize: 13 },
  copyBtn: { height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.glass },
  copyText: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  qrBtn: { backgroundColor: C.lime, borderRadius: 26, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  qrBtnText: { color: C.onLime, fontSize: 16, fontWeight: '900' },
  qrBtnSub: { color: C.onLime, fontSize: 13, fontWeight: '600', marginTop: 3, opacity: 0.8 },
  pocketRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14, marginTop: 12 },
  pocketText: { color: C.text, fontSize: 15, fontWeight: '700', flex: 1, marginRight: 10 },
  pocketGo: { color: C.lime, fontSize: 15, fontWeight: '800' },
  saysPaid: { color: C.lime, fontSize: 13, fontWeight: '800', marginRight: 8, marginBottom: 6 },
  receivedBtn: { backgroundColor: C.lime, borderColor: C.lime },
  upiBtn: { backgroundColor: C.lime, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14, marginRight: 8, marginBottom: 6 },
  upiText: { color: C.onLime, fontSize: 15, fontWeight: '900' },
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 60, paddingHorizontal: 22 },
  center: { justifyContent: 'center', alignItems: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  back: { color: C.accentSoft, fontSize: 16 },
  edit: { color: C.lime, fontSize: 13, fontWeight: '800', height: 36, lineHeight: 34, paddingHorizontal: 16, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: C.glass },
  title: { fontFamily: F.display, fontSize: 22, color: C.text },
  meta: { color: C.faint, fontSize: 13, marginTop: 4, marginBottom: 15 },
  list: { flex: 1 },
  summary: { backgroundColor: C.glass, borderRadius: 16, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: C.border },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sumLabel: { color: C.sub, fontSize: 15 },
  sumTotal: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, marginTop: 4, marginBottom: 0 },
  sumBold: { fontSize: 16, fontWeight: '800', color: C.text },
  card: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 16, marginBottom: 12 },
  coveredCard: { borderColor: C.pink, backgroundColor: C.pinkBg },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  name: { fontSize: 18, fontWeight: '800', color: C.text },
  pay: { fontSize: 22, fontWeight: '800', color: C.accentSoft },
  coveredPay: { fontSize: 18, fontWeight: '800', color: C.pink },
  line: { color: C.sub, fontSize: 15, marginBottom: 3 },
  paidBy: { color: C.pink, fontWeight: '600' },
  covering: { color: C.pink, fontSize: 15, fontWeight: '700', marginTop: 6 },
  settle: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 16, marginBottom: 15 },
  segs: { flexDirection: 'row', marginTop: 12, marginBottom: 6 },
  seg: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.cardHi, marginRight: 4 },
  segOn: { backgroundColor: C.lime },
  requestBtn: { backgroundColor: C.pink, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  requestText: { color: C.onLime, fontSize: 15, fontWeight: '900' },
  settleTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settleTitle: { fontSize: 13, fontWeight: '700', color: C.pink },
  settleCount: { fontSize: 15, fontWeight: '800', color: C.text },
  barBg: { height: 8, backgroundColor: C.greenBg, borderRadius: 4, marginTop: 10, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: C.green, borderRadius: 4 },
  settleNote: { color: C.sub, fontSize: 13, marginTop: 8 },
  tagBox: { backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.accent, borderRadius: 16, padding: 14, marginBottom: 15 },
  tagTitle: { color: C.text, fontSize: 13, fontWeight: '700' },
  tagSub: { color: C.sub, fontSize: 13, marginTop: 4 },
  move: { color: C.text, fontSize: 15, marginTop: 6 },
  moveDone: { color: C.faint, textDecorationLine: 'line-through' },
  payerChips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  payerChip: { backgroundColor: C.green, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  payerChipText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  gets: { color: C.green, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  owesLine: { color: C.amber, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  payRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10 },
  markBtn: { backgroundColor: C.green, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14, marginRight: 8 },
  markText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  remindBtn: { borderWidth: 1, borderColor: C.green, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14 },
  remindText: { color: C.green, fontSize: 15, fontWeight: '700' },
  paidBtn: { backgroundColor: C.greenBg, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14 },
  paidText: { color: C.green, fontSize: 15, fontWeight: '700' },
  deleteBtn: { alignItems: 'center', paddingVertical: 20, marginBottom: 30 },
  deleteText: { color: C.red, fontSize: 16 },
  archiveText: { color: C.accentSoft, fontSize: 16, fontWeight: '700' },
  archiveHint: { color: C.faint, fontSize: 13, marginTop: 4 },
  archivedBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.glass, borderRadius: 16, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  archivedText: { fontSize: 15, fontWeight: '700', color: C.sub },
  unarchive: { color: C.accentSoft, fontSize: 15, fontWeight: '700' },
  recapBtn: { backgroundColor: C.lime, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  recapText: { color: C.onLime, fontSize: 16, fontWeight: '800' },
  actionRow: { flexDirection: 'row', marginBottom: 15 },
  half: { flex: 1, marginBottom: 0 },
  recapAlt: { backgroundColor: C.cardHi, marginLeft: 10 },
  roundBtn: { borderWidth: 1, borderColor: C.accent, borderStyle: 'dashed', borderRadius: 26, paddingVertical: 14, alignItems: 'center', marginBottom: 15 },
  roundText: { color: C.accentSoft, fontSize: 16, fontWeight: '800' },
  roundHint: { color: C.faint, fontSize: 13, marginTop: 4 },
  noteBox: { backgroundColor: C.glass, borderRadius: 16, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: C.border },
  noteTitle: { fontSize: 13, fontWeight: '700', color: C.text, marginBottom: 8 },
  noteInput: { color: C.text, fontSize: 15, minHeight: 44, borderWidth: 1, borderColor: C.border, backgroundColor: C.glass, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12 },
  noteSave: { alignSelf: 'flex-end', backgroundColor: C.lime, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 16, marginTop: 10 },
  noteSaveText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  tapHint: { color: C.faint, fontSize: 13, marginBottom: 10, textAlign: 'center' },
});