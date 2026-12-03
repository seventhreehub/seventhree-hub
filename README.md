# SevenThree Hub

Mobile app for Cycle Speedway: fixtures, results, tables, clubs, forums, marketplace and live scoring.
Built with Expo (SDK 58), React Native and Supabase.

- Project brief and rules for contributors: `PROJECT_BRIEF.md`
- Current status and test checklist: `STATUS.md`
- Things the owner must do: `OWNER_TODO.md`
- Agent rules for Expo work: `AGENTS.md`

## Run it
For Phase 3 phone testing on Windows, use the [PC test guide](PHASE3_PC_TEST.txt) and launcher. The launcher connects to the isolated test project while the live rollout is pending.

1. Copy `.env.example` to `.env` and fill in the two Supabase values.
2. `npm install`
3. `npx expo start`, then scan the QR code with Expo Go.

## Release checks

Run `npm test` for the standings and test-backend regression suite. GitHub Actions also runs Expo Doctor, dependency compatibility and both platform bundle exports.

## Server side
Database changes are recorded in `supabase/migrations/`. The server functions are in `supabase/functions/`. See `STATUS.md` for which changes are live and which are running in the isolated Phase 3 test project.
