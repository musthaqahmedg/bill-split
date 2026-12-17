// 🎨 Header used by Discover, Squad and Night Mode in the final designs (17 Dec):
// glowing 8 · big title + small line · lime avatar circle on the right.
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { C } from '../services/theme';

const EIGHT = require('../assets/images/eight.png');

export default function TabHeader({ title, sub, initial = '', onAvatar }) {
  return (
    <View style={styles.row}>
      <Image source={EIGHT} style={styles.eight} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={styles.sub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      <TouchableOpacity style={styles.avatar} onPress={onAvatar} disabled={!onAvatar} accessibilityLabel="Profile">
        <Text style={styles.avatarText}>{(initial || '🙂').slice(0, 1).toUpperCase()}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  eight: { width: 36, height: 36, marginLeft: -4, marginRight: 10 },
  title: { color: C.text, fontSize: 22, fontWeight: '800' },
  sub: { color: C.sub, fontSize: 11, marginTop: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.onLime, fontSize: 14, fontWeight: '800' },
});
