"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, PiggyBank, Search, SlidersHorizontal, Users, Wallet } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui";
import { CLUBS, CLUBS_BY_ID, PLAYERS, SEASON } from "@/lib/data/seed";
import type { Position } from "@/lib/domain/types";
import { cn, formatFutereais } from "@/lib/utils";
import { useGame } from "./game-provider";
import { PlayerCard } from "./player-card";

const POSITION_FILTERS = ["TODOS", "GOL", "LAT", "ZAG", "MEI", "ATA"] as const;
type PositionFilter = (typeof POSITION_FILTERS)[number];

const SORTS = [
  { value: "price-desc", label: "Mais caros" },
  { value: "price-asc", label: "Mais baratos" },
  { value: "name", label: "Nome" },
] as const;
type SortValue = (typeof SORTS)[number]["value"];

export function MarketTab() {
  const { squad, cash, squadValue, patrimony, filledCount, assignToFirstSlot, priceOf } =
    useGame();
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<PositionFilter>("TODOS");
  const [club, setClub] = useState("TODOS");
  const [sort, setSort] = useState<SortValue>("price-desc");

  const pickedIds = useMemo(
    () =>
      new Set(
        [...squad.starters, ...squad.bench].filter((id): id is string => Boolean(id)),
      ),
    [squad],
  );

  const clubs = useMemo(
    () => [...CLUBS].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    [],
  );

  const list = useMemo(() => {
    const term = query.trim().toLowerCase();

    const filtered = PLAYERS.filter((player) => {
      if (position !== "TODOS" && player.position !== position) return false;
      if (club !== "TODOS" && player.clubId !== club) return false;

      if (term) {
        const clubName = CLUBS_BY_ID[player.clubId]?.name.toLowerCase() ?? "";
        if (!player.name.toLowerCase().includes(term) && !clubName.includes(term)) {
          return false;
        }
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "pt-BR");
      if (sort === "price-asc") return priceOf(a.id) - priceOf(b.id);
      return priceOf(b.id) - priceOf(a.id);
    });

    return filtered;
  }, [query, position, club, sort, priceOf]);

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <SectionLabel>Mercado</SectionLabel>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-4xl">
            Encontre seu próximo reforço.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {PLAYERS.length} jogadores, 20 clubes e preços em Futereais. O mercado fecha no
            primeiro jogo da rodada; as transferências são ilimitadas dentro da janela.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 xl:min-w-[560px] xl:grid-cols-4">
          <Card className="p-3.5">
            <div className="flex items-center gap-2 text-muted">
              <Wallet className="h-3.5 w-3.5" />
              <p className="field-label">Caixa</p>
            </div>
            <p className="mt-2 font-display text-xl font-extrabold text-lime">
              {formatFutereais(cash)}
            </p>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center gap-2 text-muted">
              <ArrowDownUp className="h-3.5 w-3.5" />
              <p className="field-label">Elenco</p>
            </div>
            <p className="mt-2 font-display text-xl font-extrabold">
              {formatFutereais(squadValue)}
            </p>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center gap-2 text-muted">
              <PiggyBank className="h-3.5 w-3.5" />
              <p className="field-label">Patrimônio</p>
            </div>
            <p className="mt-2 font-display text-xl font-extrabold text-gold">
              {formatFutereais(patrimony)}
            </p>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center gap-2 text-muted">
              <Users className="h-3.5 w-3.5" />
              <p className="field-label">Jogadores</p>
            </div>
            <p className="mt-2 font-display text-xl font-extrabold">{filledCount} / 16</p>
          </Card>
        </div>
      </div>

      <Card className="p-3.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar jogador ou clube..."
              className="h-10 w-full rounded-xl border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none transition placeholder:text-muted/70 focus:border-lime/40"
            />
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {POSITION_FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPosition(item)}
                className={cn(
                  "h-8 rounded-lg border px-2.5 text-[10.5px] font-semibold transition",
                  position === item
                    ? "border-lime/40 bg-lime/10 text-lime"
                    : "border-line bg-white/[0.02] text-muted hover:text-ink",
                )}
              >
                {item === "TODOS" ? "Todos" : item}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <select
                value={club}
                onChange={(event) => setClub(event.target.value)}
                aria-label="Filtrar por clube"
                className="h-10 appearance-none rounded-xl border border-line bg-bg/60 pl-8 pr-7 text-[11px] text-ink-soft outline-none transition focus:border-lime/40"
              >
                <option value="TODOS">Todos os clubes</option>
                {clubs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortValue)}
              aria-label="Ordenar"
              className="h-10 rounded-xl border border-line bg-bg/60 px-2.5 text-[11px] text-ink-soft outline-none transition focus:border-lime/40"
            >
              {SORTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[10.5px] text-muted">
          <span>{list.length} jogadores encontrados</span>
          <span className="hidden sm:inline">
            Patrimônio: {formatFutereais(patrimony)}
          </span>
        </div>
      </Card>

      {list.length === 0 ? (
        <Card className="grid min-h-[240px] place-items-center p-8 text-center">
          <div>
            <p className="font-display text-lg font-bold">Nenhum jogador encontrado</p>
            <p className="mt-1 text-sm text-muted">
              Tente outro nome, posição ou clube.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              price={priceOf(player.id)}
              picked={pickedIds.has(player.id)}
              disabled={filledCount >= 16 || priceOf(player.id) > cash}
              disabledReason={filledCount >= 16 ? "Elenco cheio" : "Sem verba"}
              onPick={assignToFirstSlot}
            />
          ))}
        </div>
      )}

      <p className="pb-2 text-center text-[10.5px] leading-relaxed text-muted">
        Sem limite de jogadores por clube. Cada escalação vale para todas as ligas.
      </p>
    </div>
  );
}
