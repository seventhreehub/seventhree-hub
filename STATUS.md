# STATUS (last updated 30 Nov 2026 by Claude)

## What changed in this update
**Database and server (already live on Supabase, records in `supabase/`):**
- `profiles` is no longer publicly readable. New functions `app_list_profiles()` (names for members, emails for admins) and `get_seller_email()` (signed-in members only, one listing at a time).
- New tables `content_reports` and `user_blocks`, with rules so people only see their own blocks and only admins see reports.
- Authors and admins can now delete forum posts, threads and marketplace comments (nobody could before).
- Fixed missing table permissions: the suggestions box (`app_suggestions`) and marketplace comments could never save or load.
- Removed unnecessary table-level powers (truncate etc.) from guest and member roles.
- Two server functions deployed: `send-push` (notifications) and `delete-account`. **A function called `send-push` already existed (version 1, not used by the app) and was replaced.**

**App (`App.js` and friends, in this repo):**
- No more emails or push tokens downloaded to phones. Notifications go through `send-push`.
- Sign-up stores details with the login and creates the profile on first sign-in (works with or without email confirmation). Password minimum 8. Terms tick-box.
- Forgot password with emailed code.
- Delete My Account (Settings → Profile).
- Report, block and delete on forums and marketplace. Admin "Reports" list in the Admin screen with Remove / Dismiss.
- In-app Privacy Notice and Terms of Use (`legal.js`), static copies in `docs/`.
- Notification handler updated to the current Expo SDK 58 setting names.
- Standings season buttons follow the current year. Pull down to refresh.
- `app.json`: notifications plugin, image picker plugin (camera and microphone permissions off), encryption declaration.

## UNTESTED: owner test checklist (use two test accounts, ideally one on an iPhone)
Syntax and undefined-name checks passed, and the database rules were tested with test sessions for guest, member and admin. Nothing has been run on a phone.

1. Open the app as a guest: clubs, fixtures, tables show; club secretary names show; forum authors show as "Member".
2. Create an account (use a spare email). Check you land in the app and your name, role and chosen clubs appear.
3. Sign out, then **Forgot password?** (only works after OWNER_TODO step 2).
4. Sign in as admin: Admin screen lists users **with emails**; a normal member should **not** see anyone's email anywhere.
5. Marketplace: open a listing, tap **Email Seller** (signed in), post a question in the comments (this never worked before).
6. Forum: post a thread, comment, reply. Delete your own comment. Report someone else's post, choose "Also block", confirm their content disappears. Settings → Profile → unblock.
7. Admin screen → Reports: you should see the report; try Dismiss, and Remove content on a test post.
8. As a club secretary: send an announcement and a "Team alert" on an event. A club member on an **iPhone** should receive the push. (Android in Expo Go cannot receive remote push; that needs a development build.)
9. Settings → Help → send a suggestion; confirm it appears in the admin screen (this never worked before).
10. **Delete My Account on a throw-away test account only.** Confirm the app returns to sign-in, and that the account is gone from Supabase → Authentication.

## Known gaps and decisions
- Deleting an account deletes the forum threads that person started, including other people's replies in them.
- Removing a reported listing does not delete its photos from storage.
- There is no "ban user" tool yet (admins can remove content and roles).
- Membership records (`user_roles`) are still readable by anyone, including guests (they are ID numbers only, but with names they show who belongs to which club). Decide whether that is acceptable.
- Supabase's advisor still lists the two "public" views as security-definer: that is intentional (they expose names only). It also lists some functions callable by guests: `is_admin`, `has_club_role` and `is_approved_club_member` must stay callable because the database rules use them.
- Push notifications: announcements re-send if the button is pressed twice within 15 minutes.
- Phase 1 refactor and Phase 2 features not started.
