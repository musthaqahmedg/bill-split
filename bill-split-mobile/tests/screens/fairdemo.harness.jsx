// ⚖️ First-open demo: equal split vs fair split (29 Dec)
import { createRoot } from 'react-dom/client';
import FairSplitDemo from '../../screens/FairSplitDemo';
createRoot(document.getElementById('root')).render(<FairSplitDemo onDone={() => { window.__demoDone = (window.__demoDone || 0) + 1; }} />);
