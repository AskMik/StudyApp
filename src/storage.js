export function readState(storage) {
  try {
    const saved = storage.getItem('studysprint.data.v1');
    if (!saved) return { state: { decks: [] }, available: true };
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed.decks)
      ? { state: parsed, available: true }
      : { state: { decks: [] }, available: false };
  } catch {
    return { state: { decks: [] }, available: false };
  }
}

export function writeState(storage, state) {
  try {
    storage.setItem('studysprint.data.v1', JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
