import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [page, css, supabase, nextConfig] = await Promise.all([
  readFile(new URL('../app/page.js', import.meta.url), 'utf8'),
  readFile(new URL('../app/globals.css', import.meta.url), 'utf8'),
  readFile(new URL('./supabase.js', import.meta.url), 'utf8'),
  readFile(new URL('../next.config.mjs', import.meta.url), 'utf8'),
]);

test('React study session gates answers and ratings behind reveal', () => {
  assert.match(page, /screen\.revealed \? <div className="study-answer" role="status">/);
  assert.match(page, /screen\.revealed \? <div className="study-answer"[\s\S]*?<div className="rate-actions">/);
  assert.match(page, /rateCard\(card, knewIt\)/);
  assert.match(page, /onReveal=\{\(\) => setScreen/);
});

test('React UI includes accessible feedback and the responsive purple theme', () => {
  assert.match(page, /role="dialog" aria-modal="true"/);
  assert.match(page, /role="alert"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /mode: 'cloud'/);
  assert.match(page, /mode: 'local'/);
  assert.match(page, /getMissingSupabaseEnvironmentVariables/);
  assert.match(page, /Connected to Supabase/);
  assert.match(page, /Deck saved to Supabase/);
  assert.match(page, /Deck saved on this device/);
  assert.match(page, /saveCloudDecks\(persistence\.client, persistence\.userId, snapshot\)/);
  assert.match(page, /insertCloudDeck\(persistence\.client, persistence\.userId, deck\)/);
  assert.match(page, /insertCloudCard\(persistence\.client, persistence\.userId, editor\.deckId, card\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(css, /--purple:/);
  assert.match(supabase, /process\.env\.SUPABASE_URL/);
  assert.match(supabase, /process\.env\.SUPABASE_PUBLISHABLE_KEY/);
  assert.match(nextConfig, /SUPABASE_URL: process\.env\.SUPABASE_URL/);
  assert.match(nextConfig, /SUPABASE_PUBLISHABLE_KEY: process\.env\.SUPABASE_PUBLISHABLE_KEY/);
});
