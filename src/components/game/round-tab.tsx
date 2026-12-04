"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  Clock,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Wand2,
  X,
} from "lucide-react";
import { Badge, Button, Card, SectionLabel, Stat } from "@/components/ui";
import { CLUBS_BY_ID, PLAYERS_BY_ID } from "@/lib/data/seed";
import { getPlayerFixture, getRoundWindows } from "@/lib/data/schedule";
import { applyManualSubstitution } from "@/lib/domain/substitution";
import { slotRows } from "@/lib/domain/slots";
import { scorePlayer } from "@/lib/domain/scoring";
import type { Player, PlayerMatchStats, ScoredPlayer } from "@/lib/domain/types";
import type { SimulatedMatch } from "@/lib/domain/simulation";
import { cn, formatFutereais, formatKickoff, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";
import type { RoundPriceChange } from "./game-provider";
import { Kit } from "./kit";
import { BenchCard, PitchBoard, PlayerDisc } from "./pitch-board";
import { TeamHeader } from "./team-header";

type ViewMode = "pitch" | "list";

type PendingSub = {
  outId: string;
  inId: string;
};

export function RoundTab({
  teamName,
  onGoToSquad,
}: {
  teamName: string;
  onGoToSquad: () => void;
}) {
  const {
    round,
    roundSettlement,
    priceChanges,
    lockedPlayerIds,
    currentWindow,
    startRound,
    advanceWindow,
    applyRoundSub,
    resetRound,
    finishRound,
    isValid,
    seed,
    setSeed,
    seasonRound,
    notify,
    patrimony,
  } = useGame();

  const [view, setView] = useState<ViewMode>("pitch");
  const [pendingBenchId, setPendingBenchId] = useState<string | null>(null);
  const [eligibleTargets, setEligibleTargets] = useState<Set<string>>(new Set());
  const [pendingSub, setPendingSub] = useState<PendingSub | null>(null);

  if (!round) {
    const windows = getRoundWindows(seasonRound);

    return (
      <div className="animate-fade-up space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <SectionLabel>Rodada {seasonRound}</SectionLabel>
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
              A rodada avança por horário.
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
              Cada janela de horário roda junto. Entre uma janela e outra você pode fazer
              até 3 substituições manuais — sem substituição automática.
            </p>
          </div>
          <Badge tone="gold">
            <Wand2 className="h-3 w-3" /> {windows.length} janelas
          </Badge>
        </div>

        <Card className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-ink/[0.03] text-lime">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h2 className="mt-5 font-display text-xl font-bold">
            Rodada {seasonRound} ainda não iniciada
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            {isValid
              ? "Seu time está pronto. Inicie a rodada e avance janela por janela para ver a pontuação e fazer substituições."
              : "Complete os 16 jogadores e defina o capitão e o 2º capitão para liberar a rodada."}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            {isValid ? (
              <Button onClick={() => startRound(seed)}>
                <Sparkles className="h-4 w-4" /> Iniciar rodada {seasonRound}
              </Button>
            ) : (
              <Button onClick={onGoToSquad}>
                Completar time <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button variant="secondary" onClick={onGoToSquad}>
              Abrir escalação
            </Button>
            <div className="flex items-center gap-2">
              <label htmlFor="round-seed" className="text-[11px] text-muted">
                Seed
              </label>
              <input
                id="round-seed"
                type="number"
                value={seed}
                onChange={(event) => setSeed(Number(event.target.value) || 2027)}
                className="h-9 w-20 rounded-lg border border-line bg-bg/60 px-2 font-mono text-[11px] outline-none focus:border-lime/40"
              />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Agenda da rodada {seasonRound}</p>
            <Clock className="h-4 w-4 text-lime" />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {windows.map((window, index) => (
              <div
                key={window.kickoff}
                className="rounded-xl border border-line bg-ink/[0.03] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] text-lime">
                    {formatKickoff(window.kickoff, true)}
                  </p>
                  <span className="text-[9px] uppercase tracking-[0.12em] text-muted">
                    Janela {index + 1}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-muted">
                  {window.fixtures.map((fixture) => (
                    <p key={fixture.id}>
                      {CLUBS_BY_ID[fixture.homeClubId]?.short} ×{" "}
                      {CLUBS_BY_ID[fixture.awayClubId]?.short}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const settlement = roundSettlement;
  const total = settlement?.total ?? 0;
  const finished = round.finished;
  const revealed = round.revealed;
  const doubledPlayer = settlement?.players.find((player) => player.multiplier === 2);
  const pointsById = new Map(
    (settlement?.players ?? []).map((player) => [player.playerId, player]),
  );
  const rows = slotRows(round.lineup.formation);
  const captainId = round.lineup.captainId;
  const captainStats = round.statsByPlayerId[captainId];
  const captainEligible =
    lockedPlayerIds.has(captainId) && (captainStats?.minutes ?? 0) === 0;
  const subbedInIds = new Set(round.subs.map((sub) => sub.inId));

  const benchPlayers = round.lineup.bench
    .map((id) => PLAYERS_BY_ID[id])
    .filter((player): player is Player => Boolean(player));

  const benchPoints = (player: Player) => {
    const stats = round.statsByPlayerId[player.id];
    return stats ? scorePlayer(stats, player.position) : 0;
  };

  const findEligibleTargets = (benchId: string): Set<string> => {
    const benchPlayer = PLAYERS_BY_ID[benchId];
    if (!benchPlayer) return new Set();

    const slotByIndex = new Map(
      [...rows.goalkeeper, ...rows.defense, ...rows.midfield, ...rows.attack].map(
        (entry) => [entry.index, entry.slot],
      ),
    );

    const targets = new Set<string>();

    for (const [index, starterId] of round.lineup.starters.entries()) {
      if (!slotByIndex.get(index)?.positions.includes(benchPlayer.position)) continue;
      if (starterId === captainId && !captainEligible) continue;

      const result = applyManualSubstitution({
        lineup: round.lineup,
        outId: starterId,
        inId: benchId,
        playersById: PLAYERS_BY_ID,
        lockedPlayerIds,
        usedSubstitutions: round.subs.length,
        allowCaptainOut: captainEligible,
      });

      if (!result.error) targets.add(starterId);
    }

    return targets;
  };

  const handleBenchClick = (benchId: string) => {
    if (finished) {
      notify("A rodada já terminou.", "error");
      return;
    }

    if (round.subs.length >= 3) {
      notify("Você já usou as 3 substituições da rodada.", "error");
      return;
    }

    if (lockedPlayerIds.has(benchId)) {
      notify("Esse reserva já jogou e não pode mais entrar.", "error");
      return;
    }

    const targets = findEligibleTargets(benchId);
    if (targets.size === 0) {
      notify("Não há titular compatível para essa troca.", "error");
      return;
    }

    setPendingSub(null);
    setPendingBenchId(benchId);
    setEligibleTargets(targets);
  };

  const handleStarterClick = (playerId: string) => {
    if (!pendingBenchId) return;

    if (!eligibleTargets.has(playerId)) {
      notify("Escolha um titular compatível, destacado no campinho.", "info");
      return;
    }

    setPendingSub({ outId: playerId, inId: pendingBenchId });
    setPendingBenchId(null);
    setEligibleTargets(new Set());
  };

  const confirmSub = () => {
    if (!pendingSub) return;
    if (applyRoundSub(pendingSub.outId, pendingSub.inId)) {
      setPendingSub(null);
    }
  };

  const cancelSub = () => {
    setPendingSub(null);
    setPendingBenchId(null);
    setEligibleTargets(new Set());
  };

  const nextWindow = () => {
    cancelSub();
    advanceWindow();
  };

  const priceList = Object.values(priceChanges)
    .map((change) => {
      const player = PLAYERS_BY_ID[change.playerId];
      return player ? { change, player } : null;
    })
    .filter(
      (entry): entry is { change: (typeof priceChanges)[string]; player: Player } =>
        entry !== null,
    )
    .sort((a, b) => b.change.change - a.change.change);

  return (
    <div className="animate-fade-up space-y-4">
      <TeamHeader
        teamName={teamName}
        round={round.round}
        status={finished ? "Mercado finalizado" : "Rodada em andamento"}
        patrimony={patrimony}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="lime">{formatNumber(total, 1)} pts</Badge>
          <Badge tone="default">{round.subs.length} / 3 subs</Badge>
          <Badge tone="default">
            {revealed} / {round.windows.length} janelas
          </Badge>
          {doubledPlayer ? (
            <Badge tone="gold">
              ×2 {PLAYERS_BY_ID[doubledPlayer.playerId]?.name}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {!finished ? (
            <Button onClick={nextWindow}>
              <Sparkles className="h-3.5 w-3.5" /> Próximo horário
            </Button>
          ) : (
            <Button onClick={finishRound}>
              <Check className="h-3.5 w-3.5" /> Aplicar rodada
            </Button>
          )}
          <Button variant="secondary" onClick={onGoToSquad}>
            Trocar time
          </Button>
          <Button variant="ghost" onClick={resetRound}>
            <RefreshCw className="h-3.5 w-3.5" /> Reiniciar
          </Button>
        </div>
      </div>

      {!finished && currentWindow ? (
        <p className="text-[10.5px] text-muted">
          Próxima janela: {formatKickoff(currentWindow.kickoff, true)}
        </p>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
        <Card className="min-w-0 p-3 sm:p-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="field-label">Seu time</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Escolha um reserva e depois o titular que sai.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-line p-1">
              <button
                type="button"
                onClick={() => setView("pitch")}
                className={cn(
                  "h-8 rounded-md px-3 text-[11px] font-semibold transition",
                  view === "pitch" ? "bg-lime text-bg" : "text-muted hover:text-ink",
                )}
              >
                Campinho
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                className={cn(
                  "h-8 rounded-md px-3 text-[11px] font-semibold transition",
                  view === "list" ? "bg-lime text-bg" : "text-muted hover:text-ink",
                )}
              >
                Lista
              </button>
            </div>
          </div>

          {view === "pitch" ? (
            <div className="mt-3 space-y-3">
              <PitchBoard
                formation={round.lineup.formation}
                starters={round.lineup.starters}
                round={round.round}
                mode="round"
                captainId={round.lineup.captainId}
                secondCaptainId={round.lineup.viceCaptainId}
                pointsById={pointsById}
                lockedPlayerIds={lockedPlayerIds}
                pendingOutId={pendingSub?.outId ?? null}
                eligibleStarterIds={pendingBenchId ? eligibleTargets : null}
                subbedInIds={subbedInIds}
                priceChanges={priceChanges}
                onPlayerClick={handleStarterClick}
              />

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="field-label">Reservas</p>
                  <span className="text-[10px] text-muted">
                    {benchPlayers.length} disponíveis
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2.5 sm:overflow-x-auto sm:pb-1">
                  {benchPlayers.map((player) => {
                    const locked = lockedPlayerIds.has(player.id);
                    const pending =
                      pendingSub?.inId === player.id || pendingBenchId === player.id;
                    return (
                      <BenchCard
                        key={player.id}
                        player={player}
                        round={round.round}
                        mode="round"
                        locked={locked}
                        points={benchPoints(player)}
                        price={0}
                        change={priceChanges[player.id]?.change}
                        pending={pending}
                        selected={false}
                        disabled={locked || finished || round.subs.length >= 3}
                        onClick={() => handleBenchClick(player.id)}
                      />
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] text-muted">
                  Toque no reserva e escolha o titular que sai.
                </p>
              </div>

              {pendingSub ? (
                <div className="flex flex-col gap-2 rounded-xl border border-gold/40 bg-gold/[0.07] p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[12px] leading-relaxed">
                    <b className="text-lime">{PLAYERS_BY_ID[pendingSub.inId]?.name}</b>{" "}
                    entra no lugar de{" "}
                    <b className="text-ink">{PLAYERS_BY_ID[pendingSub.outId]?.name}</b>.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={confirmSub}>
                      <Check className="h-3.5 w-3.5" /> Confirmar
                    </Button>
                    <Button size="sm" variant="secondary" onClick={cancelSub}>
                      <X className="h-3.5 w-3.5" /> Cancelar
                    </Button>
                  </div>
                </div>
              ) : pendingBenchId ? (
                <p className="rounded-lg border border-gold/25 bg-gold/[0.05] px-3 py-2 text-[11px] text-gold">
                  Agora escolha no campinho o titular que sai.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <RoundList
                title="Titulares"
                players={round.lineup.starters.map((id) => PLAYERS_BY_ID[id]).filter(Boolean)}
                round={round.round}
                lockedPlayerIds={lockedPlayerIds}
                pointsById={pointsById}
                captainId={round.lineup.captainId}
                secondId={round.lineup.viceCaptainId}
                priceChanges={priceChanges}
                statsByPlayerId={round.statsByPlayerId}
                matches={round.matches}
              />
              <RoundList
                title="Reservas"
                players={benchPlayers}
                round={round.round}
                lockedPlayerIds={lockedPlayerIds}
                pointsById={undefined}
                points={(player) => benchPoints(player)}
                captainId={null}
                secondId={null}
                priceChanges={priceChanges}
                statsByPlayerId={round.statsByPlayerId}
                matches={round.matches}
                note="Reservas contam na valorização."
              />
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Jogos e janelas</p>
            <Badge tone={finished ? "lime" : "gold"}>
              {finished ? "completa" : "em andamento"}
            </Badge>
          </div>

          <div className="mt-3 space-y-2">
            {round.windows.map((window, index) => {
              const played = index < revealed;
              const next = index === revealed;
              return (
                <div
                  key={window.kickoff}
                  className={cn(
                    "rounded-xl border p-3",
                    next
                      ? "border-lime/35 bg-lime/[0.045]"
                      : played
                        ? "border-line bg-ink/[0.03]"
                        : "border-line bg-transparent opacity-65",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "grid h-6 w-6 place-items-center rounded-full font-mono text-[9px]",
                          played
                            ? "bg-lime/15 text-lime"
                            : next
                              ? "bg-gold/20 text-gold"
                              : "bg-ink/10 text-muted",
                        )}
                      >
                        {index + 1}
                      </span>
                      <p className="font-mono text-[11px] text-ink-soft">
                        {formatKickoff(window.kickoff, true)}
                      </p>
                    </div>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-muted">
                      {played ? "jogada" : next ? "próxima" : "a jogar"}
                    </span>
                  </div>

                  <div className="mt-2 grid gap-1 sm:grid-cols-2">
                    {window.fixtures.map((fixture) => {
                      const match = window.matches.find(
                        (entry) => entry.fixture.id === fixture.id,
                      );
                      return (
                        <div
                          key={fixture.id}
                          className="flex items-center gap-1.5 rounded-md bg-ink/5 px-2 py-1 text-[10px]"
                        >
                          <span className="w-[38%] truncate text-right text-muted">
                            {CLUBS_BY_ID[fixture.homeClubId]?.short}
                          </span>
                          <span className="shrink-0 font-display text-[11px] font-bold">
                            {played && match
                              ? `${match.homeGoals}×${match.awayGoals}`
                              : "—"}
                          </span>
                          <span className="w-[38%] truncate text-muted">
                            {CLUBS_BY_ID[fixture.awayClubId]?.short}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="border-lime/25 bg-lime/[0.035] p-4">
        <div className="flex items-center justify-between">
          <p className="field-label">Substituições feitas</p>
          <Badge tone={round.subs.length >= 3 ? "danger" : "lime"}>
            {round.subs.length} / 3
          </Badge>
        </div>

        {round.subs.length > 0 ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {round.subs.map((sub, index) => {
              const incoming = PLAYERS_BY_ID[sub.inId];
              const outgoing = PLAYERS_BY_ID[sub.outId];
              return (
                <div
                  key={`${sub.outId}-${sub.inId}-${index}`}
                  className="flex items-center gap-2 rounded-lg border border-lime/25 bg-ink/[0.03] px-3 py-2 text-[11px]"
                >
                  {incoming ? <Kit clubId={incoming.clubId} size="xs" /> : null}
                  <span className="font-semibold text-lime">{incoming?.name}</span>
                  <span className="text-muted">entrou por</span>
                  <span className="font-semibold text-ink-soft">{outgoing?.name}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Nenhuma ainda. Escolha um reserva e depois o titular que sai no campinho.
          </p>
        )}

        <p className="mt-2 text-[10px] leading-relaxed text-muted">
          Só entra quem ainda não jogou. O capitão só pode sair depois que o time dele jogar
          e ele fizer 0 minutos. Quem entra no lugar nunca dobra.
        </p>
      </Card>

      {finished ? (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Valorização do elenco</p>
            <TrendingUp className="h-4 w-4 text-lime" />
          </div>
          <p className="mt-1 text-[10.5px] text-muted">
            Inclui titulares e reservas. Aplique a rodada para atualizar os preços do mercado.
          </p>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {priceList.map(({ change, player }) => {
              const positive = change.change > 0;
              const negative = change.change < 0;
              const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : ArrowRight;

              return (
                <div
                  key={change.playerId}
                  className="flex items-center gap-2 rounded-lg border border-line bg-ink/[0.03] px-2.5 py-2"
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      positive ? "text-lime" : negative ? "text-danger" : "text-muted",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium">{player.name}</p>
                    <p className="truncate text-[9px] text-muted">
                      {change.reasons.length > 0
                        ? change.reasons.join(" · ")
                        : "sem mudança relevante"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        "font-mono text-[10.5px]",
                        positive ? "text-lime" : negative ? "text-danger" : "text-muted",
                      )}
                    >
                      {positive ? "+" : ""}
                      {formatNumber(change.change, 1)}
                    </p>
                    <p className="text-[9px] text-muted">{formatFutereais(change.newPrice)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function RoundList({
  title,
  players,
  round,
  lockedPlayerIds,
  pointsById,
  points,
  captainId,
  secondId,
  priceChanges,
  statsByPlayerId,
  matches,
  note,
}: {
  title: string;
  players: Player[];
  round: number;
  lockedPlayerIds: Set<string>;
  pointsById?: Map<string, ScoredPlayer>;
  points?: (player: Player) => number;
  captainId: string | null;
  secondId: string | null;
  priceChanges: Record<string, RoundPriceChange>;
  statsByPlayerId: Record<string, PlayerMatchStats>;
  matches: SimulatedMatch[];
  note?: string;
}) {
  return (
    <div className="rounded-xl bg-[#0B1A2B] p-3 text-white shadow-lg">
      <p className="mb-1 text-[9px] uppercase tracking-[0.16em] text-slate-400">{title}</p>
      {players.map((player) => {
        const fixture = getPlayerFixture(player.id, round);
        const match = matches.find((entry) => entry.fixture.id === fixture?.id);
        const home = match ? CLUBS_BY_ID[match.fixture.homeClubId] : null;
        const away = match ? CLUBS_BY_ID[match.fixture.awayClubId] : null;
        const locked = lockedPlayerIds.has(player.id);
        const scored = pointsById?.get(player.id);
        const stats = statsByPlayerId[player.id];
        const value = scored
          ? scored.finalPoints
          : locked && points
            ? points(player)
            : null;
        const change = priceChanges[player.id]?.change;
        const club = CLUBS_BY_ID[player.clubId];
        const tags = scoutTags(stats);

        return (
          <div
            key={player.id}
            className="flex items-center gap-2.5 border-b border-white/10 py-2.5 last:border-0"
          >
            <span className="relative shrink-0">
              <PlayerDisc clubId={player.clubId} size="sm" />
              {captainId === player.id ? (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-[#1E88E5] text-[8px] font-black text-white">
                  C
                </span>
              ) : null}
              {secondId === player.id ? (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-[#D4AF37] text-[7px] font-black text-[#0B1A2B]">
                  2
                </span>
              ) : null}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-[13px] font-semibold leading-tight text-white">
                  {player.name}
                </p>
                {stats?.yellowCards ? (
                  <span className="h-3 w-2 rounded-[2px] bg-[#FBBF24]" />
                ) : null}
              </div>
              <p className="truncate text-[9.5px] text-slate-400">
                {player.position} | {club?.name}
              </p>
              <p className="truncate text-[9.5px] text-slate-300">
                {match && home && away
                  ? `${home.short} ${match.homeGoals}x${match.awayGoals} ${away.short}`
                  : fixture && home && away
                    ? `${home.short} x ${away.short}`
                    : "a jogar"}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[13px] font-bold leading-tight text-white">
                {value !== null && value !== undefined ? formatNumber(value, 1) : "—"}
              </p>
              <p
                className={cn(
                  "text-[9px] font-semibold leading-tight",
                  change === undefined
                    ? "text-slate-500"
                    : change >= 0
                      ? "text-[#4ADE80]"
                      : "text-[#F87171]",
                )}
              >
                {change === undefined
                  ? "$ —"
                  : `${change >= 0 ? "+" : ""}${change.toFixed(2).replace(".", ",")}`}
              </p>
              <p className="mt-0.5 flex justify-end gap-1 text-[8px] font-semibold leading-tight">
                {tags.map((tag) => (
                  <span
                    key={tag.text}
                    className={tag.tone === "pos" ? "text-[#4ADE80]" : "text-[#F87171]"}
                  >
                    {tag.text}
                  </span>
                ))}
              </p>
            </div>
          </div>
        );
      })}
      {note ? <p className="mt-2 text-[9px] text-slate-400">{note}</p> : null}
    </div>
  );
}

function scoutTags(stats?: PlayerMatchStats) {
  if (!stats) return [] as Array<{ text: string; tone: "pos" | "neg" }>;

  const tags: Array<{ text: string; tone: "pos" | "neg" }> = [];
  const add = (value: number, label: string, tone: "pos" | "neg") => {
    if (value > 0) tags.push({ text: `${value > 1 ? value : ""}${label}`, tone });
  };

  add(stats.goals, "G", "pos");
  add(stats.assists, "A", "pos");
  add(stats.tackles, "DS", "pos");
  add(stats.foulsSuffered, "FS", "pos");
  add(stats.saves, "DE", "pos");
  if (stats.cleanSheet) tags.push({ text: "SG", tone: "pos" });
  add(stats.goalsConceded, "GS", "neg");
  add(stats.foulsCommitted, "FC", "neg");
  add(stats.yellowCards, "CA", "neg");
  add(stats.redCards, "CV", "neg");
  add(stats.offsides, "I", "neg");

  return tags.slice(0, 4);
}
