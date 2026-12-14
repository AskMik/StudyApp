import { readState } from './storage.js';

const MIGRATION_MARKER = 'studysprint.cloud-migrated.v1';

function throwIfError(result) {
  if (result.error) throw result.error;
  return result.data;
}

export async function insertCloudDeck(client, userId, deck) {
  throwIfError(await client.from('decks').insert({
    id: deck.id,
    user_id: userId,
    name: deck.name,
  }));
}

export async function insertCloudCard(client, userId, deckId, card) {
  throwIfError(await client.from('cards').insert({
    id: card.id,
    user_id: userId,
    deck_id: deckId,
    front: card.front,
    back: card.back,
    box: card.box,
  }));
}

async function fetchRows(client, table, columns, userId) {
  return throwIfError(await client.from(table).select(columns).eq('user_id', userId)) ?? [];
}

export async function readCloudDecks(client, userId) {
  const [deckRows, cardRows] = await Promise.all([
    fetchRows(client, 'decks', 'id,name,created_at', userId),
    fetchRows(client, 'cards', 'id,deck_id,front,back,box', userId),
  ]);
  const cardsByDeck = new Map();
  for (const row of cardRows) {
    const cards = cardsByDeck.get(row.deck_id) ?? [];
    cards.push({ id: row.id, front: row.front, back: row.back, box: row.box });
    cardsByDeck.set(row.deck_id, cards);
  }
  return deckRows.map((deck) => ({ id: deck.id, name: deck.name, cards: cardsByDeck.get(deck.id) ?? [] }));
}

async function deleteRows(client, table, userId, ids) {
  if (!ids.length) return;
  throwIfError(await client.from(table).delete().eq('user_id', userId).in('id', ids));
}

export async function saveCloudDecks(client, userId, decks) {
  const [existingDecks, existingCards] = await Promise.all([
    fetchRows(client, 'decks', 'id', userId),
    fetchRows(client, 'cards', 'id', userId),
  ]);
  const deckIds = new Set(decks.map((deck) => deck.id));
  const cardIds = new Set(decks.flatMap((deck) => deck.cards.map((card) => card.id)));

  const deckRows = decks.map((deck) => ({ id: deck.id, user_id: userId, name: deck.name }));
  if (deckRows.length) throwIfError(await client.from('decks').upsert(deckRows, { onConflict: 'id' }));

  const cardRows = decks.flatMap((deck) => deck.cards.map((card) => ({
    id: card.id,
    user_id: userId,
    deck_id: deck.id,
    front: card.front,
    back: card.back,
    box: card.box,
  })));
  if (cardRows.length) throwIfError(await client.from('cards').upsert(cardRows, { onConflict: 'id' }));

  const removedCards = existingCards.map((card) => card.id).filter((id) => !cardIds.has(id));
  await deleteRows(client, 'cards', userId, removedCards);
  const removedDecks = existingDecks.map((deck) => deck.id).filter((id) => !deckIds.has(id));
  await deleteRows(client, 'decks', userId, removedDecks);
}

function hasMigrated(storage, userId) {
  try { return storage.getItem(`${MIGRATION_MARKER}.${userId}`) === 'true'; }
  catch { return false; }
}

function markMigrated(storage, userId) {
  try { storage.setItem(`${MIGRATION_MARKER}.${userId}`, 'true'); }
  catch { /* Cloud data remains authoritative if the browser cache is unavailable. */ }
}

export async function loadCloudDecks(client, userId, localStorage) {
  const cloudDecks = await readCloudDecks(client, userId);
  if (hasMigrated(localStorage, userId)) return { decks: cloudDecks, migrated: false };
  if (cloudDecks.length) {
    markMigrated(localStorage, userId);
    return { decks: cloudDecks, migrated: false };
  }

  const localDecks = readState(localStorage).state.decks;
  if (localDecks.length) await saveCloudDecks(client, userId, localDecks);
  markMigrated(localStorage, userId);
  return { decks: localDecks, migrated: localDecks.length > 0 };
}
