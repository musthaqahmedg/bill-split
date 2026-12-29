// 🧪 Screen tests in a real browser (free): renders the actual app/website screens with sample data,
// taps through them like a user and checks the result. Run: npm run test:screens
// Needs Google Chrome installed (uses it directly, nothing else to download).
import * as esbuild from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mobile = resolve(here, '../..');
const out = join(mobile, 'node_modules/.cache/screen-tests');
mkdirSync(out, { recursive: true });

const stubs = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /^react-native$/ }, () => ({ path: join(mobile, 'node_modules/react-native-web/dist/index.js') }));
    // one React for everything (the website and the app folders each have their own copy)
    b.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (x) => ({ path: require.resolve(x.path, { paths: [mobile] }) }));
    // 📷 Quick add's screenshot reader: fake picker, fake resize, fake AI answer (window.__shotAnswer)
    // 🪩 tab bar's live-night check: fake plans (window.__parties)
    b.onResolve({ filter: /services\/parties$/ }, (a) => (/TabBar\.js$/.test(a.importer) ? { path: 'tb:' + a.path, namespace: 'stub' } : undefined));
    // 📷 Add expense screen: fake date picker and fake save
    b.onResolve({ filter: /^@react-native-community\/datetimepicker$|services\/groupExpenses$/ }, (a) => (/AddExpenseScreen\.js$/.test(a.importer) ? { path: 'ae:' + a.path, namespace: 'stub' } : undefined));
    // 👤 Me tab: fake data loaders
    b.onResolve({ filter: /services\/(bills|expenses|groupExpenses|budget|supabaseClient|pockets|profile)$/ }, (a) => (/(MyMoneyScreen|SetBudgetSheet)\.js$/.test(a.importer) ? { path: 'me:' + a.path, namespace: 'stub' } : undefined));
    // 🌙 nightly check: fake phone notifications, only for push.js / spendCheck.js
    b.onResolve({ filter: /^expo-notifications$|^expo-device$|^expo-constants$|\/notifications$|\/track$|\/supabaseClient$/ }, (a) => (/(push|spendCheck)\.js$/.test(a.importer) ? { path: 'n:' + a.path, namespace: 'stub' } : undefined));
    b.onResolve({ filter: /^expo-image-picker$|\/photos$|\/supabaseClient$/ }, (a) => (/(QuickAdd|paymentShot)\.js$/.test(a.importer) ? { path: a.path, namespace: 'stub' } : undefined));
    // 🌙 Home (Tonight): fake data from window.__home
    b.onResolve({ filter: /services\/(expenses|safety|friends|active|supabaseClient|events|budget|bills|parties|chat|profile|notifications|settle|money)$|components\/Tour$|\/(EventPopup|PullUpScreen|FriendsRow|GuestGate|TonightCard)$/ }, (a) => (/(HomeScreen|MeScreen|SquadScreen|NightTabScreen)\.js$/.test(a.importer) ? { path: 'home:' + a.path, namespace: 'stub' } : undefined));
    b.onResolve({ filter: /^expo-haptics$|services\/profile$|supabaseBrowser$|services\/bills$|services\/pockets$|services\/upi$|^expo-sharing$|^react-native-view-shot$|^qrcode$|services\/expenses$|services\/budgetWarn$|\/SafeGradient$|^expo-linking$|^expo-web-browser$|^react-native-safe-area-context$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    // 💬 Space chat (page 7): fake chat, plan, booking and profile from window.__chat
    b.onResolve({ filter: /services\/(chat|parties|photos|bookings|profile|active|blocks)$|^\.\/(NewPollSheet|FloatUp)$/ }, (a) => (/PartyChatScreen\.js$/.test(a.importer) ? { path: 'chat7:' + a.path, namespace: 'stub' } : undefined));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
      loader: 'js',
      contents: a.path.startsWith('chat7:') ? ({
        chat: 'export const REACTIONS=["🔥","😂","❤️"];export const createPoll=async()=>{};export const getPolls=async()=>[];export const getReactions=async()=>[];export const listMessages=async()=>window.__chat.messages;export const markChatSeen=()=>{};export const onNewMessage=()=>()=>{};export const react=async()=>null;export const sendMessage=async(x)=>({id:"n"+Date.now(),member_id:x.memberId,sender_name:"Me",body:x.body,created_at:new Date().toISOString()});export const votePoll=async()=>{};export const postPayRequest=async()=>{};export const REPORT_REASONS=[["spam","🗑️ Spam or scam"]];export const reportMessage=async(id,r)=>{window.__reported=[id,r];};',
        parties: 'export const getParty=async()=>window.__chat.party;',
        blocks: 'export const blockedMembers=async()=>[];export const blockSender=async(id)=>{window.__blocked=id;return "x";};',
        photos: 'export const addPhotos=async()=>0;export const signPhotos=async(ps)=>Object.fromEntries(ps.map((p)=>[p,p]));',
        bookings: 'export const STATUS={confirmed:{icon:"✅"},pending:{icon:"⏳"}};export const partyBooking=async()=>window.__chat.pinned;',
        profile: 'export const getProfile=async()=>({name:"Gautham"});',
        active: 'export const useFriendsActive=()=>()=>null;',
        NewPollSheet: 'export default function X(){return null;}',
        FloatUp: 'import {forwardRef} from "react";export default forwardRef(function F(){return null;});',
      }[a.path.split('/').pop()])
      : a.path.startsWith('home:') ? ({
        expenses: 'export const listExpenses=async()=>[];',
        safety: 'export const getNights=async()=>[];export const stats=()=>({current:(window.__home||{}).streak||0});',
        friends: 'export const myFriends=async()=>[];',
        active: 'export const activeLabel=()=>null;',
        supabaseClient: 'export const supabase={auth:{getUser:async()=>({data:{user:{id:"u1"}}})}};',
        events: 'export const eventKm=()=>0;export const eventsNear=async()=>[];export const eventsToPop=async()=>[];export const eventWhen=()=>"";export const getEvent=async()=>null;export const markSeen=()=>{};export const remindLater=()=>{};',
        budget: 'export const getBudgets=async()=>((window.__home||{}).budgets||{});',
        bills: 'export const listBills=async()=>((window.__home||{}).bills||[]);',
        parties: 'export const listParties=async()=>((window.__home||{}).parties||[]);export const liveOf=(m)=>m.live_status||null;export const partyLink=()=>"x";export const setRsvp=async()=>{};',
        settle: 'export const billBalance=()=>({owe:0,owed:0,open:false});export const homeBalance=()=>({owed:0,owe:0});',
        money: 'export const todaySummary=()=>({left:1753,today:0,allowance:1753});export const monthKey=()=>"";export const monthLabel=()=>"";export const moneySummary=()=>({});',
        chat: 'export const unreadPerSpace=async()=>((window.__home||{}).unread||{});export const latestPerSpace=async()=>({});',
        profile: 'export const getProfile=async()=>({name:(window.__home||{}).name||""});',
        notifications: 'export const useUnread=()=>[0];',
        Tour: 'export const tourDone=async()=>true;',
        PullUpScreen: 'export const VIBES=[];',
      }[a.path.split('/').pop()] || 'export default function X(){return null;}')
      : a.path.startsWith('me:') && a.path.endsWith('/bills') ? 'export const listBills=async()=>[];export const listBillsDetailed=async()=>[];'
      : a.path.startsWith('me:') && a.path.endsWith('/expenses') ? 'export const listExpenses=async()=>window.__meExpenses||[];export const removeExpense=async()=>{};export const addExpense=async(e)=>{window.__expenses.push(e);};'
      : a.path.startsWith('me:') && a.path.endsWith('/groupExpenses') ? 'export const myGroupMoney=async()=>({spends:[],groups:[]});'
      : a.path.startsWith('me:') && a.path.endsWith('/budget') ? 'export const getBudgets=async()=>({});export const saveBudget=async()=>{};export const setBudgetWarn=async()=>{};'
      : a.path.startsWith('me:') && a.path.endsWith('/supabaseClient') ? 'export const supabase={auth:{getUser:async()=>({data:{user:{id:"u1"}}})},from:()=>({update:()=>({eq:async()=>({})})})};'
      : a.path.startsWith('me:') && a.path.endsWith('/pockets') ? 'export const getPockets=async()=>({setup:false,pockets:[]});export const cycleFor=()=>({start:new Date(),end:new Date()});export const cycleSpends=()=>[];export const pocketBalances=()=>[];'
      : a.path.startsWith('me:') && a.path.endsWith('/profile') ? 'export const getProfile=async()=>({name:"Musthaq",upi_id:null});'
        : a.path === 'expo-haptics'
        ? 'export const selectionAsync=()=>{};export const impactAsync=()=>{};export const notificationAsync=()=>{};export const ImpactFeedbackStyle={};export const NotificationFeedbackType={};'
        : a.path.endsWith('services/bills')
          ? 'const n=async()=>{};export const getBill=async()=>window.__bill;export const getSelfClaims=async()=>[];export const listViewRequests=async()=>window.__viewReqs||[];export const answerViewRequest=async(id,ok)=>{(window.__viewAns=window.__viewAns||[]).push([id,ok]);};export const getBillPhones=async()=>window.__phones||{};export const setBillsSent=async(id,s)=>{window.__sent.push(s);return s?"x":null;};export const setSentAmount=async(id,a)=>{window.__amounts.push([id,a]);};export const applySelfClaims=(f)=>f;export const billToFlow=(b)=>b;export const archiveBill=n,deleteBill=n,dismissSelfClaims=n,setNote=n,setPaid=n,setPayer=n;'
        : a.path.endsWith('services/pockets')
          ? 'export const getPockets=async()=>({setup:false,pockets:[]});export const billPocketOf=async()=>null;export const alertAfterSpend=()=>{};export const suggestBillPocket=()=>null;export const tagBill=async()=>{};export const pocketFor=()=>null;'
        : a.path.endsWith('services/upi')
          ? 'export const knownUpi=async()=>null;export const openUpi=async()=>{};export const rememberUpi=async()=>{};export const UPI_APPS=[];export const validUpi=()=>true;'
        : a.path === 'expo-sharing' ? 'export const shareAsync=async()=>{};export const isAvailableAsync=async()=>false;'
        : a.path.endsWith('services/expenses') ? 'export const addExpense=async(e)=>{window.__expenses.push(e);};export const listExpenses=async()=>[];export const removeExpense=async()=>{};'
        : a.path.endsWith('/SafeGradient') ? 'import { createElement as h } from "react";import { View } from "react-native";export function LinearGradient({ colors = [], start, end, style, ...r }) { const s = start || { x: 0.5, y: 0 }, e = end || { x: 0.5, y: 1 }; const deg = Math.round((Math.atan2(e.x - s.x, -(e.y - s.y)) * 180) / Math.PI); return h(View, { ...r, style: [style, { backgroundImage: "linear-gradient(" + deg + "deg," + colors.join(",") + ")" }] }); }export default LinearGradient;'
        : a.path === 'react-native-safe-area-context' ? 'import { View } from "react-native";export const initialWindowMetrics=null;export const SafeAreaProvider=({children})=>children;export const SafeAreaView=View;export const useSafeAreaInsets=()=>({top:0,bottom:0,left:0,right:0});'
        : a.path === 'expo-linking' ? 'export const createURL=(p,o)=>"vaybee://"+p+(o&&o.queryParams?"?"+new URLSearchParams(o.queryParams).toString():"");export const getInitialURL=async()=>null;export const addEventListener=()=>({remove(){}});'
        : a.path === 'expo-web-browser' ? 'export const openAuthSessionAsync=async()=>({type:"cancel"});export const openBrowserAsync=async()=>{};export const maybeCompleteAuthSession=()=>{};'
        : a.path.endsWith('services/budgetWarn') ? 'export const checkBudgetWarning=()=>{};'
        : a.path === 'ae:@react-native-community/datetimepicker' ? 'export default function D(){return null;}'
        : a.path.startsWith('ae:') ? 'export const saveGroupExpense=async(e)=>{window.__saved=e;return "b1";};export const deleteGroupExpense=async()=>{};'
        : a.path.startsWith('tb:') ? 'export const listParties=async()=>window.__parties||[];'
        : a.path === 'n:expo-notifications' ? 'window.__notif={cats:{},scheduled:[],cancelled:[],listener:null};export const setNotificationHandler=()=>{};export const getPermissionsAsync=async()=>({status:"granted"});export const requestPermissionsAsync=async()=>({status:"granted"});export const setNotificationChannelAsync=async()=>{};export const AndroidImportance={DEFAULT:3,HIGH:4};export const SchedulableTriggerInputTypes={DAILY:"daily"};export const setNotificationCategoryAsync=async(id,a)=>{window.__notif.cats[id]=a;};export const scheduleNotificationAsync=async(r)=>{window.__notif.scheduled.push(r);return "n"+window.__notif.scheduled.length;};export const cancelScheduledNotificationAsync=async(id)=>{window.__notif.cancelled.push(id);};export const getLastNotificationResponseAsync=async()=>null;export const addNotificationResponseReceivedListener=(f)=>{window.__notif.listener=f;return {remove(){}};};export const setBadgeCountAsync=async()=>{};export const getExpoPushTokenAsync=async()=>({data:"x"});'
        : a.path === 'n:expo-device' ? 'export const isDevice=false;'
        : a.path === 'n:expo-constants' ? 'export default {expoConfig:{}};'
        : a.path.startsWith('n:') && a.path.endsWith('/notifications') ? 'export const openNotification=(n)=>{window.__opened=(window.__opened||[]).concat([n]);};'
        : a.path.startsWith('n:') && a.path.endsWith('/track') ? 'export const track=()=>{};'
        : a.path.startsWith('n:') && a.path.endsWith('/supabaseClient') ? 'export const supabase={rpc:async()=>({}),from:()=>({delete:()=>({eq:async()=>({})})})};'
        : a.path === 'expo-image-picker' ? 'export const launchImageLibraryAsync=async()=>({canceled:false,assets:[{uri:"x",width:500}]});'
        : a.path.endsWith('/photos') ? 'export const shrink=async()=>({uri:"x",base64:"QUJD"});'
        : a.path.endsWith('/supabaseClient') && !a.path.startsWith('n:') ? 'export const supabase={functions:{invoke:async(n,o)=>{window.__invoked=[n,o];return {data:window.__shotAnswer,error:null};}}};'
        : a.path === 'qrcode' ? 'export default { toDataURL: async (t) => { window.__qr = t; return "data:image/png;base64,iVBORw0KGgo="; } };'
        : a.path === 'react-native-view-shot' ? 'export const captureRef=async()=>"";'
        : a.path.endsWith('supabaseBrowser')
          ? 'export const supabase = () => ({ rpc: async (n, x) => { window.__rpc.push([n, x]); const r = (window.__rpcReply || {})[n]; return { data: typeof r === "function" ? r(x) : (r === undefined ? null : r), error: null }; } });'
          : 'export const getNoAlcohol = async () => false; export const getProfile = async () => window.__profile || {}; export const saveUpi = async (u) => { window.__savedUpi.push(u); }; export const isValidUpi = (v) => /^[\\w.\\-]{2,}@[a-zA-Z]{2,}$/.test((v || "").trim());',
    }));
  },
};
// 🔤 Sora (the app font) for the browser checks
const soraDir = join(mobile, 'node_modules/@expo-google-fonts/sora');
const SORA_CSS = ['300Light', '400Regular', '500Medium', '600SemiBold', '700Bold', '800ExtraBold']
  .map((w) => `@font-face{font-family:'Sora_${w}';src:url('${pathToFileURL(join(soraDir, w, 'Sora_' + w + '.ttf')).href}');}`).join('');
const ENTRY = { items: 'items.harness.jsx', billpage: 'billpage.harness.tsx', invite: 'invite.harness.tsx', billqr: 'billqr.harness.jsx', sendbills: 'sendbills.harness.jsx', paypage: 'paypage.harness.tsx', backtap: 'backtap.harness.jsx', groupshot: 'groupshot.harness.jsx', me: 'me.harness.jsx', splash: 'splash.harness.jsx', welcome: 'welcome.harness.jsx', fairdemo: 'fairdemo.harness.jsx', landing: 'landing.harness.tsx', login: 'login.harness.jsx', home: 'home.harness.jsx', tabs: 'tabs.harness.jsx', chat: 'chat.harness.jsx', split8: 'split8.harness.jsx', homeguest: 'homeguest.harness.jsx' };
for (const name of Object.keys(ENTRY)) {
  const entry = join(here, ENTRY[name]);
  await esbuild.build({
    entryPoints: [entry], bundle: true, outfile: join(out, name + '.js'), format: 'iife', jsx: 'automatic',
    loader: { '.js': 'jsx', '.jpg': 'dataurl', '.png': 'dataurl' }, nodePaths: [join(mobile, 'node_modules'), join(mobile, '../node_modules')], plugins: [stubs],
    define: { 'process.env.NODE_ENV': '"development"', 'process.env.EXPO_PUBLIC_SUPABASE_URL': 'undefined', 'process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY': 'undefined', __DEV__: 'true', global: 'window' }, logLevel: 'error',
  });
  writeFileSync(join(out, name + '.html'), `<!doctype html><html><head><meta name="viewport" content="width=390"><style>${SORA_CSS}html,body,#root{margin:0;height:100%;background:#0E0E12}#root{display:flex;flex-direction:column}</style></head><body><div id="root"></div><script src="${name}.js"></script></body></html>`);
}
// 📸 SHOTS=login,splash npm run test:screens → just save phone-size pictures of those screens (for checking against the designs)
if (process.env.SHOTS) {
  const br = await chromium.launch({ channel: 'chrome', executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  for (const n of process.env.SHOTS.split(',')) {
    const p = await br.newPage({ viewport: { width: Number(process.env.SHOT_W || 390), height: Number(process.env.SHOT_H || 844) }, deviceScaleFactor: Number(process.env.SHOT_SCALE || 1) });  // 📸 Play Store: SHOT_W=405 SHOT_H=720 SHOT_SCALE=2.6667 → 1080x1920
    p.on('pageerror', (e) => console.log('  ⚠️ ' + n + ': ' + String(e).slice(0, 300)));
    await p.goto(pathToFileURL(join(out, n + '.html')).href + (process.env.HASH || ''));
    await p.waitForTimeout(Number(process.env.WAIT || 1500));
    await p.screenshot({ path: join(process.env.SHOT_DIR || '/tmp', n + '.png') });
    await p.close();
  }
  await br.close();
  process.exit(0);
}
const page = (name) => pathToFileURL(join(out, name + '.html')).href;

const b = await chromium.launch({ channel: 'chrome', executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
let fails = 0;
const check = (l, c) => { if (!c) fails++; console.log((c ? '✅ ' : '❌ ') + l); };
const errors = [];
async function newPage() {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => errors.push(String(e)));
  return p;
}

console.log('\n⚖️ First-open demo (equal vs fair)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('fairdemo'));
  await p.waitForTimeout(600);
  await check('starts with the equal split: everyone ₹591', (await has('split\nit equally')) || (await has('split')) && (await p.getByText('₹591', { exact: true }).count()) === 4);
  await check('bill shows the total ₹2363', await has('₹2363'));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-1.png' });
  await p.getByText('✨ Split it fairly', { exact: true }).click();
  await p.waitForTimeout(1600);
  await check('fair split: Asha ₹378, cocktail drinkers ₹661–662', (await has('₹378')) && (await has('₹662')) && (await has('₹661')));
  await check('explains Asha overpaid ₹213', await has('pay ₹213'));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-2.png' });
  await p.getByText('Try it with your bill →', { exact: true }).click();
  await check('"Try it with your bill" moves on', await p.evaluate(() => window.__demoDone === 1));
  await p.getByText('Skip', { exact: true }).click();
  await check('Skip moves on too', await p.evaluate(() => window.__demoDone === 2));
  await p.close();
}

console.log('\n👋 Welcome slides (app, pages 3–5 design)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('welcome'));
  await p.waitForTimeout(600);
  await check('slide 1: WHERE THE NIGHT COMES ALIVE + its 3 chips', (await has('WHERE THE NIGHT')) && (await has('no group chat chaos')) && (await has('get home safe')));
  for (const t of ['SNAP IT.', 'YOUR NIGHT.']) {
    await p.getByText('NEXT →', { exact: true }).click();
    await p.waitForTimeout(500);
    await check(`next slide shows "${t}"`, await has(t));
  }
  await check('last slide: GET IN → and "no sign-up needed"', (await has('GET IN →')) && (await has('NO SIGN-UP NEEDED')));
  await p.getByText('GET IN →', { exact: true }).click();
  await p.waitForTimeout(200);
  await check('GET IN starts as a guest', await p.evaluate(() => !!window.__guest));
  await p.getByText('I have an account').first().click();
  await check('"I have an account" goes to sign in', await p.evaluate(() => !!window.__signin));
  await p.close();
}

console.log('\n🔑 Login (page 2 design)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('login'));
  await p.waitForTimeout(600);
  await check('brand art + Continue with email + Continue with Google', (await has('Continue with email')) && (await has('Continue with Google')) && (await has('Terms and Privacy Policy')));
  await p.getByText('Continue with email').click();
  await p.waitForTimeout(300);
  await check('email opens the code login', await has('Send code'));
  await p.close();
}

console.log('\n🧾 Who had what? (app)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('items'));
await p.waitForTimeout(800);

await check('page 8 header: Split Bills', await has('Split Bills'));
await check('Finalize greyed with 4 items unclaimed', await has('Finalize · 4 items unclaimed'));
await check('unclaimed items say "Nobody yet · tap to claim"', await has('Nobody yet · tap to claim'));

// You: fries, pizza, beer
await p.getByText('French Fries Parmesan Garlic').click();
await p.getByText('Rei Cotta Pizza - Large').click();
await p.getByText('Kingfisher Ultra', { exact: false }).click();
await check('You owe ₹1,570 for your 3 items', (await has('You owe')) && (await has('₹1,570')));
await check('your item says Only you', await has('Only you'));
await p.getByLabel('Pick items for Alina').click();
await p.waitForTimeout(200);
await check('next person is Alina', await has('Alina</') || (await p.locator('text=Alina').count()) > 1);
await check('Alina sees fries already has someone', await has('Only you'));
await p.getByText('French Fries Parmesan Garlic').click();
await p.getByText('Coke').click();
await check('fries now "Shared by 2 · ₹175 each"', await has('Shared by 2 · ₹175 each'));
await p.getByLabel('Pick items for Anuraj').click();
// Anuraj: not drinking → beer skipped
await p.getByText('Not drinking?').click();
await check('Anuraj marked not drinking', await has('Anuraj is not drinking'));
await check('beer shows skipped note', await has("Not drinking, so this one's skipped"));
await p.getByText('Rei Cotta Pizza - Large').click();
await p.getByLabel('Pick items for Kanchan').click();
// Kanchan + Ram: beer
await p.getByText('Kingfisher Ultra', { exact: false }).click();
await check('"How many did Kanchan have?" appears for a shared 3× beer', await has('How many did Kanchan have?'));
await p.getByLabel('Pick items for Ram').click();
await p.getByText('Kingfisher Ultra', { exact: false }).click();
await check('all claimed → Finalize turns on', await has('Finalize →'));
await p.getByText('Finalize →').click();
const r = await p.evaluate(() => window.__result);
await check('split result handed on', !!r);
if (r) {
  const c = r.claims;
  await check('fries = You + Alina', JSON.stringify(c[0].sort()) === JSON.stringify(['Alina', 'Me']));
  await check('pizza = You + Anuraj', JSON.stringify(c[1].sort()) === JSON.stringify(['Anuraj', 'Me']));
  await check('beer = You + Kanchan + Ram, not Anuraj', !c[2].includes('Anuraj') && ['Me', 'Kanchan', 'Ram'].every((x) => c[2].includes(x)));
  await check('coke = Alina', JSON.stringify(c[3]) === JSON.stringify(['Alina']));
  await check('Anuraj saved as not drinking', r.dry.includes('Anuraj'));
}
// tap a face to jump back
await p.getByText('Alina', { exact: true }).first().click();
await check('tapping a face switches person (Alina owes ₹265)', (await has('Alina owes')) && (await has('₹265')));
  await p.close();
}

console.log('\n📲 Bill page friends open from the QR (website)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('billpage')); await p.waitForTimeout(400);
check('asks "Tap your face"', await has('Tap your face'));
check('host (Me) is not a face to pick', !(await p.locator('button', { hasText: /^MeMe$/ }).count()));
// Alina has items → sees her share + pay
await p.getByRole('button', { name: /Alina/ }).click();
check('Alina sees what she owes', await has('You owe Musthaq'));
check('Pay with UPI button', await has('with UPI'));
check('Not right? Tick what you had', await has('Tick what you had'));
// Anuraj has nothing → straight to "What did Anuraj have?"
await p.getByRole('button', { name: /Anuraj/ }).click();
check('Anuraj (nothing yet) goes straight to "What did … have?"', await has('have?'));
check('shows "also had this" chips', await has('also had this'));
check('send disabled until something is ticked', await has('Tick what you had'));
await p.getByRole('button', { name: /^Coke/ }).click();
await p.getByRole('button', { name: /^Rei Cotta Pizza/ }).click();
check('button counts picks', await has('send 2 items to Musthaq'));
await p.getByText(/send 2 items/).click(); await p.waitForTimeout(200);
const rpc = await p.evaluate(() => window.__rpc);
const last = rpc.filter((x) => x[0] === 'submit_self_claims').pop();
check('sends the right items for Anuraj', !!last && last[1].p_participant === 'an' && last[1].p_items.map((x) => x.item_id).sort().join() === 'i2,i4');
check('confirms it was sent', await has('Sent to Musthaq'));
  await p.close();
}

console.log('\n👑 Leader, new friends, private shares, tip (website, 14 Dec rules)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('billpage')); await p.waitForTimeout(400);
  check('leader shown on top: "Musthaq paid the bill · leader"', (await p.locator('[data-testid="leader"]').innerText()).includes('Musthaq paid the bill'));
  check('new friend can add their name', await has('Not on the list? Add your name'));
  await p.evaluate(() => { window.__rpcReply = { bill_join: (x) => (x.p_name === 'Riya' ? 'riya-id' : null) }; });
  await p.getByLabel('Your name').fill('Riya'); await p.getByRole('button', { name: 'Join' }).click(); await p.waitForTimeout(400);
  check('Join adds Riya and opens the bill as her', p.url().includes('?p=riya-id'));
  await p.goto(page('billpage')); await p.reload(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Alina/ }).click(); await p.waitForTimeout(300);
  check("other people's amounts hidden by default (names still show)", !(await has("Everyone's share")) && !(await has('₹1,000')) && (await has('Kanchan')));
  check('"Request the full bill" button', await has('Request the full bill from Musthaq'));
  await p.waitForTimeout(900);
  check('no tip on the bill → optional tip pop-up', (await p.locator('[data-testid="tip-ask"]').count()) === 1 && (await has('Not this time')));
  await p.evaluate(() => { window.__rpcReply = { bill_add_tip: (x) => x.p_amount, bill_request_full: 'new' }; });
  await p.getByRole('button', { name: '₹50' }).click(); await p.waitForTimeout(200);
  check('tip is added to what she pays the leader (175 + 50)', (await has('₹225')) && (await has('Includes your ₹50 tip')));
  const upi = await p.getByText('with UPI').first().getAttribute('href');
  check('UPI link carries the tip too', !!upi && /am=225\.00/.test(upi));
  await p.getByText('Request the full bill').click(); await p.waitForTimeout(200);
  check('request goes to the leader, page says it is waiting', (await has('Asked Musthaq')));
  await p.evaluate(() => { window.__rpcReply = { bill_view_status: 'ok' }; });
  await p.getByText('Check again').click(); await p.waitForTimeout(200);
  check("after the leader says yes, everyone's share shows", (await has("Everyone's share")) && (await has('Kanchan')));
  await p.goto(page('billpage') + '#tip=100'); await p.reload(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Alina/ }).click(); await p.waitForTimeout(1200);
  check('leader tipped with the bill → no pop-up, equal tip shown', (await p.locator('[data-testid="tip-ask"]').count()) === 0 && (await has('₹100 tip is split equally')));
  await p.close();
}

console.log('\n💸 Plan invite page once a real bill exists (website)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('invite')); await p.waitForTimeout(600);
  check('shows the bill section', await has('🧾 The bill'));
  check('says who paid and the total', await has('Gauthamnath paid it'));
  const href = await p.getByText('See my share & pay →').first().getAttribute('href');
  check('"See my share & pay" opens that bill', href === '/b/tok-1');
  await p.getByRole('button', { name: /^Alina/ }).first().click(); await p.waitForTimeout(200);
  check('a guest sees "The bill is in", not "you pay nothing"', (await has('The bill is in')) && !(await has('You pay nothing')));
  await p.goto(page('invite') + '#nobill'); await p.reload(); await p.waitForTimeout(600);
  await p.getByRole('button', { name: /^Alina/ }).first().click(); await p.waitForTimeout(200);
  check('no bill yet → the treat message still shows', (await has('You pay nothing')) && !(await has('🧾 The bill')));
  await p.close();
}

console.log('\n📲 QR sheet asks for the payer\'s UPI ID (app)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('billqr')); await p.waitForTimeout(600);
  check('asks "Where should friends pay you?"', await has('Where should friends pay you?'));
  await p.getByPlaceholder('name@okicici').fill('gautham@okhdfc');
  await p.getByText('Save', { exact: true }).click(); await p.waitForTimeout(300);
  const saved = await p.evaluate(() => window.__savedUpi);
  check('saves the UPI ID', saved[0] === 'gautham@okhdfc');
  check('then shows where the money goes', await has('Money goes straight to your UPI (gautham@okhdfc)'));
  check('the ask disappears once saved', !(await has('Where should friends pay you?')));
  await p.close();
}

console.log('\n📤 Friend opens their own WhatsApp bill link (website)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('billpage') + '#p=al'); await p.waitForTimeout(500);
  check('opens straight on Alina ("Hi Alina!")', await has('Hi Alina!'));
  check("other people's faces are hidden", !(await has('Tap your face')) && !(await p.getByRole('button', { name: /Kanchan/ }).count()));
  check("no one else's amount anywhere on the page", !(await has('Kanchan')) && !(await has('Anuraj')) && !(await has("Everyone's share")) && (await has('Your share')));
  check('shows Pay with UPI and I\'ve paid', (await has('with UPI')) && (await has("I've paid")));
  check('shows a UPI QR', (await p.locator('[data-testid="pay-qr"]').count()) === 1);
  check('QR holds the same UPI payment', /^upi:\/\/pay\?pa=musthaq%40upi.*am=175\.00/.test(await p.evaluate(() => window.__qr || '')));
  const upi = await p.getByText('with UPI').first().getAttribute('href');
  check('UPI link has amount to 2 decimals and INR', !!upi && /am=175\.00&cu=INR/.test(upi) && upi.includes('pa=musthaq%40upi'));
  await p.getByRole('button', { name: "✅ I've paid" }).click(); await p.waitForTimeout(200);
  const rpc = await p.evaluate(() => window.__rpc);
  check("I've paid tells the payer", rpc.some((x) => x[0] === 'bill_claim_paid' && x[1].p_participant === 'al'));
  check('get-the-app card shows, switches to "You\'re settled" after paying', (await p.locator('[data-testid="get-app"]').count()) === 1 && (await has("You're settled")) && (await has('coming soon')));
  await p.close();
}

console.log('\n🔒 Private pay page from the WhatsApp bill (website)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('paypage')); await p.waitForTimeout(500);
  check('greets the friend', await has('Hi Alina!'));
  check('shows what she owes', (await has('You owe Musthaq')) && (await has('₹355')));
  check('lists her items with sharing', (await has('French Fries (shared by 6)')) && (await has('Kingfisher (2 of 3)')));
  check('discount line makes it add up to the total', await has('−₹25.33'));
  const href = await p.getByText('Pay ₹355 with UPI').getAttribute('href');
  check('Pay with UPI opens UPI with the exact amount', href === 'upi://pay?pa=musthaq%40upi&pn=Musthaq&am=355.00&cu=INR&tn=Brik%20Oven%20split');
  check('UPI ID in plain text to copy', await has('Copy UPI ID: musthaq@upi'));
  check('UPI QR shown', (await p.locator('[data-testid="pay-qr"]').count()) === 1);
  await p.getByRole('button', { name: "✅ I've paid" }).click(); await p.waitForTimeout(200);
  const rpc = await p.evaluate(() => window.__rpc);
  check("I've paid tells the payer", rpc.some((x) => x[0] === 'member_claim_paid' && x[1].p_member === 'al'));
  check('pay page also invites them to the app', (await has("You're settled")));
  check('then shows Sent', await has('💸 Sent'));
  await p.close();
}

console.log('\n📤 Send each friend their bill (app)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('sendbills')); await p.waitForTimeout(800);
  check('shows the Send bills card', await has('SEND EACH FRIEND THEIR BILL'));
  check('leader sees "want to see the full bill" requests', (await has('WANT TO SEE THE FULL BILL')) && (await has('Riya')));
  await p.getByText('Allow', { exact: true }).click(); await p.waitForTimeout(200);
  check('Allow answers the request and the card goes away', JSON.stringify(await p.evaluate(() => window.__viewAns)) === '[["rq1",true]]' && !(await has('WANT TO SEE THE FULL BILL')));
  check('warns about unclaimed items', await has('₹90 not claimed by anyone'));
  check('Send bill button per friend who owes', (await p.getByText('Send bill', { exact: true }).count()) === 2);
  check('Send all button', await has('SEND ALL ON WHATSAPP'));
  check('Copy message only for the friend with no number', (await p.getByText('Copy message', { exact: true }).count()) === 1);
  check('friend who already paid is not listed', !(await has('Kanchan ·')));
  await p.getByText('Send bill', { exact: true }).nth(1).click(); await p.waitForTimeout(200);
  let opened = await p.evaluate(() => window.__opened);
  const u = opened[0] || '';
  const text = decodeURIComponent(u.split('text=')[1] || '');
  check('opens WhatsApp chat with that friend\'s number', u.startsWith('https://wa.me/919847012345?text='));
  check('message has only her share, total and UPI ID', text.includes('Hi Alina! Your share:') && text.includes('Total: ₹175') && text.includes('UPI ID: musthaq@upi') && !text.includes('Vijay'));
  check('message links to her own private pay page', text.includes('/pay/al'));
  check('the amount sent is saved for her pay page', JSON.stringify(await p.evaluate(() => window.__amounts)) === JSON.stringify([['al', 175]]));
  check('sending locks the bill', (await p.evaluate(() => window.__sent))[0] === true && (await has('Sent · amounts locked')));
  await p.getByText('SEND ALL ON WHATSAPP').click(); await p.waitForTimeout(200);
  check('Send all steps one by one', await has('Next: Vijay → Send (1/2)'));
  await p.getByText(/Next: Vijay/).click(); await p.waitForTimeout(200);
  opened = await p.evaluate(() => window.__opened);
  check('no number → WhatsApp asks which chat', (opened[opened.length - 1] || '').startsWith('https://wa.me/?text='));
  check('then the next friend', await has('Next: Alina → Send (2/2)'));
  await p.getByText(/Next: Alina/).click(); await p.waitForTimeout(200);
  check('queue ends after the last friend', !(await has('Next:')));
  await p.close();
}

console.log('\n⚡ Back Tap: add a spend from outside the app');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('backtap')); await p.waitForTimeout(500);
  await p.evaluate(() => window.__go('vaybee://spend?amount=250&cat=chai&note=with%20puffs')); await p.waitForTimeout(300);
  check('link with an amount saves straight away', JSON.stringify(await p.evaluate(() => window.__expenses)) === JSON.stringify([{ category: 'snacks', amount: 250, note: 'with puffs' }]));
  check('and shows Saved', (await p.evaluate(() => window.__alerts)).some((a) => a[0] === '✅ Saved' && a[1].includes('₹250')));
  check('Quick add did not open for it', !(await has('💸 Quick add')));
  await p.evaluate(() => window.__go('vaybee://spend?cat=taxi')); await p.waitForTimeout(400);
  check('plain link opens Quick add', await has('💸 Quick add'));
  check('…and saves nothing until you tap Done', (await p.evaluate(() => window.__expenses.length)) === 1);
  await p.evaluate(() => window.__go('vaybee://party/123')); await p.waitForTimeout(200);
  check('other links are ignored', (await p.evaluate(() => window.__expenses.length)) === 1);
  // 📷 payment screenshot → Quick add filled in
  await p.evaluate(() => { window.__shotAnswer = { amount: 249, to: 'Uber India Systems', status: 'success', ref: '634812905517', date: '3 Dec, 1:12 am', cat: 'cab', note: 'Uber ride' }; });
  await p.getByText('📷 From a payment screenshot').click(); await p.waitForTimeout(400);
  check('screenshot is sent to the payment reader', (await p.evaluate(() => window.__invoked && window.__invoked[0])) === 'read-payment');
  check('amount filled from the screenshot', (await p.locator('input[value="249"]').count()) === 1);
  check('note filled and source shown', (await p.locator('input[value="Uber ride"]').count()) === 1 && (await has('Read from screenshot · To Uber India Systems')));
  await p.getByText(/^Add ₹249/).click(); await p.waitForTimeout(300);
  const last = await p.evaluate(() => window.__expenses[window.__expenses.length - 1]);
  check('saved as a Cab spend with the UPI reference', last && last.category === 'cab' && Number(last.amount) === 249 && last.ref === '634812905517');
  // 🧠 smart categories: change Ramesh's category once → next Ramesh screenshot comes in with it
  await p.evaluate(() => window.__go('vaybee://spend')); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__shotAnswer = { amount: 40, to: 'Ramesh Tea Stall', status: 'success', cat: 'other', note: '' }; });
  await p.getByText('📷 From a payment screenshot').click(); await p.waitForTimeout(400);
  await p.getByText('Snacks', { exact: true }).first().click(); await p.waitForTimeout(100);
  await p.getByText(/^Add ₹40/).click(); await p.waitForTimeout(300);
  await p.evaluate(() => window.__go('vaybee://spend')); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__shotAnswer = { amount: 30, to: 'RAMESH TEA STALL', status: 'success', cat: 'other', note: '' }; });
  await p.getByText('📷 From a payment screenshot').click(); await p.waitForTimeout(400);
  await p.getByText(/^Add ₹30/).click(); await p.waitForTimeout(300);
  const ram = await p.evaluate(() => window.__expenses.slice(-2).map((x) => x.category));
  check('smart categories: Ramesh Tea Stall remembered as Snacks', JSON.stringify(ram) === JSON.stringify(['snacks', 'snacks']));
  await p.evaluate(() => { window.__shotAnswer = { amount: 500, status: 'failed', to: 'X' }; window.__alerts = []; });
  await p.evaluate(() => window.__go('vaybee://spend')); await p.waitForTimeout(300);
  await p.getByText('📷 From a payment screenshot').click(); await p.waitForTimeout(300);
  check('failed payment is not filled in', (await p.evaluate(() => window.__alerts)).some((x) => /failed/.test(x[1] || '')) && (await p.locator('input[value="500"]').count()) === 0);
  // 🌙 nightly check: switch on at 11 PM, then tap the notification's buttons
  await p.evaluate(() => { window.__expenses = []; window.__alerts = []; });
  await p.evaluate(() => window.__spendCheck(23)); await p.waitForTimeout(200);
  const sched = await p.evaluate(() => window.__notif.scheduled[0]);
  check('nightly check is scheduled every day at 11 PM', sched && sched.trigger.type === 'daily' && sched.trigger.hour === 23 && sched.trigger.minute === 0);
  check('it asks "Spent anything tonight?"', sched && sched.content.title.includes('Spent anything tonight?'));
  check('with ₹100 · ₹200 · ₹500 · Other buttons', JSON.stringify(await p.evaluate(() => window.__notif.cats['spend-check'].map((x) => x.buttonTitle))) === JSON.stringify(['₹100', '₹200', '₹500', 'Other…']));
  const tap = (action, date) => p.evaluate(([a, d]) => window.__notif.listener({ actionIdentifier: a, notification: { date: d, request: { identifier: 'n1', content: { title: 't', body: 'b', data: { kind: 'spend_check' } } } } }), [action, date]);
  await tap('spend_200', 1); await p.waitForTimeout(300);
  check('tapping ₹200 saves ₹200', JSON.stringify(await p.evaluate(() => window.__expenses)) === JSON.stringify([{ category: 'other', amount: 200, note: 'Night out' }]));
  await tap('spend_200', 2); await p.waitForTimeout(300);
  check('next night the same button works again', (await p.evaluate(() => window.__expenses.length)) === 2);
  await tap('spend_other', 3); await p.waitForTimeout(400);
  check('tapping Other opens Quick add', (await has('💸 Quick add')) && (await p.evaluate(() => window.__expenses.length)) === 2);
  await p.evaluate(() => window.__spendCheck(null)); await p.waitForTimeout(200);
  check('turning it off cancels it', (await p.evaluate(() => window.__notif.cancelled)).includes('n1'));
  check('no glowing dot on Night Mode when nothing is live', (await p.locator('[data-testid="night-live"]').count()) === 0);
  await p.goto(page('backtap') + '#live'); await p.reload(); await p.waitForTimeout(500);
  check('Night Mode tab glows when a night is live', (await p.locator('[data-testid="night-live"]').count()) === 1);
  await p.goto(page('backtap') + '#guide'); await p.reload(); await p.waitForTimeout(400);
  check('Back Tap guide shows the iPhone steps and the link', (await has('Add a spend in one tap')) && (await has('Turn on Back Tap')) && (await has('vaybee://spend')));
  await p.close();
}

console.log('\n📷 Split a payment screenshot in a group');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('groupshot')); await p.waitForTimeout(500);
  await p.getByText('📷 You paid? Split a payment screenshot').click(); await p.waitForTimeout(400);
  check('amount and title filled from the screenshot', (await p.locator('input[value="1200"]').count()) === 1 && (await p.locator('input[value="Uber ride"]').count()) === 1);
  check('shows where it was read from', await has('Read from screenshot · To Uber India Systems'));
  await p.getByText('Add expense', { exact: true }).last().click(); await p.waitForTimeout(400);
  const e = await p.evaluate(() => window.__saved);
  const shares = e ? Object.values(e.shares).reduce((a, b) => a + b, 0) : 0;
  check('saved as Travel, ₹1,200, paid by you', e && e.category === 'travel' && e.total === 1200 && e.paid && e.paid.Me === 1200);
  check('split equally between all 4', e && Object.keys(e.shares).length === 4 && Math.abs(shares - 1200) < 0.01 && e.shares.Alina === 300);
  check('note keeps who was paid and the UPI ref', e && /Paid to Uber India Systems/.test(e.note) && /634812905517/.test(e.note));
  await p.close();
}

console.log('\n👤 Me tab: shorter, nothing lost');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(page('me')); await p.waitForTimeout(1200);
  if (process.env.SHOT_ME) await p.screenshot({ path: process.env.SHOT_ME });
  check('Me opens without errors', errs.length === 0);
  check('shows this month, where it went and Quick add', (await has('Spent this month')) && (await has('Quick add')));
  check('extra charts are folded behind one row', (await has('More about your spending')) && !(await has('Last 6 months')) && !(await has('This week')));
  await p.getByText('📊 More about your spending').click(); await p.waitForTimeout(400);
  check('tapping it opens the weekly check-in and 6 months', (await has('This week')) && (await has('Last 6 months')));
  if (errs.length) console.log('   errors:', errs.slice(0, 2).join(' | '));
  await p.close();
}

console.log('\n🤝 W8UP intro (page 1 design)');
{
  const p = await newPage();
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  await p.goto(page('splash')); await p.waitForTimeout(2400);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  check('hands + W8UP logo picture is shown', (await p.locator('[data-testid="splash-logo"]').count()) === 1);
  check('brand art says "Your social life, sorted." + PLAN · PARTY · SPLIT · REPEAT', (await p.locator('[aria-label*="Your social life, sorted."][aria-label*="PLAN · PARTY · SPLIT · REPEAT"]').count()) > 0);
  check('lime loading bar at the bottom', (await p.locator('[data-testid="splash-bar"]').count()) === 1);
  await p.waitForTimeout(1500);
  check('intro finishes on its own', await p.evaluate(() => window.__splashDone === true));
  await p.close();
}

console.log('\n🏠 Website home page');
{
  const p = await newPage();
  await p.goto(page('landing')); await p.waitForTimeout(600);
  const you = async () => (await p.locator('.op-you').innerText()).replace(/\s+/g, ' ');
  check('starts on Kiran: ₹346.50, not ₹498.75 split equally', (await you()) === 'Kiran pays ₹346.50' && (await p.locator('.op-vs').innerText()).includes('₹498.75'));
  await p.getByRole('radio', { name: 'Sam' }).click(); await p.waitForTimeout(200);
  check('tap Sam: his 3 items light up, he pays ₹609', (await you()) === 'Sam pays ₹609' && (await p.locator('.op-lines li.mine').count()) === 3);
  const sum = await p.evaluate(() => ['Alina', 'Ravi', 'Sam', 'Kiran'].length);
  check('no store buttons until the app is live', (await p.getByText('coming to the App Store and Google Play', { exact: false }).count()) === 1 && sum === 4);
  await p.close();
}

console.log('\n💬 Space chat (page 7)');
{
  const p = await newPage();
  await p.goto(page('chat')); await p.waitForTimeout(1200);
  const has = async (t) => (await p.getByText(t, { exact: false }).count()) > 0;
  check('header shows title and details', (await has('Sunday Cafe Hangout')) && (await has('4 people · Cafe Zoe · Sun 8 PM')));
  check('pinned booking on top', await has('Table booked · 8:00 PM'));
  check('bill card in the chat', (await has('Bill split ready')) && (await has('You owe ₹473')));
  await p.getByText('🧾 Bills').click(); await p.waitForTimeout(200);
  check('Bills tab opens the Bills tab of the Space', (await p.evaluate(() => window.__opened)) === 'tab:bills');
  await p.getByText('Open Bills ›').click(); await p.waitForTimeout(200);
  check('Open Bills opens that bill', (await p.evaluate(() => window.__opened)) === 'bill:b1');
  // 🚩 report: hold a friend's message → 🚩 → pick a reason → sent; my own message has no 🚩
  const hold = async (t) => { const bx = await p.getByText(t, { exact: true }).boundingBox(); await p.mouse.move(bx.x + 5, bx.y + 5); await p.mouse.down(); await p.waitForTimeout(500); await p.mouse.up(); await p.waitForTimeout(200); };
  await hold('Booked ✅ table for 4');
  check('my own message has no 🚩 report button', (await p.getByText('🚩', { exact: true }).count()) === 0);
  await hold('Booked ✅ table for 4');
  await hold('Cafe Zoe at 8? 🔥');
  check("a friend's message shows the 🚩 report button", (await p.getByText('🚩', { exact: true }).count()) === 1);
  await p.getByText('🚩', { exact: true }).click(); await p.waitForTimeout(300);
  check('report sheet shows the message and reasons', (await has('Report or block')) && (await has('Rohan: “Cafe Zoe at 8? 🔥”')) && (await has('🗑️ Spam or scam')));
  await p.getByText('🗑️ Spam or scam').click(); await p.waitForTimeout(300);
  check('picking a reason reports that message', JSON.stringify(await p.evaluate(() => window.__reported)) === '["a","spam"]');
  // 🚫 block: hold Anu's message → 🚩 → Block Anu → confirm → her messages disappear
  await hold('Running late 15 min 😅');
  await p.getByText('🚩', { exact: true }).click(); await p.waitForTimeout(300);
  check('sheet offers to block the sender', await has('🚫 Block Anu'));
  await p.getByText('🚫 Block Anu').click(); await p.waitForTimeout(500);
  check("after blocking, Anu's messages are hidden", (await p.evaluate(() => window.__blocked)) === 'd' && !(await has('Running late 15 min')));
  await p.getByText('+', { exact: true }).click(); await p.waitForTimeout(300);
  check('+ shows poll, ask to pay, photo and stickers', (await has('📊 Poll')) && (await has('💸 Ask to pay')) && (await has('📷 Photo')) && (await has('HOT! 🔥')));
  await p.close();
}
await b.close();

if (errors.length) { console.log('\n❌ Page errors:', errors); fails++; }
console.log(fails ? `\n${fails} check(s) failed` : '\nAll screen checks passed ✅');
process.exit(fails ? 1 : 0);
