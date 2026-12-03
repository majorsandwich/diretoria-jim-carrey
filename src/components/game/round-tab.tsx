"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Clock,
  RefreshCw,
  Sparkles,
  Star,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { Badge, Button, Card, SectionLabel, Stat } from "@/components/ui";
import { CLUBS_BY_ID, PLAYERS_BY_ID } from "@/lib/data/seed";
import { getPlayerFixture, getRoundWindows } from "@/lib/data/schedule";
import type { Player } from "@/lib/domain/types";
import { cn, formatFutereais, formatKickoff, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Crest } from "./player-card";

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
    isValid,
    seed,
    setSeed,
  } = useGame();

  const [outId, setOutId] = useState("");
  const [inId, setInId] = useState("");

  if (!round) {
    const windows = getRoundWindows(1);

    return (
      <div className="animate-fade-up space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <SectionLabel>Rodada</SectionLabel>
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
              A rodada avança por horário.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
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
          <h2 className="mt-5 font-display text-xl font-bold">Nenhuma rodada iniciada</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            {isValid
              ? "Seu time está pronto. Inicie a rodada e avance janela por janela para ver a pontuação e fazer substituições."
              : "Complete os 16 jogadores e defina o capitão e o vice para liberar a rodada."}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            {isValid ? (
              <Button onClick={() => startRound(seed)}>
                <Sparkles className="h-4 w-4" /> Iniciar rodada 1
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
              <label htmlFor="round-seed" className="text-[10px] text-muted">
                Seed
              </label>
              <input
                id="round-seed"
                type="number"
                value={seed}
                onChange={(event) => setSeed(Number(event.target.value) || 2027)}
                className="h-9 w-20 rounded-lg border border-line bg-bg/60 px-2 font-mono text-[10.5px] outline-none focus:border-lime/40"
              />
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Agenda da rodada</p>
            <Clock className="h-3.5 w-3.5 text-lime" />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {windows.map((window, index) => (
              <div
                key={window.kickoff}
                className="rounded-xl border border-line bg-white/[0.02] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] text-lime">
                    {formatKickoff(window.kickoff, true)}
                  </p>
                  <span className="text-[8px] uppercase tracking-[0.12em] text-muted">
                    Janela {index + 1}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-[10.5px] text-muted">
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
  const captainId = round.lineup.captainId;
  const captainStats = round.statsByPlayerId[captainId];
  const captainEligible =
    lockedPlayerIds.has(captainId) && (captainStats?.minutes ?? 0) === 0;
  const outOptions = round.lineup.starters
    .map((id) => PLAYERS_BY_ID[id])
    .filter((player): player is Player => Boolean(player));
  const inOptions = round.lineup.bench
    .filter((id) => !lockedPlayerIds.has(id))
    .map((id) => PLAYERS_BY_ID[id])
    .filter((player): player is Player => Boolean(player));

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
            Rodada 1 · {finished ? "encerrada" : `janela ${revealed} de ${round.windows.length}`}
          </SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            {formatNumber(total, 1)} pontos.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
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
          ) : null}
          <Button variant="secondary" onClick={onGoToSquad}>
            Trocar time
          </Button>
          <Button variant="ghost" onClick={resetRound}>
            <RefreshCw className="h-3.5 w-3.5" /> Reiniciar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="Pontos" value={formatNumber(total, 1)} accent hint={finished ? "total da rodada" : "parcial da rodada"} />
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
                          "grid h-5 w-5 place-items-center rounded-full font-mono text-[8px]",
                          played
                            ? "bg-lime/15 text-lime"
                            : next
                              ? "bg-gold/20 text-gold"
                              : "bg-white/5 text-muted",
                        )}
                      >
                        {index + 1}
                      </span>
                      <p className="font-mono text-[10.5px] text-ink-soft">
                        {formatKickoff(window.kickoff, true)}
                      </p>
                    </div>
                    <span className="text-[8.5px] uppercase tracking-[0.12em] text-muted">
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
                          className="flex items-center gap-1.5 rounded-md bg-black/15 px-2 py-1 text-[9.5px]"
                        >
                          <span className="w-[38%] truncate text-right text-muted">
                            {CLUBS_BY_ID[fixture.homeClubId]?.short}
                          </span>
                          <span className="shrink-0 font-display text-[10px] font-bold">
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

        <div className="space-y-3">
          {revealed > 0 && !finished ? (
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="field-label">Substituições</p>
                <Badge tone={round.subs.length >= 3 ? "danger" : "gold"}>
                  {round.subs.length} / 3
                </Badge>
              </div>

              <div className="mt-3 space-y-2">
                <div>
                  <label htmlFor="out-player" className="text-[10px] text-muted">
                    Sai
                  </label>
                  <select
                    id="out-player"
                    value={outId}
                    onChange={(event) => setOutId(event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-line bg-bg/60 px-2 text-[11px] text-ink-soft outline-none focus:border-lime/40"
                  >
                    <option value="">Escolha quem sai</option>
                    {outOptions.map((player) => {
                      const isCaptain = player.id === captainId;
                      const disabled = isCaptain && !captainEligible;
                      const fixture = getPlayerFixture(player.id);
                      return (
                        <option key={player.id} value={player.id} disabled={disabled}>
                          {player.name} · {player.position}
                          {fixture ? ` · ${formatKickoff(fixture.kickoff)}` : ""}
                          {isCaptain && !captainEligible ? " · capitão travado" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label htmlFor="in-player" className="text-[10px] text-muted">
                    Entra
                  </label>
                  <select
                    id="in-player"
                    value={inId}
                    onChange={(event) => setInId(event.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-line bg-bg/60 px-2 text-[11px] text-ink-soft outline-none focus:border-lime/40"
                  >
                    <option value="">Escolha quem entra</option>
                    {inOptions.map((player) => {
                      const fixture = getPlayerFixture(player.id);
                      return (
                        <option key={player.id} value={player.id}>
                          {player.name} · {player.position}
                          {fixture ? ` · ${formatKickoff(fixture.kickoff)}` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <Button
                  className="w-full"
                  size="sm"
                  disabled={!outId || !inId || round.subs.length >= 3}
                  onClick={() => {
                    if (applyRoundSub(outId, inId)) {
                      setOutId("");
                      setInId("");
                    }
                  }}
                >
                  Substituir
                </Button>

                <p className="text-[9px] leading-relaxed text-muted">
                  Só entra quem ainda não jogou. O capitão só pode sair depois que o time
                  dele jogar e ele fizer 0 minutos. Quem entra no lugar nunca dobra.
                </p>
                {inOptions.length === 0 ? (
                  <p className="text-[9px] text-gold">
                    Todos os reservas já jogaram ou já entraram.
                  </p>
                ) : null}
              </div>
            </Card>
          ) : null}

          {finished ? (
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="field-label">Valorização</p>
                <TrendingUp className="h-3.5 w-3.5 text-lime" />
              </div>
              <div className="mt-3 space-y-1.5">
                {priceList.slice(0, 10).map(({ change, player }) => {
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
                        <p className="truncate text-[10.5px] font-medium">{player.name}</p>
                        <p className="truncate text-[9px] text-muted">
                          {change.reasons.length > 0
                            ? change.reasons.join(" · ")
                            : "sem mudança relevante"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={cn(
                            "font-mono text-[10px]",
                            positive ? "text-lime" : negative ? "text-danger" : "text-muted",
                          )}
                        >
                          {positive ? "+" : ""}
                          {formatNumber(change.change, 1)}
                        </p>
                        <p className="text-[8.5px] text-muted">
                          {formatFutereais(change.newPrice)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="field-label">Seu time na rodada</p>
          <Badge tone="default">
            <Star className="h-3 w-3" /> {settlement?.players.length ?? 0} titulares
          </Badge>
        </div>

        <div className="mt-3 space-y-1.5">
          {settlement?.players.map((player) => {
            const info = PLAYERS_BY_ID[player.playerId];
            if (!info) return null;
            const club = CLUBS_BY_ID[info.clubId];
            const fixture = getPlayerFixture(info.id);
            const locked = lockedPlayerIds.has(info.id);
            const isCaptain = info.id === round.lineup.captainId;
            const isVice = info.id === round.lineup.viceCaptainId;
            const doubled = player.multiplier === 2;

            return (
              <div
                key={player.playerId}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-2.5",
                  doubled
                    ? "border-gold/30 bg-gold/[0.05]"
                    : "border-line bg-white/[0.02]",
                )}
              >
                <Crest clubId={info.clubId} size="sm" />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-semibold">{info.name}</p>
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
                  <p className="truncate text-[10px] text-muted">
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
      </Card>

      {round.subs.length > 0 ? (
        <Card className="p-4">
          <p className="field-label">Substituições feitas</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {round.subs.map((sub, index) => (
              <span
                key={`${sub.outId}-${sub.inId}-${index}`}
                className="rounded-full border border-line bg-white/[0.02] px-2.5 py-1 text-[9.5px] text-muted"
              >
                {PLAYERS_BY_ID[sub.inId]?.name} entrou por{" "}
                {PLAYERS_BY_ID[sub.outId]?.name}
              </span>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
