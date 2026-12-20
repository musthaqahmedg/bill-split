// 🔙 One back button for every inner page (20 Dec): a 36px glass circle with ‹,
// the same size as the circles in the approved tab headers (TabHeader).
// inline: for headers where it sits in a row next to the title (no space under it).
// Sits inside the screen's own TouchableOpacity, which handles the tap.
import { StyleSheet, View } from 'react-native';
import { Text } from '../services/SoraText';
import { C } from '../services/theme';

export default function BackDot({ inline }) {
  return (
    <View style={[styles.dot, inline && { marginBottom: 0 }]} accessibilityRole="button" accessibilityLabel="Back">
      <Text style={styles.arrow}>‹</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  arrow: { color: C.lime, fontSize: 28, lineHeight: 30, fontWeight: '800', marginTop: -3, marginLeft: -2 },
});
