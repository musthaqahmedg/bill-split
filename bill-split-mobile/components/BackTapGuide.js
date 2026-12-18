import * as ExpoLinking from 'expo-linking';
import { Modal, Platform, Pressable, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../services/SoraText';
import { BRAND, C, F } from '../services/theme';

// ⚡ How to add a spend without opening the app: iPhone Back Tap → Shortcut → our spend link.
export default function BackTapGuide({ visible, onClose }) {
  const link = ExpoLinking.createURL('spend');
  const askLink = ExpoLinking.createURL('spend', { queryParams: { amount: 'AMOUNT' } });
  const copy = (text) => Share.share({ message: text }).catch(() => {});
  const ios = Platform.OS === 'ios';
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose}>
        <Pressable style={s.sheet}>
          <ScrollView>
            <Text style={s.title}>⚡ Add a spend in one tap</Text>
            <Text style={s.sub}>Double-tap the back of your phone and {BRAND.name}'s Quick add opens. No hunting for the app.</Text>
            {ios ? (
              <>
                <Text style={s.step}>1. Copy your link</Text>
                <TouchableOpacity style={s.btn} onPress={() => copy(link)} activeOpacity={0.85}>
                  <Text style={s.btnText}>📋 Copy link</Text>
                </TouchableOpacity>
                <Text style={s.link} selectable>{link}</Text>
                <Text style={s.step}>2. Make a Shortcut</Text>
                <Text style={s.body}>Open the Shortcuts app → tap + → Add Action → search “Open URLs” → paste the link → name it “{BRAND.name} spend” → Done.</Text>
                <Text style={s.step}>3. Turn on Back Tap</Text>
                <Text style={s.body}>Settings → Accessibility → Touch → Back Tap → Double Tap → pick “{BRAND.name} spend”.</Text>
                <Text style={s.done}>✅ Now double-tap the back of your phone.</Text>
                <Text style={s.step}>Want it to ask the amount first?</Text>
                <Text style={s.body}>In the Shortcut, add “Ask for Input” (Number) before “Open URLs”, use this link and swap AMOUNT for “Provided Input”. It saves straight away.</Text>
                <TouchableOpacity style={s.btnGhost} onPress={() => copy(askLink)} activeOpacity={0.85}>
                  <Text style={s.btnGhostText}>📋 Copy the amount link</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={s.body}>On Android, long-press the {BRAND.name} icon → “Add a spend”. This comes with the full app from the Play Store.</Text>
                <Text style={s.body}>Until then, tap the + in the middle of the tab bar → Add a spend.</Text>
              </>
            )}
            <TouchableOpacity onPress={onClose} style={s.close}>
              <Text style={s.closeText}>Got it</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, maxHeight: '88%' },
  title: { fontFamily: F.display, color: C.text, fontSize: 22 },
  sub: { color: C.sub, fontSize: 15, marginTop: 6, lineHeight: 20 },
  step: { color: C.lime, fontSize: 13, fontWeight: '900', letterSpacing: 0.5, marginTop: 18 },
  body: { color: C.text, fontSize: 15, lineHeight: 21, marginTop: 6 },
  link: { color: C.faint, fontSize: 11, marginTop: 6 },
  done: { color: C.text, fontSize: 15, fontWeight: '800', marginTop: 16 },
  btn: { backgroundColor: C.lime, borderRadius: 14, padding: 12, alignItems: 'center', marginTop: 8 },
  btnText: { color: C.onLime, fontWeight: '900', fontSize: 15 },
  btnGhost: { borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 11, alignItems: 'center', marginTop: 8 },
  btnGhostText: { color: C.text, fontWeight: '800', fontSize: 15 },
  close: { alignItems: 'center', padding: 14, marginTop: 10 },
  closeText: { color: C.sub, fontWeight: '800', fontSize: 15 },
});
