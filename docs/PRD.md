# StudySprint Product Requirements

## Summary

StudySprint is a small, local-first flashcard app built with Next.js and React. Learners create decks and question/answer cards, then study them with a five-box Leitner system.

## User and problem

The target user wants a quick, private way to make personal study material and practice recall without an account, AI feature, or paid service.

## Goals

- Create, select, rename, and delete decks.
- Add, edit, and delete question/answer cards within a deck.
- Reveal each answer during a study session and mark it correct or incorrect.
- Move correct cards up one box to a maximum of 5; return incorrect cards to box 1.
- Persist decks, cards, and box positions in this browser across reloads.
- Provide useful empty, validation, storage, and completion states.
- Keep core flows usable on phones and by keyboard.

## Non-goals

Accounts, sync, sharing, import/export, reminders, date-based scheduling, analytics, rich media, AI, or paid services.

## Functional requirements

1. A deck has a non-empty name and zero or more cards.
2. A card has a non-empty question, non-empty answer, and box 1–5. New cards start in box 1.
3. The deck list shows card counts and opens deck details.
4. Forms reject whitespace-only values with inline feedback.
5. Study sessions include all cards in the chosen deck; cards in each box are shuffled.
6. The answer stays hidden until “Show answer” is activated. Then “Got it” and “Missed it” choices are available.
7. “Got it” increases the box by one up to 5. “Missed it” returns the card to box 1. The app advances and saves the result.
8. Empty decks cannot start a session and offer a route to add a card.
9. Deleting a deck also deletes its cards and requires confirmation.
10. Data lives in local storage. Storage errors show a helpful message without crashing the app.

## Acceptance criteria

- Create a deck, add cards, reload, and see saved data.
- Correct answers move box 1 to 2 and box 4 to 5; box 5 remains at 5.
- Incorrect answers from any box return to box 1.
- The answer and rating choices are hidden until reveal.
- Blank names, questions, and answers are rejected.
- A session reports its results and can return to the deck.
- The responsive purple-and-white interface has labels and visible keyboard focus.
- Domain, storage, and UI smoke tests pass.

## Technical decisions

- Next.js App Router with React client components for interactive deck and study flows.
- Local storage is sufficient for a single-browser MVP; Supabase is not needed unless cross-device accounts or sync become a requirement.
- Node's built-in test runner covers pure domain rules, persistence, and UI structure. Browser interaction and responsive behavior should also be checked manually.
- No external API, AI feature, or paid service.

## Success measures

- All acceptance criteria pass.
- Automated tests cover validation, Leitner boundaries, persistence recovery, and study UI behavior.
- The app starts locally with `npm run dev` and produces a production build.
