// Stone motion, curl, collisions, rule checks and end scoring. No drawing, no DOM.
import { SHEET, HOUSE, STONE_R, PHYS, WEIGHT_TABLE } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0, ang: 0, turn: 1,
    inPlay: true, touched: false, delivered: false, sweepEff: 0,
  };
}

export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const isMoving = (s) => s.vx !== 0 || s.vy !== 0;

// ---- weight meter <-> distance ----
export function weightToDistance(w) {
  const t = WEIGHT_TABLE;
  const c = Math.max(0, Math.min(1, w));
  for (let i = 1; i < t.length; i++) {
    if (c <= t[i][0]) {
      const f = (c - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
      return t[i - 1][1] + f * (t[i][1] - t[i - 1][1]);
    }
  }
  return t[t.length - 1][1];
}

export function distanceToWeight(d) {
  const t = WEIGHT_TABLE;
  if (d <= t[0][1]) return 0;
  for (let i = 1; i < t.length; i++) {
    if (d <= t[i][1]) {
      const f = (d - t[i - 1][1]) / (t[i][1] - t[i - 1][1]);
      return t[i - 1][0] + f * (t[i][0] - t[i - 1][0]);
    }
  }
  return 1;
}

export const speedForDistance = (d) => Math.sqrt(2 * PHYS.friction * d);

// ---- single stone motion: friction + late curl ----
export function stepStone(s, dt, sweepEff) {
  const v = Math.hypot(s.vx, s.vy);
  if (v === 0) return;
  const fr = PHYS.friction * (1 - (1 - PHYS.sweepFriction) * sweepEff);
  const nv = v - fr * dt;
  if (nv < PHYS.restSpeed) {
    s.vx = 0; s.vy = 0;
    return;
  }
  const k = nv / v;
  s.vx *= k; s.vy *= k;
  // Curl grows as the stone slows: lateral push scales with (1 - v/ref).
  const g = Math.max(0, Math.min(1, 1 - nv / PHYS.curlRef));
  const cm = 1 - (1 - PHYS.sweepCurl) * sweepEff;
  s.vx += s.turn * PHYS.curlK * g * cm * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.ang += s.turn * PHYS.spinRate * (0.4 + Math.min(1, nv / 200)) * dt * 2.2;
}

function collide(a, b, events) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const min = STONE_R * 2;
  if (d2 >= min * min || d2 === 0) return;
  const d = Math.sqrt(d2);
  const nx = dx / d, ny = dy / d;
  const overlap = min - d;
  const aMoving = isMoving(a), bMoving = isMoving(b);
  if (aMoving && !bMoving) { b.x += nx * overlap; b.y += ny * overlap; }
  else if (bMoving && !aMoving) { a.x -= nx * overlap; a.y -= ny * overlap; }
  else { a.x -= nx * overlap / 2; a.y -= ny * overlap / 2; b.x += nx * overlap / 2; b.y += ny * overlap / 2; }
  const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  a.touched = true; b.touched = true;
  if (rv <= 0) return;
  const j = ((1 + PHYS.restitution) / 2) * rv;
  a.vx -= j * nx; a.vy -= j * ny;
  b.vx += j * nx; b.vy += j * ny;
  events.push({ type: 'hit', power: Math.min(1, rv / 220), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
}

export function isOffSheet(s) {
  return s.x < SHEET.left || s.x > SHEET.right || s.y < SHEET.backY - STONE_R || s.y > SHEET.bottom;
}

// Advance every stone. `sweepFor(stone)` gives 0..1 sweep effectiveness. Returns events.
export function stepWorld(stones, dt, sweepFor) {
  const events = [];
  for (const s of stones) if (s.inPlay) stepStone(s, dt, sweepFor ? sweepFor(s) : 0);
  for (let i = 0; i < stones.length; i++) {
    if (!stones[i].inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) if (stones[j].inPlay) collide(stones[i], stones[j], events);
  }
  for (const s of stones) {
    if (s.inPlay && isOffSheet(s)) {
      s.inPlay = false; s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  return events;
}

export const anyMoving = (stones) => stones.some((s) => s.inPlay && isMoving(s));

// ---- projection (ignores other stones): used for the dotted path and AI sweeping ----
export function projectPath(from, sweepEff = 0, maxT = 14, every = 6) {
  const s = { ...from };
  const pts = [{ x: s.x, y: s.y }];
  const dt = PHYS.dt;
  let n = 0;
  for (let t = 0; t < maxT; t += dt, n++) {
    stepStone(s, dt, sweepEff);
    if (n % every === 0) pts.push({ x: s.x, y: s.y });
    if (!isMoving(s) || s.x < SHEET.left - 40 || s.x > SHEET.right + 40 || s.y < SHEET.backY - 40) break;
  }
  pts.push({ x: s.x, y: s.y });
  return { pts, rest: { x: s.x, y: s.y } };
}

function launched(x, y, turn, speed, theta) {
  const s = makeStone('x', x, y);
  s.turn = turn; s.vx = speed * Math.sin(theta); s.vy = -speed * Math.cos(theta);
  return s;
}

// Find the launch angle so the (unswept) path crosses y = target.y at x = target.x.
export function solveHeading(x0, y0, turn, speed, target) {
  let theta = Math.atan2(target.x - x0, y0 - target.y);
  for (let it = 0; it < 7; it++) {
    const s = launched(x0, y0, turn, speed, theta);
    let reached = false;
    for (let n = 0; n < 2400; n++) {
      stepStone(s, PHYS.dt, 0);
      if (s.y <= target.y) { reached = true; break; }
      if (!isMoving(s)) break;
    }
    const err = s.x - target.x;
    if (Math.abs(err) < 0.4) break;
    const run = Math.max(80, y0 - s.y);
    theta -= err / run;
    void reached;
  }
  return theta;
}

export function launchStone(stone, speed, theta) {
  stone.vx = speed * Math.sin(theta);
  stone.vy = -speed * Math.cos(theta);
  stone.delivered = true;
}

// ---- house geometry and rules ----
export const distToButton = (s) => Math.hypot(s.x - SHEET.cx, s.y - SHEET.teeY);
export const inHouse = (s) => s.inPlay && distToButton(s) < HOUSE.outer + STONE_R;
export const inGuardZone = (s) =>
  s.inPlay && !inHouse(s) && s.y < SHEET.hogY && s.y > SHEET.teeY && Math.abs(s.x - SHEET.cx) < SHEET.half;

export function snapshot(stones) {
  return stones.map((s) => ({ ...s }));
}

// Free guard zone: before the sixth stone of an end, an opposing guard cannot be knocked out of play.
export function guardViolated(before, stones, shooterTeam, throwNumber) {
  if (throwNumber > 5) return false;
  const now = new Map(stones.map((s) => [s.id, s]));
  return before.some((b) => {
    if (b.team === shooterTeam || !b.inPlay || !inGuardZone(b)) return false;
    const cur = now.get(b.id);
    return !cur || !cur.inPlay;
  });
}

// Hog-line rule: a delivered stone that stops short of the far hog line untouched is removed.
export const hogViolated = (s) => s.inPlay && s.delivered && !s.touched && !isMoving(s) && s.y > SHEET.hogY;

// Scoring: stones nearer the button than any opposing stone, and inside the house, count.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const team = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== team) break;
    counting.push(s.id);
  }
  return { team, points: counting.length, counting };
}

export const shotStone = (stones) => stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0] || null;
