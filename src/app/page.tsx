import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  LayoutGrid,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Swords,
  Trophy,
  Wallet,
} from "lucide-react";
import { PitchPreview } from "@/components/pitch-preview";
import { Badge, Card, SectionLabel } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/session";

const errorMessages: Record<string, string> = {
  discord_nao_configurado:
    "O login com Discord ainda não está configurado. Use o modo demonstração para explorar o projeto.",
  oauth_estado: "A sessão de login expirou. Tente novamente.",
  oauth_token: "Não foi possível validar o login com o Discord. Tente de novo.",
  oauth_perfil: "Não foi possível ler seu perfil do Discord. Tente de novo.",
  servidor: "Sua conta não está no servidor do Discord exigido para entrar.",
  login: "Entre para acessar o painel.",
};

const features = [
  {
    icon: Swords,
    title: "3 substituições por rodada",
    text: "Cada jogador trava no apito inicial. Você troca por quem ainda não jogou, com limite — o híbrido de Cartola com Champions.",
  },
  {
    icon: ShieldCheck,
    title: "Capitão testemunha",
    text: "O capitão dobra os pontos, inclusive os negativos. Se não jogar, o vice assume. Quem entra no lugar nunca herda o bônus.",
  },
  {
    icon: LayoutGrid,
    title: "9 formações",
    text: "De 3-4-3 a 5-4-1, com composição de defesa real: 3 atrás pede 2 zagueiros, 4 e 5 pedem laterais.",
  },
  {
    icon: Wallet,
    title: "Mercado em Futereais",
    text: "Orçamento de F$ 1.000, preço com uma casa decimal, valorização por desempenho e procura, e o motivo de cada variação.",
  },
  {
    icon: PlayCircle,
    title: "Modo simulação",
    text: "O mesmo motor do jogo real roda 38 rodadas em segundos para testar regras e calibrar preços antes da temporada.",
  },
  {
    icon: MessageCircle,
    title: "Discord nativo",
    text: "Login restrito ao servidor, lembretes de escalação, ranking, resultados, comandos e corneta automática.",
  },
];

const steps = [
  {
    number: "01",
    title: "Entre com Discord",
    text: "Acesso liberado apenas para membros do servidor. Sem cadastro, sem senha.",
  },
  {
    number: "02",
    title: "Monte o time",
    text: "11 titulares e 5 reservas com F$ 1.000. Escolha a formação, o capitão e o vice.",
  },
  {
    number: "03",
    title: "Dispute a rodada",
    text: "Acompanhe os pontos, use as 3 trocas e veja seu patrimônio mudar jogo a jogo.",
  },
];

const stats = [
  { value: "11 + 5", label: "Elenco" },
  { value: "3", label: "Subs por rodada" },
  { value: "10", label: "Formações" },
  { value: "F$ 1.000", label: "Orçamento inicial" },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const session = await getSession();
  const discordReady = Boolean(
    process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET,
  );
  const error = erro
    ? (errorMessages[erro] ?? "Não foi possível concluir o login. Tente novamente.")
    : null;

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <header className="relative z-20 border-b border-line">
        <div className="container-page flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime font-display text-lg font-black text-bg shadow-glow">
              D
            </span>
            <span className="font-display text-[13px] font-bold tracking-tight">
              Diretoria <span className="text-muted">JIM CARREY</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex">
            <a href="#como-funciona" className="transition hover:text-ink">
              Como funciona
            </a>
            <a href="#regras" className="transition hover:text-ink">
              Regras
            </a>
            <Link href="/resumo-projeto.html" className="transition hover:text-ink">
              Documento
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Badge tone="gold" className="hidden sm:inline-flex">
              Beta fechado
            </Badge>
            {session ? (
              <Link
                href="/app"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-lime px-3.5 text-xs font-semibold text-bg transition hover:bg-[#c9ff6a]"
              >
                Abrir painel <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                href="/resumo-projeto.html"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong px-3.5 text-xs font-medium text-ink-soft transition hover:border-lime/40"
              >
                Especificação <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 grid-lines opacity-50" />
          <div className="container-page relative grid gap-14 py-16 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:py-24">
            <div className="animate-fade-up">
              <SectionLabel>Brasileirão 2027 · fantasy entre amigos</SectionLabel>

              <h1 className="text-balance font-display text-[clamp(2.8rem,6vw,4.9rem)] font-black leading-[0.94] tracking-[-0.045em]">
                O fantasy que <span className="text-lime">escala</span> com você.
              </h1>

              <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-soft">
                Liga global, ligas privadas, três substituições por rodada e um capitão que
                dobra pontos sem passar o bônus. Mercado em Futereais, simulação de rodada e
                bot no Discord.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                {session ? (
                  <Link
                    href="/app"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-lime px-6 text-sm font-semibold text-bg transition hover:bg-[#c9ff6a]"
                  >
                    Continuar no painel <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <form
                    action="/api/auth/demo"
                    method="post"
                    className="flex w-full max-w-md items-center gap-1.5 rounded-2xl border border-line bg-surface/80 p-1.5 shadow-card"
                  >
                    <input
                      name="name"
                      maxLength={32}
                      autoComplete="off"
                      placeholder="Nome do seu time"
                      className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted/70"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-lime px-4 text-sm font-semibold text-bg transition hover:bg-[#c9ff6a]"
                    >
                      Entrar no demo <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )}

                {discordReady ? (
                  <a
                    href="/api/auth/discord"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-ink/[0.03] px-5 text-sm font-medium text-ink transition hover:border-lime/40"
                  >
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-[#5865F2] text-[10px] font-bold text-white">
                      D
                    </span>
                    Entrar com Discord
                  </a>
                ) : (
                  <span
                    title="Configure DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET no .env"
                    className="inline-flex h-12 cursor-not-allowed items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-line bg-ink/[0.02] px-5 text-sm font-medium text-muted"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                    Discord em breve
                  </span>
                )}
              </div>

              {error ? (
                <p className="mt-4 max-w-md rounded-xl border border-gold/25 bg-gold/[0.07] px-4 py-3 text-xs leading-relaxed text-gold">
                  {error}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-lime" /> Sem senha
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-lime" /> Só membros do servidor
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-lime" /> 100% objetivo
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[390px]">
              <div className="absolute -inset-8 rounded-[2.4rem] bg-lime/[0.06] blur-3xl" />
              <div className="relative rounded-[1.7rem] border border-line bg-surface/60 p-3 shadow-card backdrop-blur-sm">
                <PitchPreview />
                <div className="flex items-center justify-between px-2 pb-1 pt-3 text-[10px] uppercase tracking-[0.16em] text-muted">
                  <span>4-3-3 · escalação</span>
                  <span className="font-semibold text-gold">Capitão ×2</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-surface/30">
          <div className="container-page grid grid-cols-2 divide-x divide-line md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="px-5 py-7 first:pl-0 md:px-8">
                <p className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  {stat.value}
                </p>
                <p className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-muted">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="regras" className="container-page py-20">
          <div className="max-w-2xl">
            <SectionLabel>O que muda o jogo</SectionLabel>
            <h2 className="text-balance font-display text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">
              Regras que criam histórias.
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
              Nada de copiar o Cartola e trocar a cor. Cada mecânica foi escolhida para dar
              decisões melhores no domingo à tarde.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="group p-5 transition hover:border-lime/25">
                  <div className="mb-4 grid h-9 w-9 place-items-center rounded-lg bg-lime/10 text-lime transition group-hover:bg-lime/15">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-[15px] font-bold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{feature.text}</p>
                </Card>
              );
            })}
          </div>
        </section>

        <section id="como-funciona" className="border-y border-line bg-surface/20">
          <div className="container-page grid gap-12 py-20 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel>Como funciona</SectionLabel>
              <h2 className="text-balance font-display text-4xl font-extrabold tracking-[-0.035em]">
                Do login ao apito final.
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                Uma temporada inteira em três passos. O resto é estratégia — e um pouco de
                sorte no domingo.
              </p>
              <Link
                href="/resumo-projeto.html"
                className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-lime transition hover:gap-3"
              >
                Ler a especificação completa <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-3">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="flex gap-5 rounded-2xl border border-line bg-surface/60 p-5"
                >
                  <span className="font-mono text-[11px] text-lime">{step.number}</span>
                  <div>
                    <h3 className="font-display text-[15px] font-bold">{step.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page py-20">
          <div className="relative overflow-hidden rounded-[1.8rem] border border-lime/20 bg-lime/[0.045] px-6 py-12 text-center sm:px-12">
            <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
            <div className="relative">
              <Badge tone="lime" className="mb-5">
                <Trophy className="h-3 w-3" /> Temporada 2027
              </Badge>
              <h2 className="text-balance font-display text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">
                A diretoria está te esperando.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                Entre no modo demonstração, monte seu primeiro time e simule uma rodada.
                Quando o Discord estiver configurado, o acesso passa a ser só do servidor.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href={session ? "/app" : "/api/auth/demo"}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-lime px-6 text-sm font-semibold text-bg transition hover:bg-[#c9ff6a]"
                >
                  {session ? "Abrir meu painel" : "Começar agora"} <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="https://github.com/majorsandwich/diretoria-jim-carrey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-line-strong px-6 text-sm font-medium text-ink-soft transition hover:border-lime/40"
                >
                  <Github className="h-4 w-4" /> Ver no GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="container-page flex flex-col gap-4 py-8 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-display font-bold text-ink-soft">Diretoria Jim Carrey</span> ·
            projeto privado entre amigos · Brasileirão 2027
          </p>
          <div className="flex items-center gap-5">
            <Link href="/resumo-projeto.html" className="transition hover:text-ink">
              Documento
            </Link>
            <a
              href="https://github.com/majorsandwich/diretoria-jim-carrey"
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-ink"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
