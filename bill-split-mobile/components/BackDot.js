// 🔙 One back button for every inner page: a 44px glass circle with ←, exactly as on
// pages 7 and 8 of the final designs (updated 22 Dec; was 36px with ‹).
// inline: for headers where it sits in a row next to the title (no space under it).
// Sits inside the screen's own TouchableOpacity, which handles the tap.
import { StyleSheet, View } from 'react-native';
import { Text } from '../services/SoraText';
import { C } from '../services/theme';

export default function BackDot({ inline }) {
  return (
    <View style={[styles.dot, inline && { marginBottom: 0 }]} accessibilityRole="button" accessibilityLabel="Back">
      <Text style={styles.arrow}>←</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  arrow: { color: C.text, fontSize: 22, lineHeight: 26, fontWeight: '700' },
});
