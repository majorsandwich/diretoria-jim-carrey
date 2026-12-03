import { roundTo } from "./math";
import { emptyStats, scorePlayer } from "./scoring";
import { autoSubstitute, resolveDoubledPlayer } from "./substitution";
import type {
  Lineup,
  Player,
  PlayerMatchStats,
  RoundSettlement,
  ScoredPlayer,
} from "./types";

export function settleRound(args: {
  lineup: Lineup;
  playersById: Record<string, Player>;
  statsByPlayerId: Record<string, PlayerMatchStats>;
}): RoundSettlement {
  const { lineup, playersById, statsByPlayerId } = args;

  const auto = autoSubstitute({ lineup, playersById, statsByPlayerId });

  const doubledPlayerId = resolveDoubledPlayer({
    starters: auto.lineup.starters,
    captainId: lineup.captainId,
    viceCaptainId: lineup.viceCaptainId,
    statsByPlayerId,
  });

  const players: ScoredPlayer[] = auto.lineup.starters
    .map((playerId) => {
      const player = playersById[playerId];
      if (!player) return null;

      const stats = statsByPlayerId[playerId] ?? emptyStats(playerId);
      const points = scorePlayer(stats, player.position);
      const multiplier = playerId === doubledPlayerId ? 2 : 1;

      return {
        playerId,
        points,
        multiplier,
        finalPoints: roundTo(points * multiplier, 2),
      } satisfies ScoredPlayer;
    })
    .filter((entry): entry is ScoredPlayer => entry !== null);

  const total = roundTo(
    players.reduce((sum, player) => sum + player.finalPoints, 0),
    2,
  );

  return {
    lineup: auto.lineup,
    autoSubstitutions: auto.substitutions,
    doubledPlayerId,
    players,
    total,
  };
}
