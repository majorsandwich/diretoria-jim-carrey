import { FORMATIONS, isValidDefenseComposition } from "./formations";
import type {
  FormationId,
  Lineup,
  Player,
  Position,
  ValidationIssue,
} from "./types";

export const SQUAD_SIZE = 16;
export const STARTERS_SIZE = 11;
export const BENCH_SIZE = 5;
export const DEFAULT_BUDGET = 1000;

export function roundMoney(value: number) {
  return Math.round(value * 10) / 10;
}

export function totalCost(playerIds: string[], playersById: Record<string, Player>) {
  return roundMoney(
    playerIds.reduce((total, id) => total + (playersById[id]?.price ?? 0), 0),
  );
}

export function positionCounts(
  playerIds: string[],
  playersById: Record<string, Player>,
): Record<Position, number> {
  const counts: Record<Position, number> = { GOL: 0, LAT: 0, ZAG: 0, MEI: 0, ATA: 0 };
  for (const id of playerIds) {
    const player = playersById[id];
    if (player) counts[player.position] += 1;
  }
  return counts;
}

function error(code: string, message: string): ValidationIssue {
  return { code, message, severity: "error" };
}

function warning(code: string, message: string): ValidationIssue {
  return { code, message, severity: "warning" };
}

export function validateStartingXI(
  formationId: FormationId,
  starterIds: string[],
  playersById: Record<string, Player>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const formation = FORMATIONS[formationId];

  if (starterIds.length !== STARTERS_SIZE) {
    issues.push(error("starters_size", `A escalação precisa ter ${STARTERS_SIZE} titulares.`));
  }

  if (new Set(starterIds).size !== starterIds.length) {
    issues.push(error("duplicate_starters", "Há jogadores repetidos entre os titulares."));
  }

  const missing = starterIds.filter((id) => !playersById[id]);
  if (missing.length > 0) {
    issues.push(error("unknown_player", "A escalação contém jogadores desconhecidos."));
  }

  const counts = positionCounts(starterIds, playersById);

  if (counts.GOL !== 1) {
    issues.push(error("goalkeeper_count", "É obrigatório ter exatamente 1 goleiro entre os titulares."));
  }

  const defenders = counts.LAT + counts.ZAG;
  if (defenders !== formation.defenders) {
    issues.push(
      error(
        "defenders_count",
        `A formação ${formationId} exige ${formation.defenders} defensores (LAT + ZAG).`,
      ),
    );
  } else if (!isValidDefenseComposition(defenders, counts.LAT, counts.ZAG)) {
    issues.push(
      error(
        "defense_composition",
        defenders === 3
          ? "Com 3 atrás, é preciso ter 2 zagueiros e no máximo 1 lateral."
          : defenders === 4
            ? "Com 4 atrás, é preciso ter 2 zagueiros e 2 laterais."
            : "Com 5 atrás, é preciso ter 3 zagueiros e 2 laterais.",
      ),
    );
  }

  if (counts.MEI !== formation.midfielders) {
    issues.push(
      error(
        "midfielders_count",
        `A formação ${formationId} exige ${formation.midfielders} meio-campistas.`,
      ),
    );
  }

  if (counts.ATA !== formation.attackers) {
    issues.push(
      error(
        "attackers_count",
        `A formação ${formationId} exige ${formation.attackers} atacantes.`,
      ),
    );
  }

  return issues;
}

export function validateLineup(
  lineup: Lineup,
  playersById: Record<string, Player>,
  budget = DEFAULT_BUDGET,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const allIds = [...lineup.starters, ...lineup.bench];

  if (lineup.starters.length !== STARTERS_SIZE) {
    issues.push(error("starters_size", `A escalação precisa ter ${STARTERS_SIZE} titulares.`));
  }

  if (lineup.bench.length !== BENCH_SIZE) {
    issues.push(error("bench_size", `O banco precisa ter ${BENCH_SIZE} reservas.`));
  }

  if (allIds.length !== SQUAD_SIZE) {
    issues.push(error("squad_size", `O elenco precisa ter ${SQUAD_SIZE} jogadores.`));
  }

  if (new Set(allIds).size !== allIds.length) {
    issues.push(error("duplicate_player", "O mesmo jogador não pode aparecer duas vezes."));
  }

  const benchCounts = positionCounts(lineup.bench, playersById);
  for (const position of ["GOL", "LAT", "ZAG", "MEI", "ATA"] as const) {
    if (benchCounts[position] !== 1) {
      issues.push(
        error(
          "bench_position",
          `O banco precisa ter exatamente 1 ${position}. Hoje tem ${benchCounts[position]}.`,
        ),
      );
    }
  }

  issues.push(...validateStartingXI(lineup.formation, lineup.starters, playersById));

  const cost = totalCost(allIds, playersById);
  if (cost > budget) {
    issues.push(
      error(
        "budget",
        `O elenco custa F$ ${cost.toFixed(1)} e passa do orçamento de F$ ${budget.toFixed(1)}.`,
      ),
    );
  }

  if (!lineup.starters.includes(lineup.captainId)) {
    issues.push(error("captain_starter", "O capitão precisa estar entre os titulares."));
  }

  if (!lineup.starters.includes(lineup.viceCaptainId)) {
    issues.push(error("vice_starter", "O vice-capitão precisa estar entre os titulares."));
  }

  if (lineup.captainId === lineup.viceCaptainId) {
    issues.push(error("captain_vice_same", "O capitão e o vice precisam ser jogadores diferentes."));
  }

  const statusById = new Map<string, Player>();
  for (const id of allIds) {
    const player = playersById[id];
    if (player) statusById.set(id, player);
  }

  if (lineup.starters.includes(lineup.captainId)) {
    const captain = playersById[lineup.captainId];
    if (captain && captain.status !== "PROVAVEL") {
      issues.push(
        warning("captain_status", `O capitão está com status ${captain.status.toLowerCase()}.`),
      );
    }
  }

  for (const id of lineup.starters) {
    const player = playersById[id];
    if (player && (player.status === "LESIONADO" || player.status === "SUSPENSO" || player.status === "FORA")) {
      issues.push(
        warning(
          "starter_unavailable",
          `${player.name} está ${player.status.toLowerCase()} e pode não pontuar.`,
        ),
      );
    }
  }

  return issues;
}

export function hasErrors(issues: ValidationIssue[]) {
  return issues.some((issue) => issue.severity === "error");
}
