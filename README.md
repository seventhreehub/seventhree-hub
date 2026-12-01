# SevenThree Hub

Mobile app for Cycle Speedway: fixtures, results, tables, clubs, forums, marketplace and live scoring.
Built with Expo (SDK 58), React Native and Supabase.

- Project brief and rules for contributors: `PROJECT_BRIEF.md`
- Current status and test checklist: `STATUS.md`
- Things the owner must do: `OWNER_TODO.md`
- Agent rules for Expo work: `AGENTS.md`

## Run it
1. Copy `.env.example` to `.env` and fill in the two Supabase values.
2. `npm install`
3. `npx expo start`, then scan the QR code with Expo Go.

## Server side
Database changes are recorded in `supabase/migrations/`. The server functions are in `supabase/functions/`. Both are already live on the Supabase project; the files are the record of what was applied.
