"use client";

import { useEffect, useMemo, useState } from "react";
import { Database, Play, RefreshCw, RotateCcw, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, SectionLabel, Stat } from "@/components/ui";
import { CLUBS_BY_ID, CLUBS, FIXTURES, getRoundFixtures, PLAYERS, PLAYERS_BY_ID } from "@/lib/data/seed";
import { demandFor } from "@/lib/domain/demand";
import { expectedScore, nextPrice } from "@/lib/domain/pricing";
import { scorePlayer } from "@/lib/domain/scoring";
import { simulateRound, type SimulationResult } from "@/lib/domain/simulation";
import type { Player } from "@/lib/domain/types";
import { cn, formatFutereais, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";

type AdminResult = {
  seed: number;
  round: number;
  simulation: SimulationResult;
  top: Array<{ player: Player; points: number }>;
};

export function AdminTab() {
  const {
    seasonRound,
    setSeasonRound,
    resetSeason,
    cash,
    patrimony,
    squadValue,
    history,
    round: liveRound,
  } = useGame();
  const [seedInput, setSeedInput] = useState("2027");
  const [simRound, setSimRound] = useState(seasonRound);
  const [result, setResult] = useState<AdminResult | null>(null);

  useEffect(() => {
    setSimRound(seasonRound);
  }, [seasonRound]);

  const run = () => {
    const seed = Number(seedInput) || 2027;
    const simulation = simulateRound({
      fixtures: getRoundFixtures(simRound),
      players: PLAYERS,
      clubsById: CLUBS_BY_ID,
      seed,
    });

    const top = Object.values(simulation.statsByPlayerId)
      .map((stats) => {
        const player = PLAYERS_BY_ID[stats.playerId];
        return player ? { player, points: scorePlayer(stats, player.position) } : null;
      })
      .filter((entry): entry is { player: Player; points: number } => entry !== null)
      .sort((a, b) => b.points - a.points)
      .slice(0, 10);

    setResult({ seed, round: simRound, simulation, top });
  };

  const summary = useMemo(() => {
    if (!result) return null;
    const goals = result.simulation.matches.reduce(
      (total, match) => total + match.homeGoals + match.awayGoals,
      0,
    );

    return {
      matches: result.simulation.matches.length,
      goals,
      average: goals / Math.max(1, result.simulation.matches.length),
    };
  }, [result]);

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <SectionLabel>Admin</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Controle a base e o caos.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Rode qualquer rodada com uma seed, veja os maiores pontuadores e simule a
            variação de preço antes de aplicar na temporada.
          </p>
        </div>
        <Badge tone="gold">
          <ShieldAlert className="h-3 w-3" /> Restrito a admins em produção
        </Badge>
      </div>

      <Card className="p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
          <div>
            <p className="field-label">Temporada</p>
            <p className="mt-1 font-display text-lg font-bold">
              Rodada {seasonRound} de 38
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Caixa {formatFutereais(cash)} · Elenco {formatFutereais(squadValue)} ·
              Patrimônio {formatFutereais(patrimony)}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="season-round-admin" className="field-label">
                Rodada de teste
              </label>
              <select
                id="season-round-admin"
                value={seasonRound}
                onChange={(event) => setSeasonRound(Number(event.target.value))}
                className="mt-1 h-10 rounded-xl border border-line bg-bg/60 px-3 text-xs outline-none focus:border-lime/40"
              >
                {Array.from({ length: 38 }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    Rodada {value}
                  </option>
                ))}
              </select>
            </div>

            <Button variant="secondary" onClick={resetSeason}>
              <RotateCcw className="h-4 w-4" /> Reiniciar temporada (F$ 1.000)
            </Button>
          </div>
        </div>

        {liveRound ? (
          <p className="mt-3 rounded-lg border border-gold/25 bg-gold/[0.06] px-3 py-2 text-[10.5px] text-gold">
            Há uma rodada em andamento na aba Rodada. Aplique ou reinicie antes de mudar a
            rodada da temporada.
          </p>
        ) : null}
      </Card>

      {history.length > 0 ? (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="field-label">Rodadas aplicadas</p>
            <Badge tone="default">{history.length}</Badge>
          </div>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {[...history]
              .slice(-8)
              .reverse()
              .map((item) => (
                <div
                  key={item.round}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white/[0.02] px-2.5 py-2 text-[10.5px]"
                >
                  <span className="text-muted">R{item.round}</span>
                  <span className="font-mono text-lime">
                    {formatNumber(item.points, 1)}
                  </span>
                  <span className="text-[9px] text-muted">{item.subs} subs</span>
                </div>
              ))}
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-[150px]">
            <label htmlFor="admin-round" className="field-label">
              Rodada
            </label>
            <select
              id="admin-round"
              value={simRound}
              onChange={(event) => setSimRound(Number(event.target.value))}
              className="mt-1 h-10 w-full rounded-xl border border-line bg-bg/60 px-3 text-xs outline-none focus:border-lime/40"
            >
              {Array.from({ length: 38 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  Rodada {value}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:max-w-[180px]">
            <label htmlFor="admin-seed" className="field-label">
              Seed
            </label>
            <input
              id="admin-seed"
              value={seedInput}
              onChange={(event) => setSeedInput(event.target.value.replace(/\D/g, "").slice(0, 9))}
              className="mt-1 h-10 w-full rounded-xl border border-line bg-bg/60 px-3 font-mono text-xs outline-none focus:border-lime/40"
            />
          </div>

          <Button onClick={run} className="w-full sm:w-auto">
            <Play className="h-4 w-4" /> Rodar simulação
          </Button>

          {result ? (
            <Button variant="secondary" onClick={run} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" /> Rodar de novo
            </Button>
          ) : null}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="Clubes" value={String(CLUBS.length)} hint="base do Brasileirão" />
        <Stat label="Jogadores" value={String(PLAYERS.length)} hint="seed completa" />
        <Stat label="Jogos" value={String(FIXTURES.length)} hint="38 rodadas" />
        <Stat
          label="Simulação"
          value={`${simRound} / 38`}
          hint={result ? "rodada simulada" : "pronta para simular"}
          accent
        />
      </div>

      {!result ? (
        <Card className="flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-white/[0.02] text-lime">
            <Database className="h-5 w-5" />
          </div>
          <p className="mt-4 font-display text-lg font-bold">Nenhuma simulação rodada</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Escolha a rodada e a seed. O resultado mostra os jogos, os scouts e a variação
            de preço simulada.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Stat label="Partidas" value={String(summary?.matches ?? 0)} />
            <Stat label="Gols" value={String(summary?.goals ?? 0)} />
            <Stat label="Média de gols" value={formatNumber(summary?.average ?? 0, 1)} />
            <Stat
              label="Maior pontuação"
              value={formatNumber(result.top[0]?.points ?? 0, 1)}
              hint={result.top[0]?.player.name}
              accent
            />
          </div>

          <div className="grid gap-3 xl:grid-cols-[1.15fr_0.85fr]">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="field-label">Top 10 da rodada</p>
                <Badge tone="default">seed {result.seed}</Badge>
              </div>

              <div className="mt-3 space-y-1.5">
                {result.top.map((entry, index) => {
                  const club = CLUBS_BY_ID[entry.player.clubId];

                  return (
                    <div
                      key={entry.player.id}
                      className="flex items-center gap-3 rounded-lg border border-line bg-white/[0.02] px-2.5 py-2"
                    >
                      <span className="w-4 font-mono text-[9px] text-muted">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold">{entry.player.name}</p>
                        <p className="text-[9px] text-muted">
                          {club?.short} · {entry.player.position}
                        </p>
                      </div>
                      <p className="font-mono text-[11px] text-lime">
                        {formatNumber(entry.points, 1)}
                      </p>
                      <p className="w-16 text-right font-mono text-[9.5px] text-muted">
                        {formatFutereais(entry.player.price)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4">
              <p className="field-label">Prévia de preço</p>
              <p className="mt-1 text-[10px] text-muted">
                Aplicada depois do fechamento da rodada, com teto de ±15%.
              </p>

              <div className="mt-3 space-y-2">
                {result.top.slice(0, 5).map((entry) => {
                  const change = nextPrice({
                    currentPrice: entry.player.price,
                    score: entry.points,
                    expectedScore: expectedScore(entry.player.position, entry.player.price),
                    demand: demandFor(entry.player.id),
                  });
                  const positive = change.change > 0;

                  return (
                    <div
                      key={entry.player.id}
                      className="rounded-lg border border-line bg-white/[0.02] px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[10.5px] font-medium">{entry.player.name}</p>
                        <p
                          className={cn(
                            "font-mono text-[10px]",
                            positive ? "text-lime" : change.change < 0 ? "text-danger" : "text-muted",
                          )}
                        >
                          {positive ? "+" : ""}
                          {formatNumber(change.change, 1)}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[9px] text-muted">
                        <span>{formatFutereais(change.oldPrice)}</span>
                        <span>→</span>
                        <span className="text-ink-soft">{formatFutereais(change.newPrice)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-[9px] leading-relaxed text-muted">
                Em produção, esta ação exige permissão de admin e fica registrada na auditoria.
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
