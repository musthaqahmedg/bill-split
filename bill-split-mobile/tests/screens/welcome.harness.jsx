// 👋 First-open welcome slides (11 Dec design)
import { createRoot } from 'react-dom/client';
import WelcomeScreen from '../../screens/WelcomeScreen';
createRoot(document.getElementById('root')).render(<WelcomeScreen onGuest={async () => { window.__guest = true; }} onSignIn={() => { window.__signin = true; }} />);
