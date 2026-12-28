// node thoughts/dev/release.js, before every publish. The site opens from the copy on the device, so a change reaches it only as a new version:
// if one of the site's files changed, this raises the version (in index.html and sw.js) and lists the files with their hashes in sw.js.
// With --check it only tells whether that was done.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), at = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(at(f), 'utf8');
const list = dir => fs.readdirSync(at(dir)).filter(f => /\.(js|css|woff2|webp|png)$/.test(f) && f !== 'icon-512.png').sort().map(f => dir + '/' + f);
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(at(f === './' ? 'index.html' : f))).digest('hex').slice(0, 16);
const files = () => `const FILES = ${JSON.stringify(Object.fromEntries(['./', 'manifest.webmanifest', ...list('app'), ...list('fonts'), ...list('icons')].map(f => [f, hash(f)])))};`;
const n = +read('sw.js').match(/const VERSION = (\d+);/)[1];
if (read('sw.js').includes(files())) console.log(`version ${n}, nothing changed`);
else if (process.argv[2] === '--check') { console.error('sw.js is behind the files: run node thoughts/dev/release.js'); process.exit(1); }
else {
  fs.writeFileSync(at('index.html'), read('index.html').replace(/(<meta name="version" content=")\d+/, `$1${n + 1}`));
  fs.writeFileSync(at('sw.js'), read('sw.js').replace(/const VERSION = \d+;/, `const VERSION = ${n + 1};`).replace(/const FILES = .*;/, files())); console.log(`version ${n + 1}`);
}
