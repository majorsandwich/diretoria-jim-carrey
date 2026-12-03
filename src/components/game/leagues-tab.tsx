"use client";

import { ArrowUpRight, Lock, Swords, Trophy, Users } from "lucide-react";
import { Badge, Card, SectionLabel } from "@/components/ui";
import { cn, formatNumber } from "@/lib/utils";
import { useGame } from "./game-provider";

const BASE_STANDINGS = [
  { id: "tio", name: "Tio Patinhas FC", points: 184.2 },
  { id: "resenha", name: "Resenha FC", points: 172.8 },
  { id: "beco", name: "Cartola do Beco", points: 165.4 },
  { id: "pe", name: "Pé de Rato", points: 158.1 },
  { id: "diretoria", name: "Diretoria FC", points: 149.7 },
  { id: "zaga", name: "Zaga de Aço", points: 141.3 },
  { id: "meia", name: "Meia Boca", points: 132.9 },
  { id: "lanterna", name: "Lanterna Vermelha", points: 121.5 },
];

const PRIVATE_LEAGUES = [
  { name: "Liga dos Corneteiros", members: 12, format: "H2H + playoffs" },
  { name: "Resenha FC", members: 8, format: "Pontos corridos" },
  { name: "Mata-Mata da Diretoria", members: 16, format: "Mata-mata" },
];

export function LeaguesTab() {
  const { roundSettlement, notify, history } = useGame();
  const roundPoints = roundSettlement?.total ?? 0;
  const totalPoints = history.reduce((sum, item) => sum + item.points, 0) + roundPoints;

  const standings = [
    ...BASE_STANDINGS,
    { id: "me", name: "Você", points: totalPoints },
  ].sort((a, b) => b.points - a.points);

  const opponentScore = 48.6;
  const h2hResult =
    roundPoints > opponentScore ? "Vitória" : roundPoints === opponentScore ? "Empate" : "Derrota";

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionLabel>Ligas</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Uma escalação. Todas as disputas.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            A liga global é automática. As privadas são criadas pelos administradores e
            podem ser de pontos corridos, H2H, H2H com playoffs ou mata-mata.
          </p>
        </div>
        <Badge tone="lime">
          <Trophy className="h-3 w-3" /> Rodada 1 de 38
        </Badge>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="field-label">Liga global</p>
              <p className="mt-0.5 text-[10.5px] text-muted">Ranking por pontos totais</p>
            </div>
            <Badge tone="lime">
              <Users className="h-3 w-3" /> 9 treinadores
            </Badge>
          </div>

          <div className="mt-3 overflow-hidden rounded-xl border border-line">
            <div className="grid grid-cols-[36px_1fr_70px_52px] bg-white/[0.03] px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-muted">
              <span>#</span>
              <span>Treinador</span>
              <span className="text-right">Pontos</span>
              <span className="text-right">Tend.</span>
            </div>

            {standings.map((row, index) => {
              const isMe = row.id === "me";
              return (
                <div
                  key={row.id}
                  className={cn(
                    "grid grid-cols-[36px_1fr_70px_52px] items-center border-t border-line px-3 py-2 text-[11px]",
                    isMe && "bg-lime/[0.055]",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[10px]",
                      index === 0 ? "text-gold" : "text-muted",
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className={cn("truncate", isMe ? "font-semibold text-lime" : "text-ink-soft")}>
                    {row.name}
                  </span>
                  <span className="text-right font-mono text-[10.5px] text-ink">
                    {row.points > 0 ? formatNumber(row.points, 1) : "—"}
                  </span>
                  <span className="flex justify-end">
                    <ArrowUpRight className="h-3 w-3 text-lime/70" />
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="field-label">Confronto direto</p>
              <p className="mt-0.5 text-[10.5px] text-muted">Rodada 1 · H2H</p>
            </div>
            <Badge tone="default">
              <Swords className="h-3 w-3" /> 1 × 1
            </Badge>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-white/[0.02] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-lime">Você</p>
                <p className="text-[9.5px] text-muted">Sua escalação</p>
              </div>
              <p className="font-display text-lg font-extrabold">
                {roundPoints > 0 ? formatNumber(roundPoints, 1) : "—"}
              </p>
            </div>

            <div className="my-2 flex items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-muted">
              <span className="h-px flex-1 bg-line" />
              versus
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">Resenha FC</p>
                <p className="text-[9.5px] text-muted">Tio Patinhas</p>
              </div>
              <p className="font-display text-lg font-extrabold">
                {formatNumber(opponentScore, 1)}
              </p>
            </div>
          </div>

          <div
            className={cn(
              "mt-3 rounded-lg border px-3 py-2 text-[10.5px]",
              h2hResult === "Vitória"
                ? "border-lime/25 bg-lime/[0.06] text-lime"
                : h2hResult === "Empate"
                  ? "border-gold/25 bg-gold/[0.06] text-gold"
                  : "border-danger/25 bg-danger/[0.06] text-danger",
            )}
          >
            {roundSettlement
              ? `${h2hResult} na rodada.`
              : "Inicie a rodada para ver o resultado do confronto."}
          </div>

          <p className="mt-3 text-[9.5px] leading-relaxed text-muted">
            Vitória vale 3 pontos, empate vale 1. Com 20 treinadores, são 35 rodadas de fase
            regular + 3 de playoffs.
          </p>
        </Card>
      </div>

      <div>
        <div className="mb-2 flex items-end justify-between">
          <div>
            <p className="field-label">Ligas privadas</p>
            <p className="text-[10.5px] text-muted">
              Criadas e liberadas pelos administradores
            </p>
          </div>
          <Badge tone="gold">
            <Lock className="h-3 w-3" /> Admin
          </Badge>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {PRIVATE_LEAGUES.map((league) => (
            <Card key={league.name} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-lime/10 text-lime">
                  <Trophy className="h-4 w-4" />
                </div>
                <Badge tone="default">{league.format}</Badge>
              </div>
              <p className="mt-3 text-sm font-semibold">{league.name}</p>
              <p className="mt-0.5 text-[10.5px] text-muted">
                {league.members} participantes
              </p>
              <button
                type="button"
                onClick={() =>
                  notify("Ligas privadas são criadas por admins. Esta tela é uma prévia.", "info")
                }
                className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line-strong text-[10.5px] font-medium text-ink-soft transition hover:border-lime/40 hover:text-lime"
              >
                Ver liga <ArrowUpRight className="h-3 w-3" />
              </button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
