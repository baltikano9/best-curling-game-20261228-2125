// Stones, sweepers, the thrower and the gold counting rings.
import { STONE_R, TEAMS, COLORS } from './config.js';

// Where the two sweepers stand and where their brush heads are, ahead of a moving stone.
export function sweeperPose(stone, time, sweeping) {
  const out = [];
  for (const side of [-1, 1]) {
    const ph = time * 17 + (side > 0 ? 0 : Math.PI);
    const swing = sweeping ? Math.sin(ph) * 17 : 0;
    out.push({
      side,
      bx: stone.x + side * 31,
      by: stone.y - 46,
      hx: stone.x + (sweeping ? side * 2 + swing : side * 20),
      hy: stone.y - 29,
    });
  }
  return out;
}

function speckles(id) {
  const pts = [];
  let a = id * 9301 + 49297;
  const r = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  for (let i = 0; i < 16; i++) {
    const ang = r() * 6.283, d = 9.5 + r() * 4.5;
    pts.push([Math.cos(ang) * d, Math.sin(ang) * d, r() < 0.5 ? 'rgba(40,40,46,0.55)' : 'rgba(255,255,255,0.6)']);
  }
  return pts;
}
const speckleCache = new Map();

export function drawStone(ctx, s, alpha = 1) {
  const t = TEAMS[s.team];
  const R = STONE_R;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);
  // soft shadow
  ctx.shadowColor = 'rgba(10,30,60,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#7d8388';
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.shadowColor = 'transparent';
  // granite body
  const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, R);
  g.addColorStop(0, '#d9dcde'); g.addColorStop(0.7, '#a2a8ac'); g.addColorStop(1, '#6f767b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,42,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  let sp = speckleCache.get(s.id);
  if (!sp) { sp = speckles(s.id); speckleCache.set(s.id, sp); }
  for (const [x, y, c] of sp) { ctx.fillStyle = c; ctx.fillRect(x, y, 1.3, 1.3); }
  // handle: team-coloured disc with rotating bar
  ctx.rotate(s.ang);
  const hg = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
  hg.addColorStop(0, t.light); hg.addColorStop(0.6, t.main); hg.addColorStop(1, t.dark);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.roundRect(-8, -2, 16, 4, 2); ctx.fill();
  // rotation indicator: a bright tick on one end of the handle
  ctx.fillStyle = '#fff4c0';
  ctx.beginPath(); ctx.arc(7.5 * (s.turn >= 0 ? 1 : -1), 0, 2.2, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawSweeper(ctx, p, team, sweeping) {
  const t = TEAMS[team];
  const { bx, by, hx, hy, side } = p;
  const lerp = (u) => ({ x: bx - side * 2 + (hx - bx + side * 2) * u, y: by + 8 + (hy - by - 8) * u });
  const h1 = lerp(0.3), h2 = lerp(0.68);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(10,30,60,0.35)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
  // legs in a stride (running ahead of the stone): dark trousers + shoes
  ctx.strokeStyle = '#25303c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx - 6, by - 4); ctx.lineTo(bx - 8 - side * 2, by - 21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 6, by - 4); ctx.lineTo(bx + 8 - side * 2, by - 11); ctx.stroke();
  ctx.fillStyle = '#12161c';
  ctx.beginPath(); ctx.ellipse(bx - 8 - side * 2, by - 23, 3.6, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(bx + 8 - side * 2, by - 13, 3.6, 5, 0, 0, 7); ctx.fill();
  // broom shaft from the lower hand down to the brush head
  ctx.strokeStyle = '#8a6535'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx - side * 2, by + 8); ctx.lineTo(hx, hy); ctx.stroke();
  // brush head on the ice
  ctx.fillStyle = '#2e2e34';
  ctx.beginPath(); ctx.roundRect(hx - 13, hy - 4, 26, 9, 3); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = sweeping ? '#f4f8fb' : '#d8dde0';
  ctx.fillRect(hx - 12, hy + 3, 24, 4);
  // jacket (shoulders)
  ctx.fillStyle = t.main;
  ctx.beginPath(); ctx.ellipse(bx, by + 2, 16, 10.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = t.dark; ctx.lineWidth = 1.6; ctx.stroke();
  // arms: shoulder to each hand on the shaft
  ctx.strokeStyle = t.light; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(bx - 12, by + 3); ctx.lineTo(h1.x, h1.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + 12, by + 3); ctx.lineTo(h2.x, h2.y); ctx.stroke();
  ctx.fillStyle = '#f0cfa8';
  ctx.beginPath(); ctx.arc(h1.x, h1.y, 2.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(h2.x, h2.y, 2.6, 0, 7); ctx.fill();
  // head (skin tone) with team cap, brim toward the stone
  ctx.fillStyle = '#f0cfa8';
  ctx.beginPath(); ctx.arc(bx, by - 1, 7, 0, 7); ctx.fill();
  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.ellipse(bx, by + 6, 5, 2.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = t.main;
  ctx.beginPath(); ctx.arc(bx, by - 2, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = t.dark; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = t.light;
  ctx.beginPath(); ctx.arc(bx, by - 2, 1.8, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawSweepers(ctx, stone, time, sweeping) {
  for (const p of sweeperPose(stone, time, sweeping)) drawSweeper(ctx, p, stone.team, sweeping);
}

// The thrower sliding out of the hack, a little behind the stone; alpha fades as the stone leaves.
export function drawThrower(ctx, x, y, team, alpha = 1) {
  if (alpha <= 0.02) return;
  const t = TEAMS[team];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(10,30,60,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  ctx.strokeStyle = '#25303c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 6, y + 46); ctx.lineTo(x - 12, y + 76); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, y + 46); ctx.lineTo(x + 18, y + 66); ctx.stroke();
  ctx.fillStyle = t.main;
  ctx.beginPath(); ctx.ellipse(x, y + 36, 13, 19, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = t.dark; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = t.light; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 8, y + 28); ctx.lineTo(x + 6, y + 14); ctx.stroke();
  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.arc(x, y + 23, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0cfa8';
  ctx.beginPath(); ctx.arc(x, y + 21, 3.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawCountingRings(ctx, stones, ids, time) {
  const set = new Set(ids);
  for (const s of stones) {
    if (!s.inPlay || !set.has(s.id)) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.save();
    ctx.shadowColor = COLORS.gold; ctx.shadowBlur = 14 + pulse * 8;
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6 + pulse * 1.5, 0, 7); ctx.stroke();
    ctx.restore();
  }
}

export function drawStones(ctx, stones) {
  // stationary first, so moving stones sit on top
  for (const s of stones) if (s.inPlay && !(s.vx || s.vy)) drawStone(ctx, s);
  for (const s of stones) if (s.inPlay && (s.vx || s.vy)) drawStone(ctx, s);
}
