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
import {
  simulateWindowedRound,
  type SimulatedMatch,
  type SimulatedWindow,
} from "@/lib/domain/simulation";
import { expectedScore, nextPrice, type PriceChange } from "@/lib/domain/pricing";
import { demandFor } from "@/lib/domain/demand";
import { applyManualSubstitution } from "@/lib/domain/substitution";
import { BENCH_SLOTS, formationSlots } from "@/lib/domain/slots";
import { roundTo } from "@/lib/domain/math";
import type {
  FormationId,
  Lineup,
  PlayerMatchStats,
  RoundSettlement,
  SubstitutionRecord,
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

export type SeasonRoundSummary = {
  round: number;
  points: number;
  subs: number;
  at: string;
};

export type SeasonState = {
  version: 1;
  round: number;
  cash: number;
  prices: Record<string, number>;
  squad: SquadState;
  history: SeasonRoundSummary[];
};

export type LiveRound = {
  round: number;
  seed: number;
  windows: SimulatedWindow[];
  revealed: number;
  statsByPlayerId: Record<string, PlayerMatchStats>;
  matches: SimulatedMatch[];
  lineup: Lineup;
  subs: SubstitutionRecord[];
  finished: boolean;
};

type GameContextValue = {
  squad: SquadState;
  lineup: Lineup | null;
  issues: ValidationIssue[];
  cash: number;
  squadValue: number;
  patrimony: number;
  spent: number;
  remaining: number;
  filledCount: number;
  isComplete: boolean;
  isValid: boolean;
  seasonRound: number;
  history: SeasonRoundSummary[];
  round: LiveRound | null;
  roundSettlement: RoundSettlement | null;
  priceChanges: Record<string, RoundPriceChange>;
  lockedPlayerIds: Set<string>;
  currentWindow: SimulatedWindow | null;
  seed: number;
  priceOf: (playerId: string) => number;
  setSeed: (seed: number) => void;
  setSeasonRound: (round: number) => void;
  resetSeason: () => void;
  finishRound: () => boolean;
  setFormation: (formation: FormationId) => void;
  assignPlayer: (playerId: string, area: "starters" | "bench", index: number) => boolean;
  assignToArea: (
    playerId: string,
    area: "starters" | "bench",
    preferredIndex?: number,
  ) => boolean;
  assignToFirstSlot: (playerId: string) => boolean;
  removePlayer: (area: "starters" | "bench", index: number) => void;
  movePlayer: (playerId: string, targetArea: "starters" | "bench") => boolean;
  setCaptain: (id: string) => void;
  setVice: (id: string) => void;
  resetSquad: () => void;
  startRound: (seed?: number) => boolean;
  advanceWindow: () => void;
  applyRoundSub: (outId: string, inId: string) => boolean;
  resetRound: () => void;
  notify: (message: string, tone?: Toast["tone"]) => void;
};

const GameContext = createContext<GameContextValue | null>(null);
const STORAGE_KEY = "djc:season:v1";

const SEED_PRICES: Record<string, number> = Object.fromEntries(
  PLAYERS.map((player) => [player.id, player.price]),
);

export function emptySquad(formation: FormationId = "4-3-3"): SquadState {
  return {
    formation,
    starters: Array<string | null>(11).fill(null),
    bench: Array<string | null>(5).fill(null),
    captainId: null,
    viceCaptainId: null,
  };
}

function createSeason(): SeasonState {
  return {
    version: 1,
    round: 1,
    cash: SEASON.budget,
    prices: { ...SEED_PRICES },
    squad: emptySquad(),
    history: [],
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

function isValidSeasonShape(value: unknown): value is SeasonState {
  if (!value || typeof value !== "object") return false;
  const season = value as Partial<SeasonState>;

  if (season.version !== 1) return false;
  if (typeof season.round !== "number" || season.round < 1 || season.round > 38) return false;
  if (
    typeof season.cash !== "number" ||
    !Number.isFinite(season.cash) ||
    season.cash < 0
  ) {
    return false;
  }
  if (!season.prices || typeof season.prices !== "object") return false;
  if (!isValidSquadShape(season.squad)) return false;
  if (!Array.isArray(season.history)) return false;

  return true;
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [season, setSeason] = useState<SeasonState>(() => createSeason());
  const [seed, setSeedState] = useState(2027);
  const [round, setRound] = useState<LiveRound | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const notify = useCallback((message: string, tone: Toast["tone"] = "info") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidSeasonShape(parsed)) {
          setSeason({
            ...parsed,
            prices: { ...SEED_PRICES, ...parsed.prices },
          });
        }
      }
    } catch {
      // localStorage indisponível: segue com a temporada inicial
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(season));
    } catch {
      // sem persistência
    }
  }, [season, hydrated]);

  const squad = season.squad;
  const cash = season.cash;
  const seasonRound = season.round;

  const priceOf = useCallback(
    (playerId: string) => season.prices[playerId] ?? PLAYERS_BY_ID[playerId]?.price ?? 0,
    [season.prices],
  );

  const lineup = useMemo(() => toLineup(squad), [squad]);
  const issues = useMemo(
    () => (lineup ? validateLineup(lineup, PLAYERS_BY_ID) : []),
    [lineup],
  );
  const selected = useMemo(() => selectedIds(squad), [squad]);
  const squadValue = useMemo(
    () => roundTo(selected.reduce((total, id) => total + priceOf(id), 0), 1),
    [selected, priceOf],
  );
  const patrimony = roundTo(cash + squadValue, 1);
  const filledCount = selected.length;
  const isComplete = filledCount === 16;
  const isValid = Boolean(lineup) && !hasErrors(issues);

  const roundSettlement = useMemo(
    () =>
      round
        ? settleRound({
            lineup: round.lineup,
            playersById: PLAYERS_BY_ID,
            statsByPlayerId: round.statsByPlayerId,
          })
        : null,
    [round],
  );

  const lockedPlayerIds = useMemo(() => {
    if (!round) return new Set<string>();

    const revealedFixtures = round.windows
      .slice(0, round.revealed)
      .flatMap((window) => window.fixtures);
    const clubIds = new Set(
      revealedFixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId]),
    );

    return new Set(
      PLAYERS.filter((player) => clubIds.has(player.clubId)).map((player) => player.id),
    );
  }, [round]);

  const currentWindow = round ? (round.windows[round.revealed] ?? null) : null;

  const priceChanges = useMemo(() => {
    if (!round) return {};

    const changes: Record<string, RoundPriceChange> = {};
    for (const id of selectedIds(squad)) {
      const player = PLAYERS_BY_ID[id];
      if (!player) continue;

      const stats = round.statsByPlayerId[id];
      if (!stats) continue;

      const score = scorePlayer(stats, player.position);
      const currentPrice = priceOf(id);
      const change = nextPrice({
        currentPrice,
        score,
        expectedScore: expectedScore(player.position, currentPrice),
        demand: demandFor(id),
      });

      changes[id] = { playerId: id, ...change };
    }

    return changes;
  }, [round, squad, priceOf]);

  const assignPlayer = useCallback(
    (playerId: string, area: "starters" | "bench", index: number): boolean => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) {
        notify("Jogador não encontrado.", "error");
        return false;
      }

      if (selectedIds(squad).includes(playerId)) {
        notify("Esse jogador já está no seu time.", "error");
        return false;
      }

      const price = priceOf(playerId);
      if (price > cash) {
        notify(`Caixa insuficiente. Você tem ${formatFutereais(cash)}.`, "error");
        return false;
      }

      const slots = area === "starters" ? formationSlots(squad.formation) : BENCH_SLOTS;
      const slot = slots[index];
      const target = area === "starters" ? squad.starters : squad.bench;

      if (!slot || target[index]) return false;

      if (!slot.positions.includes(player.position)) {
        notify(`Essa vaga é de ${slot.label}.`, "error");
        return false;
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

      setSeason((current) => ({
        ...current,
        cash: roundTo(current.cash - price, 1),
        squad: next,
      }));
      if (round) setRound(null);
      notify(`${player.name} entrou no time por ${formatFutereais(price)}.`, "success");
      return true;
    },
    [squad, cash, round, priceOf, notify],
  );

  const assignToArea = useCallback(
    (playerId: string, area: "starters" | "bench", preferredIndex?: number): boolean => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) return false;

      const slots = area === "starters" ? formationSlots(squad.formation) : BENCH_SLOTS;
      const target = area === "starters" ? squad.starters : squad.bench;

      let index = -1;
      if (
        preferredIndex !== undefined &&
        !target[preferredIndex] &&
        slots[preferredIndex]?.positions.includes(player.position)
      ) {
        index = preferredIndex;
      }

      if (index < 0) {
        index = slots.findIndex(
          (slot, position) =>
            !target[position] && slot.positions.includes(player.position),
        );
      }

      if (index < 0) {
        notify(
          `Sem vaga de ${area === "starters" ? "titular" : "reserva"} para ${player.position}.`,
          "error",
        );
        return false;
      }

      return assignPlayer(playerId, area, index);
    },
    [squad, assignPlayer, notify],
  );

  const assignToFirstSlot = useCallback(
    (playerId: string): boolean => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) return false;

      const starters = formationSlots(squad.formation);
      const starterIndex = starters.findIndex(
        (slot, index) => !squad.starters[index] && slot.positions.includes(player.position),
      );
      if (starterIndex >= 0) return assignPlayer(playerId, "starters", starterIndex);

      const benchIndex = BENCH_SLOTS.findIndex(
        (slot, index) => !squad.bench[index] && slot.positions.includes(player.position),
      );
      if (benchIndex >= 0) return assignPlayer(playerId, "bench", benchIndex);

      notify("Sem vaga compatível. Remova alguém ou troque a formação.", "error");
      return false;
    },
    [squad, assignPlayer, notify],
  );

  const removePlayer = useCallback(
    (area: "starters" | "bench", index: number) => {
      const target = area === "starters" ? squad.starters : squad.bench;
      const id = target[index];
      if (!id) return;

      const refund = priceOf(id);
      setSeason((current) => {
        const currentTarget =
          area === "starters" ? current.squad.starters : current.squad.bench;
        const nextSquad: SquadState =
          area === "starters"
            ? {
                ...current.squad,
                starters: currentTarget.map((value, position) =>
                  position === index ? null : value,
                ),
              }
            : {
                ...current.squad,
                bench: currentTarget.map((value, position) =>
                  position === index ? null : value,
                ),
              };

        if (nextSquad.captainId === id) nextSquad.captainId = null;
        if (nextSquad.viceCaptainId === id) nextSquad.viceCaptainId = null;

        return {
          ...current,
          cash: roundTo(current.cash + refund, 1),
          squad: nextSquad,
        };
      });

      if (round) setRound(null);
    },
    [squad, round, priceOf],
  );

  const movePlayer = useCallback(
    (playerId: string, targetArea: "starters" | "bench"): boolean => {
      const player = PLAYERS_BY_ID[playerId];
      if (!player) return false;

      const sourceArea = squad.starters.includes(playerId)
        ? "starters"
        : squad.bench.includes(playerId)
          ? "bench"
          : null;
      if (!sourceArea) return false;
      if (sourceArea === targetArea) return true;

      const targetSlots =
        targetArea === "starters" ? formationSlots(squad.formation) : BENCH_SLOTS;
      const target = targetArea === "starters" ? squad.starters : squad.bench;
      const targetIndex = targetSlots.findIndex(
        (slot, index) => !target[index] && slot.positions.includes(player.position),
      );

      if (targetIndex < 0) {
        notify(
          `Sem vaga de ${targetArea === "starters" ? "titular" : "reserva"} para ${player.position}.`,
          "error",
        );
        return false;
      }

      const sourceIndex =
        sourceArea === "starters"
          ? squad.starters.indexOf(playerId)
          : squad.bench.indexOf(playerId);
      const next: SquadState = {
        ...squad,
        starters:
          sourceArea === "starters"
            ? squad.starters.map((id, index) => (index === sourceIndex ? null : id))
            : squad.starters,
        bench:
          sourceArea === "bench"
            ? squad.bench.map((id, index) => (index === sourceIndex ? null : id))
            : squad.bench,
      };

      if (targetArea === "starters") {
        next.starters = next.starters.map((id, index) =>
          index === targetIndex ? playerId : id,
        );
      } else {
        next.bench = next.bench.map((id, index) =>
          index === targetIndex ? playerId : id,
        );
      }

      if (next.captainId === playerId) next.captainId = null;
      if (next.viceCaptainId === playerId) next.viceCaptainId = null;

      setSeason((current) => ({ ...current, squad: next }));
      if (round) setRound(null);
      notify(
        `${player.name} agora é ${targetArea === "starters" ? "titular" : "reserva"}.`,
        "success",
      );
      return true;
    },
    [squad, round, notify],
  );

  const setCaptain = useCallback(
    (id: string) => {
      setSeason((current) => {
        if (!current.squad.starters.includes(id)) return current;
        const previousCaptain = current.squad.captainId;

        return {
          ...current,
          squad: {
            ...current.squad,
            captainId: id,
            viceCaptainId:
              current.squad.viceCaptainId === id
                ? previousCaptain
                : current.squad.viceCaptainId,
          },
        };
      });
      if (round) setRound(null);
    },
    [round],
  );

  const setVice = useCallback(
    (id: string) => {
      setSeason((current) => {
        if (
          !current.squad.starters.includes(id) ||
          id === current.squad.captainId
        ) {
          return current;
        }
        return { ...current, squad: { ...current.squad, viceCaptainId: id } };
      });
      if (round) setRound(null);
    },
    [round],
  );

  const setFormation = useCallback(
    (formation: FormationId) => {
      setSeason((current) => ({
        ...current,
        cash: roundTo(current.cash + squadValue, 1),
        squad: emptySquad(formation),
      }));
      setRound(null);
      notify(`Formação ${formation} selecionada. O elenco foi devolvido ao caixa.`, "info");
    },
    [squadValue, notify],
  );

  const resetSquad = useCallback(() => {
    setSeason((current) => ({
      ...current,
      cash: roundTo(current.cash + squadValue, 1),
      squad: emptySquad(current.squad.formation),
    }));
    setRound(null);
    notify("Time limpo. O valor dos jogadores voltou para o caixa.", "info");
  }, [squadValue, notify]);

  const setSeasonRound = useCallback(
    (value: number) => {
      const nextRound = Math.min(38, Math.max(1, Math.round(value)));
      setSeason((current) => ({ ...current, round: nextRound }));
      setRound(null);
      notify(`Rodada atual definida para ${nextRound}.`, "info");
    },
    [notify],
  );

  const resetSeason = useCallback(() => {
    setSeason(createSeason());
    setRound(null);
    notify("Temporada reiniciada: F$ 1.000 e preços iniciais.", "info");
  }, [notify]);

  const setSeed = useCallback((value: number) => {
    setSeedState(value);
  }, []);

  const startRound = useCallback(
    (customSeed?: number) => {
      if (seasonRound > 38) {
        notify("Temporada concluída. Reinicie a temporada para jogar de novo.", "error");
        return false;
      }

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

      const simulation = simulateWindowedRound({
        fixtures: getRoundFixtures(seasonRound),
        players: PLAYERS,
        clubsById: CLUBS_BY_ID,
        seed: activeSeed,
      });

      setSeedState(activeSeed);
      setRound({
        round: seasonRound,
        seed: activeSeed,
        windows: simulation.windows,
        revealed: 0,
        statsByPlayerId: {},
        matches: [],
        lineup: currentLineup,
        subs: [],
        finished: false,
      });
      notify(
        `Rodada ${seasonRound} iniciada: ${simulation.windows.length} janelas de horário.`,
        "info",
      );
      return true;
    },
    [seasonRound, squad, seed, notify],
  );

  const advanceWindow = useCallback(() => {
    setRound((current) => {
      if (!current || current.finished) return current;

      const nextWindow = current.windows[current.revealed];
      if (!nextWindow) return { ...current, finished: true };

      const revealed = current.revealed + 1;

      return {
        ...current,
        revealed,
        statsByPlayerId: {
          ...current.statsByPlayerId,
          ...nextWindow.statsByPlayerId,
        },
        matches: [...current.matches, ...nextWindow.matches],
        finished: revealed >= current.windows.length,
      };
    });
  }, []);

  const applyRoundSub = useCallback(
    (outId: string, inId: string): boolean => {
      if (!round) {
        notify("Inicie a rodada primeiro.", "error");
        return false;
      }

      if (round.finished) {
        notify("A rodada já terminou.", "error");
        return false;
      }

      if (round.revealed === 0) {
        notify(
          "As substituições passam a valer depois da primeira janela. Antes disso, ajuste a escalação.",
          "error",
        );
        return false;
      }

      const outStats = round.statsByPlayerId[outId];
      const outLocked = lockedPlayerIds.has(outId);
      const allowCaptainOut =
        outId === round.lineup.captainId &&
        outLocked &&
        (outStats?.minutes ?? 0) === 0;

      const result = applyManualSubstitution({
        lineup: round.lineup,
        outId,
        inId,
        playersById: PLAYERS_BY_ID,
        lockedPlayerIds,
        usedSubstitutions: round.subs.length,
        allowCaptainOut,
      });

      if (result.error) {
        notify(result.error, "error");
        return false;
      }

      setRound({
        ...round,
        lineup: result.lineup,
        subs: [...round.subs, { outId, inId, kind: "manual" }],
      });
      notify("Substituição feita.", "success");
      return true;
    },
    [round, lockedPlayerIds, notify],
  );

  const resetRound = useCallback(() => {
    setRound(null);
  }, []);

  const finishRound = useCallback(() => {
    if (!round?.finished) {
      notify("Termine a rodada antes de aplicar o resultado.", "error");
      return false;
    }

    const nextPrices: Record<string, number> = { ...season.prices };

    for (const player of PLAYERS) {
      const stats = round.statsByPlayerId[player.id] ?? emptyStats(player.id);
      const score = scorePlayer(stats, player.position);
      const currentPrice = nextPrices[player.id] ?? player.price;
      const change = nextPrice({
        currentPrice,
        score,
        expectedScore: expectedScore(player.position, currentPrice),
        demand: demandFor(player.id),
      });
      nextPrices[player.id] = change.newPrice;
    }

    const summary: SeasonRoundSummary = {
      round: round.round,
      points: roundSettlement?.total ?? 0,
      subs: round.subs.length,
      at: new Date().toISOString(),
    };

    setSeason((current) => ({
      ...current,
      prices: nextPrices,
      round: Math.min(38, current.round + 1),
      history: [...current.history, summary].slice(-38),
    }));
    setRound(null);
    notify(
      `Rodada ${round.round} aplicada: preços atualizados e rodada ${Math.min(
        38,
        seasonRound + 1,
      )} liberada.`,
      "success",
    );
    return true;
  }, [round, roundSettlement, season.prices, seasonRound, notify]);

  const value: GameContextValue = {
    squad,
    lineup,
    issues,
    cash,
    squadValue,
    patrimony,
    spent: squadValue,
    remaining: cash,
    filledCount,
    isComplete,
    isValid,
    seasonRound,
    history: season.history,
    round,
    roundSettlement,
    priceChanges,
    lockedPlayerIds,
    currentWindow,
    seed,
    priceOf,
    setSeed,
    setSeasonRound,
    resetSeason,
    finishRound,
    setFormation,
    assignPlayer,
    assignToArea,
    assignToFirstSlot,
    removePlayer,
    movePlayer,
    setCaptain,
    setVice,
    resetSquad,
    startRound,
    advanceWindow,
    applyRoundSub,
    resetRound,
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
