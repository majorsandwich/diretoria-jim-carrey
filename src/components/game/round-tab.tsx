"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Star,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { Badge, Button, Card, SectionLabel, Stat } from "@/components/ui";
import { CLUBS_BY_ID, PLAYERS_BY_ID } from "@/lib/data/seed";
import type { Player } from "@/lib/domain/types";
import { cn, formatFutereais, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";
import { Crest } from "./player-card";

export function RoundTab({ onGoToSquad }: { onGoToSquad: () => void }) {
  const { roundResult, isValid, simulate, seed } = useGame();

  if (!roundResult) {
    return (
      <div className="animate-fade-up">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <SectionLabel>Rodada</SectionLabel>
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
              A rodada começa quando você quiser.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              A simulação usa o mesmo motor do jogo real: scouts, capitão, substituições
              automáticas e variação de preço. Determinística por seed.
            </p>
          </div>
          <Badge tone="gold">
            <Wand2 className="h-3 w-3" /> Modo simulação
          </Badge>
        </div>

        <Card className="mt-6 flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white/[0.02] text-lime">
            <Wand2 className="h-6 w-6" />
          </div>
          <h2 className="mt-5 font-display text-xl font-bold">Nenhuma rodada simulada</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {isValid
              ? "Seu time está pronto. Rode a rodada 1 para ver a pontuação, as substituições automáticas e a valorização."
              : "Complete os 16 jogadores e defina o capitão e o vice para liberar a simulação."}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {isValid ? (
              <Button onClick={() => simulate(seed)}>
                <Sparkles className="h-4 w-4" /> Simular rodada 1
              </Button>
            ) : (
              <Button onClick={onGoToSquad}>
                Completar time <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button variant="secondary" onClick={onGoToSquad}>
              Abrir escalação
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { settlement, priceChanges, matches, seed: usedSeed } = roundResult;
  const captain = settlement.players.find((player) => player.multiplier === 2);
  const best = [...settlement.players].sort((a, b) => b.finalPoints - a.finalPoints)[0];
  const inToOut = new Map(
    settlement.autoSubstitutions.map((substitution) => [
      substitution.inId,
      substitution.outId,
    ]),
  );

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
          <SectionLabel>Rodada 1 · simulação</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            {formatNumber(settlement.total, 1)} pontos.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Seed {usedSeed} · mesmo motor do jogo real. O time abaixo já considera as
            substituições automáticas de quem fez 0 minutos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => simulate(usedSeed)}>
            <Sparkles className="h-3.5 w-3.5" /> Simular de novo
          </Button>
          <Button size="sm" variant="secondary" onClick={onGoToSquad}>
            Trocar time
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="Pontos" value={formatNumber(settlement.total, 1)} accent hint="total da rodada" />
        <Stat
          label="Capitão"
          value={captain ? `${formatNumber(captain.points, 1)} ×2` : "—"}
          hint={captain ? PLAYERS_BY_ID[captain.playerId]?.name : "ninguém dobrou"}
        />
        <Stat
          label="Subs automáticas"
          value={String(settlement.autoSubstitutions.length)}
          hint="jogadores com 0 minutos"
        />
        <Stat
          label="Melhor jogador"
          value={best ? formatNumber(best.finalPoints, 1) : "—"}
          hint={best ? PLAYERS_BY_ID[best.playerId]?.name : undefined}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Seu time</p>
            <Badge tone="default">
              <Star className="h-3 w-3" /> {settlement.players.length} titulares
            </Badge>
          </div>

          <div className="mt-3 space-y-1.5">
            {settlement.players.map((player) => {
              const info = PLAYERS_BY_ID[player.playerId];
              if (!info) return null;
              const club = CLUBS_BY_ID[info.clubId];
              const cameInFor = inToOut.get(player.playerId);
              const cameInForInfo = cameInFor ? PLAYERS_BY_ID[cameInFor] : null;

              return (
                <div
                  key={player.playerId}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-2.5",
                    player.multiplier === 2
                      ? "border-gold/30 bg-gold/[0.05]"
                      : "border-line bg-white/[0.02]",
                  )}
                >
                  <Crest clubId={info.clubId} size="sm" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold">{info.name}</p>
                      {player.multiplier === 2 ? (
                        <span className="rounded bg-gold/15 px-1 py-0.5 font-mono text-[8px] font-bold text-gold">
                          C
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[10px] text-muted">
                      {club?.short} · {info.position}
                      {cameInForInfo ? ` · entrou por ${cameInForInfo.name}` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-[11px] text-ink-soft">
                      {formatNumber(player.points, 1)}
                    </p>
                    <p className="text-[9px] text-muted">
                      {player.multiplier === 2 ? "×2" : "base"}
                    </p>
                  </div>

                  <p className="w-12 text-right font-display text-sm font-extrabold text-lime">
                    {formatNumber(player.finalPoints, 1)}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-3">
          {settlement.autoSubstitutions.length > 0 ? (
            <Card className="p-4">
              <p className="field-label">Substituições automáticas</p>
              <div className="mt-3 space-y-2">
                {settlement.autoSubstitutions.map((substitution) => {
                  const out = PLAYERS_BY_ID[substitution.outId];
                  const incoming = PLAYERS_BY_ID[substitution.inId];

                  return (
                    <div
                      key={`${substitution.outId}-${substitution.inId}`}
                      className="rounded-lg border border-line bg-white/[0.02] p-2.5 text-[10.5px] leading-relaxed"
                    >
                      <span className="font-semibold text-lime">{incoming?.name}</span>{" "}
                      entrou no lugar de{" "}
                      <span className="font-semibold text-ink-soft">{out?.name}</span>.
                      <span className="block text-[9.5px] text-muted">
                        {substitution.reason}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="field-label">Valorização</p>
              <TrendingUp className="h-3.5 w-3.5 text-lime" />
            </div>
            <div className="mt-3 space-y-1.5">
              {priceList.slice(0, 8).map(({ change, player }) => {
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
                      <p className="text-[8.5px] text-muted">{formatFutereais(change.newPrice)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="field-label">Jogos da rodada</p>
          <Badge tone="default">{matches.length} partidas</Badge>
        </div>

        <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {matches.map((match) => {
            const home = CLUBS_BY_ID[match.fixture.homeClubId];
            const away = CLUBS_BY_ID[match.fixture.awayClubId];

            return (
              <div
                key={match.fixture.id}
                className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3 py-2 text-[11px]"
              >
                <span className="w-[38%] truncate text-right text-ink-soft">
                  {home?.name ?? "Casa"}
                </span>
                <span className="shrink-0 font-display text-xs font-bold">
                  {match.homeGoals} <span className="text-muted">×</span> {match.awayGoals}
                </span>
                <span className="w-[38%] truncate text-ink-soft">
                  {away?.name ?? "Fora"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
