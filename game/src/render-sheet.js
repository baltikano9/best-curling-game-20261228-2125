// The rink: ice with pebble and scratches, markings, house, spectators, brush trails, aim guides.
import { W, H, SHEET, HOUSE, COLORS, TEAMS } from './config.js';
import { makeRng } from './rng.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function drawStands(g, x0, x1, rng, flip) {
  const grad = g.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(flip ? 1 : 0, '#0d1b2b');
  grad.addColorStop(flip ? 0 : 1, '#2a3f55');
  g.fillStyle = grad;
  g.fillRect(x0, 0, x1 - x0, H);
  const tiers = Math.floor((x1 - x0) / 34);
  for (let t = 0; t < tiers; t++) {
    const tx = flip ? x1 - (t + 1) * 34 : x0 + t * 34;
    g.fillStyle = t % 2 ? 'rgba(122,79,45,0.55)' : 'rgba(77,47,26,0.6)';
    g.fillRect(tx, 0, 30, H);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(tx + (flip ? 0 : 30), 0, 4, H);
    for (let y = 18; y < H - 10; y += 26) {
      if (rng.next() < 0.35) continue;
      const cx = tx + 15 + rng.range(-3, 3);
      const col = rng.pick(['#d8342f', '#17a5a3', '#e8d8b0', '#4a6a8a', '#e0a83a', '#8a5a7a']);
      g.fillStyle = col;
      g.beginPath(); g.ellipse(cx, y + 8, 9, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#f0cfa8';
      g.beginPath(); g.arc(cx, y - 1, 5, 0, 7); g.fill();
    }
  }
}

function drawLantern(g, x, y, s = 1) {
  const glow = g.createRadialGradient(x, y, 2, x, y, 46 * s);
  glow.addColorStop(0, 'rgba(255,214,120,0.75)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = glow;
  g.fillRect(x - 50 * s, y - 50 * s, 100 * s, 100 * s);
  g.strokeStyle = '#2a1a0e'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 10 * s); g.stroke();
  g.fillStyle = '#3b2a1a';
  g.fillRect(x - 7 * s, y - 11 * s, 14 * s, 4 * s);
  g.fillStyle = '#ffd778';
  g.beginPath(); g.roundRect(x - 6 * s, y - 7 * s, 12 * s, 16 * s, 3); g.fill();
  g.fillStyle = '#3b2a1a';
  g.fillRect(x - 7 * s, y + 8 * s, 14 * s, 3 * s);
}

function drawPennants(g, x0, x1, y0, sag) {
  const n = 9;
  g.strokeStyle = 'rgba(240,230,200,0.6)'; g.lineWidth = 1.5;
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = x0 + (x1 - x0) * t, y = y0 + Math.sin(t * Math.PI) * sag;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = x0 + (x1 - x0) * t, y = y0 + Math.sin(t * Math.PI) * sag;
    g.fillStyle = i % 2 ? TEAMS.teal.main : TEAMS.red.main;
    g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.lineTo(x, y + 22); g.closePath(); g.fill();
  }
}

function drawSigns(g) {
  const sign = (x, y, w, h, text, fg, bg) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = fg; g.font = `bold 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, x + w / 2, y + h / 2 + 1);
  };
  sign(668, 120, 180, 40, 'HARBOUR CURLING CLUB', '#f3e6c8', '#4d2f1a');
  sign(668, 330, 180, 36, 'FROST & SONS ICE', '#12263a', '#bfe3f0');
  sign(668, 560, 180, 36, 'LANTERN ALE · EST. 1894', '#2a1a0e', '#e8c26a');
  g.fillStyle = '#f3e6c8'; g.beginPath(); g.arc(758, 70, 26, 0, 7); g.fill();
  g.strokeStyle = '#2a1a0e'; g.lineWidth = 3; g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(758, 70); g.lineTo(758, 52); g.moveTo(758, 70); g.lineTo(770, 76); g.stroke();
}

function drawIce(g, rng) {
  const { left, right, top, bottom } = SHEET;
  const grad = g.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, '#e6f2f9'); grad.addColorStop(0.5, COLORS.ice1); grad.addColorStop(1, '#d0e6f3');
  g.fillStyle = grad;
  g.fillRect(left, top, right - left, bottom - top);
  g.save();
  g.beginPath(); g.rect(left, top, right - left, bottom - top); g.clip();
  // soft reflections of the hall lights
  for (let i = 0; i < 6; i++) {
    const x = rng.range(left, right), y = rng.range(top, bottom);
    const rg = g.createRadialGradient(x, y, 0, x, y, 90);
    rg.addColorStop(0, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(x - 90, y - 90, 180, 180);
  }
  // pebble speckle
  for (let i = 0; i < 5200; i++) {
    const x = rng.range(left, right), y = rng.range(top, bottom), r = rng.range(0.5, 1.5);
    g.fillStyle = rng.next() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(120,170,205,0.28)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // faint skate scratches
  g.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = rng.range(left, right), y = rng.range(top, bottom), len = rng.range(30, 160), a = rng.range(-0.25, 0.25) + (rng.next() < 0.3 ? 1.2 : 1.5708);
    g.strokeStyle = `rgba(90,140,180,${rng.range(0.07, 0.17)})`;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + rng.range(-8, 8), y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  g.restore();
}

function drawMarkings(g) {
  const { cx, left, right, teeY, backY, hogY, nearHogY, hackY } = SHEET;
  g.save();
  g.beginPath(); g.rect(left, SHEET.top, right - left, SHEET.bottom - SHEET.top); g.clip();
  // free guard zone tint
  g.fillStyle = 'rgba(255,190,60,0.05)';
  g.fillRect(left, teeY + HOUSE.outer, right - left, hogY - teeY - HOUSE.outer);
  // centre line + tee line + back line
  g.strokeStyle = COLORS.line; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx, backY - 10); g.lineTo(cx, hackY + 20); g.stroke();
  g.beginPath(); g.moveTo(left, backY); g.lineTo(right, backY); g.stroke();
  // house rings
  const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(cx, teeY, r, 0, 7); g.fill(); };
  g.globalAlpha = 0.92;
  ring(HOUSE.outer, COLORS.ringBlue); ring(HOUSE.mid, COLORS.ringWhite); ring(HOUSE.inner, COLORS.ringRed); ring(HOUSE.button, COLORS.ringWhite);
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(10,30,70,0.45)'; g.lineWidth = 1.5;
  for (const r of [HOUSE.outer, HOUSE.mid, HOUSE.inner, HOUSE.button]) { g.beginPath(); g.arc(cx, teeY, r, 0, 7); g.stroke(); }
  // tee line over rings
  g.strokeStyle = 'rgba(30,50,90,0.6)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(left, teeY); g.lineTo(right, teeY); g.stroke();
  g.beginPath(); g.moveTo(cx, backY - 10); g.lineTo(cx, teeY + HOUSE.outer + 10); g.stroke();
  // hog lines
  g.strokeStyle = 'rgba(190,40,40,0.8)'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(left, hogY); g.lineTo(right, hogY); g.stroke();
  g.strokeStyle = 'rgba(190,40,40,0.35)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(left, nearHogY); g.lineTo(right, nearHogY); g.stroke();
  // hack
  g.fillStyle = '#2b2b30';
  for (const dx of [-16, 16]) { g.beginPath(); g.roundRect(cx + dx - 6, hackY - 4, 12, 26, 4); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (const dx of [-16, 16]) g.fillRect(cx + dx - 4, hackY - 2, 3, 20);
  // subtle labels
  g.fillStyle = 'rgba(30,60,100,0.55)'; g.font = `600 11px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillText('BACK LINE', left + 8, backY - 5);
  g.fillText('TEE LINE', left + 8, teeY - 5);
  g.fillText('HOG LINE', left + 8, hogY - 7);
  g.fillText('FREE GUARD ZONE', left + 8, hogY - 30);
  g.fillText('NEAR HOG', left + 8, nearHogY - 6);
  g.textAlign = 'center';
  g.fillText('HACK', cx, hackY + 38);
  g.fillText('CENTRE LINE', cx, hackY - 120);
  g.restore();
}

export function createIceLayer() {
  const rng = makeRng(20261228);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // hall
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#12263a'); bg.addColorStop(1, '#0b1826');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  drawStands(g, 0, SHEET.left - 14, rng, false);
  drawStands(g, SHEET.right + 14, 864, rng, true);
  drawSigns(g);
  drawPennants(g, 6, 226, 14, 26);
  drawPennants(g, 666, 858, 14, 22);
  drawLantern(g, 40, 60, 1); drawLantern(g, 120, 40, 0.9); drawLantern(g, 200, 66, 1.05);
  drawLantern(g, 70, 740, 1); drawLantern(g, 170, 722, 0.9);
  // boards
  const wood = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, COLORS.woodLight); gr.addColorStop(1, COLORS.woodDark);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };
  wood(SHEET.left - 14, 0, 14, H);
  wood(SHEET.right, 0, 14, H);
  wood(SHEET.left - 14, 0, SHEET.right - SHEET.left + 28, 8);
  drawIce(g, rng);
  drawMarkings(g);
  // vignette
  g.save();
  g.beginPath(); g.rect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top); g.clip();
  const v = g.createRadialGradient(SHEET.cx, 400, 120, SHEET.cx, 400, 520);
  v.addColorStop(0, 'rgba(20,60,110,0)'); v.addColorStop(1, 'rgba(10,40,90,0.34)');
  g.fillStyle = v; g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  const edge = g.createLinearGradient(SHEET.left, 0, SHEET.left + 22, 0);
  edge.addColorStop(0, 'rgba(10,30,60,0.35)'); edge.addColorStop(1, 'rgba(10,30,60,0)');
  g.fillStyle = edge; g.fillRect(SHEET.left, SHEET.top, 22, SHEET.bottom - SHEET.top);
  const edge2 = g.createLinearGradient(SHEET.right, 0, SHEET.right - 22, 0);
  edge2.addColorStop(0, 'rgba(10,30,60,0.35)'); edge2.addColorStop(1, 'rgba(10,30,60,0)');
  g.fillStyle = edge2; g.fillRect(SHEET.right - 22, SHEET.top, 22, SHEET.bottom - SHEET.top);
  g.restore();
  return cv;
}

// Lay brush marks: connect each brush head's previous position to its new one. Returns the new head list.
// Pushes one swept-band segment along the midpoint of the brush heads, plus a short diagonal
// streak per head roughly every 7px of travel (so strokes read as brushing, not a zigzag line).
export function addBrushTrail(trails, prevHeads, poses, t) {
  const heads = poses.map((p, i) => ({ x: p.hx, y: p.hy, acc: prevHeads && prevHeads[i] ? prevHeads[i].acc : 0 }));
  if (prevHeads && prevHeads.length === heads.length) {
    const mid = (hs) => ({ x: hs.reduce((a, h) => a + h.x, 0) / hs.length, y: hs.reduce((a, h) => a + h.y, 0) / hs.length });
    const a = mid(prevHeads), b = mid(heads);
    trails.push({ k: 'band', x1: a.x, y1: a.y, x2: b.x, y2: b.y, t });
    heads.forEach((h, i) => {
      const p = prevHeads[i];
      h.acc += Math.hypot(h.x - p.x, h.y - p.y);
      if (h.acc >= 7) {
        h.acc = 0;
        trails.push({ k: 'streak', x: h.x, y: h.y, dir: h.x - p.x >= 0 ? 1 : -1, t });
      }
    });
  }
  while (trails.length > 2600) trails.shift();
  return heads;
}

// Swept ice: a pale blue-white lane about one stone wide (30px core, feathered out to ~42px with
// stacked low-alpha passes; butt caps so adjacent segments don't double up), clearly stronger than
// the ice, with short diagonal brush streaks (soft blue shadow + bright white core) inside it.
export function drawTrails(ctx, trails, now) {
  ctx.save();
  ctx.beginPath(); ctx.rect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top); ctx.clip();
  ctx.lineCap = 'butt';
  const widths = [42, 38, 34, 30, 26, 22, 18];
  for (const s of trails) {
    if (s.k !== 'band') continue;
    const f = Math.max(0.8, 1 - Math.max(0, now - s.t) * 0.005);
    ctx.strokeStyle = `rgba(150,200,238,${0.09 * f})`;
    for (const w of widths) {
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    }
  }
  ctx.lineCap = 'round';
  for (const s of trails) {
    if (s.k !== 'streak') continue;
    const f = Math.max(0.8, 1 - Math.max(0, now - s.t) * 0.005);
    const x1 = s.x - s.dir * 6, y1 = s.y + 6.5, x2 = s.x + s.dir * 6, y2 = s.y - 6.5;
    ctx.strokeStyle = `rgba(95,150,205,${0.45 * f})`; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(x1, y1 + 1); ctx.lineTo(x2, y2 + 1); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 * f})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.restore();
}

// Broom target, aim line and the dotted predicted path with its stopping ring.
export function drawAimGuides(ctx, state, path, now) {
  const b = state.broom;
  ctx.save();
  ctx.beginPath(); ctx.rect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top); ctx.clip();
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = 'rgba(40,70,120,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.cx, SHEET.hackY); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  if (path) {
    ctx.fillStyle = 'rgba(190,40,40,0.85)';
    path.pts.forEach((p, i) => {
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill(); }
    });
    ctx.strokeStyle = 'rgba(190,40,40,0.9)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.arc(path.rest.x, path.rest.y, 19, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  // broom target
  const pulse = 1 + Math.sin(now * 4) * 0.06;
  ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(b.x, b.y, 13 * pulse, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x - 21, b.y); ctx.lineTo(b.x + 21, b.y); ctx.moveTo(b.x, b.y - 21); ctx.lineTo(b.x, b.y + 21); ctx.stroke();
  ctx.fillStyle = '#d99a00';
  ctx.beginPath(); ctx.roundRect(b.x - 9, b.y + 22, 18, 7, 3); ctx.fill();
  ctx.fillStyle = '#6b4a25'; ctx.fillRect(b.x - 1.5, b.y + 29, 3, 14);
  ctx.restore();
}
