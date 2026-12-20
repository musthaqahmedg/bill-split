// 🧯 20 Dec: catches names that point to nothing (like a stray `ER`), which crash the app at start but pass the type check. Runs in npm test.
let g = {};
try { g = (await import('globals')).default; } catch {}
export default [{ files: ['**/*.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } },
  globals: { ...(g.browser || {}), ...(g.node || {}), __DEV__: 'readonly', require: 'readonly', module: 'writable', console: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', fetch: 'readonly', AbortController: 'readonly', URLSearchParams: 'readonly', process: 'readonly', Promise: 'readonly' } },
  rules: { 'no-undef': 'error' } }];
