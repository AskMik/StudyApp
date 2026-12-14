import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { insertCloudCard, insertCloudDeck, loadCloudDecks, saveCloudDecks } from './cloud.js';
import { getOrCreateSupabaseUser } from './supabase.js';

const migration = await readFile(new URL('../supabase/migrations/20261214000000_create_decks_and_cards.sql', import.meta.url), 'utf8');

function memorySupabase(seed = {}) {
  const tables = { decks: [...(seed.decks ?? [])], cards: [...(seed.cards ?? [])] };
  const client = {
    tables,
    from(table) {
      let operation = 'select';
      const filters = {};
      const query = {
        select() { operation = 'select'; return this; },
        eq(column, value) { filters[column] = value; return this; },
        in(column, values) { filters[column] = new Set(values); return this; },
        delete() { operation = 'delete'; return this; },
        async upsert(rows) {
          for (const row of rows) {
            const index = tables[table].findIndex((saved) => saved.id === row.id);
            if (index < 0) tables[table].push({ ...row });
            else tables[table][index] = { ...tables[table][index], ...row };
          }
          return { data: null, error: null };
        },
        async insert(rows) {
          tables[table].push(...(Array.isArray(rows) ? rows : [rows]).map((row) => ({ ...row })));
          return { data: null, error: null };
        },
        then(resolve, reject) {
          const matches = (row) => Object.entries(filters).every(([column, value]) => value instanceof Set ? value.has(row[column]) : row[column] === value);
          if (operation === 'delete') tables[table] = tables[table].filter((row) => !matches(row));
          const data = operation === 'select' ? tables[table].filter(matches).map((row) => ({ ...row })) : null;
          return Promise.resolve({ data, error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return client;
}

function memoryStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}

test('cloud decks and cards load as nested decks and cloud data wins over local cache', async () => {
  const client = memorySupabase({
    decks: [{ id: 'd1', user_id: 'user-1', name: 'Cloud', created_at: '2026-01-01' }],
    cards: [{ id: 'c1', user_id: 'user-1', deck_id: 'd1', front: 'Q', back: 'A', box: 2 }],
  });
  const storage = memoryStorage({
    'studysprint.data.v1': JSON.stringify({ decks: [{ id: 'stale', name: 'Old local copy', cards: [] }] }),
  });
  const result = await loadCloudDecks(client, 'user-1', storage);
  assert.deepEqual(result, { decks: [{ id: 'd1', name: 'Cloud', cards: [{ id: 'c1', front: 'Q', back: 'A', box: 2 }] }], migrated: false });
  assert.equal(storage.getItem('studysprint.cloud-migrated.v1.user-1'), 'true');
});

test('local decks and cards migrate into relational tables for a new cloud user', async () => {
  const localDecks = [{ id: 'd-local', name: 'Keep me', cards: [{ id: 'c-local', front: 'Q', back: 'A', box: 3 }] }];
  const client = memorySupabase();
  const storage = memoryStorage({ 'studysprint.data.v1': JSON.stringify({ decks: localDecks }) });
  const result = await loadCloudDecks(client, 'user-1', storage);
  assert.deepEqual(result, { decks: localDecks, migrated: true });
  assert.deepEqual(client.tables.decks.map(({ id, user_id, name }) => ({ id, user_id, name })), [{ id: 'd-local', user_id: 'user-1', name: 'Keep me' }]);
  assert.deepEqual(client.tables.cards.map(({ id, user_id, deck_id, front, back, box }) => ({ id, user_id, deck_id, front, back, box })), [{ id: 'c-local', user_id: 'user-1', deck_id: 'd-local', front: 'Q', back: 'A', box: 3 }]);
  assert.equal(storage.getItem('studysprint.cloud-migrated.v1.user-1'), 'true');
});

test('completed empty cloud setup does not resurrect stale local decks', async () => {
  const staleLocal = [{ id: 'old', name: 'Deleted before', cards: [] }];
  const client = memorySupabase();
  const storage = memoryStorage({
    'studysprint.data.v1': JSON.stringify({ decks: staleLocal }),
    'studysprint.cloud-migrated.v1.user-1': 'true',
  });
  const result = await loadCloudDecks(client, 'user-1', storage);
  assert.deepEqual(result, { decks: [], migrated: false });
  assert.deepEqual(client.tables.decks, []);
});

test('saving syncs deck/card edits and removes deleted records for that user', async () => {
  const client = memorySupabase({
    decks: [{ id: 'd1', user_id: 'user-1', name: 'Old' }, { id: 'd2', user_id: 'user-1', name: 'Delete' }],
    cards: [{ id: 'c1', user_id: 'user-1', deck_id: 'd1', front: 'Old Q', back: 'Old A', box: 1 }, { id: 'c2', user_id: 'user-1', deck_id: 'd1', front: 'Remove', back: 'Me', box: 1 }],
  });
  const decks = [{ id: 'd1', name: 'Renamed', cards: [{ id: 'c1', front: 'New Q', back: 'New A', box: 4 }, { id: 'c3', front: 'New card', back: 'Answer', box: 1 }] }];
  await saveCloudDecks(client, 'user-1', decks);
  assert.deepEqual(client.tables.decks, [{ id: 'd1', user_id: 'user-1', name: 'Renamed' }]);
  assert.deepEqual(client.tables.cards, [
    { id: 'c1', user_id: 'user-1', deck_id: 'd1', front: 'New Q', back: 'New A', box: 4 },
    { id: 'c3', user_id: 'user-1', deck_id: 'd1', front: 'New card', back: 'Answer', box: 1 },
  ]);
});

test('new deck and card creation uses direct inserts with the active user ID', async () => {
  const client = memorySupabase();
  await insertCloudDeck(client, 'user-1', { id: 'd1', name: 'Biology' });
  await insertCloudCard(client, 'user-1', 'd1', { id: 'c1', front: 'Cell?', back: 'Basic unit', box: 1 });
  assert.deepEqual(client.tables.decks, [{ id: 'd1', user_id: 'user-1', name: 'Biology' }]);
  assert.deepEqual(client.tables.cards, [{ id: 'c1', user_id: 'user-1', deck_id: 'd1', front: 'Cell?', back: 'Basic unit', box: 1 }]);
});

test('Supabase reuses an existing session and creates one when absent', async () => {
  const existing = { id: 'user-1' };
  let anonymousCalls = 0;
  const client = { auth: {
    async getSession() { return { data: { session: { user: existing } }, error: null }; },
    async signInAnonymously() { anonymousCalls += 1; return { data: { user: { id: 'new-user' } }, error: null }; },
  } };
  assert.equal(await getOrCreateSupabaseUser(client), existing);
  assert.equal(anonymousCalls, 0);
  client.auth.getSession = async () => ({ data: { session: null }, error: null });
  assert.deepEqual(await getOrCreateSupabaseUser(client), { id: 'new-user' });
  assert.equal(anonymousCalls, 1);
});

test('both database tables enforce ownership with RLS and no public table grants', () => {
  assert.match(migration, /create table if not exists public\.decks/);
  assert.match(migration, /create table if not exists public\.cards/);
  assert.equal((migration.match(/enable row level security/g) ?? []).length, 2);
  assert.match(migration, /revoke all on table public\.decks, public\.cards from public, anon, authenticated/);
  assert.match(migration, /grant select, insert, update, delete on table public\.decks, public\.cards to authenticated/);
  assert.equal((migration.match(/create policy/g) ?? []).length, 8);
  assert.match(migration, /foreign key \(deck_id, user_id\)[\s\S]*?on delete cascade/);
  assert.doesNotMatch(migration, /service_role/i);
});
