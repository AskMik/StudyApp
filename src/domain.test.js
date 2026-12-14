import test from 'node:test';
import assert from 'node:assert/strict';
import { addCard, addDeck, createCard, createDeck, editCard, rateCard, removeCard, removeDeck, renameDeck, shuffleWithinBoxes } from './domain.js';

test('deck and card text is trimmed and required', () => {
  assert.equal(createDeck(' Biology ', 'd1').name, 'Biology');
  assert.deepEqual(createCard(' Q ', ' A ', 'c1'), { id: 'c1', front: 'Q', back: 'A', box: 1 });
  assert.throws(() => createDeck('  '), /Deck name is required/);
  assert.throws(() => createCard('', 'answer'), /Question is required/);
  assert.throws(() => createCard('question', '  '), /Answer is required/);
});

test('correct answers advance one box and stop at five', () => {
  assert.equal(rateCard({ box: 1 }, true).box, 2);
  assert.equal(rateCard({ box: 4 }, true).box, 5);
  assert.equal(rateCard({ box: 5 }, true).box, 5);
});

test('incorrect answers return a card to box one from every valid box', () => {
  for (let box = 1; box <= 5; box += 1) assert.equal(rateCard({ box }, false).box, 1);
});

test('invalid card boxes are rejected', () => {
  assert.throws(() => rateCard({ box: 0 }, true), /between 1 and 5/);
  assert.throws(() => rateCard({ box: 6 }, false), /between 1 and 5/);
});

test('study queue keeps boxes ordered and shuffles only within each box', () => {
  const cards = [{ id: 'a', box: 2 }, { id: 'b', box: 1 }, { id: 'c', box: 1 }];
  assert.deepEqual(shuffleWithinBoxes(cards, () => 0).map((card) => card.box), [1, 1, 2]);
  assert.deepEqual(shuffleWithinBoxes(cards, () => 0).map((card) => card.id), ['c', 'b', 'a']);
});

test('deck and card management supports add, edit, rename, and delete', () => {
  const state = { decks: [] };
  const deck = addDeck(state, 'History', 'd1');
  assert.equal(deck.name, 'History');
  const card = addCard(deck, 'When?', 'Now.', 'c1');
  assert.equal(deck.cards.length, 1);
  editCard(card, 'Where?', 'Here.');
  assert.deepEqual([card.front, card.back, card.box], ['Where?', 'Here.', 1]);
  assert.throws(() => editCard(card, ' ', 'Here.'), /Question is required/);
  renameDeck(deck, 'Modern history');
  assert.equal(deck.name, 'Modern history');
  removeCard(deck, card.id);
  assert.equal(deck.cards.length, 0);
  addCard(deck, 'Q', 'A', 'c2');
  removeDeck(state, deck.id);
  assert.deepEqual(state.decks, []);
});
