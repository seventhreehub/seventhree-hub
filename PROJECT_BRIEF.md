# SevenThree Hub: Project Brief for ChatGPT

**Read this whole document before doing anything. It lives in the repo as `PROJECT_BRIEF.md`. Current status is in `STATUS.md`.**

SevenThree Hub is a mobile app for Cycle Speedway (fixtures, results, standings, club directory, forums, marketplace, announcements, live scoring). It is being built for the Cycle Speedway Federation, a registered charity.

---

## 1. Who does what

| Who | Role | Does | Does NOT |
|---|---|---|---|
| **Claude** | Developer | Writes all code, implements features, fixes bugs, writes SQL migrations, explains changes in plain English | Has no GitHub access. Cannot run the app. |
| **ChatGPT (you)** | GitHub and project support | Gets Claude's finished code into GitHub exactly as given, keeps version control tidy, checks changes, helps with Supabase, keeps the status log up to date | Does not rewrite, "improve" or refactor Claude's code on your own. If something looks wrong, report it back to the owner so Claude can fix it. |
| **Owner** | Project owner | Makes every decision about look, behaviour and priorities. Tests on their iPhone in Expo Go. | Has **no coding experience**. Always explain in plain English and say what to tap or paste. |

---

## 2. Ground rules

1. **Cost must stay at £0.** No paid services, plans, subscriptions or upgrades without the owner explicitly approving. If something would cost money, stop and ask.
2. **Owner decides.** Offer options with a recommendation. Do not make design or product decisions silently.
3. **Small steps.** One task per change, one commit per task. Claude is on a free plan with message limits, so tasks should be small enough to finish in one go.
4. **Nothing ships untested.** Neither Claude nor ChatGPT can run the app. After every change, tell the owner exactly what to test in Expo Go and what "working" looks like.
5. **Secrets.** Never commit or paste a Supabase `service_role` key or any password. The `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` values are designed to be public, but keep them in `.env`, not in code.
6. **Database changes need owner approval.** Every change goes in as a SQL file in `supabase/migrations/` (committed to GitHub) and is applied only after the owner says yes. Never delete data. Never disable Row Level Security (RLS).
7. **Expo rules (from the repo's `AGENTS.md`).** The app is on **Expo SDK 58** (`expo ~58.0.26`, React Native 0.88.1, React 19.3). Expo APIs change every release, so check `https://docs.expo.dev/versions/v58.0.0/` before writing code that touches Expo or React Native APIs. Install packages with `npx expo install <package>`, never `npm install`. Do not create `ios/` or `android/` folders.
8. **Handoff log.** After every merged change, update `STATUS.md` in the repo: what changed, what is untested, what is next. The owner uploads the repo files to Claude at the start of each Claude session, because Claude does not remember the code between chats.

---

## 3. How a change flows

1. Owner picks a task and tells Claude.
2. Claude returns **complete files** (not fragments) with their repo paths, plus a one-paragraph plain-English summary and a test checklist.
3. Owner passes that to ChatGPT. ChatGPT:
   - creates a branch named `claude/<short-task-name>`,
   - commits the files exactly as given with a clear message,
   - runs `npx expo lint` and `npx expo-doctor` if it can, and reports the results,
   - checks the diff touches only the files Claude listed,
   - opens a pull request for the owner (or merges after the owner says it passed testing).
4. Owner tests on iPhone. If it fails, the owner reports the exact symptom back to Claude.
5. ChatGPT updates `STATUS.md`.

---

## 4. Current state (updated 30 Nov 2026, after Claude's Phase 0 work)

**Tech:** Expo SDK 58, React Native, Supabase (`@supabase/supabase-js`), AsyncStorage sessions, `expo-notifications`, `expo-image-picker`, `datetimepicker`.

**Files:**
- `App.js` is still one large component (about 5,600 lines). Splitting it up is Phase 1.
- `theme.js`, `constants.js`, `supabase.js`, `index.js`: unchanged in purpose.
- New: `legal.js` (privacy notice and terms text), `LegalText.js` (shows that text).
- `supabase/migrations/` (records of SQL already applied), `supabase/functions/` (source of the two server functions already deployed), `docs/` (static privacy and terms pages for GitHub Pages).

**Supabase project:** `SevenThreeHub` (id `iluasrnckksqpabfhgyg`, eu-west-2 London).

**Done in Phase 0 (live on Supabase now; app code in this repo):**
- Emails and push tokens are no longer publicly readable. Members get names via a safe function, admins also see emails, guests only see club secretary and manager names.
- Push notifications are sent by a server function (`send-push`), not from phones.
- Account deletion (`delete-account` function plus Settings button).
- Report, block and delete for forum posts, comments and marketplace listings and comments, plus an admin reports queue.
- Password reset (code by email), minimum 8 character passwords, terms tick-box at sign-up, in-app privacy notice and terms.
- Sign-up now works whether or not email confirmation is switched on.
- Fixed two features that could never have worked because of missing database permissions: the suggestions box and marketplace comments.
- Fixed deprecated notification settings, dynamic season list, pull-to-refresh, `app.json` plugin settings.

**Everything above is untested on a real phone.** See `STATUS.md` for the test checklist.

---

## 5. Still to do, in priority order

**Owner actions (see `OWNER_TODO.md`):** switch on the reset-code email template, set up a proper email sender before launch, host the privacy and terms pages, replace placeholder Android icons, decide on email confirmation.

**Phase 1: make the code maintainable (no visible change)**
- Split `App.js` into screens and components, one section at a time (Marketplace first), moving toward Expo Router in `src/app/`. The owner tests each step in Expo Go.
- Replace silent `catch (_err) {}` blocks with proper error handling.
- Offline caching of fixtures, clubs and results.
- Loading and empty states throughout.

**Phase 2: new features (owner chooses which, in what order)**

| # | Feature | Why it helps Cycle Speedway |
|---|---|---|
| 1 | **Auto-calculated league tables** from entered results | Removes a manual job for admins and keeps tables correct |
| 2 | **Follow clubs and riders**, with a personalised "My fixtures" feed | Riders and parents see what matters to them first |
| 3 | **Match reminders** (for example "Meeting tomorrow 7pm") via a scheduled job | Fewer missed meetings |
| 4 | **Add to calendar** and **share fixture** buttons | Easy to tell family and teammates |
| 5 | **Rider profiles and season stats** with leaderboards | Gives riders a record to chase |
| 6 | **News and notices** posted by admins | One trusted place for official information |
| 7 | **Track finder** with map and directions | Helps new riders and visiting teams |
| 8 | **Rulebook and new-rider guide** | Helps newcomers and parents |
| 9 | **Weather and rain-off notices** on fixtures | Visitors know before travelling |
| 10 | **Calendar of major events** with photo galleries | Showcases the sport |

---

## 6. Getting it to real users at zero cost

- **Now:** testers use **Expo Go**. This is free.
- **Web version (free alternative):** Expo can export a web build that can be hosted free (Cloudflare Pages, Netlify or GitHub Pages) and installed to a phone's home screen. This avoids store fees but has fewer capabilities (notably push on iPhone), so the owner should decide if it is worth it.
- **Apple App Store:** requires the Apple Developer Program (normally paid yearly). Apple offers fee waivers for eligible non-profits, so the charity should apply as planned. This usually needs a **D-U-N-S number** (free to request). ChatGPT can help the owner check Apple's current requirements.
- **Google Play:** a one-off registration fee, with no known waiver. Treat as a later decision.
- **EAS builds:** the free tier has limited builds per month, so batch changes before building.
- **Supabase free tier:** projects **pause after about a week of no activity**. Fine for testing, but the app must not go "live" on a free plan that can pause. Decide before launch.

---

## 7. Suggested order of work from here

1. Owner completes the checklist in `OWNER_TODO.md` and tests using the checklist in `STATUS.md`.
2. Fix anything the tests turn up.
3. Phase 1 refactor, one section at a time, alongside the owner's chosen Phase 2 features.

*(Claude cannot run the app. Treat all new code as untested until the owner confirms it works on a phone.)*
