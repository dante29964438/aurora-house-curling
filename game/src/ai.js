// The Azure skip: imagines draws, guards, freezes and takeouts with the real
// physics, scores each imagined house, and plays the best plan with human error.
import { HOUSE, LINES, SHEET, isGuardStone } from './config.js';
import { simulateShot } from './physics.js';
import { countingStones, shotStone } from './scoring.js';

function aimAt(x, y, curl) {
  // Aim wide of the target so the curl brings the stone back onto it.
  const base = Math.atan2(y - SHEET.centerY, x - 118);
  return base - curl * 0.020;
}
function evaluateHouse(stones, team) {
  const counting = countingStones(stones);
  let value = 0;
  if (counting.team === team) value += 3 + counting.count * 2.2;
  else if (counting.team) value -= 3 + counting.count * 2.2;
  for (const s of stones) {
    if (s.removed) continue;
    const d = Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
    if (d < HOUSE.outer + 15) value += (s.team === team ? 1 : -1) * (1.6 - d / 140);
    if (isGuardStone(s)) value += s.team === team ? 0.55 : -0.4;
  }
  return value;
}

export function chooseAiShot(state, random = Math.random) {
  const team = 'azure';
  const stones = state.stones;
  const shot = shotStone(stones);
  const candidates = [];
  const add = (kind, x, y, weight, curl, note) => candidates.push({ kind, aim: aimAt(x, y, curl), weight, curl, note });
  // Draws to the button and to either side of it, both handles.
  for (const curl of [1, -1]) {
    add('draw', HOUSE.x, HOUSE.y, 40, curl, 'draw to the button');
    add('draw', HOUSE.x - 34, HOUSE.y + curl * 46, 39, curl, 'draw to the four-foot');
    add('draw', HOUSE.x + 26, HOUSE.y - curl * 58, 42, curl, 'draw behind cover');
    add('guard', 636, SHEET.centerY + curl * 34, 30, curl, 'centre guard');
    add('guard', 612, SHEET.centerY - curl * 78, 28, curl, 'corner guard');
  }
  if (shot && shot.team !== team) {
    for (const curl of [1, -1]) {
      add('takeout', shot.x, shot.y, 80, curl, 'hit and roll');
      add('takeout', shot.x, shot.y, 68, curl, 'soft takeout, stay for shot');
      add('freeze', shot.x - 34, shot.y, 41, curl, 'freeze onto shot rock');
    }
  }
  const guards = stones.filter((s) => !s.removed && s.team !== team && isGuardStone(s));
  for (const guard of guards.slice(0, 2)) {
    add('takeout', guard.x, guard.y, 74, 1, 'peel the guard');
    add('takeout', guard.x, guard.y, 74, -1, 'peel the guard');
  }
  let best = null;
  for (const candidate of candidates) {
    const imagined = simulateShot(stones, team, candidate.aim, candidate.weight, candidate.curl, 0.65, state.ice);
    // The hammer rewards patience: with last stone, a blank can be worth keeping.
    let value = evaluateHouse(imagined, team);
    if (state.hammer === team && state.thrown.azure === 7 && countingStones(imagined).team !== team) value += 0.8;
    if (candidate.kind === 'guard' && shot?.team === team) value += 0.7;
    if (!best || value > best.value) best = { ...candidate, value };
  }
  const difficulty = state.difficulty;
  const gauss = () => (random() + random() + random() - 1.5) / 1.5;
  return {
    aim: best.aim + gauss() * difficulty.aimError,
    weight: Math.max(12, Math.min(96, best.weight + gauss() * difficulty.weightError)),
    curl: best.curl,
    kind: best.kind,
    note: best.note,
    sweep: best.kind === 'draw' || best.kind === 'freeze' ? 0.85 : 0.35,
  };
}
export function aiWantsSweep(stone, plan) {
  return stone.x > LINES.nearHog && Math.hypot(stone.vx, stone.vy) < 330 ? plan.sweep : 0;
}
