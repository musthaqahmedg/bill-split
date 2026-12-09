import { test } from 'node:test';
import assert from 'node:assert/strict';

// An update must never ship without the server address (eas update --environment ignores .env).
test('built-in server address and key are always there', async () => {
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const c = await import('../services/publicConfig.js');
  assert.match(c.SUPABASE_URL, /^https:\/\/\w+\.supabase\.co$/);
  assert.ok(c.SUPABASE_ANON_KEY.length > 100);
});
