"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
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
import { BENCH_SLOTS, formationSlots, slotRows, type Slot } from "@/lib/domain/slots";
import type { Player, PlayerStatus } from "@/lib/domain/types";
import { cn, formatFutereais, formatKickoff } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Crest, StatusBadge } from "./player-card";

type Area = "starters" | "bench";

type PickerState = {
  area: Area;
  index: number;
  slot: Slot;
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
    priceOf,
  } = useGame();

  const [picker, setPicker] = useState<PickerState | null>(null);
  const closePicker = useCallback(() => setPicker(null), []);
  const rows = useMemo(() => slotRows(squad.formation), [squad.formation]);
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");
  const benchFilled = squad.bench.filter(Boolean).length;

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
            Clique em uma vaga para escolher o jogador. A formação fica dentro do campo,
            cada card mostra o horário do jogo e o capitão/vice são definidos ali mesmo.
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
        <div className="space-y-3">
          <Card className="mx-auto w-full max-w-[660px] overflow-hidden p-0">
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
                        : "border-line bg-white/[0.02] text-muted hover:text-ink",
                    )}
                  >
                    {formation}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden p-3 pitch-bg sm:p-5">
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/10" />
              <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px bg-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-3 h-[12%] w-[46%] -translate-x-1/2 rounded-b-lg border border-t-0 border-white/10" />
              <div className="pointer-events-none absolute bottom-3 left-1/2 h-[12%] w-[46%] -translate-x-1/2 rounded-t-lg border border-b-0 border-white/10" />

              <div className="relative z-10 flex aspect-[4/5] max-h-[700px] flex-col justify-around gap-2">
                <PitchRow
                  entries={rows.attack}
                  squad={squad}
                  round={seasonRound}
                  priceOf={priceOf}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                  onCaptain={setCaptain}
                  onVice={setVice}
                />
                <PitchRow
                  entries={rows.midfield}
                  squad={squad}
                  round={seasonRound}
                  priceOf={priceOf}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                  onCaptain={setCaptain}
                  onVice={setVice}
                />
                <PitchRow
                  entries={rows.defense}
                  squad={squad}
                  round={seasonRound}
                  priceOf={priceOf}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                  onCaptain={setCaptain}
                  onVice={setVice}
                />
                <PitchRow
                  entries={rows.goalkeeper}
                  squad={squad}
                  round={seasonRound}
                  priceOf={priceOf}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                  onCaptain={setCaptain}
                  onVice={setVice}
                />
              </div>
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

            <div className="mt-2 flex justify-center gap-1.5 sm:gap-3">
              {BENCH_SLOTS.map((slot, index) => {
                const id = squad.bench[index];
                const player = id ? PLAYERS_BY_ID[id] : null;
                return (
                  <SlotCard
                    key={slot.id}
                    entry={{ slot, index }}
                    area="bench"
                    player={player}
                    price={player ? priceOf(player.id) : 0}
                    round={seasonRound}
                    isCaptain={false}
                    isVice={false}
                    onOpen={setPicker}
                    onRemove={removePlayer}
                    onCaptain={setCaptain}
                    onVice={setVice}
                  />
                );
              })}
            </div>
          </Card>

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
                  className="rounded-lg border border-line bg-white/[0.02] px-3 py-2.5"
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
              <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                <p className="text-[9px] uppercase tracking-wide text-muted">Caixa</p>
                <p className="mt-1 font-display text-lg font-extrabold text-lime">
                  {formatFutereais(cash)}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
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

            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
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
            <p className="field-label">Capitão e vice</p>
            <div className="mt-2 space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Capitão (×2)</span>
                <span className="truncate font-medium text-gold">
                  {squad.captainId ? PLAYERS_BY_ID[squad.captainId]?.name : "toque em C"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Vice</span>
                <span className="truncate font-medium text-ink-soft">
                  {squad.viceCaptainId ? PLAYERS_BY_ID[squad.viceCaptainId]?.name : "toque em V"}
                </span>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">
              O capitão que entra em campo fica travado. Se não jogar, o vice dobra. Quem
              entrar no lugar nunca herda o ×2.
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
                <p className="text-gold">Defina o capitão e o vice no campinho.</p>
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
        <PlayerPicker
          picker={picker}
          round={seasonRound}
          onClose={closePicker}
        />
      ) : null}
    </div>
  );
}

function PitchRow({
  entries,
  squad,
  round,
  priceOf,
  onOpen,
  onRemove,
  onCaptain,
  onVice,
}: {
  entries: Array<{ slot: Slot; index: number }>;
  squad: ReturnType<typeof useGame>["squad"];
  round: number;
  priceOf: (id: string) => number;
  onOpen: (picker: PickerState) => void;
  onRemove: (area: Area, index: number) => void;
  onCaptain: (id: string) => void;
  onVice: (id: string) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3">
      {entries.map((entry) => {
        const id = squad.starters[entry.index];
        const player = id ? PLAYERS_BY_ID[id] : null;

        return (
          <SlotCard
            key={entry.slot.id}
            entry={entry}
            area="starters"
            player={player}
            price={player ? priceOf(player.id) : 0}
            round={round}
            isCaptain={Boolean(id && id === squad.captainId)}
            isVice={Boolean(id && id === squad.viceCaptainId)}
            onOpen={onOpen}
            onRemove={onRemove}
            onCaptain={onCaptain}
            onVice={onVice}
          />
        );
      })}
    </div>
  );
}

function SlotCard({
  entry,
  area,
  player,
  price,
  round,
  isCaptain,
  isVice,
  onOpen,
  onRemove,
  onCaptain,
  onVice,
}: {
  entry: { slot: Slot; index: number };
  area: Area;
  player: Player | null;
  price: number;
  round: number;
  isCaptain: boolean;
  isVice: boolean;
  onOpen: (picker: PickerState) => void;
  onRemove: (area: Area, index: number) => void;
  onCaptain: (id: string) => void;
  onVice: (id: string) => void;
}) {
  const club = player ? CLUBS_BY_ID[player.clubId] : null;
  const fixture = player ? getPlayerFixture(player.id, round) : null;

  if (!player) {
    return (
      <button
        type="button"
        onClick={() => onOpen({ area, index: entry.index, slot: entry.slot })}
        className="group flex min-h-[78px] w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 bg-black/20 p-1 text-center transition hover:border-lime/50 hover:bg-lime/5 sm:w-[86px]"
      >
        <Plus className="h-4 w-4 text-muted transition group-hover:text-lime" />
        <span className="text-[8px] uppercase tracking-[0.1em] text-muted">
          {entry.slot.label}
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "relative flex min-h-[78px] w-[54px] shrink-0 flex-col rounded-lg border bg-[#080d0a]/95 p-1.5 text-center shadow-lg sm:w-[86px]",
        isCaptain
          ? "border-gold/70 shadow-[0_0_0_1px_rgba(255,211,77,0.2)]"
          : isVice
            ? "border-white/35"
            : "border-white/20",
      )}
    >
      <p className="truncate text-[9px] font-semibold leading-tight text-ink sm:text-[11px]">
        {player.name}
      </p>
      <p className="truncate text-[7px] text-muted sm:text-[9px]">
        {club?.short ?? "?"} · {player.position}
      </p>
      <p className="font-mono text-[8px] leading-none text-lime sm:text-[10px]">
        {formatFutereais(price)}
      </p>
      <p className="mt-0.5 truncate text-[7px] text-muted sm:text-[8.5px]">
        {fixture ? formatKickoff(fixture.kickoff) : "sem jogo"}
      </p>

      <div className="mt-auto flex items-center justify-center gap-0.5 pt-1">
        <button
          type="button"
          onClick={() => onCaptain(player.id)}
          title="Definir capitão (×2)"
          className={cn(
            "grid h-5 w-5 place-items-center rounded font-display text-[8px] font-extrabold transition",
            isCaptain ? "bg-gold text-bg" : "bg-white/5 text-muted hover:text-ink",
          )}
        >
          C
        </button>
        <button
          type="button"
          onClick={() => onVice(player.id)}
          disabled={isCaptain}
          title="Definir vice-capitão"
          className={cn(
            "grid h-5 w-5 place-items-center rounded font-display text-[8px] font-bold transition",
            isVice ? "bg-white/25 text-ink" : "bg-white/5 text-muted hover:text-ink",
            isCaptain && "opacity-30",
          )}
        >
          V
        </button>
        <button
          type="button"
          onClick={() => onRemove(area, entry.index)}
          title="Remover do time"
          className="grid h-5 w-5 place-items-center rounded bg-white/5 text-muted transition hover:text-danger"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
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
  const { squad, cash, priceOf, assignToArea, removePlayer } = useGame();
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

  const removeFromSquad = (playerId: string) => {
    const starterIndex = squad.starters.indexOf(playerId);
    if (starterIndex >= 0) {
      removePlayer("starters", starterIndex);
      return;
    }
    const benchIndex = squad.bench.indexOf(playerId);
    if (benchIndex >= 0) removePlayer("bench", benchIndex);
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
              const isPicked = selected.has(player.id);
              const canAfford = price <= cash;
              const canStart = !isPicked && canAfford && canPlace(player, "starters");
              const canBench = !isPicked && canAfford && canPlace(player, "bench");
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
                      : "border-line bg-white/[0.02] hover:border-lime/20",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Crest clubId={player.clubId} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold">{player.name}</p>
                        <StatusBadge status={player.status} />
                        {isPicked ? <Badge tone="lime">No time</Badge> : null}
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
                    <div className="rounded-md border border-line bg-black/15 px-2 py-1.5">
                      <p className="text-[9px] uppercase tracking-wide text-muted">Média</p>
                      <p className="font-display text-sm font-bold">
                        {player.seasonStats.average.toFixed(1)}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-black/15 px-2 py-1.5">
                      <p className="text-[9px] uppercase tracking-wide text-muted">Total</p>
                      <p className="font-display text-sm font-bold">
                        {player.seasonStats.total.toFixed(0)}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-black/15 px-2 py-1.5">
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

                    {isPicked ? (
                      <button
                        type="button"
                        onClick={() => removeFromSquad(player.id)}
                        className="h-8 rounded-md border border-danger/30 px-2.5 text-[10.5px] font-semibold text-danger transition hover:bg-danger/10"
                      >
                        Remover do time
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canStart}
                          onClick={() =>
                            assignToArea(
                              player.id,
                              "starters",
                              picker.area === "starters" ? picker.index : undefined,
                            )
                          }
                          className="h-8 rounded-md bg-lime px-2.5 text-[10.5px] font-semibold text-bg transition hover:bg-[#c9ff6a] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-muted"
                        >
                          Titular
                        </button>
                        <button
                          type="button"
                          disabled={!canBench}
                          onClick={() =>
                            assignToArea(
                              player.id,
                              "bench",
                              picker.area === "bench" ? picker.index : undefined,
                            )
                          }
                          className="h-8 rounded-md border border-line-strong px-2.5 text-[10.5px] font-semibold text-ink-soft transition hover:border-lime/40 disabled:cursor-not-allowed disabled:border-line disabled:text-muted/50"
                        >
                          Reserva
                        </button>
                        {!canAfford ? (
                          <span className="text-[9px] text-danger">Sem caixa</span>
                        ) : !canStart && !canBench ? (
                          <span className="text-[9px] text-muted">Sem vaga</span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {expanded ? (
                    <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-line bg-black/20 p-2 sm:grid-cols-6">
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
          A janela fica aberta para você preencher mais de uma vaga ou remover alguém. Fechar
          quando terminar.
        </div>
      </div>
    </div>,
    document.body,
  );
}
