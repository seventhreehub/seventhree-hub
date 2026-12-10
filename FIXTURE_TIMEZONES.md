# Fixture timezone handover

Each confirmed fixture or training session stores the existing UTC start timestamp and an IANA timezone. The app and the separate SevenThree Hub website use the same fixture time module. Compact cards show the viewer’s local start time. Details show track time and local time when their timezones differ, and include dates across midnight or a year boundary. Upcoming and past lists compare timestamps. Archive groups use track-local months and years for confirmed schedules. When the timezone is unknown, the original label stays visible and archive groups use the stored UTC date.

The editor uses the configured host track first, then the competition. Use **Track timezone** to override it. When neither has a default, select the timezone explicitly. Skipped times during spring clock changes cannot be saved, and repeated autumn times require choosing the first or second occurrence. An edit to other fixture fields preserves the previously saved instant. Club managers can update their host track in **Clubs → Manage Club**, and Global Admins can update competition defaults in **Global Admin → Fixture timezone defaults**.

The calendar export downloads or shares an `.ics` file with an absolute UTC start. Reminders use 24 hours and two hours before that same instant. Server availability and result push messages already open the app and carry no scheduled-time text. The time shown after opening an alert is formatted for the device. Shared messages show track time. Regular builds also include the website fixture link alongside the existing app deep link.

## Migration and preservation

The migration `20261209084755_fixture_timezones.sql` adds club and competition defaults, fixture timezone and review metadata. The existing update guard covers timezone changes. The database compares the legacy-readable track date and time with the timestamp and rejects disagreement. Run the migration before releasing the new app.

The read-only live audit found 39 rows. Thirty-seven agreed with their intended UK wall time, including BST, and two need review. There were no observed wall-clock discrepancies among the 37 verified rows.

| Record | Review needed |
| --- | --- |
| Thursday night practice | The label is “Thursday 27th November” and the stored timestamp is missing. Confirm the year and start time before adding a timestamp. |
| Test Match | The record has no host or venue to confirm its timezone. Leave it flagged or confirm the original intended timezone. |

The isolated Phase 3 migration and rollback rehearsal preserved existing timestamps, legacy labels and other fixture fields. The two isolated legacy test samples have date-only labels, so the migration flagged them. The production project was audited read-only.

## Website setup

The website changes are on the separate Sites source branch `feature/fixture-timezones` at `ef95f9a`. The website build and formatting checks passed. The managed Sites preview relay was unavailable, so integrated browser acceptance remains pending. The application repository owns the canonical `fixtureTimes.mjs`; the website uses a byte-for-byte copy. The existing website Home and Match Centre read the timezone columns from Supabase and keep the current scores and account flows. When the migration columns are absent, the site falls back to legacy fixture labels.

For isolated testing, set the site’s `VITE_DATA_MODE=staging` and use the Phase 3 publishable key. A web fixture link uses `#matches/<fixture ID>`. Phase 3 includes an illustrative Adelaide match at 02:00 ACDT on 1 January 2027, which appears at 15:30 GMT on 31 December 2026.

## Consolidated acceptance round

- On the feature branch, launch **Start-Phase3-Test.cmd** and scan the QR code in Expo Go. Open the Phase 3 website preview described above. Use test fixtures only.
- Create a UK fixture for 13:00 in January and another for 13:00 in July. View both with London, Warsaw and Adelaide device timezones. Confirm the starts adjust with GMT and BST, and that London viewers only see one time.
- Create an Adelaide fixture for 13:00 in January and confirm a London viewer sees 02:30 GMT. Select Perth as an override and confirm 05:00 GMT. Alternate between the device settings and app to check the times update without location permissions.
- Create a fixture for 02:00 Adelaide time on 1 January. A London viewer should see 15:30 on 31 December. Confirm the app groups it under January of the track year and classifies it as upcoming or past by its UTC start.
- Enter 01:30 in London on 25 October 2026 and test both occurrences. Then enter 01:30 on 29 March 2026 and confirm the app asks for a different time. Repeat with Adelaide at 02:30 on 5 April and 4 October 2026.
- Configure a club and competition with different timezones. Confirm the host wins, a manual override can change it, and opening and saving an existing fixture without touching its time retains the original start.
- Try creating and editing as an authorised fixture editor. Try again as a delegated scorekeeper. Scorekeepers should be able to save scores but should not be able to change the start or timezone.
- Compare Home, Match Centre, the Club Hub schedule, availability, live results and the website. Open a shared fixture link and import the calendar file on both platforms. Confirm the calendar entry and local reminder refer to the same instant. Confirm the notification opens the intended app screen.
- Check a historical UK result, its score, and any match photo attachments. Confirm the legacy samples still show their original text and a timezone review notice.
