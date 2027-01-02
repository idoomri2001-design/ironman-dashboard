# Road to Ironman

A training dashboard for one athlete on the way to an Ironman. A static site: plain JavaScript, no build step, no dependencies. The training data live in a private Google Sheet. They are never part of this repository, and the numbers in the code are neutral defaults.

## Who does what

- **The coach** (an AI in a chat) decides and talks: what changes this week and why, what a session felt like, what to do about pain or a bad night. It writes to the Sheet.
- **The app** does everything that can be worked out: the steps and targets of a session, the next week, the limits, sums, colours, calorie targets, a verdict on each session. It also puts right what was written wrong, and says so on the page "Coach and data".
- **Garmin** can bring its own numbers straight to the app (`server/garmin-feed.gs`, optional), so nobody has to copy them.

## From the Sheet to the screen

```
Sheet -> Apps Script -> Coach.guard   what an edit wiped comes back from the copy on the phone
                     -> Coach.clean   rows as they were meant: dates, hours, sports, states, double rows
                     -> Coach.tidy    numbers under other names or as text, food totals, the morning colour
Garmin script ------> Feed.merge      measured numbers over copied ones, laps tied to the steps of the plan
                     -> Feed force    a number you decided on goes before Garmin and the app (see below)
                     -> Plan.fill     what nobody wrote: steps, zones, a whole week, scores, food targets.
                                      Today's session counts as the morning and your answer leave it (Coach.settle)
                     -> screens (app.js), widget (widget/widget.js)
```

`Feed.read` runs these steps in this order, on every load, for the app, the widget and the tests. Each step works on what it gets, can run twice, and never throws on a broken row.

### A change you force

Garmin goes before the coach on everything the watch measures. When a number is wrong all the same, the coach adds `force` to that row of `sessions` or `daily`, with the reason in `why`:

```json
{ "date": "2027-03-01", "sport": "run", "force": { "why": "The strap slipped", "avg_hr": 158, "km": 9.4 } }
{ "date": "2027-03-01", "force": { "why": "The watch lay on the table", "sleep_hours": 7.5, "kcal_out": 2900 } }
```

- A session: `status` (`done`, or `skipped` for a recording that does not count), `start`, `end`, `min`, `km`, `avg_hr`, `calories`, `load`, `rpe`, the power, cadence and swim numbers. `"plan": true` keeps a planned session exactly as it was written.
- A day: the morning's numbers, `readiness_flag`, `kcal_in`, `kcal_out`, the macros, and `target_kcal`, `target_protein_g`, `target_carbs_g`, `target_fat_g`.
- Without `why`, or with a number that can't be, it is not used and the app asks the coach to put it right. Taking `force` away brings Garmin's number back. The app shows every forced number next to the one it replaced.

### Notifications

Turned on in the app under Plan, Notifications. On an iPhone they work only in the app that was opened from the Home Screen.

```
Garmin script, every 15 min   something new?  ->  an empty push, signed with its own key (VAPID)
the phone, sw.js              fetches the data, reads it with Feed.read, writes the words with Notes.say, shows them
```

- `morning`: the night came in. `done`: a workout came in. `evening`: 21:00, only with something open, a session tomorrow, the end of a week or of the plan. `data`: the watch or Garmin went quiet, or a cell in the Sheet stays broken. When: `tell_` in `server/garmin-feed.gs`. What: `SAY` in `notes.js`.
- What came in while the app was open on the screen is not told.
- Nothing about you passes through Apple or Google: the push has no content. An iPhone takes the permission away from a site that gets a push and shows nothing, so there is always a word, also without a connection.

### The day as a ring

Today opens with a clock of 24 hours: noon on top, midnight at the bottom, a white line for now. Full is done, an outline is ahead. Until 16:00 it holds last night, from then on the coming one and when to be in bed (`dayDial` in `app.js`).

### Patterns

`Coach.patterns` puts ten fixed questions to the athlete's own days: does a later bedtime cost sleep, does the food follow the burn, which weekday loses sessions. An answer stands on Progress only with enough days, a difference big enough to matter, and little chance of an accident: the results are dealt out again 2,000 times inside the same four weeks, and because ten questions are asked at once each of them has to be rarer (Benjamini and Hochberg, 10%). The others are listed as "no clear answer yet". A new question needs its own line for "big enough to matter" before anyone looks at the numbers.

### The watch's last sync

In the header of every screen: green up to half an hour, yellow up to three hours, then red, and red as well when Garmin has not answered for six hours. A tap asks Garmin again. On a phone a yellow or red line opens Garmin Connect, because that is what syncs the watch. Back in the app Garmin is asked by itself until the new sync is in, a few times at most (`syncWait` in `app.js`).

## Files

| File | What is in it |
| --- | --- |
| `index.html` | The page and all styles. The design system is the last layer of the `<style>` block |
| `app.js` | Screens, sheets, loading, offline copy |
| `coach.js` | Pure functions: reading the data, zones, rules of the morning and of the week, trends, messages to the coach |
| `plan.js` | Pure functions: the library of sessions, the week builder and its limits, the check of a week, days off, weeks without a bike or a pool, the season |
| `feed.js` | Pure functions: Garmin's numbers joined to the plan |
| `notes.js` | Pure functions: the words of the notifications, and what the app says in the same words (rain, how a week ended) |
| `reads.js` | The short articles |
| `sample.js` | A made-up season, shown while there are no data. The tests run on it |
| `config.js` | Addresses of the two scripts and the place for the weather |
| `sw.js` | Offline copy of the app itself, and the notifications |
| `server/garmin-feed.gs` | The Garmin script. Its setup is described at the top of the file |
| `widget/` | The iPhone widget. `phone.js` is pasted once into the Scriptable app and brings `widget.js` and the files above from the site, so the widget follows every release. With `ring` as the widget's Parameter it shows the day as a ring with the calories eaten and burned, on the app's own backdrop |
| `thoughts/` | Another small site. Not part of the dashboard |

## The plan

- The season is in the Sheet: weeks with target hours and minutes for each kind of session, phases, tests.
- `Plan.draft` builds a week from it: the minutes of the season, kept inside the limits by what was really done lately, then placed on the days by the rules. `Plan.audit` checks a week the coach wrote against the same rules.
- A week the coach has not written gets that draft on every screen (`Plan.standIn`). It is worked out as of the first day of the week, so it stays the same all week. A day marked as not free moves only what is still ahead.
- Today's session counts in the food target, the week and the next draft as `Coach.settle` leaves it: shorter or moved on a yellow or red morning, off when you chose to rest, and off in the evening when the watch has synced and brought nothing. What you answer stays on your phone, for that day only.
- A session in the Sheet needs only this, the app fills in the rest:

```json
{"date":"2027-03-03","start":"18:00","sport":"bike","type":"bike_quality","reps":"4x5/3","planned_min":50,"status":"planned"}
```

- Limits are constants near the code that uses them (`STEP` in `plan.js`, `WEEK` in `coach.js`). The page "The rules we agreed" is written by `Coach.rulesList`. Change both together.

## Working on it

```
node test/engine.js                              rules, drafts, repairs, Garmin. No browser
node test/widget.js                              the widget in a pretend Scriptable. No browser
NODE_PATH=$(npm root -g) node test/site.js       every screen and sheet at three widths. Needs Playwright
NODE_PATH=$(npm root -g) node test/notes.js      notifications, from the script to a real push. Needs Playwright
./bump.sh                                        a new version stamp, once before each release
```

GitHub Pages publishes `main`. Phones fetch a new version by themselves the next time the app is opened.
