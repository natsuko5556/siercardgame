#!/usr/bin/env node
// Rewrites src/cards.json in the canonical layout: one character / ending / phase / card per line.
// Keeps diffs small and reviewable. `node tools/format-cards.js --check` only reports, exit 1 if not formatted.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'cards.json');

function compact(v) {
  if (Array.isArray(v)) return '[' + v.map(compact).join(', ') + ']';
  if (v && typeof v === 'object') return '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + compact(x)).join(', ') + '}';
  return JSON.stringify(v);
}

function format(d) {
  const out = ['{'];
  const top = Object.keys(d);
  top.forEach((k, i) => {
    const comma = i < top.length - 1 ? ',' : '';
    const v = d[k];
    const key = JSON.stringify(k);
    if (k === 'meta') {
      out.push(` ${key}: {`);
      const mk = Object.keys(v);
      mk.forEach((m, j) => {
        const c = j < mk.length - 1 ? ',' : '';
        const mv = v[m];
        if (Array.isArray(mv) && mv.some(x => x && typeof x === 'object')) {
          out.push(`  ${JSON.stringify(m)}: [`);
          mv.forEach((x, n) => out.push(`   ${compact(x)}${n < mv.length - 1 ? ',' : ''}`));
          out.push(`  ]${c}`);
        } else out.push(`  ${JSON.stringify(m)}: ${compact(mv)}${c}`);
      });
      out.push(` }${comma}`);
    } else if (k === 'stats') {
      out.push(` ${key}: ${compact(v)}${comma}`);
    } else if (Array.isArray(v)) {
      out.push(` ${key}: [`);
      v.forEach((x, n) => out.push(`  ${compact(x)}${n < v.length - 1 ? ',' : ''}`));
      out.push(` ]${comma}`);
    } else if (v && typeof v === 'object') {
      out.push(` ${key}: {`);
      const e = Object.entries(v);
      e.forEach(([a, b], n) => out.push(`  ${JSON.stringify(a)}: ${compact(b)}${n < e.length - 1 ? ',' : ''}`));
      out.push(` }${comma}`);
    } else out.push(` ${key}: ${compact(v)}${comma}`);
  });
  out.push('}');
  return out.join('\n') + '\n';
}

const src = fs.readFileSync(file, 'utf8');
const formatted = format(JSON.parse(src));
if (process.argv.includes('--check')) {
  if (src !== formatted) { console.error('src/cards.json is not in canonical format. Run: node tools/format-cards.js'); process.exit(1); }
  console.log('cards.json format OK');
} else {
  fs.writeFileSync(file, formatted);
  console.log('formatted src/cards.json');
}
