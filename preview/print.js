  // Illustrated review edition. The shared renderer still owns game state and input.
  $('filename').textContent = META.title;
  document.querySelector('.filebar .x').textContent = '週刊';
  el.mark.setAttribute('aria-hidden', 'true');
  el.formula.append(el.hint);
  const symbols = [
    '<path d="M3 21V5h12v16M15 10h6v11M7 9h4M7 13h4M9 17v4M1 21h22"/>',
    '<circle cx="12" cy="12" r="10"/><path d="m8 7 4 6 4-6M8 13h8M8 16h8M12 13v6"/>',
    '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M4 6a3 3 0 0 0 0 6m16-6a3 3 0 0 1 0 6M1 19q0-4 4-4m18 4q0-4-4-4"/>',
    '<path d="M12 21 3 12C-2 4 7 0 12 6 17 0 26 4 21 12Z"/>'
  ];
  function react(side) {
    el.mark.classList.toggle('reaction', BY[state.run.current].reaction === side);
    if (side && !busy) el.hint.textContent = drag ? 'そのまま横へスワイプして決定。' : 'もう一度同じ方向を押すと決定。';
    else if (!side) el.hint.textContent = el.hint.dataset.rest || '';
  }
  function renderPrintCard(c) {
    const p = CH[c.speaker];
    playSound('paper');
    el.mark.textContent = '';
    el.mark.style.removeProperty('background');
    el.mark.style.backgroundPosition = (p.portrait % 4 * 100 / 3) + '% ' + (Math.floor(p.portrait / 4) * 100 / 3) + '%';
    el.namebox.textContent = '第' + (state.decided + 1) + '話';
    el.speech.textContent = cardText(c);
    for (const [button, side, arrow] of [[el.pickL, 'left', '←'], [el.pickR, 'right', '→']]) {
      button.textContent = c[side].label;
      button.setAttribute('aria-label', arrow + ' ' + c[side].label);
    }
    if (!state.flash) el.hint.textContent = state.decided === 0
      ? 'どれか１つでも空か満タンで退任。選択肢を２回押して決定。' : '第' + (state.decided + 1) + '話　／　左右にスワイプ、または２回押して決定。';
    el.hint.dataset.rest = el.hint.textContent;
    if (!$('stats').querySelector('svg')) {
      [...el.stats.querySelectorAll('.lbl')].forEach((label, i) => {
        label.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24">' + symbols[i] + '</svg>');
      });
    }
  }
