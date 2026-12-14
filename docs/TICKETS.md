# StudySprint implementation tickets

Tickets are sequenced by dependency. Automated checks run with `npm test`; browser walkthroughs supplement the unit and UI smoke tests.

## SS-1 — Define deck/card rules and test Leitner transitions

**User story:** As a learner, I want predictable card rules so I can trust my study progress.

**Scope:** Pure domain helpers for deck/card creation, required text validation, card editing, and Leitner transitions.

**Acceptance:** New cards start in box 1; correct answers advance one box to a maximum of 5; wrong answers return to box 1; blank values fail.

**Tests:** `src/domain.test.js` covers validation, initialization, transitions, and boundaries.

## SS-2 — Manage decks and cards with local persistence

**User story:** As a learner, I want to organize my flashcards into decks that remain after reload.

**Scope:** Create, rename, and delete decks; add, edit, and delete cards; local storage; empty states.

**Acceptance:** Changes save, invalid fields show feedback, deck deletion confirms, and empty decks prompt card creation.

**Tests:** `src/domain.test.js` covers CRUD rules; `src/storage.test.js` covers restore, corrupt data, and unavailable storage. Browser-check CRUD and reload.

## SS-3 — Study with answer reveal and Leitner progress

**User story:** As a learner, I want to recall an answer and update its box based on whether I knew it.

**Scope:** Ordered/shuffled queue, hidden answer, rating actions, progress, completion and retry.

**Acceptance:** Choices appear only after reveal; a rating saves the new box and advances; completion offers return and retry.

**Tests:** `src/domain.test.js` covers queue ordering and transitions; `src/ui.test.js` checks reveal gating and completion structure. Browser-check a full session.

## SS-4 — Apply the responsive purple-and-white design

**User story:** As a learner on a phone or keyboard, I want the core flows to remain comfortable to use.

**Scope:** Purple, white, lavender, and matching accent palette; responsive layout; labels, focus, and status feedback.

**Acceptance:** Layout adapts to narrow screens; form controls have labels; keyboard focus is visible; errors and status are announced.

**Tests:** `src/ui.test.js` checks semantic UI markers and responsive styles. Manually walk through keyboard navigation and phone-width layout.
