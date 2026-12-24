// 🚀 Send the latest app to testers in one go:  npm run ship -- "what changed"
//    Add --play to ALSO update the Play Store app (production channel):  npm run ship -- "what changed" --play
// 1) get the latest code from GitHub  2) install libraries if they changed  3) publish to the "preview" channel
// Works on Windows PowerShell, macOS and Linux.
import { execSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const run = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
// One command string (not cmd + args) so Node doesn't warn about shell args (DEP0190).
const live = (cmd, args) => {
  const r = spawnSync([cmd, ...args].join(' '), { stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    console.error(`\n❌ "${cmd} ${args.join(' ')}" failed. Nothing was sent. Copy the error above to Claude.`);
    process.exit(1);
  }
};

const toPlay = process.argv.includes('--play');
const message = (process.argv.slice(2).filter((a) => a !== '--play').join(' ').replace(/["`$]/g, '').trim()) || `Update ${new Date().toLocaleDateString('en-IN')}`;
console.log('🚀 Shipping:', message);

// 1. npm install on Windows sometimes rewrites package-lock.json, which blocks git pull. That file only
//    ever comes from GitHub here, so put it back first. Any OTHER local change stops us (never thrown away).
const status = execSync('git status --porcelain', { encoding: 'utf8' }); // not trimmed: each line is 'XY path'
const changed = status.split('\n').filter((l) => l.length > 3).map((l) => l.slice(3).replace(/^"|"$/g, ''));
const lock = changed.filter((f) => /package-lock\.json$/.test(f));
const other = changed.filter((f) => !/package-lock\.json$/.test(f));
if (other.length) {
  console.error('❌ Your laptop has changes to these files, so I stopped (nothing sent):\n  ' + other.join('\n  ') + '\nTell Claude, or undo them first.');
  process.exit(1);
}
const top = run('git rev-parse --show-toplevel'); // git lists paths from the project's top folder
for (const f of lock) execSync(`git checkout -- "${f}"`, { cwd: top, stdio: 'ignore' });
if (lock.length) console.log('↩️  Put package-lock.json back to the GitHub version');

const before = run('git rev-parse HEAD');
const lockBefore = readFileSync('package-lock.json', 'utf8');
live('git', ['pull', '--ff-only']);
const after = run('git rev-parse HEAD');
console.log(before === after ? '✅ Already had the latest code' : `✅ Got the latest code (${run('git log --oneline -1')})`);

// 2. Libraries: install when GitHub changed them OR when the laptop's installed libraries don't match the list
//    (e.g. someone ran git pull by hand first). `npm ls` fails when anything is missing or the wrong version.
//    npm ci installs exactly what's listed and doesn't rewrite the file.
const libsOk = spawnSync('npm ls --depth=0', { stdio: 'ignore', shell: true }).status === 0;
if (readFileSync('package-lock.json', 'utf8') !== lockBefore || !libsOk) {
  console.log('📦 Installing the libraries listed on GitHub...');
  live('npm', ['ci', '--no-audit', '--no-fund']);
}

// 3. Safety check: the app must point at the opyo-app project (the one testers are members of),
//    and the update address must match that project, or Expo Go shows "requires authentication".
const cfg = JSON.parse(readFileSync('app.json', 'utf8')).expo;
const pid = cfg.extra && cfg.extra.eas && cfg.extra.eas.projectId;
if (cfg.owner !== 'opyo-app' || !pid || !(cfg.updates && cfg.updates.url || '').endsWith(pid)) {
  console.error('❌ app.json project settings look wrong (owner / projectId / updates.url). Nothing sent. Tell Claude.');
  process.exit(1);
}

// 4. Publish. The "preview" channel is what Gautham's QR code opens.
const code = (readFileSync('services/buildInfo.js', 'utf8').match(/CODE_DATE = '([^']+)'/) || [])[1];
live('eas', ['update', '--channel', 'preview', '--message', JSON.stringify(message), '--environment', 'preview', '--non-interactive']);
if (toPlay) {
  // 📲 Play Store app (closed test + later the public app) listens on the "production" channel
  live('eas', ['update', '--channel', 'production', '--message', JSON.stringify(message), '--environment', 'production', '--non-interactive']);
  console.log('\n📲 Play Store app updated too. Testers get it the next time they open W8UP twice.');
}
console.log(`\n✅ Sent! Code of ${code || '?'}. Testers: close Expo Go fully and open it again (twice if needed).`);
console.log('   Check on their phone: Me → Help → bottom line shows "code of ' + (code || '?') + '"');
