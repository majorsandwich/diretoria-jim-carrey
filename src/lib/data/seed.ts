import { initialPrice } from "@/lib/domain/pricing";
import type { Club, Fixture, Player, PlayerStatus } from "@/lib/domain/types";
import { CLUB_SEEDS } from "./clubs";
import { generateFixtures } from "./fixtures";

function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function statusFor(index: number): PlayerStatus {
  if (index > 0 && index % 37 === 11) return "LESIONADO";
  if (index > 0 && index % 53 === 17) return "SUSPENSO";
  if (index > 0 && index % 23 === 5) return "DUVIDA";
  return "PROVAVEL";
}

export const CLUBS: Club[] = CLUB_SEEDS.map(({ players: _players, ...club }) => club);

export const CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  CLUBS.map((club) => [club.id, club]),
);

let playerIndex = 0;

export const PLAYERS: Player[] = CLUB_SEEDS.flatMap((club) =>
  club.players.map(([name, position, star = 1]) => {
    const index = playerIndex;
    playerIndex += 1;

    return {
      id: `${club.id}-${slug(name)}`,
      name,
      clubId: club.id,
      position,
      price: initialPrice(position, club.strength, star),
      status: statusFor(index),
      star,
    };
  }),
);

export const PLAYERS_BY_ID: Record<string, Player> = Object.fromEntries(
  PLAYERS.map((player) => [player.id, player]),
);

export const FIXTURES: Fixture[] = generateFixtures(CLUBS);

export const SEASON = {
  id: "brasileirao-2027",
  name: "Brasileirão 2027",
  rounds: 38,
  clubs: CLUBS.length,
  budget: 1000,
} as const;

export function getRoundFixtures(round: number) {
  return FIXTURES.filter((fixture) => fixture.round === round);
}
