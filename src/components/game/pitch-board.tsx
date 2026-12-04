"use client";

import { CLUBS_BY_ID, PLAYERS_BY_ID } from "@/lib/data/seed";
import { getPlayerFixture, getPlayerOpponent } from "@/lib/data/schedule";
import { slotRows, type Slot } from "@/lib/domain/slots";
import type { FormationId, ScoredPlayer } from "@/lib/domain/types";
import { cn, formatKickoff, formatNumber } from "@/lib/utils";
import type { RoundPriceChange } from "./game-provider";

export type PitchMode = "squad" | "round";

type PitchBoardProps = {
  formation: FormationId;
  starters: (string | null)[];
  round: number;
  mode: PitchMode;
  captainId: string | null;
  secondCaptainId: string | null;
  pointsById?: Map<string, ScoredPlayer>;
  lockedPlayerIds?: Set<string>;
  pendingOutId?: string | null;
  eligibleStarterIds?: Set<string> | null;
  subbedInIds?: Set<string> | null;
  selectedPlayerId?: string | null;
  priceOf?: (playerId: string) => number;
  priceChanges?: Record<string, RoundPriceChange>;
  onPlayerClick?: (playerId: string, index: number) => void;
  onEmptyClick?: (index: number, slot: Slot) => void;
};

export function PlayerDisc({
  clubId,
  size = "md",
}: {
  clubId: string;
  size?: "sm" | "md" | "lg";
}) {
  const club = CLUBS_BY_ID[clubId];
  const primary = club?.colors[0] ?? "#334155";
  const secondary = club?.colors[1] ?? "#0F172A";

  const sizes = {
    sm: "h-10 w-10 text-[8px]",
    md: "h-14 w-14 text-[10px] sm:h-16 sm:w-16 sm:text-[11px]",
    lg: "h-20 w-20 text-[12px]",
  };

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.45)]",
        sizes[size],
      )}
      style={{
        background: `conic-gradient(from 210deg, ${primary}, ${secondary}, ${primary})`,
      }}
      title={club?.name}
    >
      <span className="absolute inset-[3px] rounded-full bg-[#0B1A2B]" />
      <span
        className="absolute inset-[5px] rounded-full"
        style={{
          background: `linear-gradient(145deg, ${primary} 0 55%, ${secondary} 55% 100%)`,
        }}
      />
      <span className="absolute inset-[5px] rounded-full shadow-[inset_0_2px_6px_rgba(255,255,255,0.25),inset_0_-3px_7px_rgba(0,0,0,0.4)]" />
      <span className="absolute inset-[27%] rounded-full border border-white/25 bg-[#0B1A2B] shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
      <span className="relative font-display font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
        {club?.short ?? "?"}
      </span>
    </span>
  );
}

export function PitchBoard({
  formation,
  starters,
  round,
  mode,
  captainId,
  secondCaptainId,
  pointsById,
  lockedPlayerIds,
  pendingOutId,
  eligibleStarterIds,
  subbedInIds,
  selectedPlayerId,
  priceOf,
  priceChanges,
  onPlayerClick,
  onEmptyClick,
}: PitchBoardProps) {
  const rows = slotRows(formation);
  const shared = {
    starters,
    round,
    mode,
    captainId,
    secondCaptainId,
    pointsById,
    lockedPlayerIds,
    pendingOutId,
    eligibleStarterIds,
    subbedInIds,
    selectedPlayerId,
    priceOf,
    priceChanges,
    onPlayerClick,
    onEmptyClick,
  };

  return (
    <div
      className="relative mx-auto aspect-[3/4] w-full max-w-[500px] overflow-hidden rounded-2xl border-[3px] border-[#1E7A31] p-2.5 shadow-[inset_0_0_40px_rgba(0,0,0,0.12)] sm:p-3"
      style={{
        background:
          "repeating-linear-gradient(0deg, #2F9E3F 0 12.5%, #289136 12.5% 25%)",
      }}
    >
      <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-white/55" />
      <div className="pointer-events-none absolute left-2.5 right-2.5 top-1/2 h-px bg-white/55" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[16%] w-[16%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/55" />
      <div className="pointer-events-none absolute left-1/2 top-2.5 h-[13%] w-[48%] -translate-x-1/2 rounded-b-md border border-t-0 border-white/55" />
      <div className="pointer-events-none absolute bottom-2.5 left-1/2 h-[13%] w-[48%] -translate-x-1/2 rounded-t-md border border-b-0 border-white/55" />

      <div className="relative z-10 flex h-full flex-col justify-around">
        <PitchRow entries={rows.attack} {...shared} />
        <PitchRow entries={rows.midfield} {...shared} />
        <PitchRow entries={rows.defense} {...shared} />
        <PitchRow entries={rows.goalkeeper} {...shared} />
      </div>
    </div>
  );
}

function PitchRow({
  entries,
  starters,
  round,
  mode,
  captainId,
  secondCaptainId,
  pointsById,
  lockedPlayerIds,
  pendingOutId,
  eligibleStarterIds,
  subbedInIds,
  selectedPlayerId,
  priceOf,
  priceChanges,
  onPlayerClick,
  onEmptyClick,
}: {
  entries: Array<{ slot: Slot; index: number }>;
  starters: (string | null)[];
  round: number;
  mode: PitchMode;
  captainId: string | null;
  secondCaptainId: string | null;
  pointsById?: Map<string, ScoredPlayer>;
  lockedPlayerIds?: Set<string>;
  pendingOutId?: string | null;
  eligibleStarterIds?: Set<string> | null;
  subbedInIds?: Set<string> | null;
  selectedPlayerId?: string | null;
  priceOf?: (playerId: string) => number;
  priceChanges?: Record<string, RoundPriceChange>;
  onPlayerClick?: (playerId: string, index: number) => void;
  onEmptyClick?: (index: number, slot: Slot) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <div
      className="grid w-full items-end justify-items-center gap-0.5 sm:gap-1"
      style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}
    >
      {entries.map((entry) => {
        const playerId = starters[entry.index];
        const player = playerId ? PLAYERS_BY_ID[playerId] : null;

        if (!player) {
          return (
            <button
              key={entry.slot.id}
              type="button"
              onClick={() => onEmptyClick?.(entry.index, entry.slot)}
              className="group flex w-full max-w-[92px] flex-col items-center"
            >
              <span className="w-full truncate rounded bg-[#0B1A2B]/90 px-1.5 py-0.5 text-center text-[8px] font-semibold text-white/80 shadow">
                {entry.slot.label}
              </span>
              <span className="mt-1 grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-white/70 bg-white/10 text-lg font-light text-white/80 transition group-hover:border-white group-hover:bg-white/20 sm:h-16 sm:w-16">
                +
              </span>
            </button>
          );
        }

        const fixture = getPlayerFixture(player.id, round);
        const opponent = getPlayerOpponent(player.id, round);
        const scored = pointsById?.get(player.id);
        const locked = lockedPlayerIds?.has(player.id) ?? false;
        const pending = pendingOutId === player.id;
        const eligible = eligibleStarterIds?.has(player.id) ?? false;
        const selected = selectedPlayerId === player.id;
        const cameIn = subbedInIds?.has(player.id) ?? false;
        const isCaptain = player.id === captainId;
        const isSecond = player.id === secondCaptainId;
        const change = priceChanges?.[player.id]?.change;
        const price = priceOf?.(player.id) ?? 0;
        const club = CLUBS_BY_ID[player.clubId];

        return (
          <button
            key={player.id}
            type="button"
            onClick={() => onPlayerClick?.(player.id, entry.index)}
            className={cn(
              "group flex w-full max-w-[92px] flex-col items-center rounded-lg transition",
              pending || selected
                ? "ring-2 ring-[#FBBF24]"
                : eligible
                  ? "ring-2 ring-[#FBBF24]/60"
                  : "",
            )}
            title={club?.name}
          >
            <span className="w-full truncate rounded bg-[#0B1A2B] px-1.5 py-0.5 text-center text-[8px] font-semibold text-white shadow sm:text-[9px]">
              {player.name}
            </span>

            <span className="relative mt-1">
              <PlayerDisc clubId={player.clubId} />
              {isCaptain ? (
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#1E88E5] font-display text-[10px] font-black text-white shadow">
                  C
                </span>
              ) : null}
              {isSecond ? (
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#D4AF37] font-display text-[9px] font-black text-[#0B1A2B] shadow">
                  2
                </span>
              ) : null}
              {cameIn ? (
                <span className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#E64A19] text-[10px] font-bold text-white shadow">
                  ⇄
                </span>
              ) : null}
            </span>

            <span
              className={cn(
                "mt-1 w-full rounded bg-[#0B1A2B] px-1 py-0.5 text-center shadow",
                mode === "round" && locked ? "" : "",
              )}
            >
              {mode === "round" ? (
                <>
                  <span className="block text-[11px] font-bold leading-none text-white">
                    {locked && scored ? formatNumber(scored.finalPoints, 1) : "—"}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-[8px] font-semibold leading-none",
                      change === undefined
                        ? "text-slate-400"
                        : change >= 0
                          ? "text-[#4ADE80]"
                          : "text-[#F87171]",
                    )}
                  >
                    {change === undefined
                      ? "$ —"
                      : `${change >= 0 ? "+" : ""}${change.toFixed(2).replace(".", ",")}`}
                  </span>
                </>
              ) : (
                <span className="block text-[9px] font-semibold leading-none text-white">
                  F$ {price.toFixed(1).replace(".", ",")}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BenchCard({
  player,
  round,
  mode,
  locked,
  points,
  price,
  change,
  pending,
  selected,
  disabled,
  onClick,
}: {
  player: (typeof PLAYERS_BY_ID)[string];
  round: number;
  mode: PitchMode;
  locked: boolean;
  points: number;
  price: number;
  change?: number;
  pending: boolean;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const fixture = getPlayerFixture(player.id, round);
  const opponent = getPlayerOpponent(player.id, round);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full flex-col items-center rounded-xl border p-1.5 transition sm:w-[96px]",
        pending || selected
          ? "border-[#FBBF24] bg-[#FBBF24]/10"
          : "border-white/10 bg-[#0B1A2B] hover:border-[#4ADE80]/60",
        disabled && "cursor-not-allowed opacity-80",
      )}
    >
      <span className="w-full truncate rounded bg-black/25 px-1 py-0.5 text-center text-[8.5px] font-semibold text-white">
        {player.name}
      </span>
      <span className="mt-1">
        <PlayerDisc clubId={player.clubId} size="sm" />
      </span>
      <span className="mt-1 w-full truncate text-center text-[7.5px] text-slate-400">
        {opponent ? `vs ${opponent.short}` : "—"} ·{" "}
        {fixture ? formatKickoff(fixture.kickoff) : ""}
      </span>
      <span className="mt-0.5 w-full rounded bg-black/25 px-1 py-0.5 text-center">
        <span className="block text-[11px] font-bold leading-none text-white">
          {mode === "round" ? (locked ? formatNumber(points, 1) : "—") : `F$ ${price.toFixed(1).replace(".", ",")}`}
        </span>
        {mode === "round" ? (
          <span
            className={cn(
              "mt-0.5 block text-[7.5px] font-semibold leading-none",
              change === undefined
                ? "text-slate-400"
                : change >= 0
                  ? "text-[#4ADE80]"
                  : "text-[#F87171]",
            )}
          >
            {change === undefined ? "$ —" : `${change >= 0 ? "+" : ""}${change.toFixed(2).replace(".", ",")}`}
          </span>
        ) : null}
      </span>
    </button>
  );
}
