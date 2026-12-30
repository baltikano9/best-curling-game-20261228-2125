// Screenshot staging: ?shot=cover|aim|sweep|score builds a fixed, good-looking mid-game scene.
// game.js freezes the simulation afterwards and sets window.__shotReady once frames are drawn.
import { SHEET, STONE_R, TEAMS } from './config.js';
import { makeStone, launchStone } from './physics.js';
import { addBrushTrail } from './render-sheet.js';
import { sweeperPose } from './render-stones.js';

const CX = SHEET.cx;

function put(state, team, x, y, extra = {}) {
  const s = makeStone(team, x, y);
  s.ang = state.rng.range(0, 6.28);
  s.turn = state.rng.next() < 0.5 ? 1 : -1;
  Object.assign(s, extra);
  state.stones.push(s);
  return s;
}

// Nudge stones apart so no two overlap in a staged scene.
function relax(stones) {
  for (let k = 0; k < 30; k++) {
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
        if (d < STONE_R * 2 + 1) {
          const push = (STONE_R * 2 + 1 - d) / 2;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
    }
  }
}

function match(ends, endIdx, scores, hammer, left, thrown) {
  return { ends, endIdx, scores: scores.map(([red, teal]) => ({ red, teal })), hammer, left, thrown, finished: false };
}

// A sweeping team's brush marks from `fromY` down to the stone, with the zig-zag of two brushes.
function layTrail(state, path, fromY, toY, speed) {
  let heads = null;
  let t = state.time - 0.4;
  for (let y = fromY; y >= toY; y -= 2) {
    const pos = path(y);
    t += 2 / speed;
    heads = addBrushTrail(state.trails, heads, sweeperPose(pos, t, true), state.time - (y - toY) * 0.0006);
  }
}

function slidingStone(state, team, x, y, vy, turn) {
  const s = put(state, team, x, y, { turn, delivered: true });
  launchStone(s, 0, 0);
  s.vx = -3 * turn; s.vy = -vy;
  state.active = s;
  state.phase = 'slide'; state.turnTeam = team;
  state.sweepDraw = true; state.sweep.eff = 0.9; state.slideTime = 3;
  return s;
}

const stage = {
  cover(state) {
    state.match = match(8, 4, [[1, 0], [0, 2], [2, 0], [0, 1]], 'red', { red: 3, teal: 3 }, 10);
    put(state, 'teal', 447, 177); put(state, 'teal', 402, 214); put(state, 'teal', 506, 133); put(state, 'teal', 424, 380);
    put(state, 'red', 480, 208); put(state, 'red', 392, 150); put(state, 'red', 470, 402);
    const s = slidingStone(state, 'red', 428, 478, 118, 1);
    relax(state.stones);
    const path = (y) => ({ x: 440 - 12 * ((720 - y) / 250) ** 2, y });
    layTrail(state, path, 640, 478, 118);
    state.shotType = 'draw';
    void s;
  },

  aim(state) {
    state.match = match(8, 2, [[0, 1], [2, 0]], 'teal', { red: 5, teal: 5 }, 6);
    state.phase = 'aim'; state.turnTeam = 'red';
    put(state, 'teal', 440, 372); put(state, 'teal', 421, 168); put(state, 'teal', 500, 214);
    put(state, 'red', 468, 196); put(state, 'red', 397, 232); put(state, 'red', 470, 405);
    relax(state.stones);
    state.shotType = 'draw'; state.turn = -1;
    state.broom = { x: 428, y: 190 };
    state.meter = { charging: true, value: 0.41, dir: 1, show: true };
  },

  sweep(state) {
    state.match = match(8, 5, [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0]], 'red', { red: 3, teal: 3 }, 10);
    put(state, 'red', 440, 186); put(state, 'red', 410, 150); put(state, 'red', 472, 236);
    put(state, 'teal', 458, 205); put(state, 'teal', 421, 218); put(state, 'teal', 396, 190); put(state, 'teal', 485, 160);
    put(state, 'red', 407, 370); put(state, 'red', 478, 386);
    const s = slidingStone(state, 'teal', 443, 408, 100, -1);
    relax(state.stones);
    s.x = 443; s.y = 408;
    const path = (y) => ({ x: 458 - 15 * ((720 - y) / 312) ** 2, y });
    layTrail(state, path, 640, 408, 100);
    state.aiPlan = { kind: 'draw', label: 'Draw', why: 'Draw behind the guard', target: { x: 440, y: 190 }, turn: -1 };
  },

  score(state) {
    state.match = match(8, 5, [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0], [3, 0]], 'red', { red: 0, teal: 0 }, 16);
    state.phase = 'endscore'; state.turnTeam = 'red';
    const counting = [
      put(state, 'red', 441, 177), put(state, 'red', 466, 199), put(state, 'red', 416, 203),
    ];
    put(state, 'teal', 482, 152); put(state, 'teal', 505, 252); put(state, 'teal', 392, 238);
    put(state, 'red', 392, 140); put(state, 'red', 440, 388); put(state, 'teal', 478, 396);
    put(state, 'teal', 440, 262); put(state, 'red', 470, 118);
    relax(state.stones);
    state.counting = counting.map((s) => s.id);
    state.endResult = { team: 'red', points: 3, counting: state.counting };
    state.banner = { text: 'Red scores 3', sub: 'Lantern Red · hammer goes to Teal', color: TEAMS.red.light, t: state.time - 3 };
    state.shotType = 'draw';
    // brush trails that persist through the end (same strength as the live ones)
    let h = null;
    for (let y = 640; y > 200; y -= 3) h = addBrushTrail(state.trails, h, sweeperPose({ x: 445 + Math.sin(y / 70) * 8, y }, y * 0.08, true), state.time - 3);
  },
};

export function stageShot(state, name) {
  const fn = stage[name];
  state.scene = 'play';
  state.time = 12.3;
  state.stones = []; state.trails = [];
  state.settings.ends = 8;
  (fn || stage.cover)(state);
}
