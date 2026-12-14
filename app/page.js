'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createCard, createDeck, editCard, rateCard, shuffleWithinBoxes } from '../src/domain.js';
import { readState, writeState } from '../src/storage.js';
import { insertCloudCard, insertCloudDeck, loadCloudDecks, saveCloudDecks } from '../src/cloud.js';
import { createSupabaseBrowserClient, getMissingSupabaseEnvironmentVariables, getOrCreateSupabaseUser } from '../src/supabase.js';

const icons = ['✳', '◈', '⌘', '✿', '◇'];

export default function HomePage() {
  const [decks, setDecks] = useState([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [persistence, setPersistence] = useState({ mode: 'connecting' });
  const [screen, setScreen] = useState({ page: 'home' });
  const [editor, setEditor] = useState(null);
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const pendingSave = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        const client = createSupabaseBrowserClient();
        if (!client) {
          const local = readState(window.localStorage);
          if (!cancelled) {
            setDecks(local.state.decks);
            setStorageError(!local.available);
            setPersistence({ mode: 'local', missing: getMissingSupabaseEnvironmentVariables() });
          }
        } else {
          const user = await getOrCreateSupabaseUser(client);
          const cloud = await loadCloudDecks(client, user.id, window.localStorage);
          if (!cancelled) {
            setDecks(cloud.decks);
            setPersistence({ mode: 'cloud', client, userId: user.id });
          }
        }
      } catch (exception) {
        const local = readState(window.localStorage);
        if (!cancelled) {
          setDecks(local.state.decks);
          setStorageError(!local.available);
          setPersistence({ mode: 'error', message: exception.message });
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    initialize();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!writeStateSafe(decks)) setStorageError(true);
    if (persistence.mode !== 'cloud') return;
    const snapshot = decks;
    pendingSave.current = pendingSave.current.catch(() => {}).then(() =>
      saveCloudDecks(persistence.client, persistence.userId, snapshot)
    ).catch((exception) => {
      setPersistence((current) => current.mode === 'cloud' ? { mode: 'error', message: exception.message } : current);
    });
  }, [decks, ready, persistence]);

  const selectedDeck = decks.find((deck) => deck.id === screen.deckId);
  const totalCards = useMemo(() => decks.reduce((sum, deck) => sum + deck.cards.length, 0), [decks]);

  function writeStateSafe(nextDecks) {
    try { return writeState(window.localStorage, { decks: nextDecks }); }
    catch { return false; }
  }

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }

  function openEditor(type, deckId, cardId = null) {
    setError(''); setMenu(null); setEditor({ type, deckId, cardId });
  }

  async function saveEditor(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (editor.type === 'deck') {
        const deck = createDeck(values.name);
        if (persistence.mode === 'cloud') await insertCloudDeck(persistence.client, persistence.userId, deck);
        setDecks((current) => [...current, deck]);
        notify(persistence.mode === 'cloud' ? 'Deck saved to Supabase' : 'Deck saved on this device');
      } else if (editor.type === 'rename') {
        const deck = decks.find((item) => item.id === editor.deckId);
        const updated = createDeck(values.name, deck.id);
        setDecks((current) => current.map((item) => item.id === deck.id ? { ...item, name: updated.name } : item));
        notify('Deck renamed');
      } else if (editor.type === 'card') {
        const card = createCard(values.front, values.back);
        if (persistence.mode === 'cloud') await insertCloudCard(persistence.client, persistence.userId, editor.deckId, card);
        setDecks((current) => current.map((deck) => deck.id === editor.deckId ? { ...deck, cards: [...deck.cards, card] } : deck));
        notify(persistence.mode === 'cloud' ? 'Card saved to Supabase' : 'Card saved on this device · box 1');
      } else if (editor.type === 'edit-card') {
        const deck = decks.find((item) => item.id === editor.deckId);
        const card = deck.cards.find((item) => item.id === editor.cardId);
        const updated = editCard({ ...card }, values.front, values.back);
        setDecks((current) => current.map((item) => item.id === deck.id ? { ...item, cards: item.cards.map((entry) => entry.id === card.id ? updated : entry) } : item));
        notify('Card updated');
      }
      setEditor(null);
    } catch (exception) { setError(exception.message); }
  }

  function startStudy(deck) {
    setMenu(null);
    setScreen({ page: 'study', deckId: deck.id, queue: shuffleWithinBoxes(deck.cards).map((card) => card.id), index: 0, revealed: false, correct: 0, missed: 0 });
  }

  function answer(knewIt) {
    const deck = decks.find((item) => item.id === screen.deckId);
    const cardId = screen.queue[screen.index];
    setDecks((current) => current.map((item) => item.id !== deck.id ? item : {
      ...item,
      cards: item.cards.map((card) => card.id === cardId ? rateCard(card, knewIt) : card),
    }));
    setScreen((current) => ({ ...current, index: current.index + 1, revealed: false, [knewIt ? 'correct' : 'missed']: current[knewIt ? 'correct' : 'missed'] + 1 }));
  }

  function deleteDeck(deck) {
    if (window.confirm(`Delete “${deck.name}” and all ${deck.cards.length} cards? This cannot be undone.`)) {
      setDecks((current) => current.filter((item) => item.id !== deck.id));
      setScreen({ page: 'home' }); setMenu(null); notify('Deck deleted');
    }
  }

  function deleteCard(deck, cardId) {
    if (window.confirm('Delete this flashcard?')) {
      setDecks((current) => current.map((item) => item.id === deck.id ? { ...item, cards: item.cards.filter((card) => card.id !== cardId) } : item));
      setMenu(null); notify('Card deleted');
    }
  }

  function goToDeck(deck) { setScreen({ page: 'deck', deckId: deck.id }); setMenu(null); }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen({ page: 'home' })} aria-label="StudySprint home"><span className="brand-mark">S</span> StudySprint</button>
        <span className="local-badge"><i /> Your own space</span>
      </header>

      {persistence.mode === 'connecting' && <p className="storage-note" role="status">Connecting to your study space…</p>}
      {persistence.mode === 'cloud' && <p className="storage-note cloud-note" role="status">Connected to Supabase · decks and cards save to the cloud</p>}
      {persistence.mode === 'local' && <p className="storage-note" role="status">Supabase is not configured ({persistence.missing.join(', ')}). Your data is saved in this browser only.</p>}
      {persistence.mode === 'error' && <p className="storage-note" role="alert">Cloud sync is unavailable. Changes are saved in this browser. {persistence.message}</p>}
      {storageError && <p className="storage-note" role="alert">Browser storage is unavailable. Changes may not persist on this device.</p>}

      {screen.page === 'home' && <>
        <section className="hero">
          <div><p className="eyebrow">YOUR STUDY SPACE</p><h1>Make it stick.</h1><p className="hero-copy">A little practice goes a long way. Pick a deck and get started.</p></div>
          <button className="button primary" onClick={() => openEditor('deck')}>＋ &nbsp; Create a deck</button>
        </section>
        <div className="section-line"><span>Your decks</span><span>{decks.length} {decks.length === 1 ? 'deck' : 'decks'} · {totalCards} {totalCards === 1 ? 'card' : 'cards'}</span></div>
        <section className="deck-grid">
          {decks.length ? decks.map((deck, index) => <article className="deck-card" key={deck.id}>
            <div className="deck-top"><span className="deck-icon">{icons[index % icons.length]}</span><button className="dots" onClick={() => setMenu(menu?.id === deck.id ? null : { type: 'deck', id: deck.id })} aria-label={`Options for ${deck.name}`}>···</button></div>
            {menu?.type === 'deck' && menu.id === deck.id && <div className="menu-pop"><button onClick={() => openEditor('rename', deck.id)}>Rename deck</button><button className="delete-menu" onClick={() => deleteDeck(deck)}>Delete deck</button></div>}
            <h2>{deck.name}</h2><span className="deck-count">{deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'}</span>
            <div className="deck-bottom"><span className="box-dots" aria-label="Cards distributed across five boxes">{Array.from({ length: 5 }, (_, i) => <i key={i} className={deck.cards.some((card) => card.box > i) ? 'filled' : ''} />)}</span><button className="text-link" onClick={() => goToDeck(deck)}>Open deck&nbsp; →</button></div>
          </article>) : <div className="empty"><div className="empty-icon">✳</div><h2>Your first deck starts here</h2><p>Create a deck for a subject, a language, or anything you want to remember.</p><button className="button primary" onClick={() => openEditor('deck')}>Create your first deck</button></div>}
        </section>
      </>}

      {screen.page === 'deck' && selectedDeck && <>
        <div className="view-head"><button className="back" onClick={() => setScreen({ page: 'home' })} aria-label="Back to decks">←</button><div className="view-title"><h1>{selectedDeck.name}</h1><p>{selectedDeck.cards.length} {selectedDeck.cards.length === 1 ? 'flashcard' : 'flashcards'} · Five-box Leitner system</p></div><div className="view-actions"><button className="button soft" onClick={() => openEditor('card', selectedDeck.id)}>＋ Add card</button><button className="button soft" onClick={() => openEditor('rename', selectedDeck.id)}>Rename</button></div></div>
        <section className="study-banner"><div><strong>Ready for a quick sprint?</strong><small>{selectedDeck.cards.length ? `${selectedDeck.cards.length} cards in this session` : 'Add a card to start your first session'}</small></div><button className="button lime" onClick={() => startStudy(selectedDeck)} disabled={!selectedDeck.cards.length}>Start studying&nbsp; →</button></section>
        <div className="section-line"><span>Cards</span><span>QUESTION · ANSWER</span></div>
        <section className="card-list">{selectedDeck.cards.length ? selectedDeck.cards.map((card) => <article className="flash-row" key={card.id}><p><span className="label">Question</span>{card.front}</p><p className="answer"><span className="label">Answer</span>{card.back}</p><span className="box-tag">Box {card.box}</span><button className="row-menu" aria-label="Card options" onClick={() => setMenu(menu?.id === card.id ? null : { type: 'card', id: card.id })}>···</button>{menu?.type === 'card' && menu.id === card.id && <div className="menu-pop card-menu"><button onClick={() => openEditor('edit-card', selectedDeck.id, card.id)}>Edit card</button><button className="delete-menu" onClick={() => deleteCard(selectedDeck, card.id)}>Delete card</button></div>}</article>) : <div className="empty"><div className="empty-icon">▤</div><h2>No cards yet</h2><p>Add your first question and answer to this deck.</p><button className="button primary" onClick={() => openEditor('card', selectedDeck.id)}>Add a card</button></div>}</section>
      </>}

      {screen.page === 'study' && selectedDeck && <StudySession deck={selectedDeck} screen={screen} onBack={() => goToDeck(selectedDeck)} onReveal={() => setScreen((current) => ({ ...current, revealed: true }))} onAnswer={answer} onRetry={() => startStudy(selectedDeck)} />}

      <footer>Small steps. Stronger memory. <span>Saved on this device.</span></footer>

      {editor && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditor(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="dialog-close" onClick={() => setEditor(null)} aria-label="Close">×</button>
        <p className="eyebrow">{editor.type === 'deck' ? 'NEW DECK' : editor.type.includes('card') ? 'FLASHCARD' : 'DECK SETTINGS'}</p>
        <h2 id="modal-title">{editor.type === 'deck' ? 'Create a deck' : editor.type === 'rename' ? 'Rename deck' : editor.type === 'edit-card' ? 'Edit flashcard' : 'Add a flashcard'}</h2>
        <form onSubmit={saveEditor}>
          {editor.type === 'deck' || editor.type === 'rename' ? <label className="field"><span>Deck name</span><input name="name" defaultValue={editor.type === 'rename' ? decks.find((deck) => deck.id === editor.deckId)?.name : ''} placeholder="e.g. Spanish basics" required autoFocus /></label> : <>
            <label className="field"><span>Question · front</span><textarea name="front" defaultValue={editor.type === 'edit-card' ? decks.find((deck) => deck.id === editor.deckId)?.cards.find((card) => card.id === editor.cardId)?.front : ''} placeholder="What do you want to remember?" required autoFocus /></label>
            <label className="field"><span>Answer · back</span><textarea name="back" defaultValue={editor.type === 'edit-card' ? decks.find((deck) => deck.id === editor.deckId)?.cards.find((card) => card.id === editor.cardId)?.back : ''} placeholder="Write the answer here…" required /></label>
          </>}
          <p className="form-error" role="alert">{error}</p><div className="dialog-actions"><button type="button" className="button soft" onClick={() => setEditor(null)}>Cancel</button><button className="button primary">Save</button></div>
        </form>
      </section></div>}
      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </main>
  );
}

function StudySession({ deck, screen, onBack, onReveal, onAnswer, onRetry }) {
  const total = screen.queue.length;
  if (screen.index >= total) return <>
    <div className="view-head"><button className="back" onClick={onBack} aria-label="Back to deck">←</button><div className="view-title"><h1>{deck.name}</h1><p>Study session complete</p></div></div>
    <section className="study-wrap"><div className="complete"><div className="complete-icon">✦</div><h2>Sprint complete!</h2><p>You reviewed {total} {total === 1 ? 'card' : 'cards'} · {screen.correct} moved up · {screen.missed} returned to box 1</p><div className="complete-actions"><button className="button soft" onClick={onBack}>Back to deck</button><button className="button primary" onClick={onRetry}>Study again</button></div></div></section>
  </>;
  const card = deck.cards.find((item) => item.id === screen.queue[screen.index]);
  if (!card) return <div className="empty"><h2>Session ended</h2><button className="button primary" onClick={onBack}>Back to deck</button></div>;
  return <>
    <div className="study-head"><div><p className="eyebrow">STUDY SPRINT</p><h1>{deck.name}</h1></div><span className="progress-label">{screen.index + 1} of {total}</span></div><div className="progress" aria-label="Study progress"><span style={{ width: `${Math.round((screen.index / total) * 100)}%` }} /></div>
    <section className="study-wrap"><article className="study-card"><span className="card-kicker">QUESTION · BOX {card.box}</span><div className="question">{card.front}</div>{screen.revealed ? <div className="study-answer" role="status">{card.back}</div> : <button className="button reveal" onClick={onReveal}>Show answer</button>}</article>{screen.revealed ? <div className="rate-actions"><button className="button missed" onClick={() => onAnswer(false)}>↺ &nbsp; Missed it</button><button className="button knew" onClick={() => onAnswer(true)}>✓ &nbsp; Got it</button></div> : <p className="hint">Think of your answer, then reveal the card.</p>}</section>
  </>;
}
