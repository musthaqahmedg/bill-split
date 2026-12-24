// 🏷️ Which code is this? Shown in Help → bottom, so we can tell at a glance if a phone has the latest version.
// Bump CODE_DATE whenever we send an update (it travels inside the update itself).
export const CODE_DATE = '24 Dec 2026 · 4:30 PM';

// When the update the phone is running was published (from Expo's update service), or null
export function updateStamp(Updates) {
  try {
    const d = Updates && Updates.createdAt ? new Date(Updates.createdAt) : null;
    if (!d || isNaN(d.getTime())) return null;
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return null;
  }
}
