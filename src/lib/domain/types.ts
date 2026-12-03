export const POSITIONS = ["GOL", "LAT", "ZAG", "MEI", "ATA"] as const;

export type Position = (typeof POSITIONS)[number];

export type PlayerStatus = "PROVAVEL" | "DUVIDA" | "SUSPENSO" | "LESIONADO" | "FORA";

export type FormationId =
  | "3-4-3"
  | "3-5-2"
  | "4-2-4"
  | "4-3-3"
  | "4-4-2"
  | "4-5-1"
  | "5-2-3"
  | "5-3-2"
  | "5-4-1";

export type Club = {
  id: string;
  name: string;
  short: string;
  strength: number;
  colors: [string, string];
};

export type ScoutLabel =
  | "Gols"
  | "Assistências"
  | "Desarmes"
  | "Defesas"
  | "SG"
  | "Finalizações";

export type ScoutCounts = {
  goals: number;
  assists: number;
  tackles: number;
  saves: number;
  cleanSheets: number;
  shots: number;
};

export type PlayerSeasonStats = {
  average: number;
  total: number;
  last: number;
  topScout: ScoutLabel;
  scoutCounts: ScoutCounts;
};

export type Player = {
  id: string;
  name: string;
  clubId: string;
  position: Position;
  price: number;
  status: PlayerStatus;
  star: number;
  seasonStats: PlayerSeasonStats;
};

export type Fixture = {
  id: string;
  round: number;
  homeClubId: string;
  awayClubId: string;
  kickoff: string;
};

export type PlayerMatchStats = {
  playerId: string;
  minutes: number;
  goals: number;
  assists: number;
  shotsSaved: number;
  shotsOffTarget: number;
  hitWoodwork: number;
  tackles: number;
  foulsCommitted: number;
  foulsSuffered: number;
  offsides: number;
  penaltiesMissedOut: number;
  penaltiesMissedSaved: number;
  penaltiesMissedWoodwork: number;
  penaltiesWon: number;
  penaltiesConceded: number;
  penaltiesSaved: number;
  saves: number;
  ownGoals: number;
  goalsConceded: number;
  cleanSheet: boolean;
  yellowCards: number;
  redCards: number;
};

export type Lineup = {
  formation: FormationId;
  starters: string[];
  bench: string[];
  captainId: string;
  viceCaptainId: string;
};

export type ValidationIssue = {
  code: string;
  message: string;
  severity: "error" | "warning";
};

export type SubstitutionRecord = {
  outId: string;
  inId: string;
  kind: "manual";
};

export type ScoredPlayer = {
  playerId: string;
  points: number;
  multiplier: 1 | 2;
  finalPoints: number;
};

export type RoundSettlement = {
  lineup: Lineup;
  doubledPlayerId: string | null;
  players: ScoredPlayer[];
  total: number;
};
