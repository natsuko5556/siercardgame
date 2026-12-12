// SIer game engine: pure logic, shared by the page and the balance simulator.
(function (root) {
  function createEngine(data, rng) {
    rng = rng || Math.random;
    const keys = data.stats.map(s => s.key);
    const byId = Object.fromEntries(data.cards.map(c => [c.id, c]));
    const phases = data.meta.phases || [{ key: 'all', cards: Infinity }];
    const danger = data.meta.danger || { low: 15, high: 85 };
    const startOf = kind => (data.cards.find(c => c.start === kind) || data.cards.find(c => c.start === 'first') || data.cards[0]).id;

    // tag like "budget_low": is that stat currently in its red zone?
    function inDanger(run, tag) {
      const i = tag.lastIndexOf('_'), k = tag.slice(0, i), side = tag.slice(i + 1);
      return side === 'low' ? run.stats[k] <= danger.low : run.stats[k] >= danger.high;
    }
    // later phases weigh more: every move is multiplied by the phase's scale (red-zone cards keep their numbers)
    function scaleOf(run, card) {
      if (!run || card.danger) return 1;
      const ph = phases[run.phase];
      return (ph && ph.scale) || 1;
    }
    const scaled = (v, s) => s === 1 ? v : Math.sign(v) * Math.round(Math.abs(v) * s / 5) * 5;
    // biggest possible move per stat for one choice (gamble branches included) -> preview dots
    function magnitudes(card, side, run) {
      const ch = card[side], out = {}, s = scaleOf(run, card);
      const branches = ch.gamble ? [ch.gamble.win || {}, ch.gamble.lose || {}] : [{}];
      for (const k of keys) {
        const base = (ch.effects || {})[k] || 0;
        out[k] = Math.max(...branches.map(b => Math.abs(scaled(base + (b[k] || 0), s))));
      }
      return out;
    }
    // average outcome, used by the balance simulator
    function expected(card, side, run) {
      const ch = card[side], out = {}, s = scaleOf(run, card);
      for (const k of keys) {
        let v = (ch.effects || {})[k] || 0;
        if (ch.gamble) { const p = ch.gamble.chance; v += p * ((ch.gamble.win || {})[k] || 0) + (1 - p) * ((ch.gamble.lose || {})[k] || 0); }
        out[k] = v * s;
      }
      return out;
    }

    // mode: 'first' = new game, 'project' = same PM starts the next project,
    // 'next' = a successor takes over the SAME project (phase, flags and used events carry over; stats reset)
    function newRun(mode, prev) {
      if (mode === true) mode = 'first';
      if (mode === false) mode = 'next';
      const stats = Object.fromEntries(keys.map(k => [k, 50]));
      const run = { stats, flags: [], recent: [], seen: [], cards: 0, phase: 0, inPhase: 0, project: 1, current: startOf(mode) };
      if (prev) run.project = prev.project || 1;
      if (mode === 'project' && prev) run.project = (prev.project || 1) + 1;
      if (mode === 'next' && prev) {
        run.flags = (prev.flags || []).slice();
        run.seen = (prev.seen || []).slice();
        run.phase = prev.phase || 0;
        run.inPhase = prev.inPhase || 0;
      }
      return run;
    }

    function phaseOk(run, c) {
      const ph = phases[run.phase];
      if (!ph) return true;
      if (ph.exclusive) return (c.phases || []).includes(ph.key);
      return !c.phases || c.phases.includes(ph.key);
    }
    function allowed(run, c) {
      return (c.requires || []).every(f => run.flags.includes(f)) &&
        !(c.excludes || []).some(f => run.flags.includes(f)) &&
        (!c.danger || inDanger(run, c.danger)) &&
        !(c.once && (run.seen || []).includes(c.id)) &&
        phaseOk(run, c);
    }
    function eligible(run, cooldown, ignorePhase) {
      return data.cards.filter(c => {
        if (c.start || c.chain) return false;
        if (!ignorePhase ? !allowed(run, c) : !(allowed({ ...run, phase: -1 }, c))) return false;
        return !run.recent.slice(-(c.cooldown || cooldown)).includes(c.id);
      });
    }
    function pick(pool) {
      const total = pool.reduce((s, c) => s + (c.weight || 1), 0);
      let r = rng() * total;
      for (const c of pool) { r -= (c.weight || 1); if (r <= 0) return c.id; }
      return pool[pool.length - 1].id;
    }
    function draw(run) {
      let cd = data.meta.cooldown;
      let pool = eligible(run, cd);
      while (!pool.length && cd > 0) pool = eligible(run, --cd);
      if (!pool.length) pool = eligible(run, 0, true);            // phase ran dry: anything allowed
      if (!pool.length) pool = data.cards.filter(c => !c.start && !c.chain && !c.once && !c.requires && !c.danger);
      return pick(pool);
    }
    // a choice or a phase gate can force what comes next; falls back to a normal draw
    function follow(run, next) {
      const pool = [].concat(next).map(id => byId[id]).filter(c => c && allowed(run, c));
      return pool.length ? pick(pool) : draw(run);
    }

    // Returns { ending: key|null, delta, outcome: 'win'|'lose'|null, note (shown on the 辞令), result (shown under the next card), phaseChanged }
    function choose(run, side) {
      const card = byId[run.current];
      const ch = card[side];
      const fx = Object.assign({}, ch.effects || {});
      let outcome = null, note = ch.note || null, result = ch.result || null;
      if (ch.gamble) {
        outcome = rng() < ch.gamble.chance ? 'win' : 'lose';
        const g = ch.gamble[outcome] || {};
        for (const k in g) fx[k] = (fx[k] || 0) + g[k];
        note = result = ch.gamble[outcome + 'Note'] || null;
      }
      const delta = {}, s = scaleOf(run, card);
      for (const k of keys) {
        const d = scaled(fx[k] || 0, s);
        if (d) { run.stats[k] = Math.max(0, Math.min(100, run.stats[k] + d)); delta[k] = d; }
      }
      for (const f of ch.set || []) if (!run.flags.includes(f)) run.flags.push(f);
      run.flags = run.flags.filter(f => !(ch.clear || []).includes(f));
      if (card.once) { run.seen = run.seen || []; if (!run.seen.includes(card.id)) run.seen.push(card.id); }
      run.recent.push(card.id);
      if (run.recent.length > 12) run.recent.shift();
      run.cards++;
      if (!card.start) run.inPhase = (run.inPhase || 0) + 1;

      let ending = null, phaseChanged = false;
      for (const k of keys) {
        if (run.stats[k] <= 0) { ending = k + '_low'; break; }
        if (run.stats[k] >= 100) { ending = k + '_high'; break; }
      }
      if (!ending) {
        const ph = phases[run.phase];
        if (ch.next) run.current = follow(run, ch.next);              // finish the scene before the phase moves on
        else if (ph && run.inPhase >= ph.cards) {
          if (run.phase >= phases.length - 1) ending = 'complete';
          else {
            run.phase++; run.inPhase = 0; phaseChanged = true;
            const gate = phases[run.phase].gate;
            run.current = gate ? follow(run, gate) : draw(run);
          }
        } else run.current = draw(run);
      }
      return { ending, delta, outcome, note: ending ? note : null, result: ending ? null : result, phaseChanged };
    }

    return { keys, byId, phases, newRun, draw, choose, magnitudes, expected, inDanger };
  }
  root.createEngine = createEngine;
  if (typeof module !== 'undefined') module.exports = { createEngine };
})(typeof window !== 'undefined' ? window : globalThis);
