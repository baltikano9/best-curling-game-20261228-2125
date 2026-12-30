// Match / end / turn state machine and the main loop.
import { W, H, SHEET, PHYS, TEAMS, SHOT_TYPES, STONES_PER_TEAM, DIFFICULTY } from './config.js';
import { makeRng } from './rng.js';
import {
  makeStone, stepWorld, anyMoving, isMoving, speedOf, projectPath, solveHeading, launchStone,
  speedForDistance, weightToDistance, snapshot, guardViolated, hogViolated, scoreEnd,
} from './physics.js';
import { planShot, applyError, aiWantsSweep } from './ai.js';
import { createIceLayer, drawTrails, drawAimGuides, addBrushTrail } from './render-sheet.js';
import { drawStones, drawSweepers, drawThrower, drawStone, drawCountingRings, sweeperPose } from './render-stones.js';
import { drawPanel, drawOverlays } from './render-panel.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const other = (t) => (t === 'red' ? 'teal' : 'red');

export function createState(seed) {
  return {
    scene: 'title', phase: 'aim', time: 0, seed, frozen: false, muted: false,
    rng: makeRng(seed),
    settings: { ends: 4, difficulty: 1 },
    match: { ends: 4, endIdx: 0, scores: [], hammer: 'teal', left: { red: 8, teal: 8 }, thrown: 0, finished: false },
    stones: [], active: null, before: null, turnTeam: 'red', aiPlan: null, endResult: null,
    shotType: 'draw', turn: 1, broom: { x: SHEET.cx, y: SHEET.teeY + 10 },
    meter: { charging: false, value: 0, dir: 1, show: false },
    sweep: { eff: 0 }, sweepDraw: false, heads: null,
    trails: [], notes: [], banner: null, counting: [], timer: 0, slideTime: 0,
  };
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || (Date.now() & 0xffff);
  const state = createState(seed);
  const audio = createAudio();
  const ice = createIceLayer();

  const note = (text) => {
    state.notes = state.notes.filter((n) => state.time - n.t < 3.6);
    state.notes.push({ text, t: state.time });
  };

  // ---------- match flow ----------
  function startMatch() {
    state.match = { ends: state.settings.ends, endIdx: 0, scores: [], hammer: 'teal', left: { red: 8, teal: 8 }, thrown: 0, finished: false };
    state.scene = 'play';
    beginEnd();
  }

  function beginEnd() {
    const m = state.match;
    state.stones = []; state.trails = []; state.notes = []; state.banner = null; state.counting = [];
    state.active = null; state.endResult = null; state.heads = null;
    m.left = { red: STONES_PER_TEAM, teal: STONES_PER_TEAM }; m.thrown = 0;
    beginTurn();
  }

  function beginTurn() {
    const m = state.match;
    if (m.thrown >= STONES_PER_TEAM * 2) { finishEnd(); return; }
    const first = other(m.hammer);
    state.turnTeam = m.thrown % 2 === 0 ? first : m.hammer;
    state.meter.charging = false; state.meter.show = false; state.meter.value = 0;
    state.sweep.eff = 0; state.sweepDraw = false; state.active = null; state.heads = null;
    if (state.turnTeam === 'red') {
      state.phase = 'aim'; state.aiPlan = null;
    } else {
      state.phase = 'aiwait'; state.timer = 1.5;
      state.aiPlan = planShot({ stones: state.stones, team: 'teal', hammer: m.hammer, throwNumber: m.thrown + 1, left: m.left, rng: state.rng });
    }
  }

  function launch(team, theta, speed, turn) {
    const m = state.match;
    state.before = snapshot(state.stones);
    const s = makeStone(team, SHEET.cx, SHEET.hackY);
    s.turn = turn;
    launchStone(s, speed, theta);
    state.stones.push(s);
    state.active = s; state.phase = 'slide'; state.slideTime = 0;
    m.thrown++; m.left[team]--;
    state.sweep.eff = 0; state.heads = null; state.meter.charging = false; state.meter.show = false;
  }

  function humanHeading() {
    const st = SHOT_TYPES[state.shotType];
    return solveHeading(SHEET.cx, SHEET.hackY, state.turn, speedForDistance(weightToDistance(st.nominal)), state.broom);
  }

  function deliver(w) {
    if (state.phase !== 'aim') return;
    launch('red', humanHeading(), speedForDistance(weightToDistance(w)), state.turn);
  }

  function aiDeliver() {
    const plan = state.aiPlan;
    const { aimed, weight } = applyError(plan, state.settings.difficulty, state.rng);
    const theta = solveHeading(SHEET.cx, SHEET.hackY, plan.turn, speedForDistance(weightToDistance(plan.nominalW)), aimed);
    launch('teal', theta, speedForDistance(weightToDistance(weight)), plan.turn);
  }

  function settle() {
    const s = state.active;
    if (s && hogViolated(s)) { s.inPlay = false; note('Hog line! Stone stopped short and was removed'); }
    if (s && state.before && guardViolated(state.before, state.stones, s.team, state.match.thrown)) {
      state.stones = state.before.map((b) => ({ ...b }));
      note('Free guard zone: guard restored, delivered stone removed');
    }
    state.stones = state.stones.filter((x) => x.inPlay);
    state.active = null; state.heads = null;
    state.phase = 'settle'; state.timer = 0.7; state.sweepDraw = false; state.sweep.eff = 0;
  }

  function finishEnd() {
    const m = state.match;
    const res = scoreEnd(state.stones);
    state.endResult = res;
    state.counting = res.counting;
    m.scores.push({ red: res.team === 'red' ? res.points : 0, teal: res.team === 'teal' ? res.points : 0 });
    state.phase = 'endscore'; state.timer = 5;
    if (res.team) {
      state.banner = { text: `${TEAMS[res.team].short} scores ${res.points}`, sub: `${TEAMS[res.team].name} · hammer goes to ${TEAMS[other(res.team)].short}`, color: TEAMS[res.team].light, t: state.time };
      audio.chime();
    } else {
      state.banner = { text: 'Blank end', sub: `No score · ${TEAMS[m.hammer].short} keep the hammer`, color: '#fff2cf', t: state.time };
    }
  }

  function nextEnd() {
    const m = state.match;
    const rt = m.scores.reduce((a, s) => a + s.red, 0), tt = m.scores.reduce((a, s) => a + s.teal, 0);
    if (state.endResult && state.endResult.team) m.hammer = other(state.endResult.team);
    if (m.scores.length >= m.ends && rt !== tt) {
      m.finished = true; state.scene = 'matchover'; state.banner = null; state.counting = [];
      audio.chime();
      return;
    }
    m.endIdx++;
    beginEnd();
  }

  function togglePause() {
    if (state.scene === 'play') { state.scene = 'paused'; audio.update(0, false); }
    else if (state.scene === 'paused') state.scene = 'play';
  }

  const input = createInput(canvas, state, {
    start: startMatch,
    again: startMatch,
    deliver,
    togglePause,
    skipBanner: () => { if (state.phase === 'endscore') state.timer = 0; },
    audioWake: () => audio.resume(),
    toggleMute: () => { audio.setMuted(!audio.muted); state.muted = audio.muted; },
  });

  // ---------- simulation ----------
  let acc = 0;
  function update(dt) {
    state.time += dt;
    if (state.scene !== 'play') return;
    input.update(dt);
    const a = state.active;

    if (state.phase === 'aiwait') {
      state.timer -= dt;
      if (state.timer <= 0) aiDeliver();
    } else if (state.phase === 'slide' && a) {
      state.slideTime += dt;
      const human = a.team === 'red';
      const want = a.inPlay && isMoving(a) && (human ? input.isSweeping() : aiWantsSweep(a, state.aiPlan));
      state.sweep.eff = Math.max(0, Math.min(1, state.sweep.eff + (want ? 2.6 : -4) * dt));
      state.sweepDraw = want;
      if (want && a.inPlay) state.heads = addBrushTrail(state.trails, state.heads, sweeperPose(a, state.time, true), state.time);
      else state.heads = null;
      acc += dt;
      let loud = 0;
      while (acc >= PHYS.dt) {
        acc -= PHYS.dt;
        const events = stepWorld(state.stones, PHYS.dt, (s) => (s === a ? state.sweep.eff : 0));
        for (const e of events) if (e.type === 'hit') audio.click(e.power);
      }
      for (const s of state.stones) if (s.inPlay) loud = Math.max(loud, speedOf(s));
      audio.update(loud, state.sweep.eff > 0.2 && isMoving(a));
      if (!anyMoving(state.stones) || state.slideTime > 30) {
        for (const s of state.stones) { s.vx = 0; s.vy = 0; }
        audio.update(0, false);
        settle();
      }
    } else if (state.phase === 'settle') {
      state.timer -= dt;
      if (state.timer <= 0) beginTurn();
    } else if (state.phase === 'endscore') {
      state.timer -= dt;
      if (state.timer <= 0) nextEnd();
    }
    state.notes = state.notes.filter((n) => state.time - n.t < 3.6);
  }

  // ---------- drawing ----------
  let guideKey = '', guidePath = null;
  function humanGuide() {
    const st = SHOT_TYPES[state.shotType];
    const w = state.meter.charging ? state.meter.value : st.nominal;
    const key = [state.broom.x | 0, state.broom.y | 0, state.turn, state.shotType, Math.round(w * 200)].join();
    if (key !== guideKey) {
      guideKey = key;
      const theta = humanHeading();
      const speed = speedForDistance(weightToDistance(w));
      const s = makeStone('red', SHEET.cx, SHEET.hackY);
      s.turn = state.turn; s.vx = speed * Math.sin(theta); s.vy = -speed * Math.cos(theta);
      guidePath = projectPath(s, 0, 14, 8);
    }
    return guidePath;
  }
  let aiGuide = null, aiGuideFor = null;
  function aiGuidePath() {
    const p = state.aiPlan;
    if (aiGuideFor !== p) {
      aiGuideFor = p;
      const theta = solveHeading(SHEET.cx, SHEET.hackY, p.turn, speedForDistance(weightToDistance(p.nominalW)), p.target);
      const s = makeStone('teal', SHEET.cx, SHEET.hackY);
      const sp = speedForDistance(weightToDistance(p.nominalW));
      s.turn = p.turn; s.vx = sp * Math.sin(theta); s.vy = -sp * Math.cos(theta);
      aiGuide = projectPath(s, 0, 14, 8);
    }
    return aiGuide;
  }

  function render() {
    const t = state.time;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(ice, 0, 0);
    drawTrails(ctx, state.trails, t);
    const inGame = state.scene !== 'title';
    const waiting = inGame && (state.phase === 'aim' || state.phase === 'aiwait') && state.scene !== 'matchover';
    if (waiting && state.turnTeam === 'red') drawAimGuides(ctx, state, humanGuide(), t);
    else if (waiting && state.aiPlan) drawAimGuides(ctx, { broom: state.aiPlan.target }, aiGuidePath(), t);
    drawStones(ctx, state.stones);
    if (waiting) {
      drawThrower(ctx, SHEET.cx, SHEET.hackY, state.turnTeam, 1);
      drawStone(ctx, { id: 900 + (state.match.thrown | 0), team: state.turnTeam, x: SHEET.cx, y: SHEET.hackY, ang: 0.4, turn: state.turnTeam === 'red' ? state.turn : (state.aiPlan ? state.aiPlan.turn : 1) });
    }
    const a = state.active;
    if (inGame && a && a.inPlay && state.phase === 'slide') {
      const travelled = SHEET.hackY - a.y;
      drawThrower(ctx, a.x, a.y, a.team, 1 - travelled / 150);
      drawSweepers(ctx, a, t, state.sweepDraw);
    }
    if (state.counting.length) drawCountingRings(ctx, state.stones, state.counting, t);
    drawPanel(ctx, state, t);
    drawOverlays(ctx, state, t);
  }

  // ---------- go ----------
  if (shot) {
    stageShot(state, shot);
    state.frozen = true;
  }
  let last = performance.now(), frames = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.frozen) update(dt);
    render();
    if (state.frozen && ++frames === 3) window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__granite = { state };
  void DIFFICULTY;
}
