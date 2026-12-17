// 🔑 Login: page 2 of the final designs (art + Continue with email / Google)
import { createRoot } from 'react-dom/client';
import LoginScreen from '../../screens/LoginScreen';
createRoot(document.getElementById('root')).render(<LoginScreen onLoginSuccess={() => { window.__in = true; }} onBack={() => { window.__back = true; }} onGuest={async () => {}} />);
