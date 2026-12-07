// ⚡ Tab bar receiving a Back Tap / Shortcuts link, plus the setup guide
import { createRoot } from 'react-dom/client';
import { Alert, Platform } from 'react-native';
Platform.OS = 'ios';
import TabBar from '../../screens/TabBar';
import BackTapGuide from '../../components/BackTapGuide';
import { parseSpendUrl, pushSpend } from '../../services/quickSpend';
import { listenPushTaps } from '../../services/push';
import { setSpendCheck } from '../../services/spendCheck';
listenPushTaps();
window.__spendCheck = setSpendCheck;
window.__expenses = [];
window.__parties = location.hash === '#live' ? [{ id: 'p1', title: 'Club', party_members: [{ live_status: 'here' }] }] : [];
window.__alerts = [];
Alert.alert = (...a) => window.__alerts.push(a);
window.__go = (url) => pushSpend(parseSpendUrl(url));
createRoot(document.getElementById('root')).render(
  <div>
    <TabBar current="home" onTab={() => {}} onPlan={() => {}} onBill={() => {}} />
    <BackTapGuide visible={location.hash === '#guide'} onClose={() => {}} />
  </div>
);
