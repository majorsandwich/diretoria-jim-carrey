"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Coins,
  Plus,
  Search,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { Badge, Button, Card, SectionLabel } from "@/components/ui";
import { CLUBS_BY_ID, PLAYERS, PLAYERS_BY_ID } from "@/lib/data/seed";
import { FORMATIONS, FORMATION_IDS } from "@/lib/domain/formations";
import { BENCH_SLOTS, slotRows, type Slot } from "@/lib/domain/slots";
import type { Player } from "@/lib/domain/types";
import { cn, formatFutereais } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Crest, StatusBadge } from "./player-card";

type Area = "starters" | "bench";

type PickerState = {
  area: Area;
  index: number;
  slot: Slot;
};

export function SquadTab({ onSimulated }: { onSimulated: () => void }) {
  const {
    squad,
    issues,
    spent,
    remaining,
    filledCount,
    isComplete,
    isValid,
    setFormation,
    setCaptain,
    setVice,
    removePlayer,
    resetSquad,
    simulate,
    seed,
    setSeed,
  } = useGame();

  const [picker, setPicker] = useState<PickerState | null>(null);
  const rows = useMemo(() => slotRows(squad.formation), [squad.formation]);
  const starters = squad.starters
    .map((id) => (id ? PLAYERS_BY_ID[id] : null))
    .filter((player): player is Player => Boolean(player));
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");
  const benchFilled = squad.bench.filter(Boolean).length;

  const handleSimulate = () => {
    if (simulate(seed)) onSimulated();
  };

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <SectionLabel>Escalação</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Monte o time. Escolha o capitão.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Clique em uma vaga vazia para escolher o jogador. São 11 titulares e 5 reservas,
            um por posição, com F$ 1.000. O capitão dobra os pontos, inclusive os negativos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isValid ? "lime" : "gold"}>
            {isValid ? "Escalação válida" : `${filledCount} / 16 escalados`}
          </Badge>
          <Button variant="secondary" size="sm" onClick={resetSquad}>
            Limpar time
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-3">
          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-lime" />
                <span className="font-display text-sm font-bold">{squad.formation}</span>
                <span className="text-[10px] text-muted">
                  {FORMATIONS[squad.formation].label}
                </span>
              </div>
              <span className="hidden text-[10px] text-muted sm:block">
                Trava jogador por jogador no apito
              </span>
            </div>

            <div className="relative overflow-hidden p-3 pitch-bg sm:p-5">
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/10" />
              <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px bg-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-3 h-[13%] w-[48%] -translate-x-1/2 rounded-b-lg border border-t-0 border-white/10" />
              <div className="pointer-events-none absolute bottom-3 left-1/2 h-[13%] w-[48%] -translate-x-1/2 rounded-t-lg border border-b-0 border-white/10" />

              <div className="relative z-10 space-y-4">
                <PitchRow
                  entries={rows.attack}
                  squad={squad}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                />
                <PitchRow
                  entries={rows.midfield}
                  squad={squad}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                />
                <PitchRow
                  entries={rows.defense}
                  squad={squad}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                />
                <PitchRow
                  entries={rows.goalkeeper}
                  squad={squad}
                  onOpen={setPicker}
                  onRemove={removePlayer}
                />
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="field-label">Banco</p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  1 por posição · entra automático se o titular fizer 0 minutos
                </p>
              </div>
              <Badge tone={benchFilled === 5 ? "lime" : "default"}>{benchFilled} / 5</Badge>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {BENCH_SLOTS.map((slot, index) => {
                const player = squad.bench[index] ? PLAYERS_BY_ID[squad.bench[index]!] : null;
                return (
                  <SlotCard
                    key={slot.id}
                    entry={{ slot, index }}
                    area="bench"
                    player={player}
                    isCaptain={false}
                    isVice={false}
                    onOpen={setPicker}
                    onRemove={removePlayer}
                  />
                );
              })}
            </div>
          </Card>
        </div>

        <aside className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">Orçamento</p>
              <Coins className="h-4 w-4 text-lime" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold tracking-tight text-lime">
              {formatFutereais(remaining)}
            </p>
            <p className="text-[10.5px] text-muted">livres de F$ 1.000,00</p>

            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-lime transition-all duration-500"
                style={{ width: `${Math.min(100, (spent / 1000) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
              <span>Gasto {formatFutereais(spent)}</span>
              <span>{filledCount} / 16</span>
            </div>
          </Card>

          <Card className="p-4">
            <p className="field-label">Formação</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {FORMATION_IDS.map((formation) => (
                <button
                  key={formation}
                  type="button"
                  onClick={() => setFormation(formation)}
                  className={cn(
                    "h-8 rounded-lg border text-[10.5px] font-semibold transition",
                    squad.formation === formation
                      ? "border-lime/40 bg-lime/10 text-lime"
                      : "border-line bg-white/[0.02] text-muted hover:text-ink",
                  )}
                >
                  {formation}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
              Trocar a formação limpa a escalação. Com 4 ou 5 atrás, você precisa de 2 laterais.
            </p>
          </Card>

          <Card className="p-4">
            <p className="field-label">Capitão e vice</p>

            <label className="mt-2 block text-[10px] text-muted" htmlFor="captain">
              Capitão (×2)
            </label>
            <div className="relative mt-1">
              <select
                id="captain"
                value={squad.captainId ?? ""}
                onChange={(event) => setCaptain(event.target.value)}
                className="h-9 w-full appearance-none rounded-lg border border-line bg-bg/60 px-2.5 pr-7 text-[11px] text-ink-soft outline-none focus:border-lime/40"
              >
                <option value="">Escolha o capitão</option>
                {starters.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            </div>

            <label className="mt-3 block text-[10px] text-muted" htmlFor="vice">
              Vice-capitão
            </label>
            <div className="relative mt-1">
              <select
                id="vice"
                value={squad.viceCaptainId ?? ""}
                onChange={(event) => setVice(event.target.value)}
                className="h-9 w-full appearance-none rounded-lg border border-line bg-bg/60 px-2.5 pr-7 text-[11px] text-ink-soft outline-none focus:border-lime/40"
              >
                <option value="">Escolha o vice</option>
                {starters
                  .filter((player) => player.id !== squad.captainId)
                  .map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            </div>

            <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
              Se o capitão não jogar, o vice dobra. Quem entra no lugar nunca herda o bônus.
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

            <div className="mt-2 space-y-2 text-[10.5px] leading-relaxed">
              {!isComplete ? (
                <p className="text-muted">
                  Faltam {16 - filledCount} jogadores para completar o elenco.
                </p>
              ) : null}

              {isComplete && (!squad.captainId || !squad.viceCaptainId) ? (
                <p className="text-gold">Defina o capitão e o vice para liberar a simulação.</p>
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
            <Button className="w-full" onClick={handleSimulate} disabled={!isValid}>
              <Sparkles className="h-4 w-4" /> Simular rodada 1
            </Button>

            <div className="flex items-center gap-2">
              <label htmlFor="seed" className="text-[10px] text-muted">
                Seed
              </label>
              <input
                id="seed"
                type="number"
                value={seed}
                onChange={(event) => setSeed(Number(event.target.value) || 2027)}
                className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-bg/60 px-2 font-mono text-[10.5px] outline-none focus:border-lime/40"
              />
            </div>

            <p className="text-[9.5px] leading-relaxed text-muted">
              Mesmo motor do jogo real, determinístico por seed. Nada contamina a temporada.
            </p>
          </Card>
        </aside>
      </div>

      {picker ? <PlayerPicker picker={picker} onClose={() => setPicker(null)} /> : null}
    </div>
  );
}

function PitchRow({
  entries,
  squad,
  onOpen,
  onRemove,
}: {
  entries: Array<{ slot: Slot; index: number }>;
  squad: ReturnType<typeof useGame>["squad"];
  onOpen: (picker: PickerState) => void;
  onRemove: (area: Area, index: number) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-1.5">
      {entries.map((entry) => {
        const id = squad.starters[entry.index];
        const player = id ? PLAYERS_BY_ID[id] : null;

        return (
          <SlotCard
            key={entry.slot.id}
            entry={entry}
            area="starters"
            player={player}
            isCaptain={Boolean(id && id === squad.captainId)}
            isVice={Boolean(id && id === squad.viceCaptainId)}
            onOpen={onOpen}
            onRemove={onRemove}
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
  isCaptain,
  isVice,
  onOpen,
  onRemove,
}: {
  entry: { slot: Slot; index: number };
  area: Area;
  player: Player | null;
  isCaptain: boolean;
  isVice: boolean;
  onOpen: (picker: PickerState) => void;
  onRemove: (area: Area, index: number) => void;
}) {
  const club = player ? CLUBS_BY_ID[player.clubId] : null;

  if (!player) {
    return (
      <button
        type="button"
        onClick={() => onOpen({ area, index: entry.index, slot: entry.slot })}
        className="group flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 bg-black/20 p-1.5 text-center transition hover:border-lime/50 hover:bg-lime/5"
      >
        <Plus className="h-3 w-3 text-muted transition group-hover:text-lime" />
        <span className="text-[7.5px] uppercase tracking-[0.12em] text-muted">
          {entry.slot.label}
        </span>
      </button>
    );
  }

  return (
    <div className="group relative min-h-[52px] min-w-0 flex-1 rounded-lg border border-white/20 bg-[#080d0a]/90 p-1.5 text-center shadow-lg">
      <p className="truncate text-[9.5px] font-semibold leading-tight text-ink">
        {player.name}
      </p>
      <p className="mt-0.5 truncate text-[7.5px] text-muted">
        {club?.short ?? "?"} · {player.position}
      </p>
      <p className="mt-0.5 font-mono text-[8px] leading-none text-lime">
        {formatFutereais(player.price)}
      </p>

      {isCaptain ? (
        <span className="absolute -right-1 -top-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-gold font-display text-[7px] font-extrabold text-bg">
          C
        </span>
      ) : null}

      {isVice ? (
        <span className="absolute -bottom-1 -right-1 grid h-3.5 w-3.5 place-items-center rounded-full border border-line-strong bg-surface font-display text-[7px] font-bold text-ink-soft">
          V
        </span>
      ) : null}

      <button
        type="button"
        onClick={() => onRemove(area, entry.index)}
        aria-label={`Remover ${player.name}`}
        className="absolute -left-1 -top-1 grid h-3.5 w-3.5 place-items-center rounded-full border border-line-strong bg-surface text-muted opacity-60 transition hover:text-danger group-hover:opacity-100"
      >
        <X className="h-2 w-2" />
      </button>
    </div>
  );
}

function PlayerPicker({ picker, onClose }: { picker: PickerState; onClose: () => void }) {
  const { squad, remaining, assignPlayer } = useGame();
  const [query, setQuery] = useState("");

  const selected = new Set(
    [...squad.starters, ...squad.bench].filter((id): id is string => Boolean(id)),
  );

  const list = useMemo(() => {
    const term = query.trim().toLowerCase();

    return PLAYERS.filter(
      (player) =>
        picker.slot.positions.includes(player.position) &&
        !selected.has(player.id) &&
        (!term ||
          player.name.toLowerCase().includes(term) ||
          (CLUBS_BY_ID[player.clubId]?.name.toLowerCase().includes(term) ?? false)),
    ).sort((a, b) => a.price - b.price);
  }, [picker.slot, query, selected]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-line bg-bg shadow-card sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="field-label">Escolher jogador</p>
            <p className="font-display text-sm font-bold">
              {picker.slot.label} · {picker.area === "starters" ? "titular" : "banco"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:text-ink"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome ou clube..."
              className="h-10 w-full rounded-xl border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-lime/40"
            />
          </div>
          <p className="mt-2 text-[10px] text-muted">
            {list.length} disponíveis · restam {formatFutereais(remaining)}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {list.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              Nenhum jogador disponível para esta vaga.
            </p>
          ) : (
            list.map((player) => {
              const disabled = player.price > remaining;
              return (
                <button
                  key={player.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    assignPlayer(player.id, picker.area, picker.index);
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Crest clubId={player.clubId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{player.name}</p>
                    <p className="truncate text-[10px] text-muted">
                      {CLUBS_BY_ID[player.clubId]?.name} · {player.position}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className="font-mono text-[11px] text-lime">
                      {formatFutereais(player.price)}
                    </p>
                    <StatusBadge status={player.status} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
