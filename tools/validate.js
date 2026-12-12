#!/usr/bin/env node
// Integrity check for src/cards.json. Errors -> exit 1. Warnings are printed but do not fail.
// Run after every card edit:  node tools/validate.js
const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'cards.json'), 'utf8'));
const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);

const statKeys = data.stats.map(s => s.key);
const phases = data.meta.phases || [];
const phaseKeys = phases.map(p => p.key);
const ids = data.cards.map(c => c.id);
const byId = Object.fromEntries(data.cards.map(c => [c.id, c]));
const dangerTags = statKeys.flatMap(k => [k + '_low', k + '_high']);

// --- ids, characters, endings
ids.forEach((id, i) => { if (ids.indexOf(id) !== i) err(`duplicate card id: ${id}`); });
for (const tag of [...dangerTags, 'complete']) if (!data.endings[tag]) err(`missing ending: ${tag}`);
if (!data.cards.some(c => c.start === 'first')) err('no card with start:"first"');
for (const p of phases) {
  if (phaseKeys.filter(k => k === p.key).length > 1) err(`duplicate phase key: ${p.key}`);
  if (p.gate) {
    const g = byId[p.gate];
    if (!g) err(`phase ${p.key}: gate card "${p.gate}" does not exist`);
    else {
      if (!g.chain) warn(`gate ${p.gate} should have chain:true (otherwise it can also be drawn randomly)`);
      if (g.phases && !g.phases.includes(p.key)) err(`gate ${p.gate} is not allowed in its own phase ${p.key}`);
    }
  }
}

// --- flags: set somewhere vs used somewhere
const setFlags = new Set(), usedFlags = new Set();
for (const c of data.cards) {
  for (const f of c.requires || []) usedFlags.add(f);
  for (const f of c.excludes || []) usedFlags.add(f);
  for (const side of ['left', 'right']) for (const f of (c[side] || {}).set || []) setFlags.add(f);
}

// --- per card
const referenced = new Set(phases.map(p => p.gate).filter(Boolean));
for (const c of data.cards) {
  const at = `card ${c.id}`;
  if (!data.characters[c.speaker]) err(`${at}: unknown speaker "${c.speaker}"`);
  if (!c.text) err(`${at}: empty text`);
  else if (c.text.length > 90) warn(`${at}: text is ${c.text.length} chars (speech box fits ~3 lines on mobile; keep <= 90)`);
  if (c.text && c.text.includes('{prev}') && c.start !== 'next') warn(`${at}: {prev} is only meaningful on start:"next" cards`);
  if (c.start && !['first', 'next', 'project'].includes(c.start)) err(`${at}: bad start "${c.start}"`);
  for (const p of c.phases || []) if (!phaseKeys.includes(p)) err(`${at}: unknown phase "${p}"`);
  if (c.danger && !dangerTags.includes(c.danger)) err(`${at}: bad danger tag "${c.danger}"`);
  if (c.weight != null && !(c.weight > 0)) err(`${at}: weight must be > 0`);
  for (const f of c.requires || []) if (!setFlags.has(f)) warn(`${at}: requires flag "${f}" that no choice ever sets`);
  for (const side of ['left', 'right']) {
    const ch = c[side];
    if (!ch) { err(`${at}: missing ${side}`); continue; }
    if (!ch.label) err(`${at}.${side}: missing label`);
    else if (ch.label.length > 26) warn(`${at}.${side}: label is ${ch.label.length} chars (keep <= 26 so the band stays 2 lines)`);
    const fxSets = [ch.effects || {}];
    if (ch.gamble) {
      const g = ch.gamble;
      if (!(g.chance > 0 && g.chance < 1)) err(`${at}.${side}: gamble.chance must be between 0 and 1`);
      if (!g.win || !g.lose) err(`${at}.${side}: gamble needs win and lose`);
      if (!g.winNote || !g.loseNote) warn(`${at}.${side}: gamble without winNote/loseNote`);
      fxSets.push(g.win || {}, g.lose || {});
    }
    for (const fx of fxSets) for (const [k, v] of Object.entries(fx)) {
      if (!statKeys.includes(k)) err(`${at}.${side}: unknown stat "${k}"`);
      if (typeof v !== 'number') err(`${at}.${side}: effect ${k} is not a number`);
      else if (v % 5 !== 0) warn(`${at}.${side}: effect ${k}=${v} is not a multiple of 5`);
    }
    if (!ch.gamble && !Object.keys(ch.effects || {}).length && !ch.next && !(ch.set || []).length && !(ch.clear || []).length)
      warn(`${at}.${side}: choice does nothing`);
    for (const n of ch.next || []) { referenced.add(n); if (!byId[n]) err(`${at}.${side}: next -> unknown card "${n}"`); }
    for (const f of ch.clear || []) if (!setFlags.has(f)) warn(`${at}.${side}: clears flag "${f}" that is never set`);
  }
}
for (const c of data.cards) if (c.chain && !referenced.has(c.id)) warn(`card ${c.id}: chain:true but no gate or next points to it (unreachable)`);
for (const f of setFlags) if (!usedFlags.has(f)) warn(`flag "${f}" is set but no card requires/excludes it`);

// --- pool report: how many cards can show up in each phase without any flag (the repeat problem)
const report = phases.map(p => {
  const pool = data.cards.filter(c => !c.start && !c.chain && !c.danger && !(c.requires || []).length &&
    (p.exclusive ? (c.phases || []).includes(p.key) : (!c.phases || c.phases.includes(p.key))));
  const own = pool.filter(c => c.phases);
  const once = pool.filter(c => c.once).length;
  return `${p.label.padEnd(5, '　')} 長さ${String(p.cards).padStart(2)}枚 | 無条件で引ける ${String(pool.length).padStart(2)}枚（うち工程専用 ${String(own.length).padStart(2)}・once ${String(once).padStart(2)}）`;
});

console.log(`cards: ${data.cards.length}  characters: ${Object.keys(data.characters).length}  flags: ${setFlags.size}`);
console.log(report.join('\n'));
if (warns.length) console.log(`\n${warns.length} warning(s):\n  - ` + warns.join('\n  - '));
if (errors.length) { console.error(`\n${errors.length} error(s):\n  - ` + errors.join('\n  - ')); process.exit(1); }
console.log('\nOK');
