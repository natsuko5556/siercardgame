#!/usr/bin/env node
// Combine local assets at build time so each edition can be shared as a single file.
const fs = require('fs');
const path = require('path');
const { data, preview, cardsText } = require('./game-data');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const webp = file => fs.readFileSync(path.join(root, 'preview', file)).toString('base64');
const safeJSON = text => text.trimEnd().replace(/<\/(script)/gi, '<\\/$1');

function embed(source, parts) {
  const missing = new Set(Object.keys(parts));
  const result = source.replace(/__([A-Z_]+)__/g, (token, name) => {
    if (!missing.delete(name)) throw new Error('Unknown or repeated token: ' + token);
    return parts[name];
  });
  if (missing.size) throw new Error('Missing tokens: ' + [...missing]);
  return result;
}

// Preview-only statements live next to their call sites. Strip them completely
// from the release, including their line breaks, for a reproducible v0.2 build.
const appSource = read('src/app.js')
  .replace('/*__INPUT_JS__*/', '__INPUT_JS__')
  .replace(/^( *)\/\/ @preview (.*)\n/gm, (_, indent, code) => preview ? indent + code + '\n' : '');
const app = embed(appSource, {
  INPUT_JS: read('src/input.js'),
  ...(preview ? { EXTRAS: read('preview/sound.js') + read('preview/print.js') } : {})
});
const html = embed(read('src/template.html'), {
  GAME_CSS: read('src/game.css'),
  PREVIEW_STYLE: preview ? '<style>\n' + embed(read('preview/print.css'), {
    STAFF: webp('staff.webp'), REACTIONS: webp('reactions.webp')
  }) + '</style>\n' : '',
  CARDS_JSON: safeJSON(cardsText),
  ENGINE_JS: read('src/engine.js').trimEnd() + '\n\n',
  APP_JS: app
});

function write(out, text) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
  console.log('built ' + path.relative(root, out) + ' (' + (Buffer.byteLength(text)/1024).toFixed(1) + ' KB)');
}
const outArg = process.argv.indexOf('--out');
const out = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : path.join(root, preview ? 'preview' : 'dist', 'index.html');
write(out, html);
if (preview && outArg < 0) {
  const base = JSON.parse(read('src/cards.json'));
  const draft = JSON.parse(read('preview/deck.json'));
  const original = Object.fromEntries(base.cards.filter(c => draft.changes[c.id]).map(c => [c.id, c]));
  const cards = data.cards.filter(c => original[c.id] || draft.cards.some(x => x.id === c.id));
  write(path.join(root, 'preview/review.html'), embed(read('preview/review.template.html'), {
    STAFF: webp('staff.webp'),
    REVIEW_JSON: safeJSON(JSON.stringify({ ...data, cards, original }))
  }));
}
