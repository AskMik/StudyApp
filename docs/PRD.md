# StudySprint Product Requirements

## Summary

StudySprint is a small flashcard app built with Next.js and React. Learners create decks and question/answer cards, then study with a five-box Leitner system. Supabase stores a user's data in the cloud; local storage provides a cache and one-time migration path.

## User and problem

The target user wants a quick way to make personal study material and practice recall without a paid service or account setup. The app creates an anonymous Supabase session automatically.

## Goals

- Create, select, rename, and delete decks.
- Add, edit, and delete question/answer cards within a deck.
- Reveal each answer during a study session and mark it correct or incorrect.
- Advance correct cards by one box to a maximum of 5; return incorrect cards to box 1.
- Persist decks, cards, and box positions in Supabase across reloads in the same browser session.
- Migrate existing local-only decks when a new cloud session is initialized.
- Keep the app usable on phones and by keyboard.

## Non-goals

Email or social login, cross-device account recovery, sharing, import/export, reminders, date-based scheduling, analytics, rich media, AI, or paid services.

## Functional requirements

1. A deck has a non-empty name and zero or more cards.
2. A card has a non-empty question, non-empty answer, and box 1–5. New cards start in box 1.
3. The deck list shows card counts and opens deck details.
4. Forms reject whitespace-only values with inline feedback.
5. A study session includes all cards in the selected deck; cards within each box are shuffled.
6. The answer stays hidden until “Show answer” is activated. Then “Got it” and “Missed it” choices are available.
7. “Got it” increases a card's box by one to a maximum of 5. “Missed it” returns it to box 1. The app advances and persists the result.
8. Empty decks cannot start a session and offer a route to add a card.
9. Deleting a deck also deletes its cards and requires confirmation.
10. Each browser receives an anonymous Supabase Auth user. A row-level security policy limits reads and writes to that user's row.
11. When Supabase is unavailable, changes are cached in browser storage with a visible cloud-sync status.

## Acceptance criteria

- Create a deck, add cards, reload in the same browser, and see saved data.
- Existing local decks are migrated once when a cloud row does not exist.
- The answer and rating choices are hidden until reveal.
- Correct answers advance one box up to 5; incorrect answers return to box 1.
- Empty names, questions, and answers are rejected.
- The session reports results and can return to the deck.
- Supabase data access is protected with RLS for authenticated users; no service-role secret is shipped to the browser.
- The responsive purple-and-white UI has labels and visible keyboard focus.
- Domain, cloud migration, storage, RLS policy, and UI smoke tests pass.

## Technical decisions

- Next.js App Router with React client components for interactive flows.
- Supabase Auth anonymous sessions avoid account setup. They are tied to browser storage and are not recoverable on another device without adding a permanent identity provider later.
- Separate `decks` and `cards` tables store the collection relationally. Both use RLS policies tied to `auth.uid()` for all user operations, and a composite foreign key prevents cards from being attached to another user's deck.
- Local storage caches the current collection and migrates existing decks to Supabase on first connection.
- Vercel hosts the Next.js app. Only the Supabase URL and publishable key are public environment variables; the service-role key is never used.
- No AI feature or paid service is required.

## Success measures

- All acceptance criteria pass.
- Automated tests cover validation, Leitner boundaries, relational cloud migration and synchronization, user-scoped persistence, RLS setup, and study UI behavior.
- The app builds and deploys successfully with the Supabase project environment configured.
