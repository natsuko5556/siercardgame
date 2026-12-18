(function () {
  const DATA = JSON.parse(document.getElementById('cards-data').textContent);
  const engine = createEngine(DATA);
  const DANGER = DATA.meta.danger || { low: 15, high: 85 };
  const META = DATA.meta, CH = DATA.characters, BY = engine.byId, KEYS = engine.keys;
  const NAMES = ['鈴木','佐藤','高橋','田中','伊藤','渡辺','山本','中村','小林','加藤','吉田','山田','松本','井上','木村','清水','山口','池田','橋本','阿部','石川','前田','藤田','岡田','後藤','村上','近藤','石井','坂本','遠藤','青木','藤井','西村','福田','太田','三浦','藤原','岡本','中野','原田','小野','田村','竹内','和田','石田','上田','森田','柴田','酒井','工藤','横山','宮本','内田','高木','安藤'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const el = {
    app: $('app'), seal: $('seal'), gen: $('gen'), pmname: $('pmname'), date: $('date'), tenure: $('tenure'),
    stats: $('stats'), namebox: $('namebox'), speech: $('speech'), stage: $('stage'), card: $('card'),
    org: $('org'), mark: $('mark'), ptitle: $('ptitle'), pname: $('pname'), band: $('band'), stamp: $('stamp'),
    overlay: $('overlay'), jTo: $('jTo'), jBody: $('jBody'), jReason: $('jReason'), jStory: $('jStory'), jNote: $('jNote'), urgent: $('urgent'), formula: $('formula'),
    jScore: $('jScore'), jBest: $('jBest'), nextBtn: $('nextBtn'), pickL: $('pickL'), pickR: $('pickR'),
    hint: $('hint'), phases: $('phases'), tabGame: $('tabGame'), tabHist: $('tabHist'), histBody: $('histBody'), status: $('status'), live: $('live')
  };

  $('filename').textContent = `新人なのにPMを任された_v${META.version}.xlsx`;

  // @preview __EXTRAS__
  let state, busy = false, pending = null, drag = null;
  const statEls = {};

  // ---------- helpers ----------
  const start0 = new Date(META.startDate + 'T00:00:00');
  function dateOf(day) { const d = new Date(start0); d.setDate(d.getDate() + day); return d; }
  function fmtDate(day) { const d = dateOf(day); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; }
  function months(days) { return Math.floor(days / 30.44); }
  function tenureText(days) { const m = months(days); return m < 1 ? '1ヶ月未満' : `${m}ヶ月`; }
  function pickName(used) {
    let pool = NAMES.filter(n => !used.includes(n));
    if (!pool.length) { used.length = 0; pool = NAMES.slice(); }
    const n = pool[Math.floor(Math.random() * pool.length)]; used.push(n); return n;
  }
  function freshState() {
    const used = []; const name = pickName(used);
    return { v: 1, gen: 1, name, used, prevName: '', day: 0, startDay: 0, run: engine.newRun('first'),
             history: [], phase: 'play', ending: null, tab: 'game', decided: 0, done: 0 };
  }
  function cardText(c) { return c.text.replace('{prev}', state.prevName || '前任者'); }

  // ---------- build stat cells ----------
  for (const s of DATA.stats) {
    const wrap = document.createElement('div');
    wrap.className = 'stat';
    wrap.innerHTML = `<div class="tile" role="img" aria-label="${s.label}"><div class="fill"></div><span class="lbl">${s.label}</span></div><div class="dotrow"><span class="dot"></span></div>`;
    el.stats.appendChild(wrap);
    statEls[s.key] = { wrap, fill: wrap.querySelector('.fill'), dot: wrap.querySelector('.dot'), tile: wrap.querySelector('.tile'), label: s.label };
  }

  // ---------- render ----------
  function renderStats(delta) {
    for (const k of KEYS) {
      const v = state.run.stats[k], s = statEls[k];
      s.fill.style.height = v + '%';
      // @preview s.fill.style.setProperty('--value', v / 100);
      const lo = v <= DANGER.low, hi = v >= DANGER.high;
      s.wrap.classList.toggle('danger', lo || hi);
      s.tile.setAttribute('aria-label', `${s.label} ${lo ? '（危険：低い）' : hi ? '（危険：高すぎ）' : ''}`);
      if (delta && delta[k]) {
        const cls = delta[k] > 0 ? 'up' : 'down';
        s.wrap.classList.remove('up', 'down'); void s.wrap.offsetWidth; s.wrap.classList.add(cls);
        setTimeout(() => s.wrap.classList.remove(cls), 650);
      }
    }
  }
  function renderHeader() {
    el.seal.textContent = state.name;
    el.gen.textContent = `第${state.gen}代PM・案件${state.run.project || 1}`;
    el.pmname.textContent = state.name;
    el.date.textContent = fmtDate(state.day);
    el.tenure.textContent = `稼働 ${months(state.day - state.startDay)}ヶ月`;
    el.stamp.textContent = state.name;
    el.status.textContent = `demo v${META.version}・カード${DATA.cards.length}枚`;
    // @preview el.status.textContent = `試読版  /  全${DATA.cards.length}話`;
  }
  function renderPhases() {
    const P = engine.phases, cur = state.run.phase || 0;
    if (!el.phases.children.length) {
      el.phases.innerHTML = P.map(p => `<div class="seg"><span class="bar"></span><span class="pl">${p.short || p.label}</span></div>`).join('');
    }
    [...el.phases.children].forEach((seg, i) => {
      seg.classList.toggle('done', i < cur);
      seg.classList.toggle('now', i === cur);
      seg.querySelector('.bar').style.width = i === cur ? Math.min(100, 100 * (state.run.inPhase || 0) / P[i].cards) + '%' : '0';
    });
    el.phases.setAttribute('aria-label', `工程：${P[cur].label}（${state.run.inPhase || 0}/${P[cur].cards}）`);
  }
  function renderHint() {
    el.hint.classList.toggle('win', !!state.flash);
    if (state.flash) { el.hint.textContent = state.flash; return; }
    if (state.gen === 1 && state.decided < 3) el.hint.innerHTML = 'カードを左右にスワイプして決める<br>（← → キー、◀ ▶ ボタンでも可）';
    else el.hint.textContent = `${state.run.cards + 1}件目の判断`;
  }
  function showDots(side) {
    const mag = side ? engine.magnitudes(BY[state.run.current], side, state.run) : {};
    for (const k of KEYS) {
      const d = mag[k] || 0;
      statEls[k].dot.className = 'dot' + (d === 0 ? '' : d >= 25 ? ' xl' : d >= 10 ? ' l' : ' s');
    }
  }
  function setBand(side, alpha) {
    // @preview react(side);
    if (!side) { el.band.style.opacity = 0; return; }
    el.band.textContent = BY[state.run.current][side].label;
    el.band.style.opacity = alpha;
  }
  function fillCard() {
    const c = BY[state.run.current], p = CH[c.speaker];
    el.namebox.textContent = p.name;
    el.speech.textContent = `「${cardText(c)}」`;
    el.org.textContent = p.org;
    el.mark.textContent = p.mark;
    el.mark.style.background = p.color;
    el.ptitle.textContent = p.title;
    el.pname.textContent = p.name;
    const gateOf = engine.phases.find(ph => ph.gate === c.id);
    el.urgent.hidden = !c.danger && !gateOf;
    el.urgent.classList.toggle('phase', !c.danger && !!gateOf);
    el.urgent.textContent = c.danger ? '至急' : gateOf ? gateOf.label : '';
    el.formula.classList.toggle('urgent-line', !!c.danger);
    el.card.setAttribute('aria-label', `${p.name}${p.title ? '（' + p.title + '）' : ''}`);
  }
  function showCard(animate) {
    pending = null; setPressed(); setBand(null); showDots(null);
    el.stamp.classList.remove('on');
    fillCard(); renderHeader(); renderPhases(); renderHint();
    // @preview renderPrintCard(BY[state.run.current]);
    const c = el.card;
    c.classList.remove('nudge');
    if (animate && !reduce) {
      c.style.transition = 'none';
      c.style.transform = 'rotateY(-180deg) scale(.94)';
      void c.offsetWidth;
      c.style.transition = 'transform .5s cubic-bezier(.2,.75,.25,1)';
      c.style.transform = 'none';
    } else { c.style.transition = 'none'; c.style.transform = 'none'; }
    if (state.gen === 1 && state.decided === 0 && !reduce) setTimeout(() => c.classList.add('nudge'), 500);
  }
  function renderHistory() {
    const rows = state.history.map(h => ({ ...h, days: h.endDay - h.startDay }));
    rows.push({ gen: state.gen, name: state.name, startDay: state.startDay, days: state.day - state.startDay, ending: null, done: state.done || 0 });
    const best = Math.max(...rows.filter(r => r.ending).map(r => r.days), -1);
    el.histBody.innerHTML = rows.slice().reverse().map(r => `
      <tr class="${r.ending ? '' : 'current'} ${r.ending && r.days === best ? 'best' : ''}">
        <td class="num">${r.gen}</td><td>${r.name}</td><td>${fmtDate(r.startDay)}</td>
        <td class="num">${tenureText(r.days)}</td><td class="num">${r.done || 0}件</td><td>${r.ending ? DATA.endings[r.ending].title : '在任中'}</td>
      </tr>`).join('');
  }
  function renderEnding() {
    const e = DATA.endings[state.ending];
    const ok = !!e.success;
    el.jTo.textContent = `${state.name} 殿`;
    el.jBody.innerHTML = ok
      ? `${fmtDate(state.day)}付をもって<br>本プロジェクトのPMの任を解き、<br>次の案件のPMを命ず。`
      : `${fmtDate(state.day)}付をもって<br>本プロジェクトのPMの任を解く。`;
    el.jReason.textContent = e.title;
    el.jReason.classList.toggle('ok', ok);
    el.nextBtn.textContent = ok ? '次の案件へ' : '後任者に引き継ぐ';
    if (ok) {
      el.jNote.textContent = '';
      el.jStory.textContent = e.text;
      el.jScore.textContent = `稼働 ${tenureText(state.day - state.startDay)}`;
      el.jBest.textContent = `検収 ${state.done}件目`;
      el.overlay.classList.add('show');
      setTimeout(() => el.nextBtn.focus({ preventScroll: true }), 50);
      el.live.textContent = `辞令。検収完了。${e.text}`;
      return;
    }
    const last = state.history[state.history.length - 1];
    const days = last.endDay - last.startDay;
    const best = Math.max(...state.history.map(h => h.endDay - h.startDay));
    el.jNote.textContent = state.endNote || '';
    el.jStory.textContent = e.text;
    el.jScore.textContent = `稼働 ${tenureText(days)}`;
    el.jBest.textContent = state.history.length > 1 ? (days >= best ? '歴代最長！' : `歴代最長 ${tenureText(best)}`) : `${state.run.cards}件の判断`;
    el.overlay.classList.add('show');
    setTimeout(() => el.nextBtn.focus({ preventScroll: true }), 50);
    el.live.textContent = `辞令。退任理由：${e.title}。${e.text}`;
  }
  function setTab(tab) {
    state.tab = tab;
    el.app.classList.toggle('show-history', tab === 'history');
    el.tabGame.setAttribute('aria-selected', tab === 'game');
    el.tabHist.setAttribute('aria-selected', tab === 'history');
    if (tab === 'history') renderHistory();
  }
  function setPressed() {
    el.pickL.setAttribute('aria-pressed', pending === 'left');
    el.pickR.setAttribute('aria-pressed', pending === 'right');
  }

  // ---------- actions ----------
  function preview(side) {
    if (busy || state.phase !== 'play') return;
    if (pending === side) return commit(side);
    pending = side; setPressed();
    const dir = side === 'right' ? 1 : -1;
    el.card.classList.remove('nudge');
    el.card.style.transition = 'transform .18s ease-out';
    el.card.style.transform = `translateX(${dir * 34}px) rotate(${dir * 4}deg)`;
    setBand(side, 1); showDots(side);
    el.live.textContent = `${side === 'right' ? '右' : '左'}：${BY[state.run.current][side].label}。もう一度押すと決定。`;
  }
  function cancelPreview() {
    pending = null; setPressed(); setBand(null); showDots(null);
    el.card.style.transition = 'transform .2s ease-out'; el.card.style.transform = 'none';
  }
  function commit(side) {
    if (busy || state.phase !== 'play') return;
    busy = true; pending = null; setPressed();
    const dir = side === 'right' ? 1 : -1;
    el.card.classList.remove('nudge');
    setBand(side, 1);
    // @preview playSound('stamp');
    el.stamp.classList.add('on');
    setTimeout(() => {
      el.card.style.transition = reduce ? 'none' : 'transform .34s cubic-bezier(.45,0,.9,.5)';
      el.card.style.transform = `translate(${dir * 130}vw, -6vh) rotate(${dir * 26}deg)`;
      const res = engine.choose(state.run, side);
      state.day += META.daysPerCard; state.decided++;
      state.flash = res.result || null;
      state.endNote = res.note || null;
      if (state.flash) el.live.textContent = state.flash;
      showDots(null); renderStats(res.delta); renderHeader();
      setTimeout(() => {
        if (res.ending) {
          state.ending = res.ending; state.phase = 'ending';
          if (DATA.endings[res.ending].success) state.done = (state.done || 0) + 1;
          else state.history.push({ gen: state.gen, name: state.name, startDay: state.startDay, endDay: state.day, ending: res.ending, done: state.done || 0 });
          renderPhases(); renderEnding();
        } else {
          if (res.phaseChanged) el.live.textContent = `${engine.phases[state.run.phase].label}フェーズに入りました`;
          showCard(true);
        }
        busy = false;
      }, reduce ? 0 : 360);
    }, reduce ? 150 : 240);
  }
  function nextPM() {
    if (state.phase !== 'ending') return;
    el.overlay.classList.remove('show');
    if (DATA.endings[state.ending].success) {
      state.run = engine.newRun('project', state.run);           // same PM, next project
    } else {
      state.prevName = state.name;
      state.gen++; state.name = pickName(state.used);
      state.startDay = state.day; state.done = 0;
      state.run = engine.newRun('next', state.run);              // successor inherits the project
    }
    state.phase = 'play'; state.ending = null; state.flash = null; state.endNote = null;
    renderStats(); showCard(true);
  }

/*__INPUT_JS__*/
  // ---------- boot (keeps the run across a republish) ----------
  function start(data) {
    const s = data && data.state;
    const ok = s && s.v === 1 && s.run && BY[s.run.current] && KEYS.every(k => typeof s.run.stats[k] === 'number');
    state = ok ? s : freshState();
    if (state.run.phase == null) { state.run.phase = 1; state.run.inPhase = 0; state.run.project = 1; }
    state.run.seen = state.run.seen || []; state.done = state.done || 0;
    if (state.phase === 'ending' && !(state.ending in DATA.endings)) { state.phase = 'play'; state.run = engine.newRun('next', state.run); }
    renderStats(); renderHeader(); renderPhases();
    if (state.phase === 'ending') { fillCard(); el.card.style.transform = 'translateX(130vw)'; renderEnding(); }
    else showCard(!ok);
    setTab(state.tab || 'game');
  }
  window.claude?.hot?.snapshot?.(() => ({ state }));
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
})();
