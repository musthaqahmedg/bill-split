import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addExpense } from '../services/expenses';
import { shrink } from '../services/photos';
import { spendFromShot } from '../services/quickSpend';
import { supabase } from '../services/supabaseClient';
import { EXPENSE_CATS } from '../services/money';
import { C, F } from '../services/theme';
import { checkBudgetWarning } from '../services/budgetWarn';
import { alertAfterSpend, getPockets, pocketFor } from '../services/pockets';

// 💸 Log a spend in 2 taps: pick what, tap an amount (or type), done. Goes into the Vault.
const QUICK = [50, 100, 200, 500];

export default function QuickAdd({ visible, onClose, partyId = null, onSaved, initialCat = null, initialNote = '' }) {
  const [cat, setCat] = useState('cab');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false); // 📷 reading a payment screenshot
  const [shot, setShot] = useState(null); // { ref, from } from the screenshot
  const [pockets, setPockets] = useState([]); // 💰 which pocket this comes out of
  const [pocket, setPocket] = useState(null);
  const [pocketTouched, setPocketTouched] = useState(false);
  useEffect(() => {
    if (visible) {
      setAmount('');
      setNote(initialNote || '');
      setShot(null);
      setPocketTouched(false);
      if (initialCat) setCat(initialCat);
      getPockets().then((s) => setPockets(s.setup ? s.pockets : [])).catch(() => setPockets([]));
    }
  }, [visible]);
  // suggest a pocket from the category until the user picks one themselves
  useEffect(() => {
    if (!pocketTouched) setPocket(pocketFor(cat, pockets));
  }, [cat, pockets]);

  const save = async () => {
    if (!(Number(amount) > 0)) return Alert.alert('Amount?', 'Type how much you spent.');
    setSaving(true);
    try {
      await addExpense({ category: cat, amount, note, partyId, pocketId: pocket, ref: shot && shot.ref });
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (e) {}
      Keyboard.dismiss();
      onSaved && onSaved();
      setTimeout(checkBudgetWarning, 600); // ⚠️ 80% / 100% of the Night Budget
      if (pocket) alertAfterSpend(pocket, amount); // 💰 under 20% / empty
      onClose();
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
    } finally {
      setSaving(false);
    }
  };

  // 📷 Paid on GPay / PhonePe / Paytm? Pick the screenshot: amount, who and what get filled in.
  const fromScreenshot = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (res.canceled || !res.assets || !res.assets[0]) return;
      setReading(true);
      const small = await shrink(res.assets[0], 1000);
      const { data, error } = await supabase.functions.invoke('read-payment', { body: { image: small.base64 } });
      if (error) throw error;
      const s = spendFromShot(data);
      if (s.error) return Alert.alert('📷 Screenshot', s.error);
      setAmount(String(s.amount));
      setCat(s.cat);
      setNote(s.note);
      setShot({ ref: s.ref, from: s.from });
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (e) {}
      if (s.warn) Alert.alert('⏳ Pending payment', s.warn);
    } catch (e) {
      Alert.alert("Couldn't read the screenshot", e.message || 'Please try again.');
    } finally {
      setReading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>💸 Quick add</Text>
          <Text style={styles.sub}>Log a spend. It goes into your Vault, and only you see it.</Text>
          <TouchableOpacity style={styles.shotBtn} onPress={fromScreenshot} disabled={reading} activeOpacity={0.85}>
            {reading ? <ActivityIndicator color={C.lime} /> : <Text style={styles.shotText}>📷 From a payment screenshot</Text>}
          </TouchableOpacity>
          {shot && shot.from ? <Text style={styles.shotFrom}>✅ Read from screenshot · {shot.from}</Text> : null}
          <View style={styles.cats}>
            {Object.entries(EXPENSE_CATS).filter(([k]) => k !== 'split').map(([k, v]) => (
              <TouchableOpacity key={k} style={[styles.cat, cat === k && styles.catOn]} onPress={() => setCat(k)} activeOpacity={0.8}>
                <Text style={styles.catEmoji}>{v.emoji}</Text>
                <Text style={[styles.catText, cat === k && styles.catTextOn]}>{v.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {pockets.length ? (
            <>
              <Text style={styles.pLabel}>FROM POCKET</Text>
              <View style={styles.pRow}>
                {pockets.map((p) => (
                  <TouchableOpacity key={p.id} style={[styles.pChip, pocket === p.id && styles.pChipOn]} onPress={() => { setPocket(p.id); setPocketTouched(true); }}>
                    <Text style={[styles.pText, pocket === p.id && { color: C.onLime }]}>{p.emoji} {p.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
          <View style={styles.amountRow}>
            <Text style={styles.rupee}>₹</Text>
            <TextInput
              style={styles.amount}
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, '').slice(0, 7))}
              placeholder="0"
              placeholderTextColor={C.faint}
              keyboardType="number-pad"
              keyboardAppearance="dark"
            />
          </View>
          <View style={styles.quick}>
            {QUICK.map((q) => (
              <TouchableOpacity key={q} style={styles.quickBtn} onPress={() => setAmount(String(q))}>
                <Text style={styles.quickText}>₹{q}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.note} value={note} onChangeText={setNote} placeholder="Note (optional), e.g. Auto to Toddy shop" placeholderTextColor={C.faint} keyboardAppearance="dark" maxLength={80} />
          <TouchableOpacity style={styles.save} onPress={save} disabled={saving} activeOpacity={0.85}>
            {saving ? <ActivityIndicator color={C.onLime} /> : <Text style={styles.saveText}>Add {amount ? `₹${Number(amount).toLocaleString('en-IN')}` : ''} {EXPENSE_CATS[cat].emoji}</Text>}
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 12 },
  title: { fontFamily: F.display, color: C.text, fontSize: 18 },
  shotBtn: { borderWidth: 1, borderColor: C.lime, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 11, alignItems: 'center', marginBottom: 8 },
  shotText: { color: C.lime, fontSize: 14, fontWeight: '800' },
  shotFrom: { color: C.sub, fontSize: 12, marginBottom: 10, textAlign: 'center' },
  sub: { color: C.sub, fontSize: 13, marginTop: 4, marginBottom: 14 },
  cats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cat: { width: '23.5%', alignItems: 'center', backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 10, marginBottom: 8 },
  catOn: { borderColor: C.lime, backgroundColor: C.lime + '22' },
  catEmoji: { fontSize: 22 },
  catText: { color: C.sub, fontSize: 12, fontWeight: '700', marginTop: 3 },
  catTextOn: { color: C.text },
  pLabel: { fontFamily: F.pixel, color: C.sub, fontSize: 10, marginTop: 4, marginBottom: 6 },
  pRow: { flexDirection: 'row', flexWrap: 'wrap' },
  pChip: { backgroundColor: C.cardHi, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10, marginRight: 6, marginBottom: 6, borderWidth: 1, borderColor: C.border },
  pChipOn: { backgroundColor: C.lime, borderColor: C.lime },
  pText: { color: C.text, fontSize: 12, fontWeight: '700' },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  rupee: { color: C.sub, fontSize: 34, fontWeight: '700', marginRight: 4 },
  amount: { color: C.text, fontSize: 44, fontWeight: '900', width: '70%', textAlign: 'center' }, // fixed width: iOS doesn't grow the box when a quick amount is tapped
  quick: { flexDirection: 'row', justifyContent: 'center', marginTop: 6 },
  quickBtn: { backgroundColor: C.cardHi, borderRadius: 14, paddingVertical: 7, paddingHorizontal: 14, marginHorizontal: 4 },
  quickText: { color: C.text, fontSize: 14, fontWeight: '700' },
  note: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 12, color: C.text, fontSize: 14, marginTop: 14 },
  save: { backgroundColor: C.lime, borderRadius: 18, padding: 16, alignItems: 'center', marginTop: 12, overflow: 'hidden', borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' },
  saveText: { color: C.onLime, fontSize: 16, fontWeight: '800' },
});
