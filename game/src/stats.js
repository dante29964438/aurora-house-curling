// Skip statistics: how the called shots actually turned out, end by end.
export function emptyStats() {
  return { thrown: 0, draws: 0, drawsCounting: 0, takeouts: 0, takeoutsMade: 0, guards: 0, guardsStanding: 0, hammerEnds: 0, hammerScores: 0, steals: 0, puzzlesSolved: 0, puzzlesTried: 0 };
}
export function recordShotOutcome(stats, kind, outcome) {
  stats.thrown += 1;
  if (kind === 'draw' || kind === 'freeze') { stats.draws += 1; if (outcome.counting) stats.drawsCounting += 1; }
  if (kind === 'takeout') { stats.takeouts += 1; if (outcome.removedOpponent) stats.takeoutsMade += 1; }
  if (kind === 'guard') { stats.guards += 1; if (outcome.guardStanding) stats.guardsStanding += 1; }
}
export function recordEndOutcome(stats, { hammer, scoringTeam }) {
  if (hammer === 'crimson') { stats.hammerEnds += 1; if (scoringTeam === 'crimson') stats.hammerScores += 1; }
  else if (scoringTeam === 'crimson') stats.steals += 1;
}
function pct(made, tried) { return tried ? `${Math.round((made / tried) * 100)}%` : '—'; }
export function statLines(stats) {
  return [
    ['Draws counting', `${stats.drawsCounting}/${stats.draws} · ${pct(stats.drawsCounting, stats.draws)}`],
    ['Takeouts made', `${stats.takeoutsMade}/${stats.takeouts} · ${pct(stats.takeoutsMade, stats.takeouts)}`],
    ['Guards standing', `${stats.guardsStanding}/${stats.guards} · ${pct(stats.guardsStanding, stats.guards)}`],
    ['Hammer efficiency', `${stats.hammerScores}/${stats.hammerEnds} · ${pct(stats.hammerScores, stats.hammerEnds)}`],
    ['Steals without hammer', String(stats.steals)],
    ['Puzzles solved', `${stats.puzzlesSolved}/${stats.puzzlesTried}`],
  ];
}
