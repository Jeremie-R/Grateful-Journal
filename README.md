# Simple gratitude journal app

[![demo image](GratefulDemo.png)](https://grateful.app.roberrini.com/)


Made with love and Lovable

## Stack

TanStack Start on Vercel, with Neon for Postgres and sign-in (Google or an emailed code).
The AI reflection goes through Vercel AI Gateway.

## Run it locally

1. Copy `.env.example` to `.env.local` and fill it in.
2. For a new database, enable Neon Auth on it, then run `db/schema.sql`.
3. `bun install`, then `bun run dev`.
