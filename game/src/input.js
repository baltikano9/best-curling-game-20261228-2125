// Mouse and keyboard: broom aim, weight charge, sweeping, shot/turn selection and menu clicks.
import { W, H, SHEET, STONE_R, SHOT_TYPES, SHOT_ORDER } from './config.js';
import { hitRects } from './render-panel.js';

const METER_SPEED = 0.62; // full meter sweeps per second (it ping-pongs)

export function createInput(canvas, state, actions) {
  let mouseHeld = false;
  let chargeSource = null; // 'mouse' | 'space' | null
  const keys = {};

  const toDesign = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };
  const humanAiming = () => state.scene === 'play' && state.phase === 'aim' && state.turnTeam === 'red';

  function clampBroom(x, y) {
    state.broom.x = Math.max(SHEET.left + STONE_R, Math.min(SHEET.right - STONE_R, x));
    state.broom.y = Math.max(SHEET.top + 24, Math.min(SHEET.hogY + 130, y));
  }

  function startCharge(src) {
    if (!humanAiming() || chargeSource) return;
    chargeSource = src;
    state.meter.charging = true; state.meter.value = 0; state.meter.dir = 1; state.meter.show = true;
  }
  function releaseCharge(src) {
    if (chargeSource !== src) return;
    chargeSource = null;
    const w = state.meter.value;
    state.meter.charging = false;
    if (humanAiming()) actions.deliver(w);
  }
  function cancelCharge() { chargeSource = null; state.meter.charging = false; }

  function press(id) {
    if (id === 'start') actions.start();
    else if (id === 'again') actions.again();
    else if (id === 'resume') actions.togglePause();
    else if (id.startsWith('diff:')) state.settings.difficulty = +id.slice(5);
    else if (id.startsWith('ends:')) state.settings.ends = +id.slice(5);
    else if (id.startsWith('shot:') && humanAiming()) state.shotType = id.slice(5);
    else if (id.startsWith('turn:') && humanAiming()) state.turn = +id.slice(5);
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toDesign(e);
    if (state.scene === 'play' && p.x < SHEET.right + 14) clampBroom(p.x, p.y);
  });
  canvas.addEventListener('mousedown', (e) => {
    actions.audioWake();
    const p = toDesign(e);
    const hit = hitRects(state).find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) { press(hit.id); return; }
    mouseHeld = true;
    if (state.scene === 'play' && p.x < SHEET.right + 14) { clampBroom(p.x, p.y); startCharge('mouse'); }
  });
  window.addEventListener('mouseup', () => { mouseHeld = false; releaseCharge('mouse'); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    actions.audioWake();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
    if (k === 'm') { actions.toggleMute(); return; }
    if (e.repeat && k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return;
    if (state.scene === 'title') { if (k === 'Enter' || k === ' ') actions.start(); return; }
    if (state.scene === 'matchover') { if (k === 'r' || k === 'Enter') actions.again(); return; }
    if (k === 'p' || k === 'Escape') { cancelCharge(); actions.togglePause(); return; }
    if (state.scene === 'paused') { if (k === 'r') actions.again(); return; }
    if (k === 's') keys.s = true;
    if (state.phase === 'endscore' && (k === ' ' || k === 'Enter')) { actions.skipBanner(); return; }
    if (!humanAiming()) return;
    if (k === 'a') state.turn = -1;
    else if (k === 'd') state.turn = 1;
    else if (k >= '1' && k <= '4') state.shotType = SHOT_ORDER[+k - 1];
    else if (k === 'ArrowLeft') clampBroom(state.broom.x - 3, state.broom.y);
    else if (k === 'ArrowRight') clampBroom(state.broom.x + 3, state.broom.y);
    else if (k === 'ArrowUp') clampBroom(state.broom.x, state.broom.y - 6);
    else if (k === 'ArrowDown') clampBroom(state.broom.x, state.broom.y + 6);
    else if (k === ' ') startCharge('space');
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 's') keys.s = false;
    if (k === ' ') releaseCharge('space');
  });
  window.addEventListener('blur', () => { mouseHeld = false; keys.s = false; cancelCharge(); });

  return {
    isSweeping: () => !!keys.s || (mouseHeld && state.phase === 'slide'),
    update(dt) {
      const m = state.meter;
      if (!m.charging) return;
      m.value += m.dir * METER_SPEED * dt;
      if (m.value >= 1) { m.value = 1; m.dir = -1; }
      if (m.value <= 0) { m.value = 0; m.dir = 1; }
    },
    cancelCharge,
    nominal: () => SHOT_TYPES[state.shotType].nominal,
  };
}
