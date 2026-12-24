import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../services/SoraText';
import { avatarUrl, deleteAccount, getNoAlcohol, getProfile, isValidUpi, pickAvatar, saveProfile, setNoAlcohol } from '../services/profile';
import Pulse from './Pulse';
import GuestGate from './GuestGate';
import BirthdayPicker from './BirthdayPicker';
import { bdayText, myBirthday } from '../services/birthday';
import { levelOf, myXp } from '../services/xp';
import { getShowActive, setShowActive } from '../services/active';
import { getFunNotifs, getPushPreview, setFunNotifs, setPushPreview } from '../services/push';
import KeyboardDone, { DONE_ID } from './KeyboardDone';
import { C, F, BRAND } from '../services/theme';
import BackDot from '../components/BackDot';
import GlowBg from '../components/GlowBg';
import BlockedPeople from '../components/BlockedPeople';
import { CITIES, RADII, getEventAlerts, getRadius, setEventAlerts, setRadius } from '../services/events';

export default function ProfileScreen({ onBack, onLogout, onHelp, onBug, guest, onSaveAccount, onYourData, onMoney }) {
  const [showActive, setShowActiveState] = useState(true);
  const [preview, setPreview] = useState(true);
  const [fun, setFun] = useState(true);
  const [dry, setDry] = useState(false); // 🥤 I don't drink
  const [evAlerts, setEvAlerts] = useState({ on: true, city: null });
  const [cityOpen, setCityOpen] = useState(false);
  const [radius, setRad] = useState(25);
  useEffect(() => {
    getEventAlerts().then(setEvAlerts).catch(() => {});
    getRadius().then(setRad).catch(() => {});
    getFunNotifs().then(setFun).catch(() => {});
    getNoAlcohol().then(setDry).catch(() => {});
    getShowActive().then(setShowActiveState).catch(() => {});
    getPushPreview().then(setPreview).catch(() => {});
  }, []);
  const toggleFun = async (on) => {
    setFun(on);
    try {
      await setFunNotifs(on);
    } catch (e) {
      setFun(!on);
      Alert.alert("Couldn't save", e.message);
    }
  };
  // 🎉 big event alerts: on/off + city
  const saveEv = async (patch) => {
    const before = evAlerts;
    setEvAlerts({ ...evAlerts, ...patch });
    try {
      await setEventAlerts(patch);
    } catch (e) {
      setEvAlerts(before);
      Alert.alert("Couldn't save", e.message);
    }
  };
  const togglePreview = async (on) => {
    setPreview(on);
    try {
      await setPushPreview(on);
    } catch (e) {
      setPreview(!on);
      Alert.alert("Couldn't save", e.message);
    }
  };
  const toggleActive = async (on) => {
    setShowActiveState(on);
    try {
      await setShowActive(on);
    } catch (e) {
      setShowActiveState(!on);
      Alert.alert("Couldn't save", e.message);
    }
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [upi, setUpi] = useState('');
  const [bio, setBio] = useState('');
  const [insta, setInsta] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [xp, setXp] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [bday, setBday] = useState(null);
  const [bdayOpen, setBdayOpen] = useState(false);

  useEffect(() => {
    getProfile()
      .then((p) => {
        if (p) {
          setPhone(p.phone || '');
          setName(p.name || '');
          setUpi(p.upi_id || '');
          setBio(p.bio || '');
          setInsta(p.instagram || '');
          setLinkedin(p.linkedin || '');
          setAvatar(p.avatar_path || null);
        }
      })
      .catch((e) => Alert.alert('Error', e.message))
      .finally(() => setLoading(false));
    myXp().then((d) => setXp(d.xp)).catch(() => {});
    myBirthday().then(setBday).catch(() => {});
  }, []);

  const changePhoto = () =>
    Alert.alert('Profile photo', undefined, [
      { text: '🤳 Take a selfie', onPress: () => uploadPhoto(true) },
      { text: '🖼️ Choose from gallery', onPress: () => uploadPhoto(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  const uploadPhoto = async (camera) => {
    setUploading(true);
    try {
      const path = await pickAvatar(camera);
      if (path) setAvatar(path);
    } catch (e) {
      Alert.alert("Couldn't change photo", e.message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (upi.trim() && !isValidUpi(upi)) {
      Alert.alert('Check your UPI ID', 'It should look like name@bank, for example musthaq@okaxis');
      return;
    }
    setSaving(true);
    try {
      await saveProfile({ name, upi_id: upi, bio, instagram: insta, linkedin });
      Alert.alert('Saved ✅', 'Your profile is updated.');
    } catch (e) {
      Alert.alert("Couldn't save", e.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your account and ALL your bills. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Are you sure?', 'Last chance. Everything will be gone.', [
              { text: 'Keep my account', style: 'cancel' },
              {
                text: 'Delete forever',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await deleteAccount();
                    onLogout();
                  } catch (e) {
                    Alert.alert("Couldn't delete", e.message);
                  }
                },
              },
            ]),
        },
      ]
    );

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <GlowBg />
        <ActivityIndicator size="large" color={C.accentSoft} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <GlowBg />
      {onBack ? (
        <TouchableOpacity onPress={onBack}>
          <BackDot />
        </TouchableOpacity>
      ) : null}

      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {guest ? <GuestGate small body="Save it to add friends and keep your bills safe" onSave={onSaveAccount} /> : null}
        <View style={styles.hero}>
          <TouchableOpacity onPress={changePhoto} disabled={uploading}>
            <Pulse name={name || '?'} uri={avatarUrl(avatar)} size={96} />
            <View style={styles.camera}>
              <Text style={styles.cameraText}>{uploading ? '…' : '📷'}</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.heroName}>{name || 'Your name'}</Text>
          <Text style={styles.phone}>{phone ? `+${phone.replace(/^\+/, '')}` : ''}</Text>
          {xp !== null ? (
            <Text style={styles.level}>{levelOf(xp).emoji} {levelOf(xp).name} · {xp} XP</Text>
          ) : null}
        </View>

        <Text style={styles.section}>👤 About you</Text>
        <Text style={styles.label}>Your name</Text>
        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="What friends call you"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
        />

        <Text style={styles.label}>Birthday</Text>
        <TouchableOpacity style={[styles.input, styles.bdayRow]} onPress={() => setBdayOpen(true)}>
          <Text style={bday ? styles.bdayText : styles.bdayEmpty}>{bday ? `🎂 ${bdayText(bday.day, bday.month)}` : '🎂 Add your birthday (needed for your circle)'}</Text>
          <Text style={styles.bdayChange}>{bday ? 'Change' : 'Add'}</Text>
        </TouchableOpacity>
        <BirthdayPicker
          visible={bdayOpen}
          initial={bday}
          onClose={() => setBdayOpen(false)}
          onSaved={(b) => {
            setBday(b);
            setBdayOpen(false);
          }}
        />

        <Text style={styles.label}>Bio</Text>
        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={[styles.input, styles.bio]}
          value={bio}
          onChangeText={setBio}
          placeholder="Who are you? (e.g. Biryani lover · DJ on weekends 🎧)"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
          maxLength={150}
          multiline
        />

        <Text style={styles.section}>🔗 Links</Text>
        <Text style={styles.label}>Instagram</Text>
        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={styles.input}
          value={insta}
          onChangeText={setInsta}
          placeholder="@yourhandle"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.label}>LinkedIn</Text>
        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={styles.input}
          value={linkedin}
          onChangeText={setLinkedin}
          placeholder="linkedin.com/in/yourname"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.hintSmall}>Only your friends on {BRAND.name} can see your photo, bio and links.</Text>

        <Text style={styles.section}>💸 Payments</Text>
        <Text style={styles.label}>Your UPI ID</Text>
        <TextInput
          inputAccessoryViewID={DONE_ID}
          style={styles.input}
          value={upi}
          onChangeText={setUpi}
          placeholder="name@bank (e.g. musthaq@okaxis)"
          placeholderTextColor={C.faint}
          keyboardAppearance="dark"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.hint}>
          Friends will pay you here. Find it in GPay / PhonePe / Paytm under your profile.
        </Text>

        <TouchableOpacity style={styles.button} onPress={save} disabled={saving}>
          {saving ? <ActivityIndicator color={C.onLime} /> : <Text style={styles.buttonText}>Save</Text>}
        </TouchableOpacity>

        <Text style={styles.section}>⚙️ Settings</Text>
        <View style={styles.activeRow}>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>🟢 Show activity status</Text>
            <Text style={styles.activeSub}>Friends in your plans and groups see when you're active. Turn off to hide it (you won't see theirs either).</Text>
          </View>
          <Switch value={showActive} onValueChange={toggleActive} trackColor={{ true: C.green }} />
        </View>

        <View style={styles.activeRow}>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>🔒 Show message previews</Text>
            <Text style={styles.activeSub}>Show the text of notifications on your lock screen. Turn off and it just says "Open the app to see it".</Text>
          </View>
          <Switch value={preview} onValueChange={togglePreview} trackColor={{ true: C.green }} />
        </View>

        <View style={styles.activeRow}>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>😂 Fun notifications</Text>
            <Text style={styles.activeSub}>Cheeky nudges about your plans, polls and bills. Max 3 a week, never late at night.</Text>
          </View>
          <Switch value={fun} onValueChange={toggleFun} trackColor={{ true: C.green }} />
        </View>

        <View style={styles.activeRow}>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>🥤 I don't drink</Text>
            <Text style={styles.activeSub}>You're left out of alcohol items in every split, so you never pay for drinks you didn't have.</Text>
          </View>
          <Switch value={dry} onValueChange={async (on) => { setDry(on); try { await setNoAlcohol(on); } catch (e) { setDry(!on); Alert.alert("Couldn't save", e.message); } }} trackColor={{ true: C.green }} />
        </View>

        <View style={styles.activeRow}>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>🎉 Big event alerts</Text>
            <Text style={styles.activeSub}>A heads-up when a big party or concert is added in your city. We only keep the city name, never your exact location.</Text>
          </View>
          <Switch value={evAlerts.on} onValueChange={(on) => saveEv({ on })} trackColor={{ true: C.green }} />
        </View>
        {evAlerts.on ? (
          <View style={{ marginBottom: 16 }}>
            <TouchableOpacity style={[styles.input, styles.bdayRow]} onPress={() => setCityOpen(!cityOpen)}>
              <Text style={evAlerts.city ? styles.bdayText : styles.bdayEmpty}>{evAlerts.city ? `🏙️ ${evAlerts.city}` : '🏙️ Pick your city'}</Text>
              <Text style={styles.bdayChange}>{cityOpen ? 'Close' : 'Change'}</Text>
            </TouchableOpacity>
            <View style={styles.chipRow}>
              <Text style={styles.chipLabel}>📏 Within</Text>
              {RADII.map((km) => (
                <TouchableOpacity key={km} onPress={() => { setRad(km); setRadius(km); }} style={[styles.chip, radius === km && styles.chipOn]}>
                  <Text style={[styles.chipText, radius === km && styles.chipTextOn]}>{km} km</Text>
                </TouchableOpacity>
              ))}
            </View>
            {cityOpen ? (
              <View style={[styles.chipRow, { flexWrap: 'wrap' }]}>
                {Object.keys(CITIES).map((c) => (
                  <TouchableOpacity key={c} onPress={() => { saveEv({ city: c }); setCityOpen(false); }} style={[styles.chip, evAlerts.city === c && styles.chipOn]}>
                    <Text style={[styles.chipText, evAlerts.city === c && styles.chipTextOn]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.divider} />

        {onBug ? (
          <TouchableOpacity style={styles.feedbackRow} onPress={onBug}>
            <Text style={styles.feedbackEmoji}>🐞</Text>
            <View style={styles.activeText}>
              <Text style={styles.activeTitle}>Report a problem</Text>
              <Text style={styles.activeSub}>Something broken or odd? Tell us (or just shake your phone 📳)</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </TouchableOpacity>
        ) : null}

        {onMoney ? (
          <TouchableOpacity style={styles.feedbackRow} onPress={onMoney}>
            <Text style={styles.feedbackEmoji}>💰</Text>
            <View style={styles.activeText}>
              <Text style={styles.activeTitle}>Vault (my money)</Text>
              <Text style={styles.activeSub}>Your going-out spend and Night Budget</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </TouchableOpacity>
        ) : null}

        <BlockedPeople />

        {onYourData ? (
          <TouchableOpacity style={styles.feedbackRow} onPress={onYourData}>
            <Text style={styles.feedbackEmoji}>🔒</Text>
            <View style={styles.activeText}>
              <Text style={styles.activeTitle}>Your data & privacy</Text>
              <Text style={styles.activeSub}>What we keep, what we never do, download your data</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={styles.feedbackRow} onPress={onHelp}>
          <Text style={styles.feedbackEmoji}>ℹ️</Text>
          <View style={styles.activeText}>
            <Text style={styles.activeTitle}>About & Help</Text>
            <Text style={styles.activeSub}>Quick answers, and 💬 chat with us</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkBtn} onPress={() => Linking.openURL(BRAND.site + '/privacy')}>
          <Text style={styles.linkText}>Privacy policy</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
          <Text style={styles.deleteText}>Delete my account</Text>
        </TouchableOpacity>
      </ScrollView>
      <KeyboardDone />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 6, marginBottom: 6 },
  camera: { position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  cameraText: { fontSize: 15 },
  heroName: { fontFamily: F.display, color: C.text, fontSize: 22, marginTop: 12 },
  level: { color: C.amber, fontSize: 13, fontWeight: '700', marginTop: 4 },
  bio: { height: undefined, minHeight: 92, borderRadius: 22, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
  hintSmall: { color: C.faint, fontSize: 11, marginTop: -6, marginBottom: 8, marginLeft: 6 },
  bdayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bdayText: { color: C.text, fontSize: 15 },
  bdayEmpty: { color: C.faint, fontSize: 15, flex: 1 },
  bdayChange: { color: C.lime, fontSize: 13, fontWeight: '700' },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 16, marginBottom: 12 },
  feedbackEmoji: { fontSize: 22, marginRight: 12 },
  chev: { color: C.faint, fontSize: 22 },
  activeRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, borderRadius: 22, padding: 16, marginBottom: 12 },
  activeText: { flex: 1, marginRight: 10 },
  activeTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  activeSub: { color: C.faint, fontSize: 13, marginTop: 2 },
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 60, paddingHorizontal: 22 },
  center: { justifyContent: 'center', alignItems: 'center' },
  back: { color: C.accentSoft, fontSize: 16, marginBottom: 10 },
  title: { fontFamily: F.display, fontSize: 22, color: C.text },
  phone: { color: C.faint, fontSize: 13, marginTop: 4, marginBottom: 12 },
  section: { color: C.text, fontSize: 13, fontWeight: '700', marginTop: 12, marginBottom: 10 },
  label: { color: C.sub, fontSize: 11, fontWeight: '700', marginBottom: 6, marginLeft: 6 },
  input: { height: 52, borderRadius: 26, backgroundColor: C.glass, borderWidth: 1, borderColor: C.border, paddingHorizontal: 18, fontSize: 15, color: C.text, marginBottom: 14 },
  hint: { color: C.faint, fontSize: 11, marginTop: -6, marginBottom: 16, marginLeft: 6, lineHeight: 16 },
  button: { height: 52, borderRadius: 26, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginTop: 4, marginBottom: 8 },
  buttonText: { color: C.onLime, fontSize: 15, fontWeight: '800' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 },
  chipLabel: { color: C.sub, fontSize: 11, fontWeight: '700' },
  chip: { height: 32, borderRadius: 16, paddingHorizontal: 12, backgroundColor: C.cardHi, justifyContent: 'center' },
  chipOn: { backgroundColor: C.lime },
  chipText: { color: C.text, fontSize: 13, fontWeight: '700' },
  chipTextOn: { color: C.onLime },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 28 },
  logoutBtn: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: C.border, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  logoutText: { color: C.text, fontSize: 16, fontWeight: '700' },
  linkBtn: { padding: 12, alignItems: 'center' },
  linkText: { color: C.accentSoft, fontSize: 15 },
  deleteBtn: { padding: 14, alignItems: 'center', marginBottom: 40 },
  deleteText: { color: C.red, fontSize: 15 },
});