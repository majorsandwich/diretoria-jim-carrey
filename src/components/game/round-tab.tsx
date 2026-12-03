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
  Star,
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
import type { Player, ScoredPlayer } from "@/lib/domain/types";
import { cn, formatFutereais, formatKickoff, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Crest } from "./player-card";

type ViewMode = "pitch" | "list";

type PendingSub = {
  outId: string;
  inId: string;
};

export function RoundTab({ onGoToSquad }: { onGoToSquad: () => void }) {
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
  } = useGame();

  const [view, setView] = useState<ViewMode>("pitch");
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
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white/[0.02] text-lime">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h2 className="mt-5 font-display text-xl font-bold">
            Rodada {seasonRound} ainda não iniciada
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            {isValid
              ? "Seu time está pronto. Inicie a rodada e avance janela por janela para ver a pontuação e fazer substituições."
              : "Complete os 16 jogadores e defina o capitão e o vice para liberar a rodada."}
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
                className="rounded-xl border border-line bg-white/[0.02] p-3"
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
                      {CLUBS_BY_ID[fixture.homeClubId]?.name} ×{" "}
                      {CLUBS_BY_ID[fixture.awayClubId]?.name}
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

  const benchPlayers = round.lineup.bench
    .map((id) => PLAYERS_BY_ID[id])
    .filter((player): player is Player => Boolean(player));

  const benchPoints = (player: Player) => {
    const stats = round.statsByPlayerId[player.id];
    return stats ? scorePlayer(stats, player.position) : 0;
  };

  const findSubTarget = (benchId: string): string | null => {
    const benchPlayer = PLAYERS_BY_ID[benchId];
    if (!benchPlayer) return null;

    const slotByIndex = new Map(
      [...rows.goalkeeper, ...rows.defense, ...rows.midfield, ...rows.attack].map(
        (entry) => [entry.index, entry.slot],
      ),
    );

    const candidates = round.lineup.starters
      .map((starterId, slotIndex) => {
        const starter = PLAYERS_BY_ID[starterId];
        const locked = lockedPlayerIds.has(starterId);
        const points = pointsById.get(starterId)?.finalPoints ?? 0;
        return {
          starterId,
          locked,
          points,
          positions: slotByIndex.get(slotIndex)?.positions ?? [],
          position: starter?.position,
        };
      })
      .filter((candidate) => candidate.positions.includes(benchPlayer.position))
      .sort((a, b) => {
        if (a.locked !== b.locked) return a.locked ? -1 : 1;
        return a.points - b.points;
      });

    for (const candidate of candidates) {
      if (candidate.starterId === captainId && !captainEligible) continue;

      const result = applyManualSubstitution({
        lineup: round.lineup,
        outId: candidate.starterId,
        inId: benchId,
        playersById: PLAYERS_BY_ID,
        lockedPlayerIds,
        usedSubstitutions: round.subs.length,
        allowCaptainOut: captainEligible,
      });

      if (!result.error) return candidate.starterId;
    }

    return null;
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

    const target = findSubTarget(benchId);
    if (!target) {
      notify("Não há titular compatível para essa troca.", "error");
      return;
    }

    setPendingSub({ outId: target, inId: benchId });
  };

  const confirmSub = () => {
    if (!pendingSub) return;
    if (applyRoundSub(pendingSub.outId, pendingSub.inId)) {
      setPendingSub(null);
    }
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
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <SectionLabel>
            Rodada {round.round} ·{" "}
            {finished ? "encerrada" : `janela ${revealed} de ${round.windows.length}`}
          </SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            {formatNumber(total, 1)} pontos.
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            {finished
              ? `Seed ${round.seed} · rodada completa. ${round.subs.length} ${
                  round.subs.length === 1 ? "substituição manual usada" : "substituições manuais usadas"
                }.`
              : currentWindow
                ? `Próxima janela: ${formatKickoff(currentWindow.kickoff, true)}. ${
                    round.subs.length
                  } de 3 substituições usadas.`
                : `Seed ${round.seed}.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!finished ? (
            <Button onClick={advanceWindow}>
              <Sparkles className="h-3.5 w-3.5" /> Simular próximo horário
            </Button>
          ) : (
            <Button onClick={finishRound}>
              <Check className="h-3.5 w-3.5" /> Aplicar rodada e atualizar preços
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

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Pontos"
          value={formatNumber(total, 1)}
          accent
          hint={finished ? "total da rodada" : "parcial da rodada"}
        />
        <Stat
          label="Dobrou"
          value={doubledPlayer ? `${formatNumber(doubledPlayer.points, 1)} ×2` : "—"}
          hint={doubledPlayer ? PLAYERS_BY_ID[doubledPlayer.playerId]?.name : "ninguém ainda"}
        />
        <Stat
          label="Substituições"
          value={`${round.subs.length} / 3`}
          hint={finished ? "rodada encerrada" : "manuais, entre janelas"}
        />
        <Stat
          label="Janelas"
          value={`${revealed} / ${round.windows.length}`}
          hint={finished ? "tudo simulado" : "uma por horário"}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Janelas de horário</p>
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
                        ? "border-line bg-white/[0.02]"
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
                              : "bg-white/5 text-muted",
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
                          className="flex items-center gap-1.5 rounded-md bg-black/15 px-2 py-1 text-[10px]"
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

        <Card className="border-lime/25 bg-lime/[0.035] p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Substituições feitas</p>
            <Badge tone={round.subs.length >= 3 ? "danger" : "lime"}>
              {round.subs.length} / 3
            </Badge>
          </div>

          {round.subs.length > 0 ? (
            <div className="mt-3 space-y-2">
              {round.subs.map((sub, index) => {
                const incoming = PLAYERS_BY_ID[sub.inId];
                const outgoing = PLAYERS_BY_ID[sub.outId];
                return (
                  <div
                    key={`${sub.outId}-${sub.inId}-${index}`}
                    className="rounded-lg border border-lime/25 bg-black/15 px-3 py-2 text-[11px]"
                  >
                    <span className="font-semibold text-lime">{incoming?.name}</span>{" "}
                    entrou no lugar de{" "}
                    <span className="font-semibold text-ink-soft">{outgoing?.name}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Nenhuma ainda. Clique em um reserva no campinho abaixo para trocar.
            </p>
          )}

          <p className="mt-3 text-[10px] leading-relaxed text-muted">
            Só entra quem ainda não jogou. O capitão só pode sair depois que o time dele
            jogar e ele fizer 0 minutos. Quem entra no lugar nunca dobra.
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="field-label">Seu time</p>
            <p className="mt-0.5 text-[11px] text-muted">
              Clique em um reserva para substituir. Quem já jogou fica com contorno.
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
          <div className="mt-4 space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-line p-3 pitch-bg sm:p-5">
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/10" />
              <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px bg-white/10" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />

              <div className="relative z-10 flex aspect-[4/5] max-h-[650px] flex-col justify-around gap-2">
                <RoundPitchRow
                  entries={rows.attack}
                  lineup={round.lineup.starters}
                  pointsById={pointsById}
                  lockedPlayerIds={lockedPlayerIds}
                  captainId={round.lineup.captainId}
                  viceId={round.lineup.viceCaptainId}
                  pendingOutId={pendingSub?.outId ?? null}
                  subs={round.subs}
                  round={round.round}
                />
                <RoundPitchRow
                  entries={rows.midfield}
                  lineup={round.lineup.starters}
                  pointsById={pointsById}
                  lockedPlayerIds={lockedPlayerIds}
                  captainId={round.lineup.captainId}
                  viceId={round.lineup.viceCaptainId}
                  pendingOutId={pendingSub?.outId ?? null}
                  subs={round.subs}
                  round={round.round}
                />
                <RoundPitchRow
                  entries={rows.defense}
                  lineup={round.lineup.starters}
                  pointsById={pointsById}
                  lockedPlayerIds={lockedPlayerIds}
                  captainId={round.lineup.captainId}
                  viceId={round.lineup.viceCaptainId}
                  pendingOutId={pendingSub?.outId ?? null}
                  subs={round.subs}
                  round={round.round}
                />
                <RoundPitchRow
                  entries={rows.goalkeeper}
                  lineup={round.lineup.starters}
                  pointsById={pointsById}
                  lockedPlayerIds={lockedPlayerIds}
                  captainId={round.lineup.captainId}
                  viceId={round.lineup.viceCaptainId}
                  pendingOutId={pendingSub?.outId ?? null}
                  subs={round.subs}
                  round={round.round}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="field-label">Banco de reservas</p>
                <span className="text-[10px] text-muted">
                  {benchPlayers.length} disponíveis
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:gap-3">
                {benchPlayers.map((player) => {
                  const locked = lockedPlayerIds.has(player.id);
                  const pendingIn = pendingSub?.inId === player.id;
                  const fixture = getPlayerFixture(player.id, round.round);
                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => handleBenchClick(player.id)}
                      disabled={locked || finished || round.subs.length >= 3}
                      className={cn(
                        "flex min-h-[92px] w-[108px] shrink-0 flex-col rounded-xl border p-2 text-left transition sm:w-[130px]",
                        pendingIn
                          ? "border-gold bg-gold/[0.08]"
                          : locked
                            ? "border-lime/35 bg-lime/[0.035]"
                            : "border-line bg-white/[0.02] hover:border-lime/40",
                        (locked || finished || round.subs.length >= 3) &&
                          "cursor-not-allowed opacity-80",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] font-semibold text-ink">
                          {player.name}
                        </span>
                        <span className="text-[8px] text-muted">{player.position}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[8.5px] text-muted">
                        {fixture ? formatKickoff(fixture.kickoff) : "sem jogo"}
                      </p>
                      <p className="mt-1 font-display text-lg font-extrabold text-lime">
                        {locked ? formatNumber(benchPoints(player), 1) : "—"}
                      </p>
                      <span className="mt-auto text-[8px] uppercase tracking-wide text-muted">
                        {locked ? "já jogou" : pendingIn ? "selecionado" : "entrar"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {pendingSub ? (
              <div className="flex flex-col gap-2 rounded-xl border border-gold/40 bg-gold/[0.07] p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] leading-relaxed">
                  <b className="text-lime">{PLAYERS_BY_ID[pendingSub.inId]?.name}</b> entra
                  no lugar de{" "}
                  <b className="text-ink">{PLAYERS_BY_ID[pendingSub.outId]?.name}</b>.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={confirmSub}>
                    <Check className="h-3.5 w-3.5" /> Confirmar
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setPendingSub(null)}>
                    <X className="h-3.5 w-3.5" /> Cancelar
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              {settlement?.players.map((player) => {
                const info = PLAYERS_BY_ID[player.playerId];
                if (!info) return null;
                const club = CLUBS_BY_ID[info.clubId];
                const fixture = getPlayerFixture(info.id, round.round);
                const locked = lockedPlayerIds.has(info.id);
                const isCaptain = info.id === round.lineup.captainId;
                const isVice = info.id === round.lineup.viceCaptainId;
                const doubled = player.multiplier === 2;

                return (
                  <div
                    key={player.playerId}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3",
                      doubled
                        ? "border-gold/30 bg-gold/[0.05]"
                        : "border-line bg-white/[0.02]",
                    )}
                  >
                    <Crest clubId={info.clubId} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-semibold">{info.name}</p>
                        {isCaptain ? (
                          <span className="rounded bg-gold/15 px-1 py-0.5 font-mono text-[8px] font-bold text-gold">
                            C
                          </span>
                        ) : null}
                        {isVice ? (
                          <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[8px] text-muted">
                            V
                          </span>
                        ) : null}
                        {doubled && !isCaptain ? (
                          <span className="rounded bg-gold/15 px-1 py-0.5 font-mono text-[8px] font-bold text-gold">
                            ×2
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-[10.5px] text-muted">
                        {club?.short} · {info.position}
                        {fixture ? ` · ${formatKickoff(fixture.kickoff)}` : ""}
                        {!locked ? " · a jogar" : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[11px] text-ink-soft">
                        {locked ? formatNumber(player.points, 1) : "—"}
                      </p>
                      <p className="text-[9px] text-muted">
                        {player.multiplier === 2 ? "×2" : "base"}
                      </p>
                    </div>
                    <p className="w-12 text-right font-display text-sm font-extrabold text-lime">
                      {locked ? formatNumber(player.finalPoints, 1) : "—"}
                    </p>
                  </div>
                );
              })}
            </div>

            <div>
              <p className="field-label mb-2">Reservas</p>
              <div className="space-y-1.5">
                {benchPlayers.map((player) => {
                  const club = CLUBS_BY_ID[player.clubId];
                  const fixture = getPlayerFixture(player.id, round.round);
                  const locked = lockedPlayerIds.has(player.id);
                  const stats = round.statsByPlayerId[player.id];
                  const points = stats ? scorePlayer(stats, player.position) : 0;

                  return (
                    <div
                      key={player.id}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3",
                        locked ? "border-lime/25 bg-lime/[0.025]" : "border-line bg-white/[0.02]",
                      )}
                    >
                      <Crest clubId={player.clubId} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{player.name}</p>
                        <p className="truncate text-[10.5px] text-muted">
                          {club?.short} · {player.position}
                          {fixture ? ` · ${formatKickoff(fixture.kickoff)}` : ""}
                          {!locked ? " · a jogar" : ""}
                        </p>
                      </div>
                      <p className="font-mono text-[11px] text-ink-soft">
                        {locked ? formatNumber(points, 1) : "—"}
                      </p>
                      <span className="w-14 text-right text-[9px] uppercase tracking-wide text-muted">
                        {locked ? "já jogou" : "reserva"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
                Reservas não entram na pontuação da rodada, mas contam na valorização e no
                patrimônio do elenco.
              </p>
            </div>
          </div>
        )}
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
                  className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 py-2"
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

function RoundPitchRow({
  entries,
  lineup,
  pointsById,
  lockedPlayerIds,
  captainId,
  viceId,
  pendingOutId,
  subs,
  round,
}: {
  entries: Array<{ slot: { positions: string[] }; index: number }>;
  lineup: string[];
  pointsById: Map<string, ScoredPlayer>;
  lockedPlayerIds: Set<string>;
  captainId: string;
  viceId: string;
  pendingOutId: string | null;
  subs: Array<{ inId: string }>;
  round: number;
}) {
  if (entries.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3">
      {entries.map((entry) => {
        const playerId = lineup[entry.index];
        const player = playerId ? PLAYERS_BY_ID[playerId] : null;
        if (!player) return null;

        const scored = pointsById.get(player.id);
        const locked = lockedPlayerIds.has(player.id);
        const fixture = getPlayerFixture(player.id, round);
        const isCaptain = player.id === captainId;
        const isVice = player.id === viceId;
        const cameIn = subs.some((sub) => sub.inId === player.id);
        const pending = pendingOutId === player.id;

        return (
          <div
            key={player.id}
            className={cn(
              "relative flex min-h-[86px] w-[58px] shrink-0 flex-col rounded-lg border p-1.5 text-center shadow-lg sm:w-[92px]",
              pending
                ? "border-gold ring-2 ring-gold/40"
                : locked
                  ? "border-lime/45 bg-[#0a140e]"
                  : "border-white/15 bg-[#080d0a]/95",
            )}
          >
            <p className="truncate text-[9px] font-semibold leading-tight text-ink sm:text-[11px]">
              {player.name}
            </p>
            <p className="truncate text-[7px] text-muted sm:text-[9px]">
              {CLUBS_BY_ID[player.clubId]?.short} · {player.position}
            </p>
            <p className="mt-0.5 truncate text-[7px] text-muted sm:text-[8.5px]">
              {fixture ? formatKickoff(fixture.kickoff) : "sem jogo"}
            </p>
            <p className="mt-1 font-display text-base font-extrabold text-lime sm:text-lg">
              {locked && scored ? formatNumber(scored.finalPoints, 1) : "—"}
            </p>
            <div className="mt-auto flex items-center justify-center gap-0.5">
              {isCaptain ? (
                <span className="rounded bg-gold/15 px-1 font-mono text-[7px] font-bold text-gold">
                  C
                </span>
              ) : null}
              {isVice ? (
                <span className="rounded bg-white/10 px-1 font-mono text-[7px] text-muted">
                  V
                </span>
              ) : null}
              {cameIn ? (
                <span className="rounded bg-lime/15 px-1 font-mono text-[7px] font-bold text-lime">
                  SUB
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
