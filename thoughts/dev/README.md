# מחשבות לעצמי

A private notebook for one person. Plain HTML, CSS and JavaScript, with nothing to build. Published from `main` by GitHub Pages.

**This folder is public. No text of the owner may be in it**, except sealed in `update.json`. The texts used for testing (`dev/notebook.js`) are invented.

## Where things are

| File | What it does |
|---|---|
| `index.html` | The frame: cover, navigation, the order of the scripts, the version |
| `sw.js` | Keeps the site on the device, and opens from there first. Lists every file with its hash |
| `app/look.js` | Day or night, size of the text. Runs before anything is drawn |
| `app/store.js` | The texts: on the device, the bin, the daily copies, backup files, syncing |
| `app/concepts.js`, `app/mind.js` | The ideas a text speaks of, and which texts are close to it. All on the device |
| `app/ui.js` | What the pages share: dates, setting a text on the page, lists, writing |
| `app/marks.js` | Bold, underline and marker: kept beside the plain text, shown while writing, and the bar for chosen words |
| `app/journal.js` | A page a day, the month, the week, the anchor, what was asked to be brought back |
| `app/library.js` | הגות, books, quotations, favourites, one thought, ideas, search |
| `app/remind.js` | The daily reminder: a push from `sheet-script.gs`, on days without writing |
| `app/settings.js` | Settings, signing in, backup, the guide |
| `app/app.js` | Moving between the pages, starting up, taking a new version |
| `app/update.js` | Applies `update.json`: changes to the content, sealed with a key made from texts that are already on the device |
| `widget.js` | A widget for the iPhone, through Scriptable: the anchor, and whether today was written. It is brought by the lines below, so a change here reaches the phone by itself |
| `sheet-script.gs` | The other side of the syncing: an Apps Script inside the owner's own Google Sheet. Its address goes in `app/config.js` |

## What is kept

Everything is in `localStorage` under `thoughts:`, as items `{ id, kind, data, updated }`. The later `updated` wins. A deleted item stays, with `deleted: true`. A thought is `{ text, url, urlTitle, fav, created, book, ... }`:

| | |
|---|---|
| `book` | `''` הגות, `daily` יומן, `quotes` ציטוטים, `anchor` a sentence that was carried, or the id of a book |
| `day` | on a page of יומן: which day |
| `parent` | written in continuation of another text |
| `week` | the sentence that was left of a week (its Sunday) |
| `idea` | my own words for an idea |
| `of`, `until` | on an anchor: where the sentence is from, when it was put down |
| `anchor` | what an anchor left |
| `due` | when to bring it back |
| `by` | who said it |

## The widget

In Scriptable, a new script with:

```js
const f = FileManager.local(), p = f.joinPath(f.documentsDirectory(), 'thoughts-widget.js');
try {
  const code = await new Request('https://idoomri2001-design.github.io/ironman-dashboard/thoughts/widget.js').loadString();
  if (code.includes('module.exports.run')) f.writeString(p, code);
} catch {}
await importModule(p).run();
```

## Publishing

```
node thoughts/dev/test.js            # everything, in a real browser; or: test.js anchor week
node thoughts/dev/release.js         # a new version number, and the hash of every file
node thoughts/dev/release.js --check
```

Then push to `main`. Without the second step devices keep the version they have: a file that does not match its hash is refused. Whoever has the site open gets the new version when they are not in the middle of writing.
