import { CLUBS_BY_ID, FIXTURES, PLAYERS_BY_ID } from "./seed";
import type { Fixture } from "@/lib/domain/types";

export type RoundWindow = {
  kickoff: string;
  fixtures: Fixture[];
};

export function getPlayerFixture(playerId: string, round = 1): Fixture | null {
  const player = PLAYERS_BY_ID[playerId];
  if (!player) return null;

  return (
    FIXTURES.find(
      (fixture) =>
        fixture.round === round &&
        (fixture.homeClubId === player.clubId || fixture.awayClubId === player.clubId),
    ) ?? null
  );
}

export function getPlayerOpponent(playerId: string, round = 1) {
  const fixture = getPlayerFixture(playerId, round);
  const player = PLAYERS_BY_ID[playerId];
  if (!fixture || !player) return null;

  const opponentId =
    fixture.homeClubId === player.clubId ? fixture.awayClubId : fixture.homeClubId;

  return CLUBS_BY_ID[opponentId] ?? null;
}

export function getRoundWindows(round = 1): RoundWindow[] {
  const byKickoff = new Map<string, Fixture[]>();

  for (const fixture of FIXTURES) {
    if (fixture.round !== round) continue;
    const list = byKickoff.get(fixture.kickoff) ?? [];
    list.push(fixture);
    byKickoff.set(fixture.kickoff, list);
  }

  return [...byKickoff.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([kickoff, fixtures]) => ({ kickoff, fixtures }));
}
