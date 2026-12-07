import AsyncStorage from '@react-native-async-storage/async-storage';
import { recallIn, rememberIn } from './quickSpend';

// 🧠 Smart categories, kept on this phone only. kind: 'spend' (Quick add) or 'group' (Add expense)
const KEY = (kind) => `vibeout.payeeCats.${kind}`;
const load = async (kind) => {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY(kind))) || '{}');
  } catch (e) {
    return {};
  }
};
export const recallCat = async (kind, to) => recallIn(await load(kind), to);
export async function rememberCat(kind, to, cat) {
  try {
    await AsyncStorage.setItem(KEY(kind), JSON.stringify(rememberIn(await load(kind), to, cat)));
  } catch (e) {}
}
