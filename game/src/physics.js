// Stone physics: pebble friction, curl, sweeping, collisions and the hog/back lines.
import { HOUSE, ICE, LINES, SHEET, STONE_RADIUS, weightToSpeed } from './config.js';

let nextStoneId = 1;
export function makeStone(team, x, y, thrownIndex = 0) {
  return { id: nextStoneId++, team, x, y, vx: 0, vy: 0, curl: 1, spin: 0, angle: 0, moving: false, removed: false, touchedStone: false, thrownIndex };
}
export function cloneStones(stones) { return stones.map((s) => ({ ...s })); }
export function stoneSpeed(stone) { return Math.hypot(stone.vx, stone.vy); }

export function launchStone(stone, aimAngle, weight, curlDirection) {
  const speed = weightToSpeed(weight);
  stone.vx = Math.cos(aimAngle) * speed;
  stone.vy = Math.sin(aimAngle) * speed;
  stone.curl = curlDirection;
  stone.spin = curlDirection * 2.4;
  stone.moving = true;
  stone.touchedStone = false;
}

// One fixed step. `sweeping` is 0..1: hard sweeping melts a film of water ahead of the
// stone, so it runs farther and curls less — the heart of the shot-making.
export function stepStonePhysics(stones, dt, sweeping = 0, activeId = null, onCollision = null, ice = null) {
  for (const stone of stones) {
    if (stone.removed || !stone.moving) continue;
    const speed = stoneSpeed(stone);
    if (speed <= ICE.stopSpeed) { stone.vx = 0; stone.vy = 0; stone.moving = false; continue; }
    const swept = stone.id === activeId ? sweeping : 0;
    const friction = (ICE.friction + (ICE.sweptFriction - ICE.friction) * swept) * (ice?.friction ?? 1);
    // Curl grows as the stone slows: the handle bites late, like real ice.
    const curlStrength = ICE.curlAccel * (ice?.curl ?? 1) * (1 - Math.min(1, speed / 620)) * (1 - (1 - ICE.sweptCurlFactor) * swept);
    const px = -stone.vy / speed, py = stone.vx / speed;
    stone.vx += px * stone.curl * curlStrength * dt;
    stone.vy += py * stone.curl * curlStrength * dt;
    const slowed = Math.max(0, speed - friction * dt);
    const scale = slowed / Math.max(1, stoneSpeed(stone));
    stone.vx *= scale; stone.vy *= scale;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.spin * dt * (0.35 + speed / 500);
    if (stone.x - STONE_RADIUS > LINES.back || stone.y < SHEET.y - 6 || stone.y > SHEET.y + SHEET.height + 6 || stone.x < SHEET.x - 30) {
      stone.removed = true; stone.moving = false; stone.vx = 0; stone.vy = 0;
    }
  }
  resolveStoneCollisions(stones, onCollision);
}

export function resolveStoneCollisions(stones, onCollision = null) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.removed || b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy), min = STONE_RADIUS * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist, ny = dy / dist, overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along < 0) {
        const impulse = -(1 + ICE.restitution) * along / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = stoneSpeed(a) > ICE.stopSpeed;
        b.moving = stoneSpeed(b) > ICE.stopSpeed;
        a.touchedStone = true; b.touchedStone = true;
        if (onCollision) onCollision(Math.min(1, Math.abs(along) / 420), a, b);
      }
    }
  }
}

export function anyStoneMoving(stones) { return stones.some((s) => !s.removed && s.moving); }

// Ghost trajectory for the aiming dots: same friction and curl, stopping at first contact.
export function predictShotPath(stones, aimAngle, weight, curlDirection, ice = null) {
  const ghost = makeStone('crimson', 118, SHEET.centerY);
  launchStone(ghost, aimAngle, weight, curlDirection);
  const points = [];
  const others = stones.filter((s) => !s.removed);
  for (let step = 0; step < 520 && ghost.moving && !ghost.removed; step++) {
    stepStonePhysics([ghost], 1 / 60, 0, null, null, ice);
    if (step % 7 === 0) points.push({ x: ghost.x, y: ghost.y });
    const hit = others.find((s) => Math.hypot(s.x - ghost.x, s.y - ghost.y) < STONE_RADIUS * 2);
    if (hit) { points.push({ x: ghost.x, y: ghost.y, hit: true }); break; }
  }
  points.push({ x: ghost.x, y: ghost.y, rest: true });
  return points;
}

// Simulate a whole candidate shot on cloned stones (the AI's imagination).
export function simulateShot(stones, team, aimAngle, weight, curlDirection, sweepPlan = 0, ice = null) {
  const copy = cloneStones(stones);
  const thrown = makeStone(team, 118, SHEET.centerY);
  copy.push(thrown);
  launchStone(thrown, aimAngle, weight, curlDirection);
  for (let step = 0; step < 900 && anyStoneMoving(copy); step++) {
    const sweep = sweepPlan > 0 && thrown.x > 420 && stoneSpeed(thrown) < 300 ? sweepPlan : 0;
    stepStonePhysics(copy, 1 / 60, sweep, thrown.id, null, ice);
  }
  applyHogLineRule(thrown);
  return copy;
}

// A stone that stops short of the far hog line without touching another is removed.
export function applyHogLineRule(thrown) {
  if (thrown && !thrown.removed && !thrown.touchedStone && thrown.x + STONE_RADIUS < LINES.farHog) {
    thrown.removed = true;
    return true;
  }
  return false;
}
export function houseDistance(stone) { return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y); }
