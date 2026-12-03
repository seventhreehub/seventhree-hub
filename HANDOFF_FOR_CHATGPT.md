# Initial upload handoff (historical)

Phase 3 source is on `main`. The latest tested development snapshot is `510b427` on `phase3-security-reliability` and the pre-Phase 3 source baseline is `267738f`. See [STATUS.md](STATUS.md) for deployment status and [OWNER_TODO.md](OWNER_TODO.md) for the release checks and live rollout order. The original upload instructions are preserved below.

You are the GitHub and project-support role. Read `PROJECT_BRIEF.md` first. Claude (developer) has finished the first batch of work; your job now is to get it into GitHub exactly as given.

## 1. Put the files in the repo
The GitHub repository is empty. Create it with **exactly** this structure at the repo root (the zip `seventhree-hub-repo.zip` already has it):

```
.env.example            .gitignore            AGENTS.md
App.js                  LegalText.js          legal.js
LICENSE                 README.md             HANDOFF_FOR_CHATGPT.md
OWNER_TODO.md           PROJECT_BRIEF.md      STATUS.md
app.json                constants.js          eas.json
index.js                package.json          package-lock.json
supabase.js             theme.js
assets/    android-icon-background.png, android-icon-foreground.png, android-icon-monochrome.png, favicon.png, icon.png, splash-icon.png
docs/      index.html, privacy.html, terms.html
supabase/migrations/   20261130000000_phase0_privacy_and_safety.sql, 20261130000100_phase0_grants_fix.sql
supabase/functions/    send-push/index.ts, delete-account/index.ts
```

## 2. How to commit
- Commit to `main` as one commit: `Initial upload: SevenThree Hub with Phase 0 privacy and safety changes`.
- Do **not** edit any file. Do not reformat, rename or "tidy" anything.
- Do **not** commit a `.env` file, any Supabase `service_role` key, or `node_modules`.
- Confirm back to the owner: the commit link, and the number of files committed (should be 33).

## 3. Supabase: do nothing
Everything in `supabase/` is **already applied/deployed** by Claude. Those files are records only. Do **not** run the SQL again and do not redeploy the functions unless the owner asks. If you can see the Supabase project, you may read-only confirm that these exist: functions `send-push` and `delete-account`; tables `content_reports` and `user_blocks`; and that the `profiles` table has no "Public read profiles" policy.

## 4. Checks you can run (report results, do not fix)
- `npx expo-doctor`
- `npx expo install --check` (reports package versions that don't match SDK 58)
- `npx expo lint` if it runs without prompts
Paste any warnings to the owner. Claude fixes code; you report.

## 5. Then
- Turn on GitHub Pages for the `/docs` folder of `main` (see `OWNER_TODO.md` step 5) and give the owner the privacy and terms links.
- Walk the owner through `OWNER_TODO.md` one step at a time, in plain English.
- After every future change from Claude, update `STATUS.md` as described in `PROJECT_BRIEF.md`.
