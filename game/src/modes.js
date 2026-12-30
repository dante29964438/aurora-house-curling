// Game modes beyond the championship match: a career ladder of five skips on
// five rinks, last-stone puzzles with a target score, and ice conditions that
// genuinely change how far a stone runs and how hard it curls.
export const ICE_CONDITIONS = {
  standard: { id: 'standard', label: 'Championship ice', friction: 1, curl: 1, tint: 'rgba(180,220,245,0)', note: 'True championship pebble: honest weight, honest curl.' },
  keen: { id: 'keen', label: 'Keen ice · fast', friction: 0.78, curl: 1.45, tint: 'rgba(90,170,255,.13)', note: 'Keen and frosty: stones run long and curl big. Ease the weight off.' },
  heavy: { id: 'heavy', label: 'Heavy ice · slow', friction: 1.28, curl: 0.62, tint: 'rgba(240,230,205,.16)', note: 'Heavy, worn ice: everything dies early and barely bends. Hit it harder.' },
};
export const CAREER_LADDER = [
  { rung: 1, skip: 'Piotr Hale', rink: 'Harbour Rink', ice: 'heavy', difficulty: 'club', title: 'Club Night', blurb: 'Heavy harbour ice and a skip who loves the centre guard.' },
  { rung: 2, skip: 'Sanna Lind', rink: 'Pinewood Arena', ice: 'standard', difficulty: 'club', title: 'Regional Qualifier', blurb: 'Sanna draws to the four-foot all night. Out-draw her or peel her guards.' },
  { rung: 3, skip: 'Tomas Rye', rink: 'Granite Hall', ice: 'keen', difficulty: 'national', title: 'National Semi-Final', blurb: 'Keen ice, big curl, and Tomas hits everything he can see.' },
  { rung: 4, skip: 'Ines Duarte', rink: 'Aurora Dome', ice: 'keen', difficulty: 'national', title: 'Continental Final', blurb: 'Ines freezes onto shot rock and dares you to move it.' },
  { rung: 5, skip: 'Nils Aalto', rink: 'Frosthaven Arena', ice: 'standard', difficulty: 'world', title: 'World Championship', blurb: 'The champion, on championship ice, with the hammer in the eighth.' },
];
// Last-stone puzzles: one stone in hand, a target to reach, no second chances.
export const LAST_STONE_PUZZLES = [
  { name: 'Draw for One', target: 1, ice: 'standard', blurb: 'Azure sits shot. Draw inside it and steal the end.',
    stones: [['azure', 800, 366], ['crimson', 846, 412], ['azure', 764, 426], ['crimson', 640, 334]] },
  { name: 'Hit and Stay', target: 1, ice: 'standard', blurb: 'Remove shot rock and stay in the house for the point.',
    stones: [['azure', 812, 382], ['crimson', 856, 348], ['azure', 742, 330], ['azure', 618, 428]] },
  { name: 'Score Two', target: 2, ice: 'keen', blurb: 'Keen ice, big curl. You count one — draw the second counter around the guard.',
    stones: [['crimson', 804, 374], ['azure', 852, 420], ['crimson', 636, 340], ['azure', 724, 316]] },
  { name: 'The Freeze', target: 1, ice: 'heavy', blurb: 'Heavy ice. Freeze onto their shot stone so it cannot be taken out cleanly.',
    stones: [['azure', 826, 390], ['crimson', 772, 342], ['azure', 700, 438], ['crimson', 614, 420]] },
  { name: 'Double Takeout', target: 2, ice: 'standard', blurb: 'Two Azure stones, one Crimson counter behind them. Hit the double and count two.',
    stones: [['azure', 796, 366], ['azure', 828, 402], ['crimson', 862, 440], ['crimson', 648, 330]] },
  { name: 'Championship Stone', target: 2, ice: 'keen', blurb: 'Last stone of the final. Score two on keen ice or go home second.',
    stones: [['azure', 790, 358], ['crimson', 836, 398], ['azure', 768, 430], ['crimson', 630, 344], ['azure', 706, 300]] },
];
export const TUTORIAL_STEPS = [
  { title: '1 · Read the house', body: 'Gold-ringed stones are counting. Only the team closest to the pin scores — one point per stone inside the opponent’s best. The 🔨 hammer throws last.' },
  { title: '2 · Call the shot', body: 'Pick Draw, Guard, Takeout or Freeze (keys 1–4), aim with the mouse, set weight with ↑↓ and the handle with Q/E. The dotted line predicts the curl and the resting place.' },
  { title: '3 · Throw and sweep', body: 'SPACE throws. Hold SPACE while the stone runs to sweep: it travels farther and holds its line. Release, and the curl bites late. Sweeping is timing, not magic.' },
  { title: '4 · Win ends, climb', body: 'Score and the hammer passes to the other skip; blank an end to keep it. Then take the Career Ladder, solve Last-Stone Puzzles, and master keen and heavy ice.' },
];
export function careerRung(index) { return CAREER_LADDER[Math.min(index, CAREER_LADDER.length - 1)]; }
export function puzzleAt(index) { return LAST_STONE_PUZZLES[index % LAST_STONE_PUZZLES.length]; }
