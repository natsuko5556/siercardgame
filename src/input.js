  // ---------- input: drag ----------
  const THRESH = () => Math.min(90, el.card.offsetWidth * 0.32);
  el.card.addEventListener('pointerdown', e => {
    if (busy || state.phase !== 'play') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    el.card.classList.remove('nudge');
    pending = null; setPressed();
    drag = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId };
    el.card.setPointerCapture(e.pointerId);
    el.card.style.transition = 'none';
  });
  el.card.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = (e.clientY - drag.y) * 0.15;
    drag.dx = dx;
    el.card.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`;
    const side = dx > 0 ? 'right' : 'left';
    const a = Math.min(1, Math.max(0, (Math.abs(dx) - 10) / 60));
    setBand(Math.abs(dx) > 10 ? side : null, a);
    showDots(Math.abs(dx) > 26 ? side : null);
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.dx; drag = null;
    if (Math.abs(dx) > THRESH()) commit(dx > 0 ? 'right' : 'left');
    else cancelPreview();
  }
  el.card.addEventListener('pointerup', endDrag);
  el.card.addEventListener('pointercancel', endDrag);

  // ---------- input: buttons & keys ----------
  el.pickL.addEventListener('click', () => preview('left'));
  el.pickR.addEventListener('click', () => preview('right'));
  el.nextBtn.addEventListener('click', nextPM);
  el.tabGame.addEventListener('click', () => setTab('game'));
  el.tabHist.addEventListener('click', () => setTab('history'));
  document.addEventListener('keydown', e => {
    if (state.tab !== 'game') return;
    if (state.phase === 'ending') { if (e.key === 'Enter' && document.activeElement !== el.nextBtn) nextPM(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); preview('left'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); preview('right'); }
    else if (e.key === 'Enter' && pending && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); commit(pending); }
    else if (e.key === 'Escape' && pending) cancelPreview();
  });
