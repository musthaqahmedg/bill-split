import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { myBlocks, unblock } from '../services/blocks';
import { C } from '../services/theme';

// ⚙️ Profile → 🚫 Blocked people: tap to open the list, Unblock anyone
export default function BlockedPeople() {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(null);

  const load = async () => {
    try { setList(await myBlocks()); } catch { setList([]); }
  };
  const toggle = () => {
    if (!open) load();
    setOpen(!open);
  };
  const ask = (b) => Alert.alert(`Unblock ${b.blocked_name || 'this person'}?`, 'You will see their chat messages again, and you can be friends again.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Unblock', onPress: async () => {
      try { await unblock(b.id); setList((l) => (l || []).filter((x) => x.id !== b.id)); } catch { Alert.alert('Could not unblock', 'Please try again.'); }
    } },
  ]);

  return (
    <View>
      <TouchableOpacity style={styles.row} onPress={toggle} activeOpacity={0.85}>
        <Text style={styles.emoji}>🚫</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Blocked people</Text>
          <Text style={styles.sub}>People whose messages you hid</Text>
        </View>
        <Text style={styles.chev}>{open ? '⌃' : '›'}</Text>
      </TouchableOpacity>
      {open ? (
        list === null ? <ActivityIndicator color={C.lime} style={{ marginBottom: 12 }} /> : list.length === 0 ? (
          <Text style={styles.empty}>Nobody blocked. To block someone, hold their message in a chat → 🚩.</Text>
        ) : list.map((b) => (
          <View key={b.id} style={styles.item}>
            <Text style={styles.name} numberOfLines={1}>{b.blocked_name || 'Someone'}</Text>
            <TouchableOpacity onPress={() => ask(b)} style={styles.unblock}>
              <Text style={styles.unblockText}>Unblock</Text>
            </TouchableOpacity>
          </View>
        ))
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 16, marginBottom: 12 },
  emoji: { fontSize: 22, marginRight: 12 },
  title: { color: C.text, fontSize: 15, fontWeight: '600' },
  sub: { color: C.faint, fontSize: 13, marginTop: 2 },
  chev: { color: C.faint, fontSize: 22 },
  empty: { color: C.sub, fontSize: 13, marginBottom: 12, paddingHorizontal: 4 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 16, marginBottom: 8 },
  name: { flex: 1, color: C.text, fontSize: 15, fontWeight: '600' },
  unblock: { backgroundColor: C.lime, borderRadius: 26, paddingVertical: 8, paddingHorizontal: 16 },
  unblockText: { color: C.onLime, fontSize: 13, fontWeight: '800' },
});
