"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { FORMATIONS } from "@/lib/domain/formations";
import { hasErrors, totalCost, validateLineup } from "@/lib/domain/lineup";
import { emptyStats, scorePlayer } from "@/lib/domain/scoring";
import { settleRound } from "@/lib/domain/settle";
import { simulateRound, type SimulatedMatch } from "@/lib/domain/simulation";
import { expectedScore, nextPrice, type PriceChange } from "@/lib/domain/pricing";
import { demandFor } from "@/lib/domain/demand";
import { BENCH_SLOTS, formationSlots } from "@/lib/domain/slots";
import type {
  FormationId,
  Lineup,
  RoundSettlement,
  ValidationIssue,
} from "@/lib/domain/types";
import { CLUBS_BY_ID, getRoundFixtures, PLAYERS, PLAYERS_BY_ID, SEASON } from "@/lib/data/seed";
import { cn, formatFutereais, formatNumber } from "@/lib/utils";

export type SquadState = {
  formation: FormationId;
  starters: (string | null)[];
  bench: (string | null)[];
  captainId: string | null;
  viceCaptainId: string | null;
};

export type Toast = {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
};

export type RoundPriceChange = PriceChange & {
  playerId: string;
};

export type RoundResult = {
  seed: number;
  round: number;
  matches: SimulatedMatch[];
  settlement: RoundSettlement;
  priceChanges: Record<string, RoundPriceChange>;
  topScorers: Array<{ playerId: string; points: number }>;
};

type GameContextValue = {
  squad: SquadState;
  lineup: Lineup | null;
  issues: ValidationIssue[];
  spent: number;
  remaining: number;
  filledCount: number;
  isComplete: boolean;
  isValid: boolean;
  roundResult: RoundResult | null;
  seed: number;
  setSeed: (seed: number) => void;
  setFormation: (formation: FormationId) => void;
  assignPlayer: (playerId: string, area: "starters" | "bench", index: number) => void;
  assignToFirstSlot: (playerId: string) => void;
  removePlayer: (area: "starters" | "bench", index: number) => void;
  setCaptain: (id: string) => void;
  setVice: (id: string) => void;
  resetSquad: () => void;
  simulate: (seed?: number) => boolean;
  notify: (message: string, tone?: Toast["tone"]) => void;
};

const GameContext = createContext<GameContextValue | null>(null);
const STORAGE_KEY = "djc:squad:v1";

export function emptySquad(formation: FormationId = "4-3-3"): SquadState {
  return {
    formation,
    starters: Array<string | null>(11).fill(null),
    bench: Array<string | null>(5).fill(null),
    captainId: null,
    viceCaptainId: null,
  };
}

function selectedIds(squad: SquadState) {
  return [...squad.starters, ...squad.bench].filter((id): id is string => Boolean(id));
}

function toLineup(squad: SquadState): Lineup | null {
  const starters = squad.starters.filter((id): id is string => Boolean(id));
  const bench = squad.bench.filter((id): id is string => Boolean(id));

  if (starters.length !== 11 || bench.length !== 5 || !squad.captainId || !squad.viceCaptainId) {
    return null;
  }

  return {
    formation: squad.formation,
    starters,
    bench,
    captainId: squad.captainId,
    viceCaptainId: squad.viceCaptainId,
  };
}

function isValidSquadShape(value: unknown): value is SquadState {
  if (!value || typeof value !== "object") return false;
  const squad = value as Partial<SquadState>;

  if (typeof squad.formation !== "string" || !(squad.formation in FORMATIONS)) return false;
  if (!Array.isArray(squad.starters) || squad.starters.length !== 11) return false;
  if (!Array.isArray(squad.bench) || squad.bench.length !== 5) return false;

  const ids = [...squad.starters, ...squad.bench];
  if (
    !ids.every(
      (id) => id === null || (typeof id === "string" && Boolean(PLAYERS_BY_ID[id])),
    )
  ) {
    return false;
  }

  if (
    squad.captainId !== null &&
    (typeof squad.captainId !== "string" || !PLAYERS_BY_ID[squad.captainId])
  ) {
    return false;
  }

  if (
    squad.viceCaptainId !== null &&
    (typeof squad.viceCaptainId !== "string" || !PLAYERS_BY_ID[squad.viceCaptainId])
  ) {
    return false;
  }

  return true;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [squad, setSquad] = useState<SquadState>(() => emptySquad());
  const [seed, setSeedState] = useState(2027);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const notify = useCallback((message: string, tone: Toast["tone"] = "info") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidSquadShape(parsed)) setSquad(parsed);
      }
    } catch {
      // localStorage indisponível: segue com o time vazio
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(squad));
    } catch {
      // sem persistência
    }
  }, [squad, hydrated]);

  const lineup = useMemo(() => toLineup(squad), [squad]);
  const issues = useMemo(
    () => (lineup ? validateLineup(lineup, PLAYERS_BY_ID) : []),
    [lineup],
  );
  const selected = useMemo(() => selectedIds(squad), [squad]);
  const spent = useMemo(() => totalCost(selected, PLAYERS_BY_ID), [selected]);
  const remaining = Math.max(0, SEASON.budget - spent);
  const filledCount = selected.length;
  const isComplete = filledCount === 16;
  const isValid = Boolean(lineup) && !hasErrors(issues);

  const assignPlayer = useCallback(
    (playerId: string, area: "starters" | "bench", index: number) => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) {
        notify("Jogador não encontrado.", "error");
        return;
      }

      if (selectedIds(squad).includes(playerId)) {
        notify("Esse jogador já está no seu time.", "error");
        return;
      }

      const cost = totalCost(selectedIds(squad), PLAYERS_BY_ID);
      if (cost + player.price > SEASON.budget) {
        notify(
          `Orçamento insuficiente. Restam ${formatFutereais(SEASON.budget - cost)}.`,
          "error",
        );
        return;
      }

      const slots = area === "starters" ? formationSlots(squad.formation) : BENCH_SLOTS;
      const slot = slots[index];
      const target = area === "starters" ? squad.starters : squad.bench;

      if (!slot || target[index]) return;

      if (!slot.positions.includes(player.position)) {
        notify(`Essa vaga é de ${slot.label}.`, "error");
        return;
      }

      const next: SquadState =
        area === "starters"
          ? {
              ...squad,
              starters: squad.starters.map((id, position) =>
                position === index ? playerId : id,
              ),
            }
          : {
              ...squad,
              bench: squad.bench.map((id, position) =>
                position === index ? playerId : id,
              ),
            };

      if (area === "starters") {
        if (!next.captainId) next.captainId = playerId;
        else if (!next.viceCaptainId) next.viceCaptainId = playerId;
      }

      setSquad(next);
      notify(`${player.name} entrou no time.`, "success");
    },
    [squad, notify],
  );

  const assignToFirstSlot = useCallback(
    (playerId: string) => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) return;

      const starters = formationSlots(squad.formation);
      const starterIndex = starters.findIndex(
        (slot, index) =>
          !squad.starters[index] && slot.positions.includes(player.position),
      );

      if (starterIndex >= 0) {
        assignPlayer(playerId, "starters", starterIndex);
        return;
      }

      const benchIndex = BENCH_SLOTS.findIndex(
        (slot, index) => !squad.bench[index] && slot.positions.includes(player.position),
      );

      if (benchIndex >= 0) {
        assignPlayer(playerId, "bench", benchIndex);
        return;
      }

      notify("Sem vaga compatível. Remova alguém ou troque a formação.", "error");
    },
    [squad, assignPlayer, notify],
  );

  const removePlayer = useCallback(
    (area: "starters" | "bench", index: number) => {
      const target = area === "starters" ? squad.starters : squad.bench;
      const id = target[index];
      if (!id) return;

      setSquad((current) => {
        const next: SquadState =
          area === "starters"
            ? {
                ...current,
                starters: current.starters.map((value, position) =>
                  position === index ? null : value,
                ),
              }
            : {
                ...current,
                bench: current.bench.map((value, position) =>
                  position === index ? null : value,
                ),
              };

        if (next.captainId === id) next.captainId = null;
        if (next.viceCaptainId === id) next.viceCaptainId = null;
        return next;
      });
    },
    [squad],
  );

  const setCaptain = useCallback((id: string) => {
    setSquad((current) => {
      if (!current.starters.includes(id)) return current;
      const previousCaptain = current.captainId;

      return {
        ...current,
        captainId: id,
        viceCaptainId:
          current.viceCaptainId === id ? previousCaptain : current.viceCaptainId,
      };
    });
  }, []);

  const setVice = useCallback((id: string) => {
    setSquad((current) => {
      if (!current.starters.includes(id) || id === current.captainId) return current;
      return { ...current, viceCaptainId: id };
    });
  }, []);

  const setFormation = useCallback(
    (formation: FormationId) => {
      setSquad(emptySquad(formation));
      setRoundResult(null);
      notify(`Formação ${formation} selecionada. Escale o time novamente.`, "info");
    },
    [notify],
  );

  const resetSquad = useCallback(() => {
    setSquad(emptySquad(squad.formation));
    setRoundResult(null);
    notify("Time limpo. Comece de novo quando quiser.", "info");
  }, [squad.formation, notify]);

  const setSeed = useCallback((value: number) => {
    setSeedState(value);
  }, []);

  const simulate = useCallback(
    (customSeed?: number) => {
      const activeSeed = customSeed ?? seed;
      const currentLineup = toLineup(squad);

      if (!currentLineup) {
        notify("Complete os 16 jogadores e defina capitão e vice.", "error");
        return false;
      }

      const validation = validateLineup(currentLineup, PLAYERS_BY_ID);
      const firstError = validation.find((issue) => issue.severity === "error");
      if (firstError) {
        notify(firstError.message, "error");
        return false;
      }

      const simulation = simulateRound({
        fixtures: getRoundFixtures(1),
        players: PLAYERS,
        clubsById: CLUBS_BY_ID,
        seed: activeSeed,
      });

      const settlement = settleRound({
        lineup: currentLineup,
        playersById: PLAYERS_BY_ID,
        statsByPlayerId: simulation.statsByPlayerId,
      });

      const priceChanges: Record<string, RoundPriceChange> = {};
      for (const id of selectedIds(squad)) {
        const player = PLAYERS_BY_ID[id];
        if (!player) continue;

        const stats = simulation.statsByPlayerId[id] ?? emptyStats(id);
        const score = scorePlayer(stats, player.position);
        const change = nextPrice({
          currentPrice: player.price,
          score,
          expectedScore: expectedScore(player.position, player.price),
          demand: demandFor(id),
        });

        priceChanges[id] = { playerId: id, ...change };
      }

      const topScorers = Object.values(simulation.statsByPlayerId)
        .map((stats) => {
          const player = PLAYERS_BY_ID[stats.playerId];
          return player
            ? { playerId: player.id, points: scorePlayer(stats, player.position) }
            : null;
        })
        .filter((entry): entry is { playerId: string; points: number } => entry !== null)
        .sort((a, b) => b.points - a.points)
        .slice(0, 10);

      setSeedState(activeSeed);
      setRoundResult({
        seed: activeSeed,
        round: 1,
        matches: simulation.matches,
        settlement,
        priceChanges,
        topScorers,
      });
      notify(`Rodada simulada: ${formatNumber(settlement.total, 1)} pontos.`, "success");
      return true;
    },
    [squad, seed, notify],
  );

  const value: GameContextValue = {
    squad,
    lineup,
    issues,
    spent,
    remaining,
    filledCount,
    isComplete,
    isValid,
    roundResult,
    seed,
    setSeed,
    setFormation,
    assignPlayer,
    assignToFirstSlot,
    removePlayer,
    setCaptain,
    setVice,
    resetSquad,
    simulate,
    notify,
  };

  const toastTone = {
    success: "border-lime/30 bg-[#13200f] text-lime",
    error: "border-danger/30 bg-[#201010] text-danger",
    info: "border-line-strong bg-surface text-ink-soft",
  };

  return (
    <GameContext.Provider value={value}>
      {children}
      {toast ? (
        <div
          role="status"
          className={cn(
            "fixed bottom-20 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border px-4 py-3 text-xs shadow-card lg:bottom-6",
            toastTone[toast.tone],
          )}
        >
          {toast.message}
        </div>
      ) : null}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame precisa estar dentro de GameProvider.");
  return context;
}
