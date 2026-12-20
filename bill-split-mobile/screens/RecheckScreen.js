import { useState } from 'react';
import { Alert, InputAccessoryView, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import { guessKind, KINDS, nextKind } from '../services/kinds';
import KeyboardDone, { DONE_ID } from './KeyboardDone';
import { C, F } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import BillSteps from './BillSteps';

const DONE_BAR = 'recheckDone';

export default function RecheckScreen({ items, bill, onBack, onNext }) {
  const [rows, setRows] = useState(
    items.map((it) => ({
      name: it.name,
      qty: String(it.qty || 1),
      price: String(it.price),
      kind: it.kind || null, // null = guess from the name
      about: it.about || '',
      round: Number(it.round) || 1, // 🔁 which round this item came in (kept through editing)
    }))
  );
  const [total, setTotal] = useState(String(bill?.total || 0));

  const update = (i, field, value) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));

  const remove = (i) => {
    Alert.alert(
      'Remove this item?',
      `Remove "${rows[i].name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => setRows((prev) => prev.filter((_, idx) => idx !== i)),
        },
      ]
    );
  };

  const addRow = () => setRows((prev) => [...prev, { name: '', qty: '1', price: '', kind: null }]);

  const kindFor = (r) => r.kind || guessKind(r.name);
  const cycleKind = (i) => update(i, 'kind', nextKind(kindFor(rows[i])));

  const itemsTotal = rows.reduce((s, r) => s + (parseFloat(r.price) || 0), 0);
  const billTotal = parseFloat(total) || 0;
  const extras = billTotal - itemsTotal;
  const discount = Number(bill?.discount) || 0;

  const done = () => {
    Keyboard.dismiss();
    const clean = rows
      .map((r) => ({
        name: r.name.trim(),
        qty: parseInt(r.qty) || 1,
        rate: (parseFloat(r.price) || 0) / (parseInt(r.qty) || 1),
        price: parseFloat(r.price) || 0,
        kind: kindFor(r),
        about: r.about || '',
        ...(r.round > 1 ? { round: r.round } : {}),
      }))
      .filter((r) => r.name && r.price > 0);

    if (clean.length === 0) {
      Alert.alert('Nothing to split', 'Add at least one item with a price.');
      return;
    }

    const proceed = () => onNext(clean, { ...bill, total: billTotal });

    if (billTotal < itemsTotal - discount - 1) {
      Alert.alert(
        'Total looks low',
        `Items add up to ₹${itemsTotal.toFixed(2)}, but the bill total is ₹${billTotal.toFixed(2)}. If the bill had a discount, that's fine.`,
        [
          { text: 'Check again', style: 'cancel' },
          { text: 'Continue anyway', onPress: proceed },
        ]
      );
      return;
    }
    proceed();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <GlowBg />
      <TouchableOpacity onPress={onBack}>
        <BackDot />
      </TouchableOpacity>

      <BillSteps at={1} />
      <Text style={styles.title}>Check the bill</Text>
      <Text style={styles.sub}>Fix anything the scan got wrong. Tap a tag to change an item's type.</Text>

      <ScrollView
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {rows.map((r, i) => {
          const k = KINDS[kindFor(r)];
          return (
            <View key={i} style={styles.card}>
              <View style={styles.nameRow}>
                <TextInput
          inputAccessoryViewID={DONE_ID}
                  style={styles.name}
                  value={r.name}
                  onChangeText={(v) => update(i, 'name', v)}
                  placeholder="Item name"
                  placeholderTextColor={C.faint}
                  keyboardAppearance="dark"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                />
                <TouchableOpacity style={styles.kindTag} onPress={() => cycleKind(i)}>
                  <Text style={styles.kindText}>{k.emoji} {k.label}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.rowLine}>
                <View style={styles.qtyBox}>
                  <Text style={styles.label}>Qty</Text>
                  <TextInput
                    style={styles.qty}
                    value={r.qty}
                    onChangeText={(v) => update(i, 'qty', v)}
                    keyboardType="number-pad"
                    keyboardAppearance="dark"
                    inputAccessoryViewID={DONE_BAR}
                  />
                </View>
                <View style={styles.priceBox}>
                  <Text style={styles.label}>Rs</Text>
                  <TextInput
                    style={styles.price}
                    value={r.price}
                    onChangeText={(v) => update(i, 'price', v)}
                    keyboardType="decimal-pad"
                    keyboardAppearance="dark"
                    inputAccessoryViewID={DONE_BAR}
                  />
                </View>
                <TouchableOpacity onPress={() => remove(i)}>
                  <Text style={styles.remove}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <TouchableOpacity style={styles.addBtn} onPress={addRow}>
          <Text style={styles.addText}>+ Add an item</Text>
        </TouchableOpacity>

        <View style={styles.summary}>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Items add up to</Text>
            <Text style={styles.sumLabel}>₹{itemsTotal.toFixed(2)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Bill total</Text>
            <TextInput
              style={styles.totalInput}
              value={total}
              onChangeText={setTotal}
              keyboardType="decimal-pad"
              keyboardAppearance="dark"
              inputAccessoryViewID={DONE_BAR}
            />
          </View>
          <Text style={styles.extras}>
            {extras >= 0
              ? `₹${extras.toFixed(2)} tax, service & round-off - shared fairly`
              : `₹${Math.abs(extras).toFixed(2)} less than the items (discount or round-off) - shared fairly`}
          </Text>
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.button} onPress={done}>
        <Text style={styles.buttonText}>Looks right - continue</Text>
      </TouchableOpacity>

      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={DONE_BAR}>
          <View style={styles.doneBar}>
            <TouchableOpacity onPress={Keyboard.dismiss}>
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </InputAccessoryView>
      )}
      <KeyboardDone />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 60, paddingHorizontal: 22, paddingBottom: 30 },
  back: { color: C.accentSoft, fontSize: 16, marginBottom: 10 },
  title: { fontFamily: F.display, fontSize: 22, color: C.text },
  sub: { color: C.sub, fontSize: 15, marginTop: 4, marginBottom: 15 },
  list: { flex: 1 },
  card: { backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 12, marginBottom: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, fontSize: 16, fontWeight: '700', paddingVertical: 6, marginRight: 8, color: C.text },
  kindTag: { backgroundColor: C.cardHi, borderRadius: 14, paddingVertical: 5, paddingHorizontal: 10 },
  kindText: { fontSize: 13, color: C.text },
  rowLine: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', marginRight: 20 },
  priceBox: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  label: { color: C.faint, fontSize: 15, marginRight: 6 },
  qty: { borderBottomWidth: 1, borderBottomColor: C.border, minWidth: 40, fontSize: 16, paddingVertical: 4, textAlign: 'center', color: C.text },
  price: { borderBottomWidth: 1, borderBottomColor: C.border, minWidth: 80, fontSize: 16, paddingVertical: 4, color: C.text },
  remove: { color: C.red, fontSize: 15 },
  addBtn: { borderWidth: 1, borderColor: C.accent, borderStyle: 'dashed', borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 15 },
  addText: { color: C.accentSoft, fontSize: 15, fontWeight: '700' },
  summary: { backgroundColor: C.glass, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: C.border },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sumLabel: { fontSize: 15, fontWeight: '700', color: C.text },
  totalInput: { borderBottomWidth: 1, borderBottomColor: C.border, minWidth: 90, fontSize: 16, fontWeight: '700', paddingVertical: 2, textAlign: 'right', color: C.text },
  extras: { color: C.sub, fontSize: 13, marginTop: 4 },
  button: { backgroundColor: C.lime, padding: 16, borderRadius: 26, alignItems: 'center' },
  buttonText: { color: C.onLime, fontSize: 16, fontWeight: '800' },
  doneBar: { backgroundColor: C.glass, borderTopWidth: 1, borderTopColor: C.border, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'flex-end', borderWidth: 1, borderColor: C.border },
  doneText: { color: C.accentSoft, fontSize: 18, fontWeight: '700' },
});