// ✨ Neon intro with the current brand name and tagline
import { createRoot } from 'react-dom/client';
import Splash from '../../screens/Splash';
createRoot(document.getElementById('root')).render(<Splash onDone={() => { window.__splashDone = true; }} />);
