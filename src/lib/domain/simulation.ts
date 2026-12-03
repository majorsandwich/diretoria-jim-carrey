import { clamp } from "./math";
import { createRng, pickWeighted, poisson } from "./rng";
import { emptyStats } from "./scoring";
import type { Club, Fixture, Player, PlayerMatchStats, Position } from "./types";

export type SimulatedMatch = {
  fixture: Fixture;
  homeGoals: number;
  awayGoals: number;
  scorers: Array<{ playerId: string; clubId: string; assistId?: string }>;
};

export type SimulationResult = {
  matches: SimulatedMatch[];
  statsByPlayerId: Record<string, PlayerMatchStats>;
};

export type SimulatedWindow = {
  index: number;
  kickoff: string;
  fixtures: Fixture[];
  matches: SimulatedMatch[];
  statsByPlayerId: Record<string, PlayerMatchStats>;
};

export type WindowedSimulation = {
  windows: SimulatedWindow[];
  matches: SimulatedMatch[];
  statsByPlayerId: Record<string, PlayerMatchStats>;
};

const SCORER_WEIGHT: Record<Position, number> = {
  GOL: 0.01,
  LAT: 0.15,
  ZAG: 0.28,
  MEI: 0.95,
  ATA: 2.4,
};

const ASSIST_WEIGHT: Record<Position, number> = {
  GOL: 0.02,
  LAT: 0.55,
  ZAG: 0.18,
  MEI: 1.35,
  ATA: 1,
};

const SHOT_FACTOR: Record<Position, number> = {
  GOL: 0.02,
  LAT: 0.3,
  ZAG: 0.25,
  MEI: 0.9,
  ATA: 1.5,
};

const TACKLE_FACTOR: Record<Position, number> = {
  GOL: 0,
  LAT: 1.7,
  ZAG: 2.1,
  MEI: 1.25,
  ATA: 0.3,
};

export function simulateRound(args: {
  fixtures: Fixture[];
  players: Player[];
  clubsById: Record<string, Club>;
  seed: number;
}): SimulationResult {
  const { fixtures, players, clubsById, seed } = args;
  const rng = createRng(seed);

  const playersByClub = new Map<string, Player[]>();
  for (const player of players) {
    const list = playersByClub.get(player.clubId) ?? [];
    list.push(player);
    playersByClub.set(player.clubId, list);
  }

  const statsByPlayerId: Record<string, PlayerMatchStats> = {};
  const matches: SimulatedMatch[] = [];

  for (const fixture of fixtures) {
    const home = clubsById[fixture.homeClubId];
    const away = clubsById[fixture.awayClubId];
    if (!home || !away) continue;

    const homePlayers = playersByClub.get(home.id) ?? [];
    const awayPlayers = playersByClub.get(away.id) ?? [];

    const homeGoals = poisson(rng, clamp(1.35 * (home.strength / away.strength), 0.3, 3.4));
    const awayGoals = poisson(rng, clamp(1.1 * (away.strength / home.strength), 0.25, 3.2));

    const scorers: SimulatedMatch["scorers"] = [];

    const minutesByPlayer = new Map<string, number>();
    for (const player of [...homePlayers, ...awayPlayers]) {
      const availability = clamp(0.68 + player.star * 0.14, 0.6, 0.95);
      if (rng() >= availability) {
        minutesByPlayer.set(player.id, 0);
        continue;
      }
      minutesByPlayer.set(player.id, rng() < 0.8 ? 90 : 30 + Math.floor(rng() * 61));
    }

    const assignGoals = (clubId: string, squad: Player[], goals: number) => {
      const active = squad.filter((player) => (minutesByPlayer.get(player.id) ?? 0) > 0);

      for (let index = 0; index < goals; index += 1) {
        const scorer = pickWeighted(rng, active, (player) => SCORER_WEIGHT[player.position] * player.star);
        if (!scorer) continue;

        let assistId: string | undefined;
        if (rng() < 0.68) {
          const others = active.filter((player) => player.id !== scorer.id);
          const assist = pickWeighted(rng, others, (player) => ASSIST_WEIGHT[player.position] * player.star);
          assistId = assist?.id;
        }

        scorers.push({ playerId: scorer.id, clubId, assistId });
      }
    };

    assignGoals(home.id, homePlayers, homeGoals);
    assignGoals(away.id, awayPlayers, awayGoals);

    const buildStats = (player: Player, opponentGoals: number) => {
      const stats = emptyStats(player.id);
      const minutes = minutesByPlayer.get(player.id) ?? 0;
      stats.minutes = minutes;

      if (minutes === 0) {
        statsByPlayerId[player.id] = stats;
        return;
      }

      const goals = scorers.filter((entry) => entry.playerId === player.id).length;
      const assists = scorers.filter((entry) => entry.assistId === player.id).length;
      stats.goals = goals;
      stats.assists = assists;

      if (player.position === "GOL") {
        stats.saves = poisson(rng, 1.4 + opponentGoals * 1.1);
        stats.goalsConceded = opponentGoals;
        stats.cleanSheet = opponentGoals === 0;
        stats.penaltiesSaved = rng() < 0.012 ? 1 : 0;
      } else {
        const shotBase = SHOT_FACTOR[player.position] * (0.55 + player.star);
        const shotsOnTarget = Math.max(goals, poisson(rng, shotBase * 0.65));
        const shots = Math.max(shotsOnTarget, poisson(rng, shotBase));

        stats.shotsSaved = Math.max(0, shotsOnTarget - goals);
        stats.shotsOffTarget = Math.max(0, shots - shotsOnTarget);
        stats.hitWoodwork = rng() < 0.045 ? 1 : 0;
        stats.tackles = poisson(rng, TACKLE_FACTOR[player.position] * (0.55 + player.star * 0.5));
        stats.foulsCommitted = poisson(rng, 0.7 + (player.position === "ZAG" ? 0.5 : 0));
        stats.foulsSuffered = poisson(rng, 0.95);
        stats.offsides =
          player.position === "ATA"
            ? poisson(rng, 0.45)
            : player.position === "MEI"
              ? poisson(rng, 0.15)
              : 0;
        stats.penaltiesWon = rng() < 0.012 ? 1 : 0;
        stats.penaltiesConceded = rng() < 0.006 ? 1 : 0;
        stats.penaltiesMissedOut = rng() < 0.003 ? 1 : 0;
        stats.penaltiesMissedSaved = rng() < 0.003 ? 1 : 0;
        stats.penaltiesMissedWoodwork = rng() < 0.001 ? 1 : 0;
        stats.ownGoals = rng() < 0.004 ? 1 : 0;

        if (player.position === "LAT" || player.position === "ZAG") {
          stats.cleanSheet = opponentGoals === 0;
        }
      }

      stats.yellowCards = rng() < 0.11 ? 1 : 0;
      stats.redCards = rng() < 0.007 ? 1 : 0;
      statsByPlayerId[player.id] = stats;
    };

    for (const player of homePlayers) buildStats(player, awayGoals);
    for (const player of awayPlayers) buildStats(player, homeGoals);

    matches.push({ fixture, homeGoals, awayGoals, scorers });
  }

  return { matches, statsByPlayerId };
}

/**
 * Roda a rodada inteira e agrupa por janela de horário.
 * Jogos no mesmo kickoff entram juntos; janelas nunca se misturam.
 */
export function simulateWindowedRound(args: {
  fixtures: Fixture[];
  players: Player[];
  clubsById: Record<string, Club>;
  seed: number;
}): WindowedSimulation {
  const full = simulateRound(args);
  const playersById: Record<string, Player> = Object.fromEntries(
    args.players.map((player) => [player.id, player]),
  );

  const byKickoff = new Map<string, Fixture[]>();
  for (const fixture of args.fixtures) {
    const list = byKickoff.get(fixture.kickoff) ?? [];
    list.push(fixture);
    byKickoff.set(fixture.kickoff, list);
  }

  const windows: SimulatedWindow[] = [...byKickoff.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([kickoff, fixtures], index) => {
      const matchIds = new Set(fixtures.map((fixture) => fixture.id));
      const clubIds = new Set(
        fixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId]),
      );

      const statsByPlayerId: Record<string, PlayerMatchStats> = Object.fromEntries(
        Object.entries(full.statsByPlayerId).filter(([playerId]) =>
          clubIds.has(playersById[playerId]?.clubId ?? ""),
        ),
      );

      return {
        index,
        kickoff,
        fixtures,
        matches: full.matches.filter((match) => matchIds.has(match.fixture.id)),
        statsByPlayerId,
      };
    });

  return {
    windows,
    matches: full.matches,
    statsByPlayerId: full.statsByPlayerId,
  };
}
