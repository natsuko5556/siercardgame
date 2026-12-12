#!/usr/bin/env node
// Balance simulator. Plays many projects with simple bot strategies through the real engine (src/engine.js).
//   node tools/simulate.js                 # all strategies, 5000 projects each
//   node tools/simulate.js --n 20000 --seed 7 --strategy careful
// Reconstructed in 2026-12 (the original v0.2.0 simulator was lost); numbers are comparable in spirit, not identical.
const fs = require('fs');
const path = require('path');
const { createEngine } = require('../src/engine.js');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'cards.json'), 'utf8'));
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > -1 ? process.argv[i + 1] : def; };
const N = +arg('n', 5000);
const SEED = +arg('seed', 1);
const ONLY = arg('strategy', null);
const MAX_PM = 30;

function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// distance of the worst stat from the safe middle after a choice (expected value, gambles averaged)
function risk(engine, run, side) {
  const card = engine.byId[run.current], e = engine.expected(card, side, run);
  return Math.max(...engine.keys.map(k => Math.abs(run.stats[k] + e[k] - 50)));
}
const STRATEGIES = {
  left: () => 'left',
  right: () => 'right',
  random: (eng, run, rng) => rng() < 0.5 ? 'left' : 'right',
  // reads the dots perfectly and always picks the safer side
  greedy: (eng, run) => risk(eng, run, 'left') <= risk(eng, run, 'right') ? 'left' : 'right',
  // a person who plays seriously but only sees the dots, not the numbers: safe choice half the time, gut feeling otherwise
  // (calibrated so the v0.2.0 baseline matches the original README: ~30% solo 検収, ~1.9 PMs per project)
  careful: (eng, run, rng) => rng() < 0.5 ? (rng() < 0.5 ? 'left' : 'right') : STRATEGIES.greedy(eng, run),
};

function simulate(name) {
  const rng = mulberry32(SEED);
  const engine = createEngine(data, rng);
  const strat = STRATEGIES[name];
  const phaseLabels = engine.phases.map(p => p.label);
  const s = { pms: 0, pmCompleted: 0, soloDone: 0, pmCards: 0, projects: 0, projectsDone: 0, pmsPerDone: 0,
    endings: {}, deathPhase: Array(phaseLabels.length).fill(0), draws: 0, repeats: 0, maxSameInPM: 0, cardCount: {} };

  for (let p = 0; p < N; p++) {
    let run = engine.newRun('first');
    let pmInProject = 1, seenInProject = new Set();
    s.projects++;
    let shownThisPM = {};
    while (true) {
      const id = run.current;
      s.draws++;
      if (seenInProject.has(id)) s.repeats++;
      seenInProject.add(id);
      shownThisPM[id] = (shownThisPM[id] || 0) + 1;
      s.cardCount[id] = (s.cardCount[id] || 0) + 1;
      const phaseBefore = run.phase;
      const res = engine.choose(run, strat(engine, run, rng));
      if (!res.ending) continue;
      s.pms++; s.pmCards += run.cards;
      s.maxSameInPM = Math.max(s.maxSameInPM, ...Object.values(shownThisPM));
      s.endings[res.ending] = (s.endings[res.ending] || 0) + 1;
      if (res.ending === 'complete') { s.pmCompleted++; if (pmInProject === 1) s.soloDone++; s.projectsDone++; s.pmsPerDone += pmInProject; break; }
      s.deathPhase[phaseBefore]++;
      if (pmInProject >= MAX_PM) break;
      pmInProject++;
      shownThisPM = {};
      run = engine.newRun('next', run);
    }
  }

  const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0') + '%';
  const deaths = s.deathPhase.reduce((a, b) => a + b, 0);
  const allEndings = [...engine.keys.flatMap(k => [k + '_low', k + '_high']), 'complete'];
  const never = allEndings.filter(e => !s.endings[e]);
  // the sim stops at the first 検収, so the start:"project" card (next project) is never played here
  const unseen = data.cards.filter(c => !s.cardCount[c.id] && c.start !== 'project').map(c => c.id);
  console.log(`\n=== ${name} (${N} projects, seed ${SEED}) ===`);
  console.log(`1人目のPMが単独で検収: ${pct(s.soloDone, s.projects)}   PM1人あたり平均 ${(s.pmCards / s.pms).toFixed(1)} 枚`);
  console.log(`検収で退任したPMの割合（後任者含む）: ${pct(s.pmCompleted, s.pms)}`);
  console.log(`案件の完了率: ${pct(s.projectsDone, s.projects)}   完了した案件の平均PM数: ${s.projectsDone ? (s.pmsPerDone / s.projectsDone).toFixed(2) : '-'} 人`);
  console.log(`退任した工程: ` + phaseLabels.map((l, i) => `${l} ${pct(s.deathPhase[i], deaths)}`).join(' / '));
  console.log(`結局: ` + allEndings.map(e => `${data.endings[e].title} ${pct(s.endings[e] || 0, s.pms)}`).join(' / '));
  if (never.length) console.log(`一度も出なかった結局: ${never.join(', ')}`);
  console.log(`同じ案件内での重複表示率: ${pct(s.repeats, s.draws)}   1人のPMが同じカードを見た最大回数: ${s.maxSameInPM}`);
  if (unseen.length) console.log(`一度も出なかったカード: ${unseen.join(', ')}`);
}

const names = ONLY ? [ONLY] : Object.keys(STRATEGIES);
for (const n of names) {
  if (!STRATEGIES[n]) { console.error(`unknown strategy ${n}; choose from ${Object.keys(STRATEGIES).join(', ')}`); process.exit(1); }
  simulate(n);
}
