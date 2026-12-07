// 📷 Add expense in a group: split a payment screenshot
import { createRoot } from 'react-dom/client';
import { Alert } from 'react-native';
import AddExpenseScreen from '../../screens/AddExpenseScreen';
window.__alerts = [];
Alert.alert = (...a) => window.__alerts.push(a);
window.__shotAnswer = { amount: 1200, to: 'Uber India Systems', status: 'success', ref: '634812905517', date: '6 Dec, 2:10 am', cat: 'cab', note: 'Uber ride' };
createRoot(document.getElementById('root')).render(
  <AddExpenseScreen groupId="g1" groupName="Goa gang" people={['Me', 'Alina', 'Vijay', 'Ram']} onBack={() => {}} onSaved={() => { window.__savedDone = true; }} />
);
