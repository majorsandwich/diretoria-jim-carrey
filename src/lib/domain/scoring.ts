import { roundTo } from "./math";
import type { PlayerMatchStats, Position } from "./types";

/**
 * Tabela oficial do Cartola 2026, conferida em 09/11/2026.
 * Todos os scouts são objetivos — não há "defesa difícil" ou nota subjetiva.
 */
export const SCOUT_POINTS = {
  goal: 8,
  assist: 5,
  hitWoodwork: 3,
  shotSaved: 1.2,
  shotOffTarget: 0.8,
  foulSuffered: 0.5,
  penaltyWon: 1,
  offside: -0.1,
  penaltyMissedOut: -3.2,
  penaltyMissedSaved: -2.8,
  penaltyMissedWoodwork: -1,
  cleanSheet: 5,
  penaltySaved: 7,
  save: 1.3,
  tackle: 1.5,
  ownGoal: -3,
  redCard: -3,
  yellowCard: -1,
  goalConceded: -1,
  foulCommitted: -0.3,
  penaltyConceded: -1,
} as const;

export function emptyStats(playerId: string): PlayerMatchStats {
  return {
    playerId,
    minutes: 0,
    goals: 0,
    assists: 0,
    shotsSaved: 0,
    shotsOffTarget: 0,
    hitWoodwork: 0,
    tackles: 0,
    foulsCommitted: 0,
    foulsSuffered: 0,
    offsides: 0,
    penaltiesMissedOut: 0,
    penaltiesMissedSaved: 0,
    penaltiesMissedWoodwork: 0,
    penaltiesWon: 0,
    penaltiesConceded: 0,
    penaltiesSaved: 0,
    saves: 0,
    ownGoals: 0,
    goalsConceded: 0,
    cleanSheet: false,
    yellowCards: 0,
    redCards: 0,
  };
}

export function scorePlayer(stats: PlayerMatchStats, position: Position): number {
  let points = 0;

  points += stats.goals * SCOUT_POINTS.goal;
  points += stats.assists * SCOUT_POINTS.assist;

  if (position !== "GOL") {
    points += stats.hitWoodwork * SCOUT_POINTS.hitWoodwork;
    points += stats.shotsSaved * SCOUT_POINTS.shotSaved;
    points += stats.shotsOffTarget * SCOUT_POINTS.shotOffTarget;
    points += stats.offsides * SCOUT_POINTS.offside;
  }

  points += stats.foulsSuffered * SCOUT_POINTS.foulSuffered;
  points += stats.penaltiesWon * SCOUT_POINTS.penaltyWon;
  points += stats.penaltiesMissedOut * SCOUT_POINTS.penaltyMissedOut;
  points += stats.penaltiesMissedSaved * SCOUT_POINTS.penaltyMissedSaved;
  points += stats.penaltiesMissedWoodwork * SCOUT_POINTS.penaltyMissedWoodwork;
  points += stats.tackles * SCOUT_POINTS.tackle;
  points += stats.ownGoals * SCOUT_POINTS.ownGoal;
  points += stats.redCards * SCOUT_POINTS.redCard;
  points += stats.yellowCards * SCOUT_POINTS.yellowCard;
  points += stats.foulsCommitted * SCOUT_POINTS.foulCommitted;
  points += stats.penaltiesConceded * SCOUT_POINTS.penaltyConceded;

  if (position !== "ATA" && position !== "MEI" && stats.cleanSheet) {
    points += SCOUT_POINTS.cleanSheet;
  }

  if (position === "GOL") {
    points += stats.penaltiesSaved * SCOUT_POINTS.penaltySaved;
    points += stats.saves * SCOUT_POINTS.save;
    points += stats.goalsConceded * SCOUT_POINTS.goalConceded;
  }

  return roundTo(points, 2);
}
