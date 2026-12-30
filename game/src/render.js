// Rendering: the Frosthaven sheet from above — aurora arena, pebbled ice,
// house rings, granite stones, sweepers, brush trail, scoreboard and shot panel.
import { ENDS_IN_MATCH, HACK, HOUSE, LINES, SHEET, SHOT_PRESETS, STONE_RADIUS, TEAMS } from './config.js';
import { countingStones, matchTotals } from './scoring.js';
import { CAREER_LADDER, TUTORIAL_STEPS, puzzleAt } from './modes.js';
import { statLines } from './stats.js';
import { predictShotPath, stoneSpeed } from './physics.js';

export const PANEL = { x: 972, y: 112, width: 274, height: 540 };
export const BUTTONS = [
  { id: 'mode-match', x: 988, y: 250, w: 74, h: 30, label: 'MATCH' },
  { id: 'mode-career', x: 1070, y: 250, w: 74, h: 30, label: 'CAREER' },
  { id: 'mode-puzzle', x: 1152, y: 250, w: 76, h: 30, label: 'PUZZLE' },
  { id: 'preset-draw', x: 988, y: 296, w: 116, h: 36, label: 'DRAW' },
  { id: 'preset-guard', x: 1112, y: 296, w: 116, h: 36, label: 'GUARD' },
  { id: 'preset-takeout', x: 988, y: 338, w: 116, h: 36, label: 'TAKEOUT' },
  { id: 'preset-freeze', x: 1112, y: 338, w: 116, h: 36, label: 'FREEZE' },
  { id: 'curl-left', x: 988, y: 434, w: 116, h: 32, label: '↩ CURL LEFT' },
  { id: 'curl-right', x: 1112, y: 434, w: 116, h: 32, label: 'CURL RIGHT ↪' },
  { id: 'throw', x: 988, y: 478, w: 240, h: 50, label: 'THROW STONE  [SPACE]' },
  { id: 'camera', x: 988, y: 538, w: 74, h: 30, label: 'CAMERA' },
  { id: 'sound', x: 1070, y: 538, w: 74, h: 30, label: 'SOUND' },
  { id: 'difficulty', x: 1152, y: 538, w: 76, h: 30, label: 'LEVEL' },
  { id: 'ice', x: 988, y: 574, w: 74, h: 30, label: '🧊 ICE' },
  { id: 'replay', x: 1070, y: 574, w: 74, h: 30, label: '⏪ REPLAY' },
  { id: 'help', x: 1152, y: 574, w: 76, h: 30, label: '❓ HELP' },
  { id: 'new-match', x: 988, y: 610, w: 240, h: 30, label: '↺  NEW MATCH' },
];
const FONT = "Georgia, 'Times New Roman', serif";
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, value, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

let currentIceTint = null;
export function drawGame(ctx, state, time) {
  currentIceTint = state.ice?.tint;
  drawArenaBackground(ctx, time);
  drawScoreboard(ctx, state);
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 18); ctx.clip();
  const cam = state.camera;
  ctx.translate(cam.focusX, cam.focusY); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.focusX, -cam.focusY);
  drawSheetFromAbove(ctx, time);
  drawBrushTrail(ctx, state);
  if (state.phase === 'aiming' && state.turn === 'crimson') drawAimGuide(ctx, state, time);
  drawStones(ctx, state, time);
  drawPlayers(ctx, state, time);
  ctx.restore();
  drawSheetFrame(ctx, state);
  drawSidePanel(ctx, state, time);
  drawMessageRibbon(ctx, state);
  if (state.phase === 'career-map') drawCareerLadder(ctx, state);
  if (state.phase === 'help') drawTutorialHelp(ctx, state);
  if (state.phase === 'replay') drawReplayStats(ctx, state);
  if (state.phase === 'puzzle-result') drawPuzzleResult(ctx, state);
  if (state.phase === 'end-summary') drawEndSummary(ctx, state);
  if (state.phase === 'match-summary') drawMatchSummary(ctx, state, time);
}

function drawArenaBackground(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#0a1d3a'); grad.addColorStop(0.55, '#0d2b47'); grad.addColorStop(1, '#061222');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  // Aurora ribbons over the arena roof.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const y = 18 + band * 22 + Math.sin(x / 190 + time * 0.35 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(64,255,190,.20)', 'rgba(90,180,255,.16)', 'rgba(190,120,255,.12)'][band];
    ctx.lineWidth = 17 - band * 4; ctx.lineCap = 'round'; ctx.stroke();
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + hash(i) * 0.6})`;
    ctx.fillRect(hash(i + 500) * 1280, hash(i + 900) * 96, 2, 2);
  }
}

function drawScoreboard(ctx, state) {
  const totals = matchTotals(state.scores);
  roundRect(ctx, 22, 12, 1236, 88, 16);
  ctx.fillStyle = 'rgba(6,22,42,.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, '❄ AURORA HOUSE', 42, 38, 29, '#eaf7ff');
  text(ctx, `CURLING · ${state.rinkName.toUpperCase()} · ${state.ice.label.toUpperCase()}`, 43, 70, 12.5, '#8fd8ff', 'left', 'normal');
  // End + hammer, big enough to read at thumbnail size.
  roundRect(ctx, 372, 24, 212, 64, 12); ctx.fillStyle = '#10365e'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `END ${Math.min(state.end, ENDS_IN_MATCH)} / ${ENDS_IN_MATCH}`, 478, 43, 25, '#ffffff', 'center');
  const hammerTeam = TEAMS[state.hammer];
  text(ctx, `🔨 HAMMER: ${hammerTeam.name.toUpperCase()}`, 478, 72, 16, state.hammer === 'crimson' ? '#ffb3ba' : '#a9d4ff', 'center');
  // Score-by-end table.
  const tx = 608, cell = 43;
  text(ctx, '', tx, 30, 12, '#fff');
  for (let e = 0; e < ENDS_IN_MATCH; e++) text(ctx, String(e + 1), tx + 64 + e * cell + cell / 2, 30, 14, e + 1 === state.end ? '#ffd166' : '#9fc6e8', 'center');
  text(ctx, 'TOTAL', tx + 64 + ENDS_IN_MATCH * cell + 34, 30, 13, '#ffd166', 'center');
  for (const [row, teamId] of ['crimson', 'azure'].entries()) {
    const team = TEAMS[teamId], y = 55 + row * 30;
    ctx.beginPath(); ctx.arc(tx + 14, y, 10, 0, Math.PI * 2); ctx.fillStyle = team.color; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, team.short, tx + 30, y, 15, '#fff');
    for (let e = 0; e < ENDS_IN_MATCH; e++) {
      const score = state.scores[e];
      const value = score ? String(score[teamId]) : (e + 1 === state.end ? '·' : '–');
      roundRect(ctx, tx + 64 + e * cell + 3, y - 13, cell - 6, 26, 6);
      ctx.fillStyle = e + 1 === state.end ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.07)'; ctx.fill();
      text(ctx, value, tx + 64 + e * cell + cell / 2, y, 16, '#fff', 'center');
    }
    roundRect(ctx, tx + 64 + ENDS_IN_MATCH * cell + 4, y - 14, 60, 28, 7);
    ctx.fillStyle = team.dark; ctx.fill(); ctx.strokeStyle = team.light; ctx.stroke();
    text(ctx, String(totals[teamId]), tx + 64 + ENDS_IN_MATCH * cell + 34, y, 21, '#fff', 'center');
  }
}

function drawSheetFromAbove(ctx, time) {
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.width, SHEET.y + SHEET.height);
  ice.addColorStop(0, '#dceef8'); ice.addColorStop(0.45, '#f4fbff'); ice.addColorStop(1, '#cfe6f4');
  ctx.fillStyle = ice; ctx.fillRect(SHEET.x - 220, SHEET.y - 160, SHEET.width + 440, SHEET.height + 320);
  // Ice condition tint: keen ice reads blue and fast, heavy ice matte and warm.
  // (state is read through the module-level hook set by drawGame)
  if (currentIceTint) { ctx.fillStyle = currentIceTint; ctx.fillRect(SHEET.x, SHEET.y, SHEET.width, SHEET.height); }
  // Pebbled ice texture and skate scratches.
  for (let i = 0; i < 520; i++) {
    const x = SHEET.x + hash(i * 3 + 1) * SHEET.width, y = SHEET.y + hash(i * 7 + 2) * SHEET.height;
    ctx.fillStyle = i % 3 ? 'rgba(120,170,205,.16)' : 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(x, y, 1 + hash(i) * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(130,175,205,.20)'; ctx.lineWidth = 1;
  for (let i = 0; i < 34; i++) {
    const y = SHEET.y + 24 + hash(i + 77) * (SHEET.height - 48);
    ctx.beginPath(); ctx.moveTo(SHEET.x + 30 + hash(i) * 180, y);
    ctx.bezierCurveTo(360, y + (hash(i + 9) - .5) * 60, 650, y + (hash(i + 19) - .5) * 60, SHEET.x + SHEET.width - 40, y + (hash(i + 29) - .5) * 44);
    ctx.stroke();
  }
  // Painted centre-ice crest and board advertisements give the sheet its arena.
  ctx.save(); ctx.globalAlpha = 0.13;
  ctx.beginPath(); ctx.arc(398, SHEET.centerY, 74, 0, Math.PI * 2);
  ctx.strokeStyle = '#2f6fb4'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(398, SHEET.centerY, 52, 0, Math.PI * 2);
  ctx.strokeStyle = '#d64550'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '❄', 398, SHEET.centerY - 14, 40, '#2f6fb4', 'center');
  text(ctx, 'AURORA HOUSE', 398, SHEET.centerY + 26, 17, '#2f6fb4', 'center');
  ctx.restore();
  for (const [y, label] of [[SHEET.y + 15, 'NORTHLIGHT ✦ FROSTHAVEN ✦ GRANITE & CO ✦ AURORA HOUSE CHAMPIONSHIP'], [SHEET.y + SHEET.height - 15, '✦ SWEEP HARD ✦ DRAW TO THE BUTTON ✦ HAMMER WINS ENDS ✦']]) {
    ctx.fillStyle = 'rgba(16,47,82,.88)'; ctx.fillRect(SHEET.x + 190, y - 11, 560, 22);
    text(ctx, label, SHEET.x + 470, y, 12, '#bfe6ff', 'center');
  }
  // Centre line, hog lines, tee and back lines.
  ctx.strokeStyle = 'rgba(70,130,180,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x + 18, SHEET.centerY); ctx.lineTo(SHEET.x + SHEET.width - 14, SHEET.centerY); ctx.stroke();
  for (const [x, color, label] of [[LINES.nearHog, '#d64550', 'HOG'], [LINES.farHog, '#d64550', 'HOG LINE'], [LINES.tee, 'rgba(40,90,150,.65)', 'TEE'], [LINES.back, 'rgba(40,90,150,.8)', 'BACK']]) {
    ctx.strokeStyle = color; ctx.lineWidth = x === LINES.farHog ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + 18); ctx.lineTo(x, SHEET.y + SHEET.height - 18); ctx.stroke();
    text(ctx, label, x, SHEET.y + SHEET.height - 44, 11, color === '#d64550' ? '#b02a35' : '#33648f', 'center');
  }
  drawHouseRings(ctx);
  // The hack: two rubber footholds the thrower pushes from.
  for (const dy of [-16, 16]) {
    roundRect(ctx, HACK.x - 26, HACK.y + dy - 7, 34, 14, 5);
    ctx.fillStyle = '#243447'; ctx.fill(); ctx.strokeStyle = '#7fb6d9'; ctx.stroke();
  }
  text(ctx, 'HACK', HACK.x - 9, HACK.y + 48, 11, '#33648f', 'center');
  // Free-guard zone shading between far hog and house.
  ctx.fillStyle = 'rgba(255,209,102,.10)';
  ctx.fillRect(LINES.farHog, SHEET.centerY - HOUSE.outer, HOUSE.x - HOUSE.outer - LINES.farHog, HOUSE.outer * 2);
  text(ctx, 'FREE-GUARD ZONE', (LINES.farHog + HOUSE.x - HOUSE.outer) / 2, SHEET.centerY - HOUSE.outer - 14, 11, '#9a7414', 'center');
  void time;
}

function drawHouseRings(ctx) {
  const rings = [[HOUSE.outer, '#2f6fb4'], [HOUSE.middle, '#f7fbff'], [HOUSE.inner, '#d64550'], [HOUSE.button, '#f7fbff']];
  for (const [r, color] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,100,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#123f7d'; ctx.fill();
  text(ctx, '12', HOUSE.x - HOUSE.outer + 16, HOUSE.y - HOUSE.outer + 18, 13, '#ffffff', 'center');
  text(ctx, '8', HOUSE.x - HOUSE.middle + 15, HOUSE.y - HOUSE.middle + 16, 13, '#33648f', 'center');
  text(ctx, '4', HOUSE.x - HOUSE.inner + 13, HOUSE.y - HOUSE.inner + 14, 12, '#ffffff', 'center');
  // Cross hairs through the pin.
  ctx.strokeStyle = 'rgba(18,63,125,.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(HOUSE.x - HOUSE.outer, HOUSE.y); ctx.lineTo(HOUSE.x + HOUSE.outer, HOUSE.y);
  ctx.moveTo(HOUSE.x, HOUSE.y - HOUSE.outer); ctx.lineTo(HOUSE.x, HOUSE.y + HOUSE.outer); ctx.stroke();
}

function drawBrushTrail(ctx, state) {
  if (state.trail.length < 2) return;
  // The polished path the brushes melted: a glossy ribbon with frost sparkles.
  for (const pass of [{ w: 34, style: 'rgba(140,220,255,.20)' }, { w: 20, style: 'rgba(210,245,255,.42)' }, { w: 7, style: 'rgba(255,255,255,.75)' }]) {
    ctx.beginPath();
    state.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = pass.style; ctx.lineWidth = pass.w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  state.trail.forEach((p, i) => {
    if (i % 3) return;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(p.x + (hash(i) - .5) * 22, p.y + (hash(i + 40) - .5) * 22, 1.7, 0, Math.PI * 2); ctx.fill();
  });
  const mid = state.trail[Math.floor(state.trail.length * 0.55)];
  if (mid) text(ctx, '🧹 swept line', mid.x, mid.y - 30, 13, '#17618f', 'center');
}

function drawAimGuide(ctx, state, time) {
  const points = predictShotPath(state.stones, state.aim, state.weight, state.curl, state.ice);
  points.forEach((p, i) => {
    const pulse = 3.2 + Math.sin(time * 5 - i * 0.55) * 1.1;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.rest ? 17 : pulse, 0, Math.PI * 2);
    ctx.fillStyle = p.hit ? 'rgba(255,170,40,.95)' : p.rest ? 'rgba(230,59,78,.16)' : 'rgba(230,59,78,.78)';
    ctx.fill();
    if (p.rest) { ctx.strokeStyle = '#e63b4e'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); }
    if (p.hit) text(ctx, '✦ contact', p.x, p.y - 28, 14, '#9a5a00', 'center');
  });
  const rest = points[points.length - 1];
  if (rest && !points.some((p) => p.hit)) text(ctx, 'predicted rest', rest.x, rest.y + 34, 12, '#8f1424', 'center');
}

function drawStones(ctx, state, time) {
  const counting = countingStones(state.stones);
  const countingIds = new Set(counting.stones.map((s) => s.id));
  const sorted = [...state.stones].filter((s) => !s.removed).sort((a, b) => a.y - b.y);
  for (const stone of sorted) drawOneStone(ctx, stone, countingIds.has(stone.id), time);
  // Stones still to throw, racked by the boards.
  for (const teamId of ['crimson', 'azure']) {
    const left = 8 - state.thrown[teamId];
    const y = teamId === 'crimson' ? SHEET.y + 34 : SHEET.y + SHEET.height - 34;
    text(ctx, `${TEAMS[teamId].name} stones left`, 58, y - 18, 11, TEAMS[teamId].dark);
    for (let i = 0; i < left; i++) {
      ctx.beginPath(); ctx.arc(66 + i * 24, y + 4, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#5b6b7a'; ctx.fill(); ctx.strokeStyle = TEAMS[teamId].color; ctx.lineWidth = 3; ctx.stroke();
    }
  }
}

function drawOneStone(ctx, stone, isCounting, time) {
  const team = TEAMS[stone.team];
  ctx.beginPath(); ctx.ellipse(stone.x + 4, stone.y + 7, STONE_RADIUS + 2, STONE_RADIUS * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,80,.28)'; ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS + 2);
  granite.addColorStop(0, '#aebbc6'); granite.addColorStop(0.55, '#66788a'); granite.addColorStop(1, '#39495a');
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2); ctx.fillStyle = granite; ctx.fill();
  ctx.strokeStyle = '#22303f'; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = hash(stone.id * 31 + i) * Math.PI * 2, r = hash(stone.id * 17 + i) * 10;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(20,30,45,.35)';
    ctx.fillRect(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 2, 2);
  }
  // Coloured handle, turning as the stone curls.
  ctx.save(); ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle);
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fillStyle = team.dark; ctx.fill();
  roundRect(ctx, -9, -3.4, 18, 6.8, 3.4); ctx.fillStyle = team.color; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fillStyle = '#f4fbff'; ctx.fill();
  ctx.restore();
  if (stone.moving) {
    const speed = stoneSpeed(stone);
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(.65, speed / 700)})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(stone.x - stone.vx * 0.07, stone.y - stone.vy * 0.07); ctx.lineTo(stone.x, stone.y); ctx.stroke();
  }
  if (isCounting) {
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS + 6 + Math.sin(time * 4) * 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = '#f5b301'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawFigure(ctx, x, y, angle, team, broomAngle, time, sweeping) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.ellipse(3, 7, 18, 10, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(20,50,80,.25)'; ctx.fill();
  // Legs trailing behind, jacket with a white chest stripe, head and team cap:
  // a curler read from directly above.
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(-16, side * 6, 9, 4.2, side * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#22303f'; ctx.fill();
  }
  roundRect(ctx, -13, -10, 27, 20, 10); ctx.fillStyle = team.color; ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-4, -10, 5, 20);
  ctx.beginPath(); ctx.arc(11, 0, 7.6, 0, Math.PI * 2); ctx.fillStyle = '#f2c49b'; ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.arc(11, 0, 7.6, Math.PI * 0.75, Math.PI * 1.75); ctx.fillStyle = team.dark; ctx.fill();
  if (broomAngle !== null) {
    const sway = sweeping ? Math.sin(time * 17) * 8 : 0;
    ctx.save(); ctx.rotate(broomAngle);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, 7); ctx.lineTo(36, 15 + sway); ctx.stroke();
    roundRect(ctx, 33, 10 + sway, 15, 8, 3); ctx.fillStyle = '#f5b301'; ctx.fill();
    ctx.strokeStyle = '#9a7414'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawPlayers(ctx, state, time) {
  const active = state.stones.find((s) => s.id === state.activeStoneId && !s.removed);
  if (active && active.moving) {
    const team = TEAMS[active.team];
    const speed = Math.max(1, stoneSpeed(active));
    const ux = active.vx / speed, uy = active.vy / speed, px = -uy, py = ux;
    for (const side of [-1, 1]) {
      const x = active.x + ux * 34 + px * side * 30, y = active.y + uy * 34 + py * side * 30;
      drawFigure(ctx, x, y, Math.atan2(uy, ux), team, side * 0.7, time + side, state.sweeping > 0.1);
    }
    if (state.sweeping > 0.1) text(ctx, 'SWEEP! HARD!', active.x, active.y - 58, 21, '#b02a35', 'center');
    return;
  }
  if (state.phase === 'aiming' || state.phase === 'ai-thinking') {
    const team = TEAMS[state.turn];
    // Thrower crouched in the hack, sweepers waiting down the sheet.
    drawFigure(ctx, HACK.x + 6, HACK.y, state.aim || 0, team, null, time, false);
    drawFigure(ctx, 468, SHEET.centerY - 86, 0.25, team, 0.6, time, false);
    drawFigure(ctx, 468, SHEET.centerY + 86, -0.25, team, -0.6, time, false);
  }
}

function drawSheetFrame(ctx, state) {
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 18);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  if (state.camera.zoom > 1.05) {
    roundRect(ctx, SHEET.x + 14, SHEET.y + SHEET.height - 46, 150, 32, 9);
    ctx.fillStyle = 'rgba(6,22,42,.85)'; ctx.fill();
    text(ctx, '🎥 HOUSE CAM', SHEET.x + 89, SHEET.y + SHEET.height - 30, 14, '#ffd166', 'center');
  }
}

function drawSidePanel(ctx, state, time) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 18);
  const grad = ctx.createLinearGradient(PANEL.x, PANEL.y, PANEL.x, PANEL.y + PANEL.height);
  grad.addColorStop(0, '#102f52'); grad.addColorStop(1, '#081a30');
  ctx.fillStyle = grad; ctx.fill(); ctx.strokeStyle = 'rgba(140,220,255,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  const counting = countingStones(state.stones);
  const turnTeam = TEAMS[state.turn];
  const panelTitle = state.mode === 'puzzle' ? `🧩 PUZZLE ${state.puzzleIndex + 1} · SCORE ${puzzleAt(state.puzzleIndex).target}`
    : state.phase === 'aiming' ? 'YOUR STONE' : state.phase === 'ai-thinking' ? 'AZURE SKIP THINKING…' : state.phase === 'rolling' ? 'STONE RUNNING…' : 'AURORA HOUSE';
  text(ctx, panelTitle, PANEL.x + 137, 138, 19, state.turn === 'crimson' ? '#ffb3ba' : '#a9d4ff', 'center');
  text(ctx, state.mode === 'puzzle' ? `${puzzleAt(state.puzzleIndex).name} · ${state.ice.label}` : `vs ${state.opponentName} · ${state.ice.label} · stone ${Math.min(8, state.thrown[state.turn] + 1)}/8`, PANEL.x + 137, 162, 12.5, '#cfe9ff', 'center', 'normal');
  void turnTeam;
  // Counting banner: who holds shot rock right now.
  roundRect(ctx, 988, 178, 240, 44, 11);
  ctx.fillStyle = counting.team ? TEAMS[counting.team].dark : '#1b3a5c'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, counting.team ? `★ ${TEAMS[counting.team].name.toUpperCase()} COUNTING ${counting.count}` : '★ HOUSE EMPTY', 1108, 200, 17, '#fff', 'center');
  text(ctx, state.mode === 'career' ? `🏆 Career rung ${state.careerIndex + 1}/5 · 🔨 Hammer: ${TEAMS[state.hammer].name}` : `🔨 Hammer: ${TEAMS[state.hammer].name} throws last · End ${state.end}`, 1108, 238, 13, '#ffd166', 'center');
  for (const button of BUTTONS) {
    const active = button.id === `preset-${state.preset}` || button.id === (state.curl < 0 ? 'curl-left' : 'curl-right') || button.id === `mode-${state.mode}`;
    const isThrow = button.id === 'throw';
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fillStyle = isThrow ? (state.phase === 'aiming' ? '#e63b4e' : '#5c2b34') : active ? '#ffd166' : 'rgba(255,255,255,.10)';
    ctx.fill(); ctx.strokeStyle = active || isThrow ? '#fff' : 'rgba(160,215,255,.45)'; ctx.lineWidth = active ? 2.4 : 1.3; ctx.stroke();
    let label = button.label;
    if (button.id === 'sound') label = state.soundOn ? 'SOUND ON' : 'SOUND OFF';
    if (button.id === 'difficulty') label = state.difficulty.label.toUpperCase();
    if (button.id === 'camera') label = state.camera.zoom > 1.05 ? 'FULL SHEET' : 'HOUSE CAM';
    if (button.id === 'ice') label = `🧊 ${state.ice.id.toUpperCase()}`;
    text(ctx, label, button.x + button.w / 2, button.y + button.h / 2, isThrow ? 19 : button.w < 80 ? 11 : 13.5, active && !isThrow ? '#3a2a00' : '#ffffff', 'center');
  }
  // Weight meter with the three classic zones marked.
  text(ctx, `WEIGHT  ${Math.round(state.weight)}`, 988, 388, 14, '#fff');
  text(ctx, SHOT_PRESETS[state.preset].label, 1228, 388, 13, '#ffd166', 'right');
  roundRect(ctx, 988, 400, 240, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  const zones = [[18, 38, '#57b6ff'], [38, 56, '#51d88a'], [56, 92, '#ff7a59']];
  for (const [from, to, color] of zones) { ctx.fillStyle = color; ctx.fillRect(988 + from * 2.4, 400, (to - from) * 2.4, 16); }
  const wx = 988 + state.weight * 2.4;
  ctx.beginPath(); ctx.moveTo(wx, 394); ctx.lineTo(wx - 7, 384); ctx.lineTo(wx + 7, 384); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillRect(wx - 1.5, 396, 3, 24);
  text(ctx, 'guard', 1052, 426, 10.5, '#a9d4ff', 'center', 'normal');
  text(ctx, 'draw', 1104, 426, 10.5, '#9ff0c0', 'center', 'normal');
  text(ctx, 'takeout', 1172, 426, 10.5, '#ffc4b3', 'center', 'normal');
  if (state.phase === 'rolling') {
    roundRect(ctx, 988, 478, 240, 50, 10); ctx.fillStyle = '#3a2a00'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `🧹 SWEEP POWER ${Math.round(state.sweeping * 100)}%`, 1108, 495, 15, '#ffd166', 'center');
    roundRect(ctx, 1004, 508, 208, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
    roundRect(ctx, 1004, 508, 208 * state.sweeping, 12, 6); ctx.fillStyle = '#ffd166'; ctx.fill();
  }
  void 0;
  void time;
}

function drawMessageRibbon(ctx, state) {
  roundRect(ctx, 150, 664, 700, 42, 12);
  ctx.fillStyle = 'rgba(6,22,42,.90)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.stroke();
  text(ctx, state.message, 500, 686, state.message.length > 84 ? 13 : state.message.length > 68 ? 14.5 : 16.5, '#ffffff', 'center');
  text(ctx, 'L career · P puzzle · I ice · R replay · H help', 1045, 686, 12, '#9fc6e8', 'center', 'normal');
}

function drawEndSummary(ctx, state) {
  const last = state.lastEnd;
  if (!last) return;
  roundRect(ctx, 238, 196, 520, 330, 22);
  ctx.fillStyle = 'rgba(7,25,47,.94)'; ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `END ${last.end} COMPLETE`, 498, 238, 30, '#fff', 'center');
  if (last.scoringTeam) {
    text(ctx, `${TEAMS[last.scoringTeam].name} scores ${last.points}`, 498, 282, 27, TEAMS[last.scoringTeam].light, 'center');
    text(ctx, last.points >= 3 ? 'A big end — the crowd is on its feet!' : 'Shot rock decided it at the pin.', 498, 314, 15, '#cfe9ff', 'center', 'normal');
  } else {
    text(ctx, 'Blank end — no score', 498, 282, 26, '#ffd166', 'center');
    text(ctx, 'The hammer stays where it is. A skip’s patience pays.', 498, 314, 15, '#cfe9ff', 'center', 'normal');
  }
  const totals = matchTotals(state.scores);
  text(ctx, `CRIMSON  ${totals.crimson}   —   ${totals.azure}  AZURE`, 498, 362, 25, '#fff', 'center');
  text(ctx, `🔨 Hammer next end: ${TEAMS[state.hammer].name} (throws last)`, 498, 402, 16, '#ffd166', 'center');
  roundRect(ctx, 358, 436, 280, 48, 12); ctx.fillStyle = '#e63b4e'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, state.end > ENDS_IN_MATCH ? 'SEE FINAL RESULT' : `PLAY END ${state.end}  →`, 498, 461, 18, '#fff', 'center');
}

function drawMatchSummary(ctx, state, time) {
  const totals = matchTotals(state.scores);
  roundRect(ctx, 208, 176, 580, 380, 24);
  ctx.fillStyle = 'rgba(7,25,47,.95)'; ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '🏆 FROSTHAVEN CHAMPION', 498, 226, 31, '#ffd166', 'center');
  const winner = totals.crimson === totals.azure ? null : totals.crimson > totals.azure ? 'crimson' : 'azure';
  text(ctx, winner ? `${TEAMS[winner].name.toUpperCase()} WINS ${Math.max(totals.crimson, totals.azure)}–${Math.min(totals.crimson, totals.azure)}` : 'A DEAD HEAT', 498, 278, 34, winner ? TEAMS[winner].light : '#fff', 'center');
  text(ctx, winner === 'crimson' ? 'The aurora crowns Mara Venn and the Crimson rink!' : 'Nils Aalto steals it at the last stone. Run it back?', 498, 320, 16, '#cfe9ff', 'center', 'normal');
  for (let i = 0; i < 42; i++) {
    const x = 248 + hash(i + Math.floor(time)) * 500, y = 350 + hash(i * 3 + Math.floor(time * 2)) * 90;
    ctx.fillStyle = ['#ffd166', '#e63b4e', '#2f7fe0', '#51d88a'][i % 4];
    ctx.fillRect(x, y, 6, 3);
  }
  roundRect(ctx, 348, 462, 300, 52, 12); ctx.fillStyle = '#e63b4e'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, '↺  PLAY AGAIN', 498, 489, 19, '#fff', 'center');
}

function overlayCard(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(7,25,47,.95)'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke();
}
function drawCareerLadder(ctx, state) {
  overlayCard(ctx, 128, 140, 732, 472);
  text(ctx, '🏆 CAREER LADDER — ROAD TO THE WORLD TITLE', 494, 178, 26, '#ffd166', 'center');
  text(ctx, 'Five skips · five rinks · keen, heavy and championship ice', 494, 206, 14, '#cfe9ff', 'center', 'normal');
  CAREER_LADDER.forEach((rung, i) => {
    const y = 248 + i * 66;
    const done = i < state.careerIndex, current = i === state.careerIndex;
    roundRect(ctx, 162, y - 27, 664, 54, 12);
    ctx.fillStyle = current ? 'rgba(255,209,102,.20)' : done ? 'rgba(81,216,138,.14)' : 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.strokeStyle = current ? '#ffd166' : 'rgba(160,215,255,.35)'; ctx.lineWidth = current ? 2.4 : 1.2; ctx.stroke();
    text(ctx, done ? '✅' : current ? '▶' : '🔒', 192, y, 20, '#fff', 'center');
    text(ctx, `${rung.rung}. ${rung.title} — ${rung.skip}`, 222, y - 11, 17, '#fff');
    text(ctx, `${rung.rink} · ${rung.ice} ice · ${rung.difficulty} skip`, 222, y + 13, 12.5, '#9fc6e8', 'left', 'normal');
    text(ctx, current ? 'PLAY NEXT' : done ? 'BEATEN' : 'LOCKED', 792, y, 13, current ? '#ffd166' : '#9fc6e8', 'center');
  });
  text(ctx, 'SPACE / click to play the next rung · MATCH tab for a friendly championship', 494, 588, 14, '#cfe9ff', 'center', 'normal');
}
function drawTutorialHelp(ctx, state) {
  overlayCard(ctx, 158, 150, 672, 452);
  text(ctx, '❓ HOW TO SKIP — 60-SECOND TUTORIAL', 494, 188, 25, '#ffd166', 'center');
  TUTORIAL_STEPS.forEach((step, i) => {
    const y = 238 + i * 84;
    text(ctx, step.title, 198, y, 17, '#8fd8ff');
    wrapText(ctx, step.body, 198, y + 26, 592, 14, '#eaf7ff');
  });
  text(ctx, 'SPACE / click to return to the ice', 494, 578, 14, '#ffd166', 'center');
  void state;
}
function wrapText(ctx, value, x, y, maxWidth, size, color) {
  ctx.font = `normal ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = value.split(' '); let line = ''; let ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) { ctx.fillText(line, x, ly); line = ''; ly += size + 5; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, ly);
}
function drawReplayStats(ctx, state) {
  // Ghost trail of the replayed stone, then the skip's numbers.
  const trail = state.replay.ghostTrail || [];
  if (trail.length > 1) {
    ctx.beginPath();
    trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 5; ctx.setLineDash([10, 7]); ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '⏪ REPLAY', trail[26].x, trail[26].y - 34, 18, '#9a7414', 'center');
  }
  const frame = state.replay.frames?.[state.replay.index];
  if (frame) for (const ghost of frame) {
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, STONE_RADIUS + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  overlayCard(ctx, 62, 150, 392, 330);
  text(ctx, '📊 SKIP STATISTICS', 258, 184, 22, '#ffd166', 'center');
  text(ctx, `Mara Venn · career rung ${state.careerIndex + 1}/5 · ${state.careerWins} rungs won`, 258, 212, 13, '#cfe9ff', 'center', 'normal');
  statLines(state.stats).forEach(([label, value], i) => {
    const y = 248 + i * 36;
    text(ctx, label, 92, y, 14.5, '#eaf7ff');
    text(ctx, value, 424, y, 14.5, '#ffd166', 'right');
  });
  text(ctx, 'SPACE to return to the match', 258, 462, 13, '#9fc6e8', 'center', 'normal');
}
function drawPuzzleResult(ctx, state) {
  overlayCard(ctx, 258, 250, 472, 210);
  const puzzle = puzzleAt(state.puzzleIndex);
  text(ctx, state.puzzleSolved ? '🧩 PUZZLE SOLVED!' : '🧩 SO CLOSE…', 494, 300, 30, state.puzzleSolved ? '#51d88a' : '#ffd166', 'center');
  text(ctx, `${puzzle.name} · target ${puzzle.target} · solved ${state.stats.puzzlesSolved}/${state.stats.puzzlesTried}`, 494, 342, 15, '#cfe9ff', 'center', 'normal');
  roundRect(ctx, 354, 376, 280, 48, 12); ctx.fillStyle = '#e63b4e'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke();
  text(ctx, 'NEXT PUZZLE  →', 494, 401, 18, '#fff', 'center');
}
