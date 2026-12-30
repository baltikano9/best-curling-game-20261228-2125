// The clubhouse panel: title plank, scoreboard, HUD, controls, weight meter, banners and full-screen menus.
import { W, H, SHEET, PANEL, TEAMS, COLORS, SHOT_TYPES, SHOT_ORDER, DIFFICULTY, MATCH_ENDS, STONES_PER_TEAM, STONE_R } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const SERIF = 'ui-serif, Georgia, "Times New Roman", serif';
const PX = PANEL.x + 18; // content left
const PW = PANEL.w - 36; // content width

// ---------- click regions (shared with input.js) ----------
export function hitRects(state) {
  const r = [];
  if (state.scene === 'title') {
    DIFFICULTY.forEach((d, i) => r.push({ id: `diff:${i}`, x: 330 + i * 200, y: 252, w: 180, h: 46 }));
    MATCH_ENDS.forEach((n, i) => r.push({ id: `ends:${n}`, x: 430 + i * 220, y: 330, w: 200, h: 46 }));
    r.push({ id: 'start', x: 480, y: 636, w: 320, h: 60 });
  } else if (state.scene === 'paused') {
    r.push({ id: 'resume', x: 540, y: 420, w: 200, h: 56 });
  } else if (state.scene === 'matchover') {
    r.push({ id: 'again', x: 500, y: 520, w: 280, h: 60 });
  } else {
    const bw = (PW - 24) / 4;
    SHOT_ORDER.forEach((id, i) => r.push({ id: `shot:${id}`, x: PX + i * (bw + 8), y: 440, w: bw, h: 40 }));
    r.push({ id: 'turn:-1', x: PX, y: 490, w: PW / 2 - 4, h: 34 });
    r.push({ id: 'turn:1', x: PX + PW / 2 + 4, y: 490, w: PW / 2 - 4, h: 34 });
  }
  return r;
}

// ---------- small drawing helpers ----------
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function text(ctx, str, x, y, size, color, weight = '600', align = 'left', family = FONT) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHammer(ctx, x, y, s, color = '#f3d98a') {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.6);
  ctx.fillStyle = '#6b4a25'; ctx.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s);
  ctx.fillStyle = color; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(-s * 0.4, -s * 0.62, s * 0.8, s * 0.36, 3); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function button(ctx, r, label, { selected = false, enabled = true, sub = '' } = {}) {
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.5;
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, selected ? '#f4d27a' : '#a9784a'); g.addColorStop(1, selected ? '#d9a232' : '#6e4524');
  ctx.fillStyle = g; rrect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.lineWidth = selected ? 3 : 1.5; ctx.strokeStyle = selected ? '#fff2b8' : 'rgba(0,0,0,0.5)'; ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 6 : 0), 17, selected ? '#2a1a0e' : '#fbeed2', '700', 'center');
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 11, 11, selected ? '#4d2f1a' : '#e9d3a8', '500', 'center');
  ctx.restore();
}

function stoneIcon(ctx, x, y, team, filled) {
  const t = TEAMS[team];
  ctx.beginPath(); ctx.arc(x, y, 7, 0, 7);
  if (filled) {
    ctx.fillStyle = '#aab0b5'; ctx.fill();
    ctx.strokeStyle = '#4a5258'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = t.main; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

// ---------- panel ----------
function drawPlank(ctx) {
  const g = ctx.createLinearGradient(PANEL.x, 0, PANEL.x + PANEL.w, 0);
  g.addColorStop(0, '#5a3820'); g.addColorStop(0.5, '#7a4f2d'); g.addColorStop(1, '#4d2f1a');
  ctx.fillStyle = g; ctx.fillRect(PANEL.x, 0, PANEL.w, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  for (let y = 0; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(PANEL.x, y); ctx.lineTo(PANEL.x + PANEL.w, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,220,160,0.07)'; ctx.lineWidth = 1;
  for (let y = 6; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(PANEL.x, y); ctx.lineTo(PANEL.x + PANEL.w, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(PANEL.x - 3, 0, 5, H);
}

function drawScoreboard(ctx, state) {
  const m = state.match;
  const x = PX, y = 88, w = PW, h = 178;
  ctx.fillStyle = '#10263a'; rrect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 3; ctx.stroke();
  const cols = Math.max(m.ends, m.endIdx + 1);
  const nameW = 104, totW = 46;
  const cell = Math.min(38, (w - nameW - totW - 14) / cols);
  const gx = x + nameW + 6;
  // header tiles
  for (let i = 0; i < cols; i++) {
    const cur = !m.finished && i === m.endIdx;
    text(ctx, i >= m.ends ? 'E' : String(i + 1), gx + i * cell + cell / 2, y + 18, 13, cur ? '#ffd778' : '#9fb7cc', '700', 'center');
  }
  text(ctx, 'TOT', x + w - totW / 2 - 4, y + 18, 13, '#9fb7cc', '700', 'center');
  const teams = ['red', 'teal'];
  teams.forEach((tid, row) => {
    const ry = y + 32 + row * 44;
    const t = TEAMS[tid];
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 6, ry, w - 12, 40);
    ctx.fillStyle = t.main; ctx.beginPath(); ctx.arc(x + 22, ry + 20, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = '#d4d8da'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, t.short.toUpperCase(), x + 38, ry + 20, 18, '#fbeed2', '800');
    if (m.hammer === tid) drawHammer(ctx, x + nameW - 6, ry + 20, 20);
    for (let i = 0; i < cols; i++) {
      const cx0 = gx + i * cell + 2, cw = cell - 4;
      const played = i < m.scores.length;
      const cur = !m.finished && i === m.endIdx;
      ctx.fillStyle = played ? '#f3e6c8' : cur ? '#2c4b66' : '#1b3248';
      rrect(ctx, cx0, ry + 4, cw, 32, 4); ctx.fill();
      if (cur) { ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke(); }
      if (played) text(ctx, String(m.scores[i][tid]), cx0 + cw / 2, ry + 21, 22, '#2a1a0e', '800', 'center');
      else if (cur) { if (m.hammer === tid) drawHammer(ctx, cx0 + cw / 2, ry + 20, 18); else text(ctx, '·', cx0 + cw / 2, ry + 20, 22, '#9fb7cc', '800', 'center'); }
      else text(ctx, 'X', cx0 + cw / 2, ry + 21, 15, '#5d7a94', '700', 'center');
    }
    const total = m.scores.reduce((a, s) => a + s[tid], 0);
    ctx.fillStyle = t.dark; rrect(ctx, x + w - totW - 4, ry + 4, totW - 2, 32, 5); ctx.fill();
    text(ctx, String(total), x + w - totW / 2 - 5, ry + 21, 24, '#ffffff', '800', 'center');
  });
  // stones remaining
  text(ctx, 'STONES LEFT', x + 14, y + 126, 11, '#9fb7cc', '700');
  teams.forEach((tid, row) => {
    const iy = y + 132 + row * 18 + 8;
    const left = state.match.left[tid];
    for (let i = 0; i < STONES_PER_TEAM; i++) stoneIcon(ctx, x + 112 + i * 29, iy, tid, i < left);
    text(ctx, String(left), x + w - 18, iy, 15, '#fbeed2', '800', 'center');
  });
}

function drawHud(ctx, state) {
  const m = state.match;
  const totals = { red: m.scores.reduce((a, s) => a + s.red, 0), teal: m.scores.reduce((a, s) => a + s.teal, 0) };
  const endLabel = m.endIdx >= m.ends ? `EXTRA END` : `END ${m.endIdx + 1} / ${m.ends}`;
  text(ctx, endLabel, PX, 292, 30, '#fff2cf', '800', 'left', SERIF);
  text(ctx, `${TEAMS.red.short} ${totals.red} – ${totals.teal} ${TEAMS.teal.short}`, PX + PW, 292, 24, '#fff2cf', '800', 'right');
  drawHammer(ctx, PX + 8, 326, 22);
  text(ctx, `Hammer: ${TEAMS[m.hammer].name}`, PX + 26, 326, 19, '#ffe6a8', '700');
  let throwLine = '';
  if (state.phase === 'endscore') throwLine = 'End complete';
  else {
    const who = state.turnTeam;
    const n = STONES_PER_TEAM - m.left[who] + (state.phase === 'aim' || state.phase === 'aiwait' ? 1 : 0);
    throwLine = who === 'red' ? `Your throw · stone ${Math.min(n, 8)} of 8` : `Harbour Teal · stone ${Math.min(n, 8)} of 8`;
  }
  text(ctx, throwLine, PX, 358, 21, state.turnTeam === 'red' ? TEAMS.red.light : TEAMS.teal.light, '800');
  const called = state.turnTeam === 'red' ? SHOT_TYPES[state.shotType] : (state.aiPlan ? { label: state.aiPlan.label } : null);
  if (called && state.phase !== 'endscore') {
    const extra = state.turnTeam === 'red' ? SHOT_TYPES[state.shotType].hint : (state.aiPlan ? state.aiPlan.why : '');
    text(ctx, `Called shot: ${called.label.toUpperCase()}`, PX, 388, 21, '#fff2cf', '800');
    text(ctx, extra, PX, 413, 14, '#d9c49a', '500');
  }
}

function drawControls(ctx, state, now) {
  const rects = hitRects(state);
  const human = state.turnTeam === 'red' && state.phase === 'aim';
  for (const r of rects) {
    if (r.id.startsWith('shot:')) {
      const id = r.id.slice(5);
      button(ctx, r, SHOT_TYPES[id].label, { selected: state.shotType === id, enabled: human, sub: `[${SHOT_TYPES[id].key}]` });
    } else if (r.id === 'turn:-1') button(ctx, r, '◄ Out-turn  [A]', { selected: state.turn === -1, enabled: human });
    else if (r.id === 'turn:1') button(ctx, r, 'In-turn  [D] ►', { selected: state.turn === 1, enabled: human });
  }
  // weight meter
  const mx = PX, my = 552, mw = PW, mh = 26;
  text(ctx, 'WEIGHT', mx, my - 10, 13, '#ffe6a8', '800');
  text(ctx, 'under ← → over', mx + mw, my - 10, 12, '#d9c49a', '500', 'right');
  ctx.fillStyle = '#10263a'; rrect(ctx, mx, my, mw, mh, 6); ctx.fill();
  const st = SHOT_TYPES[state.shotType];
  const band = state.turnTeam === 'red' ? st.band : null;
  if (band) {
    ctx.fillStyle = 'rgba(90,220,120,0.55)';
    ctx.fillRect(mx + band[0] * mw, my + 2, (band[1] - band[0]) * mw, mh - 4);
    ctx.strokeStyle = '#baf5c4'; ctx.lineWidth = 2;
    ctx.strokeRect(mx + band[0] * mw, my + 2, (band[1] - band[0]) * mw, mh - 4);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(mx + (i / 10) * mw, my + mh - 6); ctx.lineTo(mx + (i / 10) * mw, my + mh - 2); ctx.stroke(); }
  const val = state.meter.value;
  const showMarker = state.meter.charging || state.meter.show;
  if (showMarker) {
    const px = mx + val * mw;
    ctx.fillStyle = '#ffd778'; ctx.fillRect(px - 2, my - 2, 4, mh + 4);
    ctx.beginPath(); ctx.moveTo(px - 8, my - 8); ctx.lineTo(px + 8, my - 8); ctx.lineTo(px, my); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 2; rrect(ctx, mx, my, mw, mh, 6); ctx.stroke();
  // sweep effectiveness
  const sy = 604;
  text(ctx, 'SWEEP', mx, sy - 4, 13, '#ffe6a8', '800');
  ctx.fillStyle = '#10263a'; rrect(ctx, mx + 60, sy - 12, mw - 60, 16, 5); ctx.fill();
  const eff = state.sweep.eff;
  if (eff > 0.01) {
    const g = ctx.createLinearGradient(mx + 60, 0, mx + mw, 0);
    g.addColorStop(0, '#7fd0ff'); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g; rrect(ctx, mx + 62, sy - 10, (mw - 64) * eff, 12, 4); ctx.fill();
  }
  ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 1.5; rrect(ctx, mx + 60, sy - 12, mw - 60, 16, 5); ctx.stroke();
  // help
  const lines = [
    'Mouse: place the broom on the ice',
    'Hold mouse / Space to charge weight, release to throw',
    'A / D turn · 1-4 shot · arrows fine-tune aim',
    'Hold mouse / S while it slides: SWEEP',
    'P / Esc pause · M mute · R restart on end screen',
  ];
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, PX - 4, 628, PW + 8, 150, 8); ctx.fill();
  text(ctx, 'HOW TO PLAY', PX + 6, 646, 13, '#ffe6a8', '800');
  lines.forEach((l, i) => text(ctx, l, PX + 6, 672 + i * 22, 14, '#f3e6c8', '500'));
  void now;
}

export function drawPanel(ctx, state, now) {
  drawPlank(ctx);
  text(ctx, 'GRANITE & FROST', PX + PW / 2, 36, 35, '#fff2cf', '800', 'center', SERIF);
  text(ctx, 'HARBOUR CURLING CLUB  ·  RED vs TEAL', PX + PW / 2, 66, 12, '#e8c26a', '700', 'center');
  drawScoreboard(ctx, state);
  drawHud(ctx, state);
  drawControls(ctx, state, now);
  if (state.muted) text(ctx, 'MUTED', PANEL.x + PANEL.w - 18, 780, 12, '#ff9a8a', '800', 'right');
}

// ---------- on-sheet overlays ----------
function outlined(ctx, str, x, y, size, fill, stroke, weight = '900', family = FONT) {
  ctx.font = `${weight} ${size}px ${family}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = stroke; ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

function drawNotes(ctx, state, now) {
  let y = 505;
  for (const n of state.notes) {
    const age = now - n.t;
    if (age > 3.6) continue;
    const a = Math.min(1, (3.6 - age) * 2);
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `800 20px ${FONT}`;
    const w = ctx.measureText(n.text).width + 36;
    ctx.fillStyle = 'rgba(18,38,58,0.92)'; rrect(ctx, SHEET.cx - w / 2, y - 18, w, 38, 19); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, n.text, SHEET.cx, y + 1, 20, '#fff2cf', '800', 'center');
    ctx.restore();
    y += 46;
  }
}

function drawSweepPrompt(ctx, state, now) {
  const s = state.active;
  if (!s || !s.inPlay || state.phase !== 'slide' || s.team !== 'red') return;
  const x = Math.min(SHEET.right - 82, s.x + 84), y = s.y - 6;
  const pulse = 1 + Math.sin(now * 12) * 0.08;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  outlined(ctx, 'SWEEP!', 0, 0, 30, state.sweep.eff > 0.3 ? '#ffffff' : COLORS.gold, '#12263a');
  ctx.restore();
  ctx.fillStyle = 'rgba(18,38,58,0.85)'; rrect(ctx, x - 40, y + 20, 80, 10, 5); ctx.fill();
  ctx.fillStyle = '#9fe0ff'; rrect(ctx, x - 39, y + 21, 78 * state.sweep.eff, 8, 4); ctx.fill();
}

function drawBanner(ctx, state, now) {
  const b = state.banner;
  if (!b) return;
  const k = Math.min(1, (now - b.t) * 4);
  const cy = 590;
  ctx.save();
  ctx.translate(SHEET.cx, cy); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.globalAlpha = k;
  const w = 380, h = 112;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#12263a'; rrect(ctx, -w / 2, -h / 2, w, h, 16); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,58,0.4)'; ctx.lineWidth = 1.5; rrect(ctx, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 10); ctx.stroke();
  outlined(ctx, b.text, 0, -12, 44, b.color || '#fff2cf', '#0a1622', '900', SERIF);
  text(ctx, b.sub || '', 0, 34, 16, '#e8d3a0', '700', 'center');
  ctx.restore();
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,16,28,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#8a5a33'); g.addColorStop(1, '#4d2f1a');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 4; rrect(ctx, x, y, w, h, 18); ctx.stroke();
}

function drawTitle(ctx, state) {
  card(ctx, 250, 70, 780, 660);
  text(ctx, 'GRANITE & FROST', 640, 130, 66, '#fff2cf', '900', 'center', SERIF);
  text(ctx, 'A CURLING MATCH AT THE HARBOUR CURLING CLUB', 640, 184, 15, '#e8c26a', '800', 'center');
  text(ctx, 'You are Lantern Red. Harbour Teal plays the other sheet of your day.', 640, 218, 16, '#f3e6c8', '500', 'center');
  text(ctx, 'DIFFICULTY', 640, 240, 13, '#ffe6a8', '800', 'center');
  text(ctx, 'MATCH LENGTH', 640, 318, 13, '#ffe6a8', '800', 'center');
  for (const r of hitRects(state)) {
    if (r.id.startsWith('diff:')) { const i = +r.id.slice(5); button(ctx, r, DIFFICULTY[i].name, { selected: state.settings.difficulty === i }); }
    else if (r.id.startsWith('ends:')) { const n = +r.id.slice(5); button(ctx, r, `${n} ends`, { selected: state.settings.ends === n }); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, 290, 396, 700, 226, 12); ctx.fill();
  text(ctx, 'HOW TO PLAY', 640, 418, 14, '#ffe6a8', '800', 'center');
  const how = [
    'Move the mouse to set the broom. Pick Draw, Guard, Takeout or Freeze (1-4).',
    'Press A / D for in-turn or out-turn: the stone curls late, toward its turn.',
    'Hold mouse or Space to charge the weight meter, release inside the green band.',
    'While your stone slides, hold mouse or S to SWEEP: more distance, less curl.',
    'Closest stones to the button score. The team that did not score gets the hammer.',
    'Free guard zone and hog line rules are enforced. P pauses, M mutes.',
  ];
  how.forEach((l, i) => text(ctx, l, 640, 448 + i * 26, 15, '#f3e6c8', '500', 'center'));
  const r = hitRects(state).find((q) => q.id === 'start');
  button(ctx, r, 'START MATCH  [Enter]', { selected: true });
  text(ctx, 'Audio starts after your first click or key press.', 640, 712, 12, '#d9c49a', '500', 'center');
}

function drawPause(ctx, state) {
  card(ctx, 440, 340, 400, 200);
  text(ctx, 'PAUSED', 640, 388, 44, '#fff2cf', '900', 'center', SERIF);
  button(ctx, hitRects(state)[0], 'Resume  [P]', { selected: true });
}

function drawMatchOver(ctx, state) {
  const m = state.match;
  const rt = m.scores.reduce((a, s) => a + s.red, 0), tt = m.scores.reduce((a, s) => a + s.teal, 0);
  card(ctx, 340, 160, 600, 460);
  text(ctx, 'FINAL SCORE', 640, 220, 24, '#e8c26a', '800', 'center');
  text(ctx, rt > tt ? 'Lantern Red win the match!' : 'Harbour Teal win the match', 640, 280, 40, rt > tt ? TEAMS.red.light : TEAMS.teal.light, '900', 'center', SERIF);
  text(ctx, `${rt}  –  ${tt}`, 640, 360, 84, '#fff2cf', '900', 'center', SERIF);
  text(ctx, `Lantern Red   vs   Harbour Teal   ·   ${m.scores.length} ends`, 640, 424, 18, '#f3e6c8', '600', 'center');
  text(ctx, DIFFICULTY[state.settings.difficulty].name + ' difficulty', 640, 460, 16, '#d9c49a', '500', 'center');
  button(ctx, hitRects(state)[0], 'Play again  [R]', { selected: true });
}

export function drawOverlays(ctx, state, now) {
  if (state.scene === 'play' || state.scene === 'paused' || state.scene === 'matchover') {
    drawNotes(ctx, state, now);
    drawSweepPrompt(ctx, state, now);
    drawBanner(ctx, state, now);
  }
  if (state.scene === 'title') drawTitle(ctx, state);
  else if (state.scene === 'paused') drawPause(ctx, state);
  else if (state.scene === 'matchover') drawMatchOver(ctx, state);
}
