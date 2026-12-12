#!/usr/bin/env node
// Builds the single-file game: src/template.html + src/engine.js + src/cards.json -> dist/index.html
// No dependencies. The output is one self-contained HTML file (fonts come from Google Fonts).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const tpl = read('src/template.html');
const engine = read('src/engine.js');
const cardsTxt = read('src/cards.json');

try { JSON.parse(cardsTxt); } catch (e) {
  console.error('src/cards.json is not valid JSON: ' + e.message);
  process.exit(1);
}
for (const token of ['__CARDS_JSON__', '__ENGINE_JS__']) {
  if (tpl.split(token).length !== 2) { console.error(`template must contain ${token} exactly once`); process.exit(1); }
}

// JSON sits inside <script type="application/json">; never let card text close the tag.
const safeCards = cardsTxt.trimEnd().replace(/<\/(script)/gi, '<\\/$1');
const html = tpl
  .replace('__CARDS_JSON__', () => safeCards)
  .replace('__ENGINE_JS__', () => engine.trimEnd() + '\n\n');

const outArg = process.argv.indexOf('--out');
const out = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : path.join(root, 'dist', 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`built ${path.relative(root, out)} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
