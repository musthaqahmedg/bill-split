// W8UP look (15 Dec): deep purple-black canvas, glowing fuchsia from the logo's 8, violet buttons,
// chunky wide headlines and poster-style cards. Rule: text on the fuchsia highlight is always dark (C.onLime).
// (Keys are still called lime/onLime so 400+ screen styles didn't have to change.)
export const C = {
  bg: '#0C0814',        // screen background (purple-black)
  card: '#1A1424',      // cards and boxes
  cardHi: '#251C31',    // highlighted card / inner box
  border: '#33283F',    // card borders
  text: '#F7F7F9',      // main text
  sub: '#ABABBC',       // secondary text
  faint: '#76768A',     // hints, small notes
  accent: '#8B5CF6',    // solid buttons (violet, white text)
  accentSoft: '#E879F9',// glowing fuchsia (the logo's 8): links, highlights, kickers
  lime: '#E879F9',      // brand highlight (was lime until 15 Dec)
  onLime: '#0C0814',    // text on the highlight colour
  violet: '#A98BFF',    // soft violet poster cards
  gold: '#E879F9',      // money amounts
  cyan: '#55E0F0',
  pink: '#FF4FA0',      // covering / pairs 💛💑 and gradients
  pinkBg: '#2C1424',
  green: '#34D399',     // paid / not drinking
  greenBg: '#0F2A20',
  red: '#F87171',       // delete / remove
  amber: '#FBBF24',     // mystery items 🕵️
  amberBg: '#2C2310',
  disabled: '#34343F',  // buttons you can't press yet
  orange: '#FF8A3D',    // games / extra category colour
  yellow: '#FFD84D',    // comedy / extra category colour
  mint: '#7CFFB2',      // extra tile colour
};

// 👤 Avatar circles (dark initials on top, always C.onLime)
export const HUES = ['#8B5CF6', '#FF4FA0', '#55E0F0', '#FBBF24', '#34D399', '#FF8A3D'];

// 🔤 Type scale: use these sizes only (see DESIGN.md)
export const T = { tiny: 11, small: 13, body: 15, bodyL: 16, title: 18, h2: 22, h1: 28, hero: 40 };
// ⬜ Corners: small chips · cards & buttons · big cards & sheets
export const R = { sm: 10, md: 14, lg: 20, pill: 999 };
// ↔️ Spacing steps
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// 🌈 Gradients
export const G = {
  hot: ['#FF4FA0', '#8B5CF6'],      // pink → violet: main actions
  night: ['#8B5CF6', '#55E0F0'],    // violet → cyan
  lime: ['#F08BFF', '#C77DFF'],     // fuchsia → violet (dark text)
  sunset: ['#FF7A1A', '#FF4FA0'],   // orange → pink: get me home safe
  card: ['#22172E', '#1A1A21'],     // subtle glow card
  sky: ['#1E1430', '#0C0814'],      // soft glow behind headers
};

// 🔤 Fonts (loaded in App.tsx): chunky wide display font for headlines and big numbers
export const F = {
  display: 'Unbounded_800ExtraBold',
  italic: 'Unbounded_800ExtraBold',
  bold: 'Unbounded_700Bold',
  logo: 'Unbounded_800ExtraBold',
  pixel: 'Silkscreen_400Regular', // 🕹️ small pixel labels (v14 sticker pop)
};

// 🏷️ Sticker shadow (v14): a hard light edge under the right + bottom of a card or button, like a sticker
export const STICK = { borderRightWidth: 3, borderBottomWidth: 4, borderRightColor: '#F7F7F9', borderBottomColor: '#F7F7F9' };

// 🏷️ Brand words in ONE place: change the app name here when it's final
// Rename checklist: 1) BRAND below  2) ../lib/brand.ts (website)  3) app.json "name"  4) icon + splash images.
// Store id is com.maginfosystems.w8up (set 12 Dec, before the first Play Store upload; never change it after). Keep the "vibeout.*" phone storage keys
// so people don't lose their saved data. tests/brand.test.js fails if the name gets typed into a screen again.
export const BRAND = {
  name: 'W8UP',
  upper: 'W8UP',
  tagline: 'Your social life, sorted.', // final brand line (15 Dec)
  line: 'PLAN · PARTY · SPLIT · REPEAT',
  pitch: "DON'T SPLIT EQUALLY.\nSPLIT FAIRLY.", // W8UP = "wait up / what's up?" (chosen 12 Dec from Gautham's list; OPYO dropped over the OPPO look-alike risk)
  footer: 'PLAN IT. PULL UP. GET HOME SAFE.',
  chant: 'PULL UP ✦ LINK UP ✦ SPLIT FAIR ✦ ', // scrolling strips on Home and the intro story
  site: 'https://w8up.vercel.app', // the website (free; old bill-split-flax.vercel.app links still work): bill pages, invites, privacy
};
