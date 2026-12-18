// Run via npm run preview. Exercise real draws across phase gates and handover.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { createEngine } = require('../src/engine');
const { data, preview } = require('./game-data');

assert(preview, 'Use --preview');
const root = path.resolve(__dirname, '..');
const draft = require('../preview/deck.json');
const base = require('../src/cards.json');
assert.equal(data.cards.length, base.cards.length + draft.cards.length);
assert.equal(new Set(draft.portraits).size, Object.keys(data.characters).length);

const tmp = fs.mkdtempSync(path.join(tmpdir(), 'sier-release-'));
const out = path.join(tmp, 'index.html');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'build.js'), '--out', out]);
  assert(fs.readFileSync(out).equals(fs.readFileSync(path.join(root, 'dist/index.html'))),
    'Unexpected release changes. Check the default build before updating dist.');
} finally {
  fs.rmSync(out, {force:true});
  fs.rmdirSync(tmp);
}

let seed = 45;
function rng() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const engine = createEngine(data, rng);
const reached = new Set();
for (let n = 0; n < 500; n++) {
  let run = engine.newRun('first');
  const seen = new Set();
  for (let step = 0; step < 100; step++) {
    const card = engine.byId[run.current];
    reached.add(card.id);
    if (card.once) assert(!seen.has(card.id), 'Repeated ' + card.id);
    seen.add(card.id);
    for (const flag of card.requires || []) assert(run.flags.includes(flag), card.id + ' missing ' + flag);
    const { ending } = engine.choose(run, rng() < .5 ? 'left' : 'right');
    if (ending === 'complete') break;
    if (ending) {
      const next = engine.newRun('next', run);
      assert.deepEqual(next.flags, run.flags);
      assert.deepEqual(next.seen, run.seen);
      run = next;
    }
  }
}
assert.deepEqual(draft.cards.filter(c => !reached.has(c.id)).map(c => c.id), []);
console.log('Preview only: all new events reached, one-off events and succession verified. Release unchanged.');
