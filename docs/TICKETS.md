# StudySprint implementation tickets

Tickets are sequenced by dependency. Automated checks run with `npm test`; browser and hosted-environment walkthroughs supplement them.

## SS-1 — Define deck/card rules and test Leitner transitions

**User story:** As a learner, I want predictable card rules so I can trust my study progress.

**Scope:** Pure helpers for deck/card creation, required text validation, editing, and Leitner transitions.

**Acceptance:** New cards start in box 1; correct answers advance one box to a maximum of 5; wrong answers return to box 1; blank values fail.

**Tests:** `src/domain.test.js` covers rules and boundaries.

## SS-2 — Manage decks/cards and cache local changes

**User story:** As a learner, I want to organize flashcards into decks and keep a local recovery copy.

**Scope:** Create, rename, and delete decks; add, edit, and delete cards; validation and empty states; local cache.

**Acceptance:** Changes save, invalid fields show feedback, deck deletion confirms, and empty decks prompt card creation.

**Tests:** `src/domain.test.js` tests CRUD rules; `src/storage.test.js` tests cache restore and failures. Browser-check CRUD and reload.

## SS-3 — Study with answer reveal and progress

**User story:** As a learner, I want to recall an answer and update its Leitner box based on whether I knew it.

**Scope:** Study queue, hidden answer, rating actions, progress, completion, and retry.

**Acceptance:** Choices appear only after reveal; a rating updates the box and advances; completion offers return and retry.

**Tests:** `src/domain.test.js` covers queue ordering and transitions; `src/ui.test.js` checks reveal gating and completion. Browser-check a full session.

## SS-4 — Apply the responsive purple-and-white design

**User story:** As a learner on a phone or keyboard, I want the core flows to remain comfortable.

**Scope:** Purple/white/lavender palette, responsive layout, labels, focus indicators, and status feedback.

**Acceptance:** Narrow layouts work; form controls have labels; keyboard focus is visible; errors/status are announced.

**Tests:** `src/ui.test.js` checks semantic markers and responsive styles. Manually walk through keyboard navigation and phone width.

## SS-5 — Add Supabase anonymous sessions and private cloud persistence

**User story:** As a learner, I want my decks saved in Supabase without creating an account.

**Scope:** Anonymous Auth session, separate per-user `decks` and `cards` tables, local-to-cloud migration, RLS, offline local cache, and connection feedback.

**Acceptance:** Existing local decks migrate only when no cloud row exists; cloud saves use the active user's ID; database policies reject other users and unauthenticated access; no service key is exposed.

**Tests:** `src/cloud.test.js` covers cloud load, migration, save ownership, and anonymous session reuse. Migration SQL is checked for RLS grants and policies. Manually verify with two browser profiles.

## SS-6 — Configure and deploy the hosted app

**User story:** As a learner, I want to open StudySprint from a live Vercel URL.

**Scope:** Supabase project migration and anonymous sign-in configuration; Vercel project link; Preview and Production environment variables; deployment verification.

**Acceptance:** Production build succeeds; hosted page loads; create/edit/study flows persist to Supabase; RLS prevents one browser user's data from appearing in another session.

**Tests:** `npm test`, `npm run build`, then verify a Vercel preview before production release.
