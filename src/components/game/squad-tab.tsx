"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Filter,
  PiggyBank,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { Badge, Button, Card, SectionLabel } from "@/components/ui";
import { CLUBS, CLUBS_BY_ID, PLAYERS, PLAYERS_BY_ID, SEASON } from "@/lib/data/seed";
import {
  getPlayerFixture,
  getPlayerOpponent,
  getRoundWindows,
} from "@/lib/data/schedule";
import { FORMATIONS, FORMATION_IDS } from "@/lib/domain/formations";
import { BENCH_SLOTS, formationSlots, type Slot } from "@/lib/domain/slots";
import type { Player, PlayerStatus } from "@/lib/domain/types";
import { cn, formatFutereais, formatKickoff } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Kit } from "./kit";
import { BenchCard, PitchBoard } from "./pitch-board";
import { Crest, StatusBadge } from "./player-card";

type Area = "starters" | "bench";

type PickerState = {
  area: Area;
  index: number;
  slot: Slot;
};

type SelectedPlayer = {
  area: Area;
  index: number;
  playerId: string;
};

type SortValue = "price-desc" | "price-asc" | "average" | "total" | "last" | "scout";

type PickerFilters = {
  club: string;
  status: "TODOS" | PlayerStatus;
  sort: SortValue;
};

const FILTERS_KEY = "djc:picker-filters:v1";
const DEFAULT_FILTERS: PickerFilters = {
  club: "TODOS",
  status: "TODOS",
  sort: "average",
};

const STATUS_FILTERS: Array<"TODOS" | PlayerStatus> = [
  "TODOS",
  "PROVAVEL",
  "DUVIDA",
  "LESIONADO",
  "SUSPENSO",
  "FORA",
];

const SORTS = [
  { value: "price-desc", label: "Maior preço" },
  { value: "price-asc", label: "Menor preço" },
  { value: "average", label: "Média de pontos" },
  { value: "total", label: "Total de pontos" },
  { value: "last", label: "Última rodada" },
  { value: "scout", label: "Scout" },
] as const;

function readFilters(): PickerFilters {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = window.localStorage.getItem(FILTERS_KEY);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as Partial<PickerFilters>;
    return {
      club: typeof parsed.club === "string" ? parsed.club : "TODOS",
      status:
        typeof parsed.status === "string" && STATUS_FILTERS.includes(parsed.status as never)
          ? (parsed.status as "TODOS" | PlayerStatus)
          : "TODOS",
      sort:
        typeof parsed.sort === "string" && SORTS.some((item) => item.value === parsed.sort)
          ? (parsed.sort as SortValue)
          : "average",
    };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function SquadTab({ onStarted }: { onStarted: () => void }) {
  const {
    squad,
    issues,
    cash,
    squadValue,
    patrimony,
    filledCount,
    isComplete,
    isValid,
    round,
    seasonRound,
    setSeasonRound,
    setFormation,
    setCaptain,
    setVice,
    removePlayer,
    resetSquad,
    resetSeason,
    startRound,
    resetRound,
    seed,
    setSeed,
  } = useGame();

  const [picker, setPicker] = useState<PickerState | null>(null);
  const [selected, setSelected] = useState<SelectedPlayer | null>(null);
  const closePicker = useCallback(() => setPicker(null), []);
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");
  const benchFilled = squad.bench.filter(Boolean).length;
  const selectedPlayer = selected ? PLAYERS_BY_ID[selected.playerId] : null;

  const handleStart = () => {
    if (startRound(seed)) onStarted();
  };

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <SectionLabel>Escalação</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Monte o time. Escolha o capitão.
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            Clique em um jogador para definir capitão, 2º capitão ou remover. Clique em uma
            vaga vazia para contratar. Cada card mostra o clube, o confronto e o horário.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isValid ? "lime" : "gold"}>
            {isValid ? "Escalação válida" : `${filledCount} / 16 escalados`}
          </Badge>
          <Badge tone="default">Rodada {seasonRound} / 38</Badge>
          <Button variant="secondary" size="sm" onClick={resetSquad}>
            Limpar time
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_0.55fr]">
        <div className="min-w-0 space-y-3">
          <Card className="min-w-0 overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-lime" />
                <span className="font-display text-sm font-bold">{squad.formation}</span>
                <span className="text-[11px] text-muted">
                  {FORMATIONS[squad.formation].label}
                </span>
              </div>
              <span className="hidden text-[10px] text-muted sm:block">
                Trava jogador por jogador no apito
              </span>
            </div>

            <div className="border-b border-line px-2 py-2">
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                {FORMATION_IDS.map((formation) => (
                  <button
                    key={formation}
                    type="button"
                    onClick={() => setFormation(formation)}
                    className={cn(
                      "h-8 shrink-0 rounded-md border px-2.5 font-mono text-[10.5px] font-semibold transition",
                      squad.formation === formation
                        ? "border-lime/40 bg-lime/10 text-lime"
                        : "border-line bg-ink/[0.04] text-muted hover:text-ink",
                    )}
                  >
                    {formation}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 sm:p-4">
              <PitchBoard
                formation={squad.formation}
                starters={squad.starters}
                round={seasonRound}
                mode="squad"
                captainId={squad.captainId}
                secondCaptainId={squad.viceCaptainId}
                selectedPlayerId={selected?.playerId ?? null}
                onPlayerClick={(playerId, index) =>
                  setSelected({ area: "starters", index, playerId })
                }
                onEmptyClick={(index, slot) =>
                  setPicker({ area: "starters", index, slot })
                }
              />
            </div>
          </Card>

          <Card className="p-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="field-label">Banco</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  1 por posição · sem substituição automática
                </p>
              </div>
              <Badge tone={benchFilled === 5 ? "lime" : "default"}>{benchFilled} / 5</Badge>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:gap-3 sm:overflow-x-auto sm:pb-1">
              {BENCH_SLOTS.map((slot, index) => {
                const id = squad.bench[index];
                const player = id ? PLAYERS_BY_ID[id] : null;

                if (!player) {
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setPicker({ area: "bench", index, slot })}
                      className="flex min-h-[96px] w-full shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-ink/[0.03] p-2 text-center transition hover:border-lime/40 sm:w-[132px]"
                    >
                      <Plus className="h-4 w-4 text-muted" />
                      <span className="text-[9px] uppercase tracking-wide text-muted">
                        {slot.label}
                      </span>
                    </button>
                  );
                }

                return (
                  <BenchCard
                    key={slot.id}
                    player={player}
                    round={seasonRound}
                    mode="squad"
                    locked={false}
                    points={0}
                    pending={false}
                    selected={
                      selected?.area === "bench" && selected.index === index
                    }
                    onClick={() =>
                      setSelected({ area: "bench", index, playerId: player.id })
                    }
                  />
                );
              })}
            </div>
          </Card>

          {selectedPlayer && selected ? (
            <Card className="flex flex-col gap-2 border-gold/30 bg-gold/[0.045] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <Kit clubId={selectedPlayer.clubId} size="md" />
                <div>
                  <p className="text-sm font-semibold">{selectedPlayer.name}</p>
                  <p className="text-[10px] text-muted">
                    {CLUBS_BY_ID[selectedPlayer.clubId]?.name} · {selectedPlayer.position} ·{" "}
                    {selected.area === "starters" ? "titular" : "reserva"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant={squad.captainId === selectedPlayer.id ? "primary" : "secondary"}
                  disabled={selected.area !== "starters"}
                  onClick={() => setCaptain(selectedPlayer.id)}
                >
                  Capitão
                </Button>
                <Button
                  size="sm"
                  variant={
                    squad.viceCaptainId === selectedPlayer.id ? "primary" : "secondary"
                  }
                  disabled={
                    selected.area !== "starters" ||
                    squad.captainId === selectedPlayer.id
                  }
                  onClick={() => setVice(selectedPlayer.id)}
                >
                  2º capitão
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    removePlayer(selected.area, selected.index);
                    setSelected(null);
                  }}
                >
                  Remover
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
                  Fechar
                </Button>
              </div>
            </Card>
          ) : null}

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="field-label">Agenda da rodada {seasonRound}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  A ordem importa: quem joga primeiro trava primeiro
                </p>
              </div>
              <Clock className="h-4 w-4 text-lime" />
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {getRoundWindows(seasonRound).map((window, index) => (
                <div
                  key={window.kickoff}
                  className="rounded-lg border border-line bg-ink/[0.03] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] text-lime">
                      {formatKickoff(window.kickoff, true)}
                    </p>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-muted">
                      Janela {index + 1}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {window.fixtures
                      .map(
                        (fixture) =>
                          `${CLUBS_BY_ID[fixture.homeClubId]?.short} × ${
                            CLUBS_BY_ID[fixture.awayClubId]?.short
                          }`,
                      )
                      .join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <aside className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">Finanças</p>
              <PiggyBank className="h-4 w-4 text-gold" />
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-ink/[0.03] p-2.5">
                <p className="text-[9px] uppercase tracking-wide text-muted">Caixa</p>
                <p className="mt-1 font-display text-lg font-extrabold text-lime">
                  {formatFutereais(cash)}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-ink/[0.03] p-2.5">
                <p className="text-[9px] uppercase tracking-wide text-muted">Elenco</p>
                <p className="mt-1 font-display text-lg font-extrabold">
                  {formatFutereais(squadValue)}
                </p>
              </div>
            </div>

            <div className="mt-2 rounded-lg border border-gold/25 bg-gold/[0.045] p-2.5">
              <p className="text-[9px] uppercase tracking-wide text-muted">Patrimônio</p>
              <p className="mt-1 font-display text-xl font-extrabold text-gold">
                {formatFutereais(patrimony)}
              </p>
            </div>

            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-lime transition-all duration-500"
                style={{
                  width: `${Math.min(100, (squadValue / Math.max(1, patrimony)) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-1 text-[10px] text-muted">
              {filledCount} / 16 jogadores · preços atualizados após cada rodada
            </p>
          </Card>

          <Card className="p-4">
            <p className="field-label">Capitão e 2º capitão</p>
            <div className="mt-2 space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Capitão (×2)</span>
                <span className="truncate font-medium text-gold">
                  {squad.captainId ? PLAYERS_BY_ID[squad.captainId]?.name : "selecione no campo"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">2º capitão</span>
                <span className="truncate font-medium text-ink-soft">
                  {squad.viceCaptainId
                    ? PLAYERS_BY_ID[squad.viceCaptainId]?.name
                    : "selecione no campo"}
                </span>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">
              O capitão que entra em campo fica travado. Se não jogar, o 2º capitão dobra.
              Quem entrar no lugar nunca herda o ×2.
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">Validação</p>
              {isValid ? (
                <CheckCircle2 className="h-4 w-4 text-lime" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-gold" />
              )}
            </div>

            <div className="mt-2 space-y-2 text-[11px] leading-relaxed">
              {!isComplete ? (
                <p className="text-muted">
                  Faltam {16 - filledCount} jogadores para completar o elenco.
                </p>
              ) : null}

              {isComplete && (!squad.captainId || !squad.viceCaptainId) ? (
                <p className="text-gold">
                  Defina o capitão e o 2º capitão clicando nos jogadores.
                </p>
              ) : null}

              {errors.map((issue) => (
                <p key={issue.code} className="flex gap-1.5 text-danger">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                  {issue.message}
                </p>
              ))}

              {warnings.map((issue) => (
                <p key={issue.code} className="flex gap-1.5 text-gold">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                  {issue.message}
                </p>
              ))}

              {isValid && errors.length === 0 ? (
                <p className="flex gap-1.5 text-lime">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
                  Escalação pronta para a rodada.
                </p>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-2 p-4">
            {round ? (
              <>
                <p className="text-[11px] text-muted">
                  Rodada em andamento · janela {round.revealed} de {round.windows.length}
                </p>
                <Button className="w-full" onClick={onStarted}>
                  <Sparkles className="h-4 w-4" /> Ir para a rodada
                </Button>
                <Button variant="secondary" className="w-full" onClick={resetRound}>
                  Reiniciar rodada
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="season-round" className="text-[11px] text-muted">
                    Rodada
                  </label>
                  <div className="relative flex-1">
                    <select
                      id="season-round"
                      value={seasonRound}
                      onChange={(event) => setSeasonRound(Number(event.target.value))}
                      className="h-9 w-full appearance-none rounded-lg border border-line bg-bg/60 px-2 pr-7 text-[12px] text-ink-soft outline-none focus:border-lime/40"
                    >
                      {Array.from({ length: 38 }, (_, index) => index + 1).map((value) => (
                        <option key={value} value={value}>
                          Rodada {value}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
                  </div>
                </div>

                <Button className="w-full" onClick={handleStart} disabled={!isValid}>
                  <Sparkles className="h-4 w-4" /> Iniciar rodada {seasonRound}
                </Button>

                <div className="flex items-center gap-2">
                  <label htmlFor="seed" className="text-[11px] text-muted">
                    Seed
                  </label>
                  <input
                    id="seed"
                    type="number"
                    value={seed}
                    onChange={(event) => setSeed(Number(event.target.value) || 2027)}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-bg/60 px-2 font-mono text-[11px] outline-none focus:border-lime/40"
                  />
                </div>

                <p className="text-[10px] leading-relaxed text-muted">
                  A rodada avança por janela de horário. Você tem 3 substituições manuais,
                  sem substituição automática.
                </p>

                <button
                  type="button"
                  onClick={resetSeason}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-[10.5px] text-muted transition hover:border-danger/30 hover:text-danger"
                >
                  <RotateCcw className="h-3 w-3" /> Começar de novo (F$ 1.000)
                </button>
              </>
            )}
          </Card>
        </aside>
      </div>

      {picker ? (
        <PlayerPicker picker={picker} round={seasonRound} onClose={closePicker} />
      ) : null}
    </div>
  );
}

function PlayerPicker({
  picker,
  round,
  onClose,
}: {
  picker: PickerState;
  round: number;
  onClose: () => void;
}) {
  const { squad, cash, priceOf, assignToArea, movePlayer } = useGame();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<PickerFilters>(readFilters);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
    } catch {
      // sem persistência
    }
  }, [filters]);

  const selected = useMemo(
    () =>
      new Set(
        [...squad.starters, ...squad.bench].filter((id): id is string => Boolean(id)),
      ),
    [squad],
  );

  const clubs = useMemo(
    () => [...CLUBS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [],
  );

  const list = useMemo(() => {
    const term = query.trim().toLowerCase();

    const filtered = PLAYERS.filter((player) => {
      if (!picker.slot.positions.includes(player.position)) return false;
      if (filters.club !== "TODOS" && player.clubId !== filters.club) return false;
      if (filters.status !== "TODOS" && player.status !== filters.status) return false;

      if (term) {
        const clubName = CLUBS_BY_ID[player.clubId]?.name.toLowerCase() ?? "";
        if (!player.name.toLowerCase().includes(term) && !clubName.includes(term)) {
          return false;
        }
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (filters.sort === "price-asc") return priceOf(a.id) - priceOf(b.id);
      if (filters.sort === "price-desc") return priceOf(b.id) - priceOf(a.id);
      if (filters.sort === "total") return b.seasonStats.total - a.seasonStats.total;
      if (filters.sort === "last") return b.seasonStats.last - a.seasonStats.last;
      if (filters.sort === "scout") return a.seasonStats.topScout.localeCompare(b.seasonStats.topScout);
      return b.seasonStats.average - a.seasonStats.average;
    });

    return filtered;
  }, [picker.slot, query, filters, priceOf]);

  const canPlace = (player: Player, area: Area) => {
    const slots = area === "starters" ? formationSlots(squad.formation) : BENCH_SLOTS;
    const target = area === "starters" ? squad.starters : squad.bench;
    return slots.some(
      (slot, index) => !target[index] && slot.positions.includes(player.position),
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Escolher ${picker.slot.label}`}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-line bg-bg shadow-card sm:max-h-[86vh] sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="field-label">Escolher jogador</p>
            <p className="font-display text-base font-bold">
              {picker.slot.label} · {picker.area === "starters" ? "titular" : "reserva"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:text-ink"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 border-b border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome ou clube..."
              className="h-11 w-full rounded-xl border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-lime/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
              <select
                value={filters.club}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, club: event.target.value }))
                }
                aria-label="Filtrar por clube"
                className="h-10 w-full appearance-none rounded-lg border border-line bg-bg/60 pl-7 pr-6 text-[11px] text-ink-soft outline-none focus:border-lime/40"
              >
                <option value="TODOS">Todos os clubes</option>
                {clubs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            </div>

            <div className="relative">
              <select
                value={filters.status}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    status: event.target.value as "TODOS" | PlayerStatus,
                  }))
                }
                aria-label="Filtrar por status"
                className="h-10 w-full appearance-none rounded-lg border border-line bg-bg/60 px-2 pr-6 text-[11px] text-ink-soft outline-none focus:border-lime/40"
              >
                {STATUS_FILTERS.map((value) => (
                  <option key={value} value={value}>
                    {value === "TODOS" ? "Todos os status" : value.toLowerCase()}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            </div>

            <div className="relative col-span-2 sm:col-span-1">
              <select
                value={filters.sort}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    sort: event.target.value as SortValue,
                  }))
                }
                aria-label="Ordenar"
                className="h-10 w-full appearance-none rounded-lg border border-line bg-bg/60 px-2 pr-6 text-[11px] text-ink-soft outline-none focus:border-lime/40"
              >
                {SORTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>{list.length} disponíveis</span>
            <span>Caixa: {formatFutereais(cash)}</span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {list.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              Nenhum jogador disponível com esses filtros.
            </p>
          ) : (
            list.map((player) => {
              const price = priceOf(player.id);
              const isStarter = squad.starters.includes(player.id);
              const isBench = squad.bench.includes(player.id);
              const isPicked = isStarter || isBench;
              const canAfford = price <= cash;
              const canStart = canAfford && canPlace(player, "starters");
              const canBench = canAfford && canPlace(player, "bench");
              const fixture = getPlayerFixture(player.id, round);
              const opponent = getPlayerOpponent(player.id, round);
              const isHome = fixture?.homeClubId === player.clubId;
              const expanded = expandedId === player.id;

              return (
                <div
                  key={player.id}
                  className={cn(
                    "mb-2 rounded-xl border p-3 transition",
                    isPicked
                      ? "border-lime/25 bg-lime/[0.035]"
                      : "border-line bg-ink/[0.03] hover:border-lime/20",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Kit clubId={player.clubId} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold">{player.name}</p>
                        <StatusBadge status={player.status} />
                        {isPicked ? (
                          <Badge tone="lime">
                            {isStarter ? "Titular" : "Reserva"}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-muted">
                        {CLUBS_BY_ID[player.clubId]?.short} ·{" "}
                        <span className={isHome ? "text-lime" : "text-ink-soft"}>
                          {isHome ? "Casa" : "Fora"}
                        </span>
                        {fixture
                          ? ` · ${formatKickoff(fixture.kickoff, true)}${
                              opponent ? ` vs ${opponent.short}` : ""
                            }`
                          : ""}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-[13px] text-lime">
                      {formatFutereais(price)}
                    </p>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div className="rounded-md border border-line bg-ink/[0.03] px-2 py-1.5">
                      <p className="text-[9px] uppercase tracking-wide text-muted">Média</p>
                      <p className="font-display text-sm font-bold">
                        {player.seasonStats.average.toFixed(1)}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-ink/[0.03] px-2 py-1.5">
                      <p className="text-[9px] uppercase tracking-wide text-muted">Total</p>
                      <p className="font-display text-sm font-bold">
                        {player.seasonStats.total.toFixed(0)}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-ink/[0.03] px-2 py-1.5">
                      <p className="text-[9px] uppercase tracking-wide text-muted">Última</p>
                      <p className="font-display text-sm font-bold">
                        {player.seasonStats.last.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : player.id)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted transition hover:text-ink"
                    >
                      Scouts
                      <ChevronDown
                        className={cn("h-3 w-3 transition", expanded && "rotate-180")}
                      />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={
                          isStarter || (!isPicked && !canStart) || !canStart
                        }
                        onClick={() => {
                          if (isBench) movePlayer(player.id, "starters");
                          else if (!isPicked) {
                            assignToArea(
                              player.id,
                              "starters",
                              picker.area === "starters" ? picker.index : undefined,
                            );
                          }
                        }}
                        className={cn(
                          "inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[10.5px] font-semibold transition",
                          isStarter
                            ? "cursor-default bg-lime/15 text-lime opacity-60"
                            : "bg-lime text-bg hover:bg-[#c9ff6a] disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-muted",
                        )}
                      >
                        {isStarter ? "Titular ✓" : "Titular"}
                      </button>
                      <button
                        type="button"
                        disabled={isBench || (!isPicked && !canBench) || !canBench}
                        onClick={() => {
                          if (isStarter) movePlayer(player.id, "bench");
                          else if (!isPicked) {
                            assignToArea(
                              player.id,
                              "bench",
                              picker.area === "bench" ? picker.index : undefined,
                            );
                          }
                        }}
                        className={cn(
                          "inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-[10.5px] font-semibold transition",
                          isBench
                            ? "cursor-default border-lime/25 bg-lime/10 text-lime opacity-70"
                            : "border-line-strong text-ink-soft hover:border-lime/40 disabled:cursor-not-allowed disabled:border-line disabled:text-muted/50",
                        )}
                      >
                        {isBench ? "Reserva ✓" : "Reserva"}
                      </button>
                    </div>
                  </div>

                  {!isPicked && !canAfford ? (
                    <p className="mt-1 text-[9px] text-danger">Sem caixa</p>
                  ) : null}

                  {expanded ? (
                    <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-ink/[0.03] p-2 sm:grid-cols-6">
                      {[
                        ["Gols", player.seasonStats.scoutCounts.goals],
                        ["Assist.", player.seasonStats.scoutCounts.assists],
                        ["Desarmes", player.seasonStats.scoutCounts.tackles],
                        ["Defesas", player.seasonStats.scoutCounts.saves],
                        ["SG", player.seasonStats.scoutCounts.cleanSheets],
                        ["Finaliz.", player.seasonStats.scoutCounts.shots],
                      ].map(([label, value]) => (
                        <div key={String(label)} className="text-center">
                          <p className="text-[8.5px] uppercase tracking-wide text-muted">
                            {label}
                          </p>
                          <p className="font-mono text-[11px] text-ink-soft">{value}</p>
                        </div>
                      ))}
                      <p className="col-span-3 mt-1 text-[8.5px] leading-relaxed text-muted sm:col-span-6">
                        Contagem de demonstração até a API/scraper entrar.
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-line px-4 py-2 text-[10px] leading-relaxed text-muted">
          O botão da posição atual fica apagado. O outro move o jogador entre titular e
          reserva. Para tirar do elenco, use o card do jogador no campinho.
        </div>
      </div>
    </div>,
    document.body,
  );
}
