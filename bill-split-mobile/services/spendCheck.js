import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { SPEND_CHECK_AMOUNTS } from './quickSpend';

// 🌙 Nightly check: "Spent anything tonight?" with ₹100 · ₹200 · ₹500 · Other buttons.
// A local notification (made on the phone, no server), so it works in Expo Go too.
const KEY = 'vibeout.spendCheck'; // { hour, id }
const CATEGORY = 'spend-check';

async function setupButtons() {
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    ...SPEND_CHECK_AMOUNTS.map((a) => ({ identifier: `spend_${a}`, buttonTitle: `₹${a}`, options: { opensAppToForeground: true } })),
    { identifier: 'spend_other', buttonTitle: 'Other…', options: { opensAppToForeground: true } },
  ]);
}

export async function getSpendCheck() {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KEY)) || 'null');
    return v && v.hour ? v.hour : null;
  } catch (e) {
    return null;
  }
}

// hour = 21 / 22 / 23 → on at that time every night; null → off
export async function setSpendCheck(hour) {
  const old = JSON.parse((await AsyncStorage.getItem(KEY).catch(() => null)) || 'null');
  if (old && old.id) await Notifications.cancelScheduledNotificationAsync(old.id).catch(() => {});
  if (!hour) {
    await AsyncStorage.removeItem(KEY).catch(() => {});
    return null;
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') throw new Error('Turn on notifications for this app in your phone settings first.');
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('spend-check', { name: 'Nightly spend check', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await setupButtons();
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🌙 Spent anything tonight?',
      body: 'Tap an amount to log it. Takes 2 seconds.',
      categoryIdentifier: CATEGORY,
      data: { kind: 'spend_check' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: 'spend-check' },
  });
  await AsyncStorage.setItem(KEY, JSON.stringify({ hour, id }));
  return hour;
}
