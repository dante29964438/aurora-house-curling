// Aurora House Curling — sheet geometry, teams and shot tuning in one place.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { x: 34, y: 112, width: 920, height: 540, centerY: 382 };
export const HOUSE = { x: 812, y: 382, outer: 118, middle: 79, inner: 40, button: 14 };
export const HACK = { x: 104, y: 382 };
export const LINES = { nearHog: 252, farHog: 560, tee: 812, back: 932 };
export const STONE_RADIUS = 15;
export const STONES_PER_END = 8;
export const ENDS_IN_MATCH = 8;
export const ICE = { friction: 88, sweptFriction: 68, curlAccel: 11.5, sweptCurlFactor: 0.42, restitution: 0.93, stopSpeed: 7 };
export const TEAMS = {
  crimson: { id: 'crimson', name: 'Crimson', short: 'CRI', color: '#e63b4e', dark: '#8f1424', light: '#ffb3ba', skip: 'You · Skip Mara Venn' },
  azure: { id: 'azure', name: 'Azure', short: 'AZU', color: '#2f7fe0', dark: '#123f7d', light: '#a9d4ff', skip: 'AI · Skip Nils Aalto' },
};
export const SHOT_PRESETS = {
  draw: { label: 'Draw', weight: 40, blurb: 'Glide into the house and sit on the button.' },
  guard: { label: 'Guard', weight: 30, blurb: 'Stop in front of the house and protect the shot stone.' },
  takeout: { label: 'Takeout', weight: 79, blurb: 'Hit weight: remove their counting stone and roll.' },
  freeze: { label: 'Freeze', weight: 41, blurb: 'Nestle against their stone so it cannot be moved cleanly.' },
};
export const DIFFICULTIES = {
  club: { label: 'Club', aimError: 0.020, weightError: 5.5 },
  national: { label: 'National', aimError: 0.011, weightError: 3.2 },
  world: { label: 'World', aimError: 0.005, weightError: 1.7 },
};
export function weightToSpeed(weight) { return 180 + weight * 4.2; }
export function otherTeam(team) { return team === 'crimson' ? 'azure' : 'crimson'; }
export function distanceToButton(stone) { return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y); }
export function isInHouse(stone) { return distanceToButton(stone) <= HOUSE.outer + STONE_RADIUS; }
export function isGuardStone(stone) {
  return stone.x > LINES.farHog && stone.x < HOUSE.x && !isInHouse(stone) && Math.abs(stone.y - SHEET.centerY) < HOUSE.outer;
}
