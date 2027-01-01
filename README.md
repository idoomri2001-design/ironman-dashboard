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
                     -> Plan.fill     what nobody wrote: steps, zones, a whole week, scores, food targets
                     -> screens (app.js), widget (widget/widget.js)
```

`Feed.read` runs these steps in this order, on every load, for the app, the widget and the tests. Each step works on what it gets, can run twice, and never throws on a broken row.

## Files

| File | What is in it |
| --- | --- |
| `index.html` | The page and all styles. The design system is the last layer of the `<style>` block |
| `app.js` | Screens, sheets, loading, offline copy |
| `coach.js` | Pure functions: reading the data, zones, rules of the morning and of the week, trends, messages to the coach |
| `plan.js` | Pure functions: the library of sessions, the week builder and its limits, the check of a week, days off, weeks without a bike or a pool, the season |
| `feed.js` | Pure functions: Garmin's numbers joined to the plan |
| `reads.js` | The short articles |
| `sample.js` | A made-up season, shown while there are no data. The tests run on it |
| `config.js` | Addresses of the two scripts and the place for the weather |
| `sw.js` | Offline copy of the app itself |
| `server/garmin-feed.gs` | The Garmin script. Its setup is described at the top of the file |
| `widget/` | The iPhone widget. `phone.js` is pasted once into the Scriptable app and brings `widget.js` and the files above from the site, so the widget follows every release |
| `thoughts/` | Another small site. Not part of the dashboard |

## The plan

- The season is in the Sheet: weeks with target hours and minutes for each kind of session, phases, tests.
- `Plan.draft` builds a week from it: the minutes of the season, kept inside the limits by what was really done lately, then placed on the days by the rules. `Plan.audit` checks a week the coach wrote against the same rules.
- A week the coach has not written gets that draft on every screen (`Plan.standIn`). It is worked out as of the first day of the week, so it stays the same all week. A day marked as not free moves only what is still ahead.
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
./bump.sh                                        a new version stamp, once before each release
```

GitHub Pages publishes `main`. Phones fetch a new version by themselves the next time the app is opened.
