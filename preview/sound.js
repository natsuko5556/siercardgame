  // Short synthesized sounds. Audio is opt-in and never blocks a decision.
  const sound = document.createElement('button');
  sound.className = 'tab sound';
  sound.type = 'button';
  sound.setAttribute('aria-pressed', 'false');
  sound.textContent = '音 OFF';
  document.querySelector('.pmrow').append(sound);
  let audio;
  sound.onclick = () => {
    const on = sound.getAttribute('aria-pressed') !== 'true';
    try {
      if (on) {
        audio ||= new AudioContext();
        audio.resume().catch(disableSound);
      }
      sound.setAttribute('aria-pressed', String(on));
      sound.textContent = on ? '音 ON' : '音 OFF';
      if (on) playSound('paper');
    } catch { disableSound(); }
  };
  function disableSound() {
    sound.disabled = true;
    sound.setAttribute('aria-pressed', 'false');
    sound.textContent = '音 OFF';
  }
  function playSound(kind) {
    if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
    const stamp = kind === 'stamp', seconds = stamp ? .12 : .18;
    const samples = audio.createBuffer(1, Math.round(audio.sampleRate * seconds), audio.sampleRate);
    const channel = samples.getChannelData(0);
    for (let i = 0; i < channel.length; i++) {
      const t = i / channel.length, noise = Math.random() - .5;
      channel[i] = stamp
        ? (.5 * Math.sin(t * 92) + noise * .45) * Math.exp(-8 * t)
        : noise * .11 * Math.sin(t * Math.PI) ** 4;
    }
    const source = audio.createBufferSource();
    source.buffer = samples;
    source.connect(audio.destination);
    source.start();
  }
