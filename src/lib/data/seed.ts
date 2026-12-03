import { roundTo } from "@/lib/domain/math";
import { initialPrice } from "@/lib/domain/pricing";
import type {
  Club,
  Fixture,
  Player,
  PlayerSeasonStats,
  PlayerStatus,
  Position,
  ScoutLabel,
} from "@/lib/domain/types";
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

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

const SCOUTS_BY_POSITION: Record<Position, ScoutLabel[]> = {
  GOL: ["Defesas", "SG"],
  LAT: ["Desarmes", "Assistências"],
  ZAG: ["SG", "Desarmes"],
  MEI: ["Assistências", "Finalizações"],
  ATA: ["Gols", "Finalizações"],
};

const AVERAGE_BASE: Record<Position, number> = {
  GOL: 4.8,
  LAT: 4.9,
  ZAG: 5,
  MEI: 5.7,
  ATA: 6.1,
};

function seasonStatsFor(
  playerId: string,
  position: Position,
  star: number,
): PlayerSeasonStats {
  const hash = hashString(playerId);
  const average = roundTo(AVERAGE_BASE[position] + star * 1.4 + (hash % 18) / 10, 1);
  const total = roundTo(average * 30 + (hash % 35), 1);
  const last = roundTo(Math.max(0, average + (((hash >> 3) % 9) - 4) * 0.6), 1);
  const scouts = SCOUTS_BY_POSITION[position];

  return {
    average,
    total,
    last,
    topScout: scouts[hash % scouts.length],
    scoutCounts: {
      goals: Math.round(average * 0.35 + (hash % 5)),
      assists: Math.round(average * 0.22 + ((hash >> 3) % 4)),
      tackles: Math.round(average * 0.75 + ((hash >> 5) % 9)),
      saves:
        position === "GOL"
          ? Math.round(average * 0.8 + ((hash >> 7) % 7))
          : 0,
      cleanSheets:
        position === "GOL" || position === "LAT" || position === "ZAG"
          ? Math.round(average * 0.18 + ((hash >> 9) % 3))
          : 0,
      shots: Math.round(average * 0.55 + ((hash >> 11) % 6)),
    },
  };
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
    const id = `${club.id}-${slug(name)}`;

    return {
      id,
      name,
      clubId: club.id,
      position,
      price: initialPrice(position, club.strength, star),
      status: statusFor(index),
      star,
      seasonStats: seasonStatsFor(id, position, star),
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
