"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Coins,
  Construction,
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
import { formatFutereais, initials } from "@/lib/utils";
import { Badge, Card, SectionLabel, Stat } from "@/components/ui";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "overview", label: "Visão geral", short: "Início", icon: LayoutDashboard },
  { key: "market", label: "Mercado", short: "Mercado", icon: Coins },
  { key: "squad", label: "Escalação", short: "Escalação", icon: Swords },
  { key: "round", label: "Rodada", short: "Rodada", icon: PlayCircle },
  { key: "leagues", label: "Ligas", short: "Ligas", icon: Trophy },
  { key: "admin", label: "Admin", short: "Admin", icon: Settings2 },
] as const;

type TabKey = (typeof tabs)[number]["key"];

const placeholders: Record<
  Exclude<TabKey, "overview">,
  { title: string; text: string; bullets: string[] }
> = {
  market: {
    title: "Mercado",
    text: "Filtre por posição, compare jogadores e monte seu elenco com F$ 1.000.",
    bullets: ["Busca e filtros por posição", "Comparação lado a lado", "Gráfico de valorização"],
  },
  squad: {
    title: "Escalação",
    text: "Escolha a formação, os 11 titulares, os 5 reservas e o capitão.",
    bullets: ["10 formações validadas", "3 substituições por rodada", "Capitão e vice"],
  },
  round: {
    title: "Rodada",
    text: "Simule a rodada, veja a pontuação e as substituições automáticas.",
    bullets: ["Pontuação por scout", "Trava jogador por jogador", "Variação de preços"],
  },
  leagues: {
    title: "Ligas",
    text: "Liga global, ligas privadas, H2H, playoffs e mata-mata.",
    bullets: ["Ranking geral", "Confrontos diretos", "Convites e permissões"],
  },
  admin: {
    title: "Admin",
    text: "Controle a base, rode simulações e acompanhe a auditoria.",
    bullets: ["Rodadas e scouts", "Preços e mercado", "Simulação com seed"],
  },
};

export function AppShell({ session }: { session: Session }) {
  const [tab, setTab] = useState<TabKey>("overview");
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
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition",
                    active
                      ? "bg-lime/10 text-ink"
                      : "text-muted hover:bg-white/[0.04] hover:text-ink",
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
            <div className="rounded-xl border border-line bg-white/[0.02] p-3">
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
              <Badge tone={session.demo ? "gold" : "lime"}>
                {session.demo ? "Demo" : "Discord"}
              </Badge>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold leading-tight">{session.name}</p>
                <p className="text-[10px] text-muted">Rodada 1 de 38</p>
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
            {tab === "overview" ? (
              <Overview name={session.name} onNavigate={setTab} />
            ) : (
              <Placeholder tab={tab} />
            )}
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
  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionLabel>Bem-vindo de volta</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Boa, {name.split(" ")[0]}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            O Brasileirão 2027 ainda não começou. Aproveite para montar o time, testar
            formações e simular a primeira rodada.
          </p>
        </div>
        <Badge tone="lime" className="w-fit">
          <Sparkles className="h-3 w-3" /> Fase 0 concluída
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat label="Orçamento" value={formatFutereais(1000)} hint="Futereais disponíveis" accent />
        <Stat label="Elenco" value="0 / 16" hint="11 titulares + 5 reservas" />
        <Stat label="Rodada" value="1 / 38" hint="Temporada 2027" />
        <Stat label="Patrimônio" value={formatFutereais(1000)} hint="Valor do elenco + caixa" />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime/10 text-lime">
                <Swords className="h-4 w-4" />
              </span>
              <h2 className="font-display text-lg font-bold">Seu primeiro time começa aqui</h2>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
              São 11 titulares e 5 reservas, um por posição, com F$ 1.000. Escolha uma das
              10 formações, defina o capitão e o vice — e deixe o resto com o motor de pontuação.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate("squad")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-lime px-4 text-xs font-semibold text-bg transition hover:bg-[#c9ff6a]"
              >
                Montar elenco <ArrowRight className="h-3.5 w-3.5" />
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
          <p className="field-label">Próximos passos</p>
          <div className="mt-3 space-y-3">
            {[
              { icon: Construction, title: "Motor de jogo", text: "Formações, scouts e capitão" },
              { icon: Coins, title: "Mercado", text: "Elenco, preços e valorização" },
              { icon: TrendingUp, title: "Rodada", text: "Simulação e pontuação ao vivo" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-white/[0.02] text-muted">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink-soft">{item.title}</p>
                    <p className="text-[11px] text-muted">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Regras fechadas", text: "10 formações, 3 subs e capitão travado." },
          { icon: Users, title: "Para 50 amigos", text: "Liga global + privadas no mesmo time." },
          { icon: Wallet, title: "Mercado vivo", text: "Preço muda por desempenho e procura." },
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
    </div>
  );
}

function Placeholder({ tab }: { tab: Exclude<TabKey, "overview"> }) {
  const data = placeholders[tab];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <SectionLabel>{data.title}</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em]">
            {data.title}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{data.text}</p>
        </div>
        <Badge tone="gold" className="w-fit">
          <Construction className="h-3 w-3" /> Em construção
        </Badge>
      </div>

      <Card className="mt-6 flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white/[0.02] text-lime">
          <Construction className="h-6 w-6" />
        </div>
        <h2 className="mt-5 font-display text-xl font-bold">Esta tela chega na fase 2</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          A fundação, o login e o design system já estão prontos. O próximo passo é o motor
          de jogo e a interface jogável.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {data.bullets.map((bullet) => (
            <span
              key={bullet}
              className="rounded-full border border-line-strong bg-white/[0.02] px-3 py-1 text-[10.5px] text-ink-soft"
            >
              {bullet}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
