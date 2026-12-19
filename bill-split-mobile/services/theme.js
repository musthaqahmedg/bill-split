// W8UP look = the final app screens (17 Dec, "follow exactly"): deep purple night canvas with glows,
// neon lime actions, pink / violet / cyan tiles, rounded purple-edged cards, Sora font everywhere.
// Rule: text on lime (and on the pink/violet/cyan tiles) is always dark (C.onLime).
export const C = {
  bg: '#14042E',        // screen background (deep night purple; GlowBg adds the glows)
  card: '#1F0F36',      // cards and boxes
  glass: 'rgba(31,15,54,0.92)', // see-through card from the final designs (rows, stats, search)
  cardHi: '#2A1946',    // highlighted card / inner box
  border: '#3D2266',    // card borders
  text: '#F7F7F9',      // main text
  sub: '#CBC0E0',       // secondary text
  faint: '#9384B3',     // hints, small notes
  accent: '#8B5CF6',    // solid buttons (violet, white text)
  accentSoft: '#E2FF3B',// neon lime: links, highlights, kickers
  lime: '#E2FF3B',
  onLime: '#0E0321',    // text on lime / tiles
  violet: '#A98BFF',    // soft violet poster cards
  gold: '#E2FF3B',      // money amounts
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
  lime: ['#E2FF3B', '#D4FF3B'],     // lime (dark text)
  sunset: ['#FF7A1A', '#FF4FA0'],   // orange → pink: get me home safe
  card: ['#2A1446', '#1F0F36'],     // subtle glow card
  sky: ['#25023C', '#14042E'],      // soft glow behind headers
};

// 🔤 Fonts (loaded in App.tsx): Sora, as in the final designs. services/SoraText.js maps fontWeight → Sora file
export const F = {
  display: 'Sora_800ExtraBold',
  italic: 'Sora_800ExtraBold',
  bold: 'Sora_700Bold',
  semi: 'Sora_600SemiBold',
  body: 'Sora_400Regular',
  logo: 'Sora_800ExtraBold',
  pixel: 'Sora_700Bold', // was a pixel font; the final designs use Sora only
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
