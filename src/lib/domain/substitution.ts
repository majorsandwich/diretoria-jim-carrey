import { hasErrors, validateStartingXI } from "./lineup";
import { scorePlayer } from "./scoring";
import type {
  Lineup,
  Player,
  PlayerMatchStats,
  SubstitutionRecord,
  ValidationIssue,
} from "./types";

export const MAX_MANUAL_SUBSTITUTIONS = 3;

export type SubstitutionCheck = {
  lineup: Lineup;
  error: string | null;
  issues: ValidationIssue[];
};

export function applyManualSubstitution(args: {
  lineup: Lineup;
  outId: string;
  inId: string;
  playersById: Record<string, Player>;
  lockedPlayerIds?: Iterable<string>;
  usedSubstitutions: number;
  maxSubstitutions?: number;
}): SubstitutionCheck {
  const {
    lineup,
    outId,
    inId,
    playersById,
    usedSubstitutions,
    maxSubstitutions = MAX_MANUAL_SUBSTITUTIONS,
  } = args;

  const locked = new Set(args.lockedPlayerIds ?? []);

  if (usedSubstitutions >= maxSubstitutions) {
    return {
      lineup,
      error: `Você já usou as ${maxSubstitutions} substituições da rodada.`,
      issues: [],
    };
  }

  if (!lineup.starters.includes(outId)) {
    return { lineup, error: "O jogador que sai precisa estar entre os titulares.", issues: [] };
  }

  if (!lineup.bench.includes(inId)) {
    return { lineup, error: "O jogador que entra precisa estar no banco.", issues: [] };
  }

  if (locked.has(inId)) {
    return {
      lineup,
      error: "O jogador que entra já começou a jogar e não pode mais ser escalado.",
      issues: [],
    };
  }

  if (outId === lineup.captainId) {
    return {
      lineup,
      error: "O capitão não pode ser substituído manualmente. Se ele não jogar, o banco cobre.",
      issues: [],
    };
  }

  const starters = lineup.starters.map((id) => (id === outId ? inId : id));
  const bench = lineup.bench.filter((id) => id !== inId);
  const issues = validateStartingXI(lineup.formation, starters, playersById);

  if (hasErrors(issues)) {
    return {
      lineup,
      error: issues.find((issue) => issue.severity === "error")?.message ?? "Substituição inválida.",
      issues,
    };
  }

  return {
    lineup: { ...lineup, starters, bench },
    error: null,
    issues,
  };
}

export function autoSubstitute(args: {
  lineup: Lineup;
  playersById: Record<string, Player>;
  statsByPlayerId: Record<string, PlayerMatchStats>;
}): { lineup: Lineup; substitutions: SubstitutionRecord[] } {
  const { lineup, playersById, statsByPlayerId } = args;
  let starters = [...lineup.starters];
  let bench = [...lineup.bench];
  const substitutions: SubstitutionRecord[] = [];

  const order: Array<Lineup["starters"][number] | string> = [];
  const byPosition = { GOL: 0, LAT: 1, ZAG: 2, MEI: 3, ATA: 4 } as const;

  const outIds = [...starters].sort((a, b) => {
    const pa = playersById[a]?.position ?? "MEI";
    const pb = playersById[b]?.position ?? "MEI";
    return byPosition[pa] - byPosition[pb];
  });

  for (const outId of outIds) {
    if ((statsByPlayerId[outId]?.minutes ?? 0) > 0) continue;

    const candidates = bench
      .filter((id) => (statsByPlayerId[id]?.minutes ?? 0) > 0)
      .sort((a, b) => {
        const playerA = playersById[a];
        const playerB = playersById[b];
        const scoreA = playerA ? scorePlayer(statsByPlayerId[a] ?? emptyFor(a), playerA.position) : 0;
        const scoreB = playerB ? scorePlayer(statsByPlayerId[b] ?? emptyFor(b), playerB.position) : 0;
        return scoreB - scoreA;
      });

    for (const inId of candidates) {
      const nextStarters = starters.map((id) => (id === outId ? inId : id));
      const issues = validateStartingXI(lineup.formation, nextStarters, playersById);
      if (hasErrors(issues)) continue;

      starters = nextStarters;
      bench = bench.filter((id) => id !== inId);
      substitutions.push({
        outId,
        inId,
        kind: "auto",
        reason: "Não entrou em campo (0 minutos).",
      });
      break;
    }
  }

  return {
    lineup: { ...lineup, starters, bench },
    substitutions,
  };
}

function emptyFor(playerId: string): PlayerMatchStats {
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

export function resolveDoubledPlayer(args: {
  starters: string[];
  captainId: string;
  viceCaptainId: string;
  statsByPlayerId: Record<string, PlayerMatchStats>;
}): string | null {
  const { starters, captainId, viceCaptainId, statsByPlayerId } = args;

  const captainPlayed = starters.includes(captainId) && (statsByPlayerId[captainId]?.minutes ?? 0) > 0;
  if (captainPlayed) return captainId;

  const vicePlayed =
    starters.includes(viceCaptainId) && (statsByPlayerId[viceCaptainId]?.minutes ?? 0) > 0;
  if (vicePlayed) return viceCaptainId;

  return null;
}
