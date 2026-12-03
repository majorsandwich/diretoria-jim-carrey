import { hasErrors, validateStartingXI } from "./lineup";
import type { Lineup, Player, PlayerMatchStats, ValidationIssue } from "./types";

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
  allowCaptainOut?: boolean;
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

  if (inId === outId) {
    return { lineup, error: "Escolha jogadores diferentes.", issues: [] };
  }

  if (locked.has(inId)) {
    return {
      lineup,
      error: "O jogador que entra já começou a jogar e não pode mais ser escalado.",
      issues: [],
    };
  }

  if (outId === lineup.captainId && !args.allowCaptainOut) {
    return {
      lineup,
      error:
        "O capitão só pode ser substituído depois que o time dele jogar e ele fizer 0 minutos. Se não jogar, o vice assume o ×2 e quem entrar não dobra.",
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

export function resolveDoubledPlayer(args: {
  starters: string[];
  captainId: string;
  viceCaptainId: string;
  statsByPlayerId: Record<string, PlayerMatchStats>;
}): string | null {
  const { starters, captainId, viceCaptainId, statsByPlayerId } = args;

  const captainPlayed =
    starters.includes(captainId) && (statsByPlayerId[captainId]?.minutes ?? 0) > 0;
  if (captainPlayed) return captainId;

  const vicePlayed =
    starters.includes(viceCaptainId) && (statsByPlayerId[viceCaptainId]?.minutes ?? 0) > 0;
  if (vicePlayed) return viceCaptainId;

  return null;
}
