// Aurora House Curling — match flow: eight ends, alternating stones, hammer to
// the team that did not score, sweeping that bends and extends a running stone.
import { DIFFICULTIES, ENDS_IN_MATCH, HOUSE, SHOT_PRESETS, SHEET, STONES_PER_END, otherTeam } from './config.js';
import { anyStoneMoving, applyHogLineRule, cloneStones, launchStone, makeStone, stepStonePhysics, stoneSpeed } from './physics.js';
import { countingStones, matchTotals, scoreEnd, shotStone } from './scoring.js';
import { aiWantsSweep, chooseAiShot } from './ai.js';
import { ArenaAudio } from './audio.js';
import { ICE_CONDITIONS, careerRung, puzzleAt } from './modes.js';
import { emptyStats, recordEndOutcome, recordShotOutcome } from './stats.js';
import { BUTTONS, drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new ArenaAudio();
const params = new URLSearchParams(location.search);

const state = {
  stones: [], trail: [], scores: [], end: 4, hammer: 'crimson', turn: 'crimson',
  thrown: { crimson: 3, azure: 4 }, phase: 'aiming', aim: -0.035, weight: 44, curl: 1,
  preset: 'draw', message: '', sweeping: 0, sweepHeld: false, activeStoneId: null,
  camera: { zoom: 1, targetZoom: 1, focusX: HOUSE.x, focusY: HOUSE.y },
  difficultyKey: 'national', difficulty: DIFFICULTIES.national, soundOn: true,
  aiTimer: 0, aiPlan: null, snapshot: null, thrownStoneId: null, lastEnd: null,
  frozen: false, shake: 0, mouse: { x: HOUSE.x, y: HOUSE.y, down: false },
  mode: 'career', careerIndex: 2, careerWins: 2, opponentName: 'Tomas Rye', rinkName: 'Granite Hall',
  ice: ICE_CONDITIONS.keen, puzzleIndex: 2, puzzleSolved: null, stats: emptyStats(),
  replay: { frames: [], playing: false, index: 0, timer: 0 }, lastShotKind: 'draw', tutorialStep: 0,
};

function setMessage(message) { state.message = message; statusEl.textContent = message; }
function addStone(team, x, y, angle = 0) {
  const stone = makeStone(team, x, y);
  stone.angle = angle;
  state.stones.push(stone);
  return stone;
}
function sweptLineTrail(fromX, fromY, controlX, controlY, toX, toY) {
  const points = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42, u = 1 - t;
    points.push({ x: u * u * fromX + 2 * u * t * controlX + t * t * toX, y: u * u * fromY + 2 * u * t * controlY + t * t * toY });
  }
  return points;
}

// The championship position the game opens on: tied 3–3 in the fourth end,
// Azure counting one, hammer with you, and the swept line still shining.
function loadChampionshipPosition() {
  state.stones = []; state.scores = [{ crimson: 3, azure: 0 }, { crimson: 0, azure: 2 }, { crimson: 0, azure: 1 }];
  state.end = 4; state.hammer = 'crimson'; state.turn = 'crimson';
  state.thrown = { crimson: 3, azure: 4 }; state.phase = 'aiming';
  addStone('azure', 798, 364, 0.7);            // shot rock, just off the pin
  addStone('crimson', 840, 406, -0.4);        // second shot
  addStone('azure', 766, 424, 1.9);
  addStone('crimson', 874, 338, 2.6);
  addStone('crimson', 642, 336, 0.2);         // centre guard
  addStone('azure', 614, 430, -1.1);          // corner guard
  addStone('azure', 720, 306, 1.2);           // top of the house
  state.trail = sweptLineTrail(196, 452, 520, 300, 792, 368);
  state.aim = -0.045; state.weight = 36; state.curl = 1; state.preset = 'freeze';
  state.mode = 'career'; state.careerIndex = 2; state.careerWins = 2;
  state.opponentName = 'Tomas Rye'; state.rinkName = 'Granite Hall'; state.ice = ICE_CONDITIONS.keen;
  state.stats = { ...emptyStats(), thrown: 23, draws: 9, drawsCounting: 7, takeouts: 6, takeoutsMade: 5, guards: 5, guardsStanding: 4, hammerEnds: 2, hammerScores: 2, steals: 1, puzzlesSolved: 3, puzzlesTried: 4 };
  setMessage('Career Rung 3 · Granite Hall, keen ice · End 4 tied 3–3 · 🔨 Hammer yours — freeze onto shot rock!');
}

function loadShotScene(scene) {
  loadChampionshipPosition();
  state.frozen = true;
  if (scene === 'sweep') {
    const stone = addStone('crimson', 512, 350, 1.4);
    stone.vx = 238; stone.vy = 26; stone.moving = true; stone.curl = 1;
    state.activeStoneId = stone.id; state.phase = 'rolling'; state.sweeping = 0.94;
    state.thrown.crimson = 4;
    state.trail = sweptLineTrail(150, 430, 330, 318, 540, 356);
    setMessage('SWEEP! Hard sweeping melts the pebble — the stone runs farther and holds its line.');
  } else if (scene === 'house') {
    addStone('crimson', 820, 374, 0.3); addStone('crimson', 796, 398, 2.1);
    state.thrown = { crimson: 6, azure: 7 }; state.turn = 'crimson';
    state.camera.zoom = 1.62; state.camera.targetZoom = 1.62;
    setMessage('House cam · Crimson counting 2 · one stone each left, hammer still to come.');
  } else if (scene === 'career') {
    state.phase = 'career-map';
    setMessage('Career Ladder: five skips, five rinks, three kinds of ice — beat Tomas Rye to reach the Continental Final.');
  } else if (scene === 'puzzle') {
    loadPuzzle(2);
    state.camera.zoom = 1.45; state.camera.targetZoom = 1.45;
  } else if (scene === 'replay') {
    state.phase = 'replay';
    state.replay = { frames: [], playing: false, index: 0, timer: 0, ghostTrail: sweptLineTrail(150, 430, 430, 300, 806, 386) };
    const ghost = addStone('crimson', 806, 386, 1.1);
    state.replay.ghostId = ghost.id;
    setMessage('Replay: the draw that stole End 3 — swept hard, curled late, stopped on the pin.');
  } else if (scene === 'end') {
    state.scores.push({ crimson: 2, azure: 0 });
    state.lastEnd = { end: 4, scoringTeam: 'crimson', points: 2 };
    state.end = 5; state.hammer = 'azure'; state.phase = 'end-summary';
    state.thrown = { crimson: 8, azure: 8 };
    addStone('crimson', 818, 378, 0.5);
    setMessage('End 4 to Crimson, 2 points — hammer passes to Azure for End 5.');
  }
}

function startEnd() {
  state.stones = []; state.trail = []; state.thrown = { crimson: 0, azure: 0 };
  state.turn = otherTeam(state.hammer); state.phase = 'aiming'; state.activeStoneId = null;
  state.preset = 'draw'; state.weight = SHOT_PRESETS.draw.weight; state.curl = 1; aimAtTarget(HOUSE.x, HOUSE.y);
  if (state.turn === 'azure') beginAiTurn();
  else setMessage(`End ${state.end} · 🔨 Hammer: ${state.hammer === 'crimson' ? 'Crimson' : 'Azure'} · your lead stone — set the end up.`);
}
function newMatch() {
  state.mode = 'match'; state.opponentName = 'Nils Aalto'; state.rinkName = 'Frosthaven Arena'; state.ice = ICE_CONDITIONS.standard;
  state.scores = []; state.end = 1; state.hammer = 'azure'; state.lastEnd = null; state.frozen = false;
  state.camera.targetZoom = 1;
  startEnd();
  setMessage('New match · 8 ends · Azure holds the hammer first, so you throw the lead stone.');
}
function startCareerMatch() {
  const rung = careerRung(state.careerIndex);
  state.mode = 'career'; state.opponentName = rung.skip; state.rinkName = rung.rink;
  state.ice = ICE_CONDITIONS[rung.ice]; state.difficultyKey = rung.difficulty; state.difficulty = DIFFICULTIES[rung.difficulty];
  state.scores = []; state.end = 1; state.hammer = 'azure'; state.lastEnd = null; state.frozen = false;
  state.camera.targetZoom = 1;
  startEnd();
  setMessage(`Career Rung ${rung.rung}: ${rung.title} vs ${rung.skip} at ${rung.rink} · ${state.ice.label}. ${rung.blurb}`);
}
function loadPuzzle(index) {
  const puzzle = puzzleAt(index);
  state.mode = 'puzzle'; state.puzzleIndex = index; state.puzzleSolved = null;
  state.ice = ICE_CONDITIONS[puzzle.ice]; state.opponentName = 'Puzzle'; state.rinkName = 'Last-Stone Puzzles';
  state.stones = []; state.scores = []; state.end = 8; state.hammer = 'crimson'; state.turn = 'crimson';
  state.thrown = { crimson: 7, azure: 8 }; state.phase = 'aiming'; state.frozen = false;
  for (const [team, x, y] of puzzle.stones) addStone(team, x, y, x / 97);
  state.trail = sweptLineTrail(210, 446, 500, 312, 786, 372);
  state.preset = 'draw'; state.weight = state.ice.id === 'keen' ? 36 : state.ice.id === 'heavy' ? 46 : 40; state.curl = 1;
  aimAtTarget(HOUSE.x, HOUSE.y);
  setMessage(`Puzzle ${index + 1}: ${puzzle.name} — score ${puzzle.target} with your last stone. ${puzzle.blurb}`);
}
function cycleIce() {
  const keys = Object.keys(ICE_CONDITIONS);
  const next = keys[(keys.indexOf(state.ice.id) + 1) % keys.length];
  state.ice = ICE_CONDITIONS[next];
  setMessage(`${state.ice.label}: ${state.ice.note}`);
}
function startReplay() {
  if (!state.replay.frames.length) { setMessage('No replay yet — throw a stone first, then press R to watch it again.'); return; }
  state.phase = 'replay'; state.replay.playing = true; state.replay.index = 0; state.replay.timer = 0;
  setMessage('Replay: last stone, frame by frame. SPACE returns to the match.');
}
function aimAtTarget(x, y) {
  state.aim = Math.max(-0.15, Math.min(0.15, Math.atan2(y - SHEET.centerY, x - 118) - state.curl * 0.020));
}
function applyPreset(preset, quiet = false) {
  state.preset = preset;
  state.weight = SHOT_PRESETS[preset].weight;
  const shot = shotStone(state.stones);
  if (preset === 'draw') aimAtTarget(HOUSE.x, HOUSE.y);
  if (preset === 'guard') aimAtTarget(638, SHEET.centerY + state.curl * 30);
  if (preset === 'takeout' && shot) aimAtTarget(shot.x, shot.y);
  if (preset === 'freeze' && shot) aimAtTarget(shot.x - 34, shot.y);
  if (!quiet) setMessage(`${SHOT_PRESETS[preset].label}: ${SHOT_PRESETS[preset].blurb}`);
}

function throwStone(aim, weight, curl, kind) {
  state.snapshot = cloneStones(state.stones);
  const stone = makeStone(state.turn, 118, SHEET.centerY, state.thrown.crimson + state.thrown.azure);
  state.stones.push(stone);
  launchStone(stone, aim, weight, curl);
  state.thrown[state.turn] += 1;
  state.activeStoneId = stone.id; state.thrownStoneId = stone.id;
  state.phase = 'rolling'; state.trail = []; state.sweeping = 0;
  state.lastShotKind = state.turn === 'crimson' ? state.preset : (state.aiPlan?.kind || 'draw');
  state.replay = { frames: [], playing: false, index: 0, timer: 0, ghostTrail: [] };
  audio.ensure(); audio.clack(0.18);
  setMessage(state.turn === 'crimson'
    ? `${kind} away — hold SPACE or the mouse to sweep it home!`
    : `Azure plays the ${kind} — watch the line…`);
}
function beginAiTurn() {
  state.phase = 'ai-thinking'; state.aiTimer = 1.15;
  setMessage(`Azure skip ${state.opponentName} studies the house…`);
}
function settleStone() {
  const thrown = state.stones.find((s) => s.id === state.thrownStoneId);
  const hogged = applyHogLineRule(thrown);
  // Free-guard zone: among the first four stones, an opponent guard may not be removed.
  let restored = false;
  if (thrown && thrown.thrownIndex < 4 && state.snapshot) {
    const removedGuard = state.snapshot.some((before) => {
      const now = state.stones.find((s) => s.id === before.id);
      return before.team !== thrown.team && before.x > 560 && before.x < HOUSE.x
        && Math.hypot(before.x - HOUSE.x, before.y - HOUSE.y) > HOUSE.outer + 15 && now?.removed;
    });
    if (removedGuard) {
      state.stones = state.snapshot;
      const replacement = makeStone(thrown.team, 0, 0); replacement.removed = true;
      state.stones.push(replacement);
      restored = true;
    }
  }
  state.activeStoneId = null; state.sweeping = 0; audio.setStoneMotion(0, 0);
  const counting = countingStones(state.stones);
  if (thrown?.team === 'crimson') {
    recordShotOutcome(state.stats, state.lastShotKind, {
      counting: counting.team === 'crimson' && counting.stones.some((s) => s.id === thrown.id),
      removedOpponent: (state.snapshot || []).some((before) => before.team === 'azure' && state.stones.find((s) => s.id === before.id)?.removed),
      guardStanding: !thrown.removed && thrown.x > 560 && thrown.x < HOUSE.x - HOUSE.outer,
    });
  }
  if (state.mode === 'puzzle') {
    const puzzle = puzzleAt(state.puzzleIndex);
    const scored = counting.team === 'crimson' ? counting.count : 0;
    state.puzzleSolved = scored >= puzzle.target;
    state.stats.puzzlesTried += 1;
    if (state.puzzleSolved) { state.stats.puzzlesSolved += 1; audio.cheer(true); }
    state.phase = 'puzzle-result';
    setMessage(state.puzzleSolved
      ? `Puzzle solved! You scored ${scored} — target was ${puzzle.target}. SPACE for the next puzzle.`
      : `Not quite: you scored ${scored}, target ${puzzle.target}. SPACE for the next puzzle, P to retry this one.`);
    return;
  }
  if (state.thrown.crimson + state.thrown.azure >= STONES_PER_END * 2) { finishEnd(); return; }
  state.turn = otherTeam(state.turn); state.phase = 'aiming';
  if (restored) setMessage('Free-guard zone! The guard is restored and the thrown stone is removed.');
  else if (hogged) setMessage('Hogged! The stone stopped short of the far hog line and is removed.');
  else if (counting.team) setMessage(`${counting.team === 'crimson' ? 'Crimson' : 'Azure'} counting ${counting.count} · ${state.turn === 'crimson' ? 'your stone' : 'Azure to throw'}.`);
  else setMessage(`House empty · ${state.turn === 'crimson' ? 'your stone — take shot rock' : 'Azure to throw'}.`);
  if (state.turn === 'azure') beginAiTurn();
  else applyPreset(state.preset, true);
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  state.scores[state.end - 1] = {
    crimson: result.scoringTeam === 'crimson' ? result.points : 0,
    azure: result.scoringTeam === 'azure' ? result.points : 0,
  };
  state.lastEnd = { end: state.end, scoringTeam: result.scoringTeam, points: result.points };
  recordEndOutcome(state.stats, { hammer: state.hammer, scoringTeam: result.scoringTeam });
  if (result.scoringTeam) state.hammer = otherTeam(result.scoringTeam);
  state.end += 1; state.phase = 'end-summary';
  audio.cheer(result.points >= 3);
  setMessage(result.scoringTeam
    ? `End ${state.lastEnd.end}: ${result.scoringTeam === 'crimson' ? 'Crimson' : 'Azure'} scores ${result.points}.`
    : `End ${state.lastEnd.end} blanked — hammer stays with ${state.hammer === 'crimson' ? 'Crimson' : 'Azure'}.`);
}
function advanceSummary() {
  if (state.phase === 'career-map') { startCareerMatch(); return; }
  if (state.phase === 'puzzle-result') { loadPuzzle(state.puzzleIndex + 1); return; }
  if (state.phase === 'replay' || state.phase === 'help') { state.phase = 'aiming'; state.replay.playing = false; return; }
  if (state.phase === 'match-summary') {
    if (state.mode === 'career') {
      const totals = matchTotals(state.scores);
      if (totals.crimson > totals.azure) {
        state.careerWins += 1;
        if (state.careerIndex < 4) { state.careerIndex += 1; state.phase = 'career-map'; setMessage(`Rung cleared! Next: ${careerRung(state.careerIndex).title} vs ${careerRung(state.careerIndex).skip}. SPACE to play.`); return; }
        setMessage('World Champion! The aurora crowns Mara Venn. SPACE to defend the title.');
        state.careerIndex = 4;
      } else setMessage(`Beaten by ${state.opponentName}. SPACE for the rematch at ${state.rinkName}.`);
      startCareerMatch(); return;
    }
    newMatch(); return;
  }
  if (state.phase !== 'end-summary') return;
  const totals = matchTotals(state.scores);
  if (state.end > ENDS_IN_MATCH && totals.crimson !== totals.azure) {
    state.phase = 'match-summary'; audio.cheer(true);
    setMessage(totals.crimson > totals.azure ? 'Crimson wins the Frosthaven Championship!' : 'Azure wins the Frosthaven Championship.');
  } else {
    if (state.end > ENDS_IN_MATCH) setMessage('Tied after eight — one extra end decides the championship!');
    startEnd();
  }
}

function update(dt) {
  state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * Math.min(1, dt * 5);
  if (state.frozen) return;
  if (state.phase === 'ai-thinking') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      state.aiPlan = chooseAiShot(state);
      state.aim = state.aiPlan.aim; state.weight = state.aiPlan.weight; state.curl = state.aiPlan.curl;
      throwStone(state.aiPlan.aim, state.aiPlan.weight, state.aiPlan.curl, state.aiPlan.note);
    }
    return;
  }
  if (state.phase === 'replay' && state.replay.playing) {
    state.replay.timer += dt;
    if (state.replay.timer > 0.09) {
      state.replay.timer = 0; state.replay.index += 1;
      if (state.replay.index >= state.replay.frames.length) { state.replay.playing = false; state.phase = 'aiming'; setMessage('Replay finished — your stone.'); }
    }
    return;
  }
  if (state.phase !== 'rolling') return;
  const active = state.stones.find((s) => s.id === state.activeStoneId);
  let targetSweep = 0;
  if (active && active.team === 'crimson' && (state.sweepHeld || state.mouse.down)) targetSweep = 1;
  if (active && active.team === 'azure' && state.aiPlan) targetSweep = aiWantsSweep(active, state.aiPlan);
  state.sweeping += (targetSweep - state.sweeping) * Math.min(1, dt * 7);
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    stepStonePhysics(state.stones, dt / steps, state.sweeping, state.activeStoneId, (strength) => {
      audio.clack(strength); state.shake = Math.max(state.shake, strength * 3);
      if (strength > 0.55) setMessage('💥 Granite on granite — that one is rolling out!');
    }, state.ice);
  }
  state.replay.frames.push(state.stones.filter((s) => !s.removed).map((s) => ({ id: s.id, team: s.team, x: s.x, y: s.y, angle: s.angle })));
  if (active && !active.removed && state.sweeping > 0.25) {
    const speed = Math.max(1, stoneSpeed(active));
    const bx = active.x + (active.vx / speed) * 42, by = active.y + (active.vy / speed) * 42;
    const last = state.trail[state.trail.length - 1];
    if (!last || Math.hypot(bx - last.x, by - last.y) > 13) state.trail.push({ x: bx, y: by });
  }
  audio.setStoneMotion(active && !active.removed ? stoneSpeed(active) : 0, state.sweeping);
  if (!anyStoneMoving(state.stones)) settleStone();
}

function handleButton(id) {
  audio.ensure();
  if (id.startsWith('preset-')) applyPreset(id.slice(7));
  else if (id === 'curl-left' || id === 'curl-right') { state.curl = id === 'curl-left' ? -1 : 1; applyPreset(state.preset); }
  else if (id === 'throw' && state.phase === 'aiming' && state.turn === 'crimson') throwStone(state.aim, state.weight, state.curl, SHOT_PRESETS[state.preset].label.toLowerCase());
  else if (id === 'camera') state.camera.targetZoom = state.camera.targetZoom > 1.05 ? 1 : 1.62;
  else if (id === 'sound') { state.soundOn = audio.toggle(); setMessage(state.soundOn ? 'Arena sound on.' : 'Arena sound off.'); }
  else if (id === 'difficulty') {
    const keys = Object.keys(DIFFICULTIES);
    state.difficultyKey = keys[(keys.indexOf(state.difficultyKey) + 1) % keys.length];
    state.difficulty = DIFFICULTIES[state.difficultyKey];
    setMessage(`Azure skip level: ${state.difficulty.label}.`);
  } else if (id === 'new-match') newMatch();
  else if (id === 'mode-match') newMatch();
  else if (id === 'mode-career') { state.phase = 'career-map'; setMessage('Career Ladder: five skips, five rinks, three kinds of ice. SPACE to play the next rung.'); }
  else if (id === 'mode-puzzle') loadPuzzle(state.puzzleIndex);
  else if (id === 'ice') cycleIce();
  else if (id === 'replay') startReplay();
  else if (id === 'help') { state.phase = 'help'; state.tutorialStep = 0; }
}
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * 1280 / rect.width, y: (event.clientY - rect.top) * 720 / rect.height };
}
canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event); state.mouse.x = p.x; state.mouse.y = p.y;
  if (state.mouse.down && p.x >= 988 && p.x <= 1228 && p.y >= 396 && p.y <= 428) {
    state.weight = Math.max(8, Math.min(98, (p.x - 988) / 2.4));
  } else if (state.phase === 'aiming' && state.turn === 'crimson' && p.x > SHEET.x && p.x < SHEET.x + SHEET.width && p.y > SHEET.y && p.y < SHEET.y + SHEET.height) {
    state.aim = Math.max(-0.15, Math.min(0.15, Math.atan2(p.y - SHEET.centerY, Math.max(60, p.x - 118))));
  }
});
canvas.addEventListener('pointerdown', (event) => {
  audio.ensure();
  const p = canvasPoint(event); state.mouse.down = true;
  const button = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (button) { handleButton(button.id); return; }
  if (p.x >= 988 && p.x <= 1228 && p.y >= 396 && p.y <= 428) state.weight = Math.max(8, Math.min(98, (p.x - 988) / 2.4));
  else if (['end-summary', 'match-summary', 'career-map', 'puzzle-result', 'replay', 'help'].includes(state.phase)) advanceSummary();
});
window.addEventListener('pointerup', () => { state.mouse.down = false; });
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault(); audio.ensure();
    if (state.phase === 'aiming' && state.turn === 'crimson') throwStone(state.aim, state.weight, state.curl, SHOT_PRESETS[state.preset].label.toLowerCase());
    else if (state.phase === 'rolling') state.sweepHeld = true;
    else advanceSummary();
  }
  if (key === 'arrowup' || key === 'w') state.weight = Math.min(98, state.weight + 1.5);
  if (key === 'arrowdown' || key === 's') state.weight = Math.max(8, state.weight - 1.5);
  if (key === 'arrowleft' || key === 'a') state.aim = Math.max(-0.15, state.aim - 0.004);
  if (key === 'arrowright' || key === 'd') state.aim = Math.min(0.15, state.aim + 0.004);
  if (key === 'q') { state.curl = -1; applyPreset(state.preset); }
  if (key === 'e') { state.curl = 1; applyPreset(state.preset); }
  if (key === 'c') handleButton('camera');
  if (key === 'm') handleButton('sound');
  if (key === 'n') newMatch();
  if (key === 'l') handleButton('mode-career');
  if (key === 'p') loadPuzzle(state.puzzleIndex);
  if (key === 'i') cycleIce();
  if (key === 'r') startReplay();
  if (key === 'h') handleButton('help');
  const presets = ['draw', 'guard', 'takeout', 'freeze'];
  if (['1', '2', '3', '4'].includes(key)) applyPreset(presets[Number(key) - 1]);
});
window.addEventListener('keyup', (event) => { if (event.key === ' ') state.sweepHeld = false; });

const shot = params.get('shot');
if (shot) loadShotScene(shot); else loadChampionshipPosition();
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  ctx.save();
  if (state.shake > 0.1) { ctx.translate((Math.random() - .5) * state.shake, (Math.random() - .5) * state.shake); state.shake *= 0.82; }
  drawGame(ctx, state, now / 1000);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
