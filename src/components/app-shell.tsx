"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Coins,
  LayoutDashboard,
  LogOut,
  PlayCircle,
  Settings2,
  ShieldCheck,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import type { Session } from "@/lib/session-types";
import { PLAYERS_BY_ID } from "@/lib/data/seed";
import { cn, formatFutereais, formatNumber, initials } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge, Card, SectionLabel, Stat } from "@/components/ui";
import { useGame } from "@/components/game/game-provider";
import { MarketTab } from "@/components/game/market-tab";
import { SquadTab } from "@/components/game/squad-tab";
import { RoundTab } from "@/components/game/round-tab";
import { LeaguesTab } from "@/components/game/leagues-tab";
import { AdminTab } from "@/components/game/admin-tab";

const tabs = [
  { key: "overview", label: "Visão geral", short: "Início", icon: LayoutDashboard },
  { key: "market", label: "Mercado", short: "Mercado", icon: Coins },
  { key: "squad", label: "Escalação", short: "Escalação", icon: Swords },
  { key: "round", label: "Rodada", short: "Rodada", icon: PlayCircle },
  { key: "leagues", label: "Ligas", short: "Ligas", icon: Trophy },
  { key: "admin", label: "Admin", short: "Admin", icon: Settings2 },
] as const;

type TabKey = (typeof tabs)[number]["key"];

export function AppShell({ session }: { session: Session }) {
  const [tab, setTab] = useState<TabKey>("overview");
  const { seasonRound } = useGame();
  const current = tabs.find((item) => item.key === tab) ?? tabs[0];

  return (
    <div className="min-h-dvh bg-bg">
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line lg:flex">
          <div className="flex h-20 items-center gap-2.5 border-b border-line px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime font-display text-lg font-black text-bg shadow-glow">
                D
              </span>
              <span className="font-display text-[13px] font-bold tracking-tight">
                Diretoria <span className="text-muted">JIM CARREY</span>
              </span>
            </Link>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            <p className="field-label px-3 pb-2 pt-3">Temporada 2027</p>
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition",
                    active
                      ? "bg-lime/10 text-ink"
                      : "text-muted hover:bg-ink/[0.05] hover:text-ink",
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-lime" : "text-muted")} />
                  {item.label}
                  {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-lime" /> : null}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-line p-3">
            <div className="rounded-xl border border-line bg-ink/[0.03] p-3">
              <div className="flex items-center gap-2.5">
                <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface text-[10px] font-bold">
                  {session.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={session.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initials(session.name)
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{session.name}</p>
                  <p className="text-[10px] text-muted">
                    {session.demo ? "Modo demonstração" : "Membro do servidor"}
                  </p>
                </div>
              </div>
              <form action="/api/auth/logout" method="post" className="mt-3">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-line px-2 py-1.5 text-[11px] text-muted transition hover:border-danger/30 hover:text-danger"
                >
                  <LogOut className="h-3 w-3" /> Sair
                </button>
              </form>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <Link href="/" className="lg:hidden">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime font-display text-sm font-black text-bg">
                  D
                </span>
              </Link>
              <div>
                <p className="field-label">Painel</p>
                <p className="font-display text-sm font-bold leading-tight">{current.label}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <Badge tone={session.demo ? "gold" : "lime"}>
                {session.demo ? "Demo" : "Discord"}
              </Badge>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold leading-tight">{session.name}</p>
                <p className="text-[10px] text-muted">Rodada {seasonRound} de 38</p>
              </div>
              <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-line bg-surface text-[11px] font-bold">
                {session.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={session.avatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials(session.name)
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
            {tab === "overview" ? <Overview name={session.name} onNavigate={setTab} /> : null}
            {tab === "market" ? <MarketTab /> : null}
            {tab === "squad" ? <SquadTab onStarted={() => setTab("round")} /> : null}
            {tab === "round" ? <RoundTab onGoToSquad={() => setTab("squad")} /> : null}
            {tab === "leagues" ? <LeaguesTab /> : null}
            {tab === "admin" ? <AdminTab /> : null}
          </main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/90 backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-6">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "flex flex-col items-center gap-1 px-1 py-2.5 text-[9px] font-medium transition",
                  active ? "text-lime" : "text-muted",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.short}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function Overview({
  name,
  onNavigate,
}: {
  name: string;
  onNavigate: (tab: TabKey) => void;
}) {
  const { squad, filledCount, cash, squadValue, patrimony, isValid, isComplete, round, roundSettlement, seasonRound, history } = useGame();
  const captain = squad.captainId ? PLAYERS_BY_ID[squad.captainId] : null;
  const vice = squad.viceCaptainId ? PLAYERS_BY_ID[squad.viceCaptainId] : null;
  const total = roundSettlement?.total;

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionLabel>Bem-vindo de volta</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Boa, {name.split(" ")[0]}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            O Brasileirão 2027 ainda não começou. Monte o time, teste formações e simule a
            primeira rodada com o mesmo motor da temporada.
          </p>
        </div>
        <Badge tone={isValid ? "lime" : "gold"} className="w-fit">
          <Sparkles className="h-3 w-3" /> {isValid ? "Time pronto" : "Time em montagem"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Patrimônio"
          value={formatFutereais(patrimony)}
          hint="caixa + elenco"
          accent
        />
        <Stat label="Caixa" value={formatFutereais(cash)} hint="livre para reforços" />
        <Stat
          label="Elenco"
          value={`${filledCount} / 16`}
          hint={formatFutereais(squadValue)}
        />
        <Stat label="Rodada" value={`${seasonRound} / 38`} hint="Temporada 2027" />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime/10 text-lime">
                {round ? <TrendingUp className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
              </span>
              <h2 className="font-display text-lg font-bold">
                {round
                  ? round.finished
                    ? `Rodada ${round.round} encerrada: ${formatNumber(total ?? 0, 1)} pontos`
                    : `Rodada ${round.round} em andamento: ${formatNumber(total ?? 0, 1)} pontos`
                  : isComplete
                    ? "Seu time está pronto"
                    : "Seu primeiro time começa aqui"}
              </h2>
            </div>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
              {round
                ? `A rodada está ${round.finished ? "encerrada" : "em andamento"}: ${round.revealed} de ${round.windows.length} janelas simuladas e ${round.subs.length} substituições manuais. Veja os scouts e a valorização.`
                : isComplete
                  ? "Você já tem os 16 jogadores e o capitão definido. Inicie a rodada para acompanhar janela por janela e fazer suas substituições."
                  : "São 11 titulares e 5 reservas, um por posição, com F$ 1.000. Escolha uma das 9 formações, defina o capitão e o vice — e deixe o resto com o motor de pontuação."}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate(round ? "round" : "squad")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-lime px-4 text-xs font-semibold text-bg transition hover:bg-[#c9ff6a]"
              >
                {round ? "Ver rodada" : isComplete ? "Revisar elenco" : "Montar elenco"}{" "}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("market")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong px-4 text-xs font-medium text-ink-soft transition hover:border-lime/40"
              >
                Explorar mercado
              </button>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="field-label">Seu time</p>
            <Badge tone={isComplete ? (isValid ? "lime" : "gold") : "default"}>
              {squad.formation}
            </Badge>
          </div>

          <div className="mt-3 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Capitão</span>
              <span className="truncate font-medium text-ink-soft">
                {captain?.name ?? "não definido"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Vice</span>
              <span className="truncate font-medium text-ink-soft">
                {vice?.name ?? "não definido"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Elenco</span>
              <span className="font-mono text-ink-soft">{filledCount} / 16</span>
            </div>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full rounded-full bg-lime transition-all duration-500"
              style={{ width: `${Math.min(100, (squadValue / Math.max(1, patrimony)) * 100)}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
            <span>Elenco {formatFutereais(squadValue)}</span>
            <span>Caixa {formatFutereais(cash)}</span>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Regras fechadas",
            text: "9 formações, 3 subs e capitão travado.",
          },
          {
            icon: Users,
            title: "Para 50 amigos",
            text: "Liga global + privadas no mesmo time.",
          },
          {
            icon: Wallet,
            title: "Mercado vivo",
            text: "Preço muda por desempenho e procura.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="p-4">
              <Icon className="h-4 w-4 text-lime" />
              <p className="mt-3 text-xs font-semibold">{item.title}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.text}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="field-label">Últimas rodadas</p>
          <Badge tone="default">{history.length} aplicadas</Badge>
        </div>
        {history.length > 0 ? (
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {[...history]
              .slice(-6)
              .reverse()
              .map((item) => (
                <div
                  key={item.round}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line bg-ink/[0.03] px-2.5 py-2 text-[11px]"
                >
                  <span className="text-muted">Rodada {item.round}</span>
                  <span className="font-mono text-lime">
                    {formatNumber(item.points, 1)} pts
                  </span>
                  <span className="text-[9px] text-muted">{item.subs} subs</span>
                </div>
              ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            Aplique uma rodada para começar o histórico e liberar a próxima.
          </p>
        )}
      </Card>
    </div>
  );
}
