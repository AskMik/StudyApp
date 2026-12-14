export const MAX_BOX = 5;

export function validateText(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label} is required.`);
  }
  return value.trim();
}

export function createDeck(name, id = crypto.randomUUID()) {
  return { id, name: validateText(name, 'Deck name'), cards: [] };
}

export function createCard(front, back, id = crypto.randomUUID()) {
  return {
    id,
    front: validateText(front, 'Question'),
    back: validateText(back, 'Answer'),
    box: 1,
  };
}

export function rateCard(card, knewIt) {
  if (!Number.isInteger(card.box) || card.box < 1 || card.box > MAX_BOX) {
    throw new Error('Card box must be between 1 and 5.');
  }
  return { ...card, box: knewIt ? Math.min(MAX_BOX, card.box + 1) : 1 };
}

export function shuffleWithinBoxes(cards, random = Math.random) {
  const boxes = new Map();
  for (const card of cards) {
    const group = boxes.get(card.box) ?? [];
    group.push(card);
    boxes.set(card.box, group);
  }
  return [...boxes.keys()].sort((a, b) => a - b).flatMap((box) => {
    const group = [...boxes.get(box)];
    for (let i = group.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    return group;
  });
}

export function addDeck(state, name, id) {
  const deck = createDeck(name, id);
  state.decks.push(deck);
  return deck;
}

export function renameDeck(deck, name) {
  deck.name = validateText(name, 'Deck name');
  return deck;
}

export function removeDeck(state, id) {
  state.decks = state.decks.filter((deck) => deck.id !== id);
}

export function addCard(deck, front, back, id) {
  const card = createCard(front, back, id);
  deck.cards.push(card);
  return card;
}

export function editCard(card, front, back) {
  card.front = validateText(front, 'Question');
  card.back = validateText(back, 'Answer');
  return card;
}

export function removeCard(deck, id) {
  deck.cards = deck.cards.filter((card) => card.id !== id);
}
