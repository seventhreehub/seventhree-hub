# Owner to-do list (things only you can do)

None of these cost money. Do them in this order. Ask ChatGPT to walk you through any step.

## 1. Test the app (before anything else)
Follow the checklist in `STATUS.md`. Tell Claude exactly what you see if anything fails.

## 2. Make "Forgot password" work
The app asks people for a code from their email. Supabase's default reset email only contains a link, so it must be changed once:
1. Supabase dashboard → your project → **Authentication** → **Emails** (Email Templates) → **Reset Password**.
2. Add this line somewhere in the message: `<p>Your SevenThree Hub reset code is <strong>{{ .Token }}</strong></p>`
3. Save.

## 3. Decide about email confirmation
Authentication → Sign In / Providers → Email → **Confirm email**.
- **On** (recommended before launch): new people must click a link or enter a code in their email first. The app handles this.
- **Off**: easier while you are testing.

## 4. Set up a proper email sender before launch
Supabase's built-in email sender is meant for testing only. It is heavily limited, and may only deliver to addresses on your own team. Before real users sign up, connect a free email provider under Authentication → SMTP Settings (Resend and Brevo both have free tiers; check Supabase's current guidance). Until then, sign-up confirmations and password resets may not reach real members.

## 5. Put the privacy and terms pages online (needed for the app stores)
1. On GitHub: repository → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch **main**, folder **/docs** → Save.
2. After a minute your pages will be at `https://<your-github-name>.github.io/<repo-name>/privacy.html` and `.../terms.html`.
3. Keep those two links safe: Apple and Google ask for a privacy policy link.

## 6. Get the Cycle Speedway Federation to read `legal.js`
It describes what the app really does today. Check: who is named as responsible for the app and its data, the wording about children, and the contact email. If anything changes, tell Claude and the pages and in-app text will be updated together.

## 7. Replace the placeholder Android icons
`assets/android-icon-background.png` (blue grid) and `assets/android-icon-monochrome.png` (grey chevron) are Expo's defaults. `assets/android-icon-foreground.png` fills the whole square, so Android's round mask will cut the edges off; the "7-3" needs to sit inside the middle two thirds. Send Claude your artwork (or the original logo files) and it will tell you exactly what sizes are needed.

## 8. Supabase free plan pauses
A free Supabase project pauses after about a week without activity. Fine for testing. Before launch decide how you will keep it awake (or whether the charity will fund the cheapest paid plan).

## 9. App store fees (later)
- **Apple:** apply for the non-profit fee waiver when ready (usually needs a free D-U-N-S number for the charity). Check Apple's current rules.
- **Google Play:** has a one-off registration fee.
- Until then, testers use Expo Go.
