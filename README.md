# StudySprint

StudySprint is a Next.js and React flashcard app with five Leitner boxes. Decks are stored in Supabase and scoped to a private anonymous user session. A browser-local cache supports offline recovery and migration from the earlier local-only version.

## Run locally

Requires Node.js 20.9 or newer.

1. Create a Supabase project and enable anonymous sign-ins under **Authentication → Providers**.
2. Apply [`supabase/migrations/20261214000000_create_decks_and_cards.sql`](supabase/migrations/20261214000000_create_decks_and_cards.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set the project URL and publishable key.
4. Run:

```sh
npm install
npm run dev
```

Open http://localhost:3000. Run tests with `npm test`; create a production build with `npm run build`.

## Deploy on Vercel

Import this repository into Vercel. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Preview and Production environments, then deploy. Only the publishable key belongs in the browser; never add a Supabase secret or service-role key to this app.

## Data and privacy

Supabase anonymous users keep data in the cloud for the current browser session across reloads. Clearing browser data or moving to another device loses access unless a permanent sign-in method is added later. Existing local decks are copied into Supabase the first time the app connects to a new anonymous user. Row Level Security limits each user to their own data.

## Product and engineering plan

- [Product requirements](docs/PRD.md)
- [Implementation tickets](docs/TICKETS.md)
