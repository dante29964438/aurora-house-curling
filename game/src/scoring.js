// End scoring: only the team with the stone closest to the button scores,
// one point for each of its stones nearer than the opponent's best.
import { HOUSE, STONE_RADIUS, isInHouse } from './config.js';

export function stonesInHouse(stones) {
  return stones.filter((s) => !s.removed && isInHouse(s))
    .map((s) => ({ stone: s, dist: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .sort((a, b) => a.dist - b.dist);
}
export function countingStones(stones) {
  const ranked = stonesInHouse(stones);
  if (!ranked.length) return { team: null, count: 0, stones: [], bestDist: Infinity };
  const team = ranked[0].stone.team;
  const counting = [];
  for (const entry of ranked) {
    if (entry.stone.team !== team) break;
    counting.push(entry.stone);
  }
  return { team, count: counting.length, stones: counting, bestDist: ranked[0].dist };
}
export function scoreEnd(stones) {
  const result = countingStones(stones);
  return { scoringTeam: result.team, points: result.count, counting: result.stones };
}
export function matchTotals(endScores) {
  return {
    crimson: endScores.reduce((sum, e) => sum + (e?.crimson || 0), 0),
    azure: endScores.reduce((sum, e) => sum + (e?.azure || 0), 0),
  };
}
export function shotStone(stones) {
  const ranked = stonesInHouse(stones);
  return ranked.length ? ranked[0].stone : null;
}
export function describePosition(stones) {
  const c = countingStones(stones);
  if (!c.team) return 'House is empty — first draw takes shot rock.';
  const inches = Math.max(1, Math.round((c.bestDist / (HOUSE.outer + STONE_RADIUS)) * 72));
  return `${c.team === 'crimson' ? 'Crimson' : 'Azure'} counting ${c.count}, shot stone ${inches}″ from the pin.`;
}
