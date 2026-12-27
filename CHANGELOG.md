# Changelog

Plain-English record of every version of this app. Newest first.

## 2026-12-26 — Notes button kept in step

**What changed:** the notes button got a small fix so its panel always shows,
even right after a pop-up closes. Nothing else changed.

**Couldn't do:** test on a real iPhone. Tested in Chrome at iPhone size.

## 2026-12-26 — A notes button on every screen

**What changed:**
- A small speech-bubble tab sits on the right edge. Tap it to leave a note,
  and tap "Point at something" to pick the exact thing you mean. Slide it up
  or down if it's in the way.
- It asks for your notes code once. After that, notes go to your private
  studio notes box, and notes saved in the Feedback tab go there too.
- Your routines, history and sync are not touched.

**Couldn't do:** test on a real iPhone. Tested in Chrome at iPhone size.

## 2026-12-26 — Open copies update themselves

**What changed:**
- If Cadence is still open in the background on your phone, coming back to it
  now checks for a new version and swaps to it by itself. Before, you had to
  close it fully first. It waits if you are typing, editing or syncing, so
  nothing you wrote is lost. Your routines and history are not touched.
- Cadence's offline copy no longer clears the offline copies of other apps on
  the same web address.

**Couldn't do:** test on a real iPhone or against your synced data. Tested in
Chrome at iPhone size with sample data.
## 2026-12-21 — Optional: share your data with the daily AI build loop

**What changed:** New panel in **More → Share with my AI build loop**. When
you add a token there, Cadence saves a copy of your data file into your
private `brain` repo (`projects/cadence/cadence-data.json`) at most every
3 hours. The daily AI loop reads it to see which routines you keep, skip,
and when you use the app, then suggests what to build next.

It's off until you add a token. That token is separate from the sync token:
it can only touch the one repo you pick, it stays in this device's browser,
and it's never written into any file. **Turn off on this device** removes it.

Version bumped (cadence-v12) so copies already open on your phone pick this up by themselves.

**Couldn't do:** test against real GitHub (the cloud can't use your tokens).
Tested in Chrome against a stand-in for GitHub: the copy is sent to the right
file, contains your data and not the token, and isn't re-sent on every save.

## 2026-12-19 — Deleted routines stay deleted, and a one-tap way to clear the samples

**What changed:**
- Deleting a routine, goal or note now sticks. Before, if two devices were
  synced, a routine you deleted on your phone came right back from the PC's
  copy the next time they synced. Each deletion is now remembered in your data
  file so every device drops it too.
- If you deleted all your routines, the example routines came back the next
  time you opened the app. Now examples only appear the very first time
  Cadence opens on a new device.
- **More → Remove sample routines** takes out the example routines you never
  checked off. Anything you added yourself, or any example you actually used,
  stays.
- **Erase everything** no longer refills the app with examples.

**Couldn't do:** test against your real synced data (that lives in your
private gist, which the cloud can't read). Tested in Chrome with sample data:
removing samples, reloading, emptying the list, and merging two devices where
one deleted a routine.
## 2026-12-18 — README: correct hosting steps

**What changed:** The "Put it online" section told you to create the repo and
pick branch `main`. The repo already exists, the branch is `master`, and the
app has been live at https://omgbrasco.github.io/cadence/ since September.
The section now says that and gives the one-setting fix if Pages ever needs
setting up again. No app code changed.

**Couldn't do:** check the live page from the cloud (its network blocks
github.io). Pages deployment history shows the latest version deployed
successfully on 2026-11-26.

## 2026-11-26 — Self-tracking: the app now learns how you actually use it

**What changed:** Cadence now keeps a small private log of what you do in
it. That's when you open it, how long you stay, which tabs you use, when
you check off a routine, and how late that was compared to its set time.
These are called "events." They're saved in your own data file next to
your routines, synced through your private gist, and kept for 90 days.
Nothing goes to any outside company or tracking service.

A new **You** view under Insights shows the last 7 days: opens, time in
the app, routines finished, how often you hit them within an hour of
their time, when you usually open the app, and which daily routines you
miss most. There's a switch there to turn tracking off. Turning it off
also erases the log.

Why: two uses. First, to see your real habits instead of the ones you
plan. Second, any AI you hand the data file to can now see which parts of
the app you actually use, so improvements are based on real use, not
guesses. AI-CONTEXT.md explains the events so an AI can read them.

**How it was checked:** Loaded in a headless browser at phone size. A
check-off logged a `routine_done` event with its lateness. The You view
showed it, and no errors came up.

**Couldn't do:** Nothing is collected outside Cadence (other apps, Screen
Time). A web app can't see that.

## 2026-11-22 — Phone alerts that update themselves

**What changed:** Every time the app syncs, it now also writes a calendar
file (`cadence.ics`) into your private sync gist, next to your data. Once
sync is on, the Reminders panel shows a **Subscribe to alerts** button.
Tap it once on your iPhone and your Calendar app subscribes to that file.
From then on you get a real phone alert at each routine's time, even with
Cadence closed. When you add, change or remove a routine, the calendar
picks up the change on its own. Nothing has to be downloaded again.

Repeats now start from the day each routine was created, so weekly and
monthly ones land on a steady day instead of "whatever day you last
downloaded the file."

The old one-time download button and in-app reminders are still there.

Also: the GitHub repo was made public (with Braedon's OK) and GitHub
Pages was turned on, so the app is live at omgbrasco.github.io/cadence.
Your data was never in the repo. It stays in the private gist.

**How it was checked:** Syntax check passed. The calendar file was
generated for a sample weekly routine and the subscribe link came out
right.

**Couldn't do:** The button only shows up after sync is turned on (the
token step). iPhone checks subscribed calendars on its own schedule.
Setting it to every 15 minutes is a phone setting that only you can
change.

## 2026-11-20 — Sync setup is now one step: just make a token

**What changed:** Turning on sync used to take five steps, including
copying the whole data file into a new gist by hand and copying its ID
between devices. That's hard to do on a phone. Now the Sync panel has a
link that opens GitHub's "new token" page with the right box already
ticked. You make the token, paste it into the app, and hit Save. That's it.

The app then looks through your gists for one holding `cadence.json`.
If it finds one, it connects to it. That means your second and third
devices join the same file instead of making a new one. If there isn't
one yet, it makes a private (secret) one for you from whatever is on that
device. The Gist ID box still works if you want to type one in yourself.

The offline helper's version was bumped so installed copies pick up
the change.

**How it was checked:** The code passed a syntax check. The find-or-create
step was run against a fake GitHub that had (a) an existing Cadence gist,
where it connected to it, and (b) no gists, where it created one.

**Couldn't do:** The token is still yours to make, since credentials are
never made for you. This hasn't been tried against the real GitHub yet,
because sync has never been turned on.

## 2026-09-11 — Desktop layout, and a fix for updates not reaching your phone

**What changed:** Two things.

First, the app now has a real desktop layout. On any screen 900 pixels
wide or more, the bar of buttons that sits at the bottom on a phone moves
to the left side as a proper sidebar with the Cadence name at the top, the
four summary tiles go across in one row instead of stacking two-by-two,
and the content column gets wider. On a phone nothing changed at all —
the whole thing is inside one rule that only switches on at desktop
widths, and the phone layout was checked side by side before and after to
confirm it is identical.

Second, and more important: installed copies of the app were not picking
up new versions. The offline helper (the "service worker") was written to
check the network first so updates would land, but the way it asked for
files still allowed the browser to answer from its own ten-minute-old
copy — GitHub sends every file with a ten minute reuse window. So for
ten minutes after any update the helper served the old file, and then
saved that old copy as if it were the new one, which could keep a phone
stuck on an old version indefinitely. Both places this happened now ask
the server directly and skip the browser's own copy. It still asks "has
this changed?" rather than re-downloading everything, so it stays fast and
still works with no signal. It also no longer saves error pages, so a file
briefly missing mid-update can't get stored as if it were the app.

**How it was checked:** The desktop and phone layouts were both loaded and
compared before and after. For the update bug, the live server headers
were read to confirm the ten minute window, and the running helper inside
a browser was inspected — it had indeed already saved a pre-change copy of
the app under its new name, which is the bug happening in real time.

**Couldn't do:** Syncing is still not switched on. The app still says
"local only", which means this device keeps its own data and does not
share it with your other devices. That needs a private gist and a GitHub
token, and both have to be created by you in your own GitHub account —
credentials are never made on your behalf. Steps are in README.md
section 3. Until that is done, your phone and your PC each keep separate
data.

## 2026-09-02 — More bug fixes: syncing and routine cards

**What changed:** A second pass over the sync logic and the newer
screens (Feedback tab, routine cards). Fixed six things:
- Your "push automatically" on/off setting could get silently flipped
  back on by a sync from another device, if that device had never
  touched the setting itself.
- Syncing with the cloud in the background (e.g. switching back to the
  app) could wipe out something you were mid-typing — a journal entry,
  a new routine, edited numbers — with no warning. Now a background
  sync won't redraw the screen while you're actively typing in a box;
  it still saves what came in, you just see it once you're done typing.
- On a routine with a "times per period" target above 1, tapping the
  `+` button one time too many after reaching the target reset that
  whole period's count back to zero instead of just adding one more.
  Now `+`/`-` on those routines behave like a plain counter.
- Deleting one routine could silently close another routine's
  half-finished edit form (if you had one open) without saving or
  warning you.
- A routine imported from pasted JSON (e.g. an AI's response) with an
  unrecognized repeat cycle spelled wrong could crash the Today and
  Routines screens until the bad entry was removed by hand. Now it
  falls back to a sane default instead of crashing.
- A routine's "Reference link" is only shown as a clickable link if it
  actually starts with `http://` or `https://` — closes off a way a
  pasted-in link could otherwise run script code when tapped.

**Couldn't do:** The underlying sync design (whichever device saved
most recently "wins" for anything it touched) can still bring back a
routine, goal, journal entry, or feedback note that was deleted on one
device if the other device didn't have that deletion yet when it
synced. Making deletions sync properly needs a bigger change to how
the data is stored (tracking "this was deleted" instead of just
"this exists"), which is more than a bug fix — flagging it here as
something to plan for on purpose next, not fixing it as a side effect
of this pass. No browser was available in this environment, so these
fixes are verified by careful reading and tracing through the code
by hand, not by clicking through the real app — worth a look next
time you have it open, especially the mid-typing sync behavior.

Every entry here has a matching commit in git, so any version can be
recovered exactly. To go back: `git log` shows the commit list, and
`git checkout <commit-id> -- .` restores the files from that point
(ask before running anything like that — it changes files on disk).
The synced data itself (your routines, logs, etc.) also has its own
history on github.com under the gist's "Revisions" link, separate
from this file.

## 2026-09-02 — Health data mailbox

**What changed:** The app now checks for a file called `health-inbox.txt`
in the synced gist every time it syncs. If a phone Shortcut (or anything
else) drops a line like `2026-09-02 steps 8400 sleep 7.1 rhr 54` in
there, the app reads it, files the numbers under that date the same way
manual paste-import already does, then clears the mailbox so it's not
imported twice. Nothing changes if the file is empty or missing - the
manual paste-import box still works exactly as before, this is just a
second, automatic way in.

**Couldn't do:** The phone-side half (the actual Shortcuts automation
that reads Health and writes to this file) still needs to be built on
the phone - that can't be done from here.

## 2026-09-02 — Bug fix: wrong streaks/history near month-end

**What changed:** Found and fixed a real bug in the date math for
monthly, every-3-months, every-6-months, and yearly routines. If
"today" fell on a day that doesn't exist in the previous month (like
the 29th–31st, or Feb 29 for yearly routines made on a leap day), the
app's "go back one period" math landed back in the *same* month
instead of the one before it. That made streak counts too high and
could scramble the little history dots on a routine's detail view. I
wrote a standalone test script (not part of the app) that checked this
and the ISO week-number math against known-correct values across the
last 5+ years and several timezones — the week-number math was fine,
this month math was not. Fixed by clamping the day to a valid one in
the target month instead of letting it silently roll into the wrong
month. Re-ran the same tests after the fix to confirm it's correct
and that daily/weekly/every-2-weeks routines (which didn't have this
problem) are unaffected.

**Couldn't do:** Nothing outstanding from this pass.

## 2026-09-02 — Feedback and Last Run

**What changed:** Added a "Feedback" tab. It has two parts on one screen:
- **Last run** at the top, showing the most recent report written by an
  AI session that worked on this project (date, what changed, anything
  it couldn't do).
- **Feedback** below, where you can leave notes for whichever AI works
  on this next. Entries save into the synced gist as `feedback.json`,
  the same way routines sync today. A small dot appears on the Feedback
  tab when there's a report you haven't seen yet.

**Couldn't do:** Nothing yet writes to `reports.json` automatically —
that's the other half of this loop, and it only fills in once an AI
session actually writes a report there after finishing work.

## 2026-09-02 — Liquid glass redesign

**What changed:** Full visual redesign. Dark, frosted "liquid glass"
look, bigger text and tap targets throughout, high contrast (asked for
specifically due to astigmatism). Cut the 7 top tabs down to a bottom
navigation bar with 4: Today, Routines, Insights (folds in Signals,
Goals, and Journal), and More (folds in AI bridge and Sync). Routine
editing moved from browser popup boxes to an on-screen form.

**Couldn't do:** Nothing outstanding from this pass.

## 2026-09-01 — Initial commit

**What changed:** First version pushed to GitHub. Static routine
tracker: seven cadences (daily through yearly), health Signals,
Goals, Journal, gist-based sync across devices, installable as a
PWA, calendar export for reminders.

**Couldn't do:** GitHub Pages and device installs were still manual
follow-up steps for Braedon to do himself.
