// Tiny WebAudio synth: stone rumble, collision clicks, sweep swish, scoring chime. No files.
export function createAudio() {
  let ac = null, master = null, rumbleGain = null, swishGain = null, noiseBuf = null;
  let muted = false;

  function noiseBuffer() {
    const len = ac.sampleRate * 2;
    const b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function loopNoise(filterType, freq, q) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    return g;
  }

  // Must be called from a user gesture; safe to call repeatedly.
  function resume() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
      noiseBuf = noiseBuffer();
      rumbleGain = loopNoise('lowpass', 170, 0.8);
      swishGain = loopNoise('bandpass', 3200, 0.9);
    }
    if (ac.state === 'suspended') ac.resume();
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.8;
  }

  // Called each frame: loudest speed of any sliding stone (px/s) and whether anyone sweeps.
  function update(speed, sweeping) {
    if (!ac) return;
    const t = ac.currentTime;
    rumbleGain.gain.setTargetAtTime(Math.min(0.5, (speed / 300) * 0.5), t, 0.05);
    swishGain.gain.setTargetAtTime(sweeping && speed > 5 ? 0.16 : 0, t, 0.05);
  }

  function click(power = 0.5) {
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(1500 + power * 700, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.08);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.25 + power * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.14);
    const n = ac.createBufferSource(); n.buffer = noiseBuf;
    const ng = ac.createGain(); ng.gain.setValueAtTime(0.2 * power + 0.05, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n.connect(ng); ng.connect(master); n.start(t, Math.random()); n.stop(t + 0.06);
  }

  function chime() {
    if (!ac) return;
    const t = ac.currentTime;
    [660, 880, 1318].forEach((f, i) => {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.13); g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.13 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.13 + 1.1);
      o.connect(g); g.connect(master); o.start(t + i * 0.13); o.stop(t + i * 0.13 + 1.2);
    });
  }

  return { resume, setMuted, update, click, chime, get muted() { return muted; } };
}
