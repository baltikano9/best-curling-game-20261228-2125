// Harbour Teal's brain: reads the board, picks a recognisable shot plan, then adds gaussian error.
import { SHEET, STONE_R, SHOT_TYPES, DIFFICULTY } from './config.js';
import { shotStone, inHouse, inGuardZone, distanceToWeight, projectPath, isMoving } from './physics.js';

const otherTeam = (t) => (t === 'teal' ? 'red' : 'teal');

// ctx: { stones, team, hammer, throwNumber, left:{red,teal}, rng }
export function planShot(ctx) {
  const { stones, team, rng } = ctx;
  const opp = otherTeam(team);
  const live = stones.filter((s) => s.inPlay);
  const mine = live.filter((s) => s.team === team);
  const theirs = live.filter((s) => s.team === opp);
  const myLeft = ctx.left[team];
  const hasHammer = ctx.hammer === team;
  const cx = SHEET.cx, tee = SHEET.teeY;
  const shot = shotStone(live);
  const guardsAll = live.filter(inGuardZone);
  const myGuards = mine.filter(inGuardZone);
  const myHouse = mine.filter(inHouse).length;
  const theirHouse = theirs.filter(inHouse).length;
  const sideFor = (x) => (x < cx ? 1 : x > cx ? -1 : rng.next() < 0.5 ? 1 : -1);
  const covering = (t) => guardsAll.find((g) => g.y > t.y && Math.abs(g.x - t.x) < STONE_R * 2.4);

  let kind, target, why;
  if (shot && shot.team === opp) {
    const blocker = covering(shot);
    if (blocker && myLeft > 1) {
      const dir = shot.x >= blocker.x ? 1 : -1;
      kind = 'freeze';
      target = { x: shot.x + dir * STONE_R * 1.4, y: shot.y + STONE_R * 1.7 };
      why = 'Draw around the guard';
    } else {
      kind = 'takeout';
      target = { x: shot.x, y: shot.y };
      why = 'Remove their shot stone';
    }
  } else if (shot && shot.team === team) {
    if (myGuards.length === 0 && myLeft >= 3 && myHouse >= theirHouse) {
      kind = 'guard';
      target = { x: shot.x + sideFor(shot.x) * 8, y: SHEET.hogY - 52 };
      why = 'Ahead: guard our shot stone';
    } else if (theirHouse > 0 && myLeft > 1) {
      const t = theirs.filter(inHouse)[0];
      kind = 'takeout';
      target = { x: t.x, y: t.y };
      why = 'Peel their stone';
    } else {
      kind = 'draw';
      target = { x: cx + sideFor(shot.x) * 34, y: tee + 26 };
      why = 'Add a counter';
    }
  } else if (guardsAll.length > 0) {
    const g = guardsAll.reduce((a, b) => (Math.abs(a.x - cx) < Math.abs(b.x - cx) ? a : b));
    kind = 'draw';
    const dir = g.x >= cx ? -1 : 1;
    target = { x: cx + (Math.abs(g.x - cx) < 40 ? dir * 36 : 0), y: tee + 10 };
    why = 'Draw behind the guard';
  } else if (!hasHammer && myGuards.length === 0 && myLeft >= 6 && rng.next() < 0.55) {
    kind = 'guard';
    target = { x: cx + sideFor(cx + rng.range(-1, 1)) * 26, y: SHEET.hogY - 50 };
    why = 'Build a corner guard';
  } else {
    kind = 'draw';
    target = { x: cx, y: tee };
    why = 'Draw to the button';
  }

  const turn = sideFor(target.x);
  const hack = SHEET.hackY;
  let dist = hack - target.y;
  if (kind === 'takeout') dist += 280;
  const nominalW = kind === 'takeout' ? Math.max(0.64, distanceToWeight(dist)) : distanceToWeight(dist);
  return { kind, label: SHOT_TYPES[kind].label, target, turn, nominalW, why };
}

// Turn the plan into what actually gets thrown, with difficulty error.
export function applyError(plan, difficultyIndex, rng) {
  const d = DIFFICULTY[difficultyIndex] || DIFFICULTY[1];
  const aimed = { x: plan.target.x + rng.gauss(d.aim), y: plan.target.y };
  const weight = Math.max(0, Math.min(1, plan.nominalW + rng.gauss(d.weight)));
  return { aimed, weight };
}

// Should the AI's sweepers work this moving stone right now?
export function aiWantsSweep(stone, plan) {
  if (!plan || !isMoving(stone) || stone.y > SHEET.nearHogY) return false;
  const rest = projectPath(stone, 0, 14, 40).rest;
  if (plan.kind === 'takeout') return false;
  if (rest.y > SHEET.hogY - 6) return true;
  return rest.y > plan.target.y + 8;
}
