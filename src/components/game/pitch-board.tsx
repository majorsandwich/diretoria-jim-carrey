"use client";

import { CLUBS_BY_ID, PLAYERS_BY_ID } from "@/lib/data/seed";
import { getPlayerFixture, getPlayerOpponent } from "@/lib/data/schedule";
import { slotRows, type Slot } from "@/lib/domain/slots";
import type { FormationId, ScoredPlayer } from "@/lib/domain/types";
import { cn, formatKickoff, formatNumber } from "@/lib/utils";
import { Kit } from "./kit";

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
  onPlayerClick?: (playerId: string, index: number) => void;
  onEmptyClick?: (index: number, slot: Slot) => void;
};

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
  onPlayerClick,
  onEmptyClick,
}: PitchBoardProps) {
  const rows = slotRows(formation);

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[500px] overflow-hidden rounded-2xl border border-line p-3 pitch-bg sm:p-4">
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/10" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px bg-white/10" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-[13%] w-[46%] -translate-x-1/2 rounded-b-lg border border-t-0 border-white/10" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-[13%] w-[46%] -translate-x-1/2 rounded-t-lg border border-b-0 border-white/10" />

      <div className="relative z-10 flex h-full flex-col justify-around gap-2">
        <PitchRow
          entries={rows.attack}
          starters={starters}
          round={round}
          mode={mode}
          captainId={captainId}
          secondCaptainId={secondCaptainId}
          pointsById={pointsById}
          lockedPlayerIds={lockedPlayerIds}
          pendingOutId={pendingOutId}
          eligibleStarterIds={eligibleStarterIds}
          subbedInIds={subbedInIds}
          selectedPlayerId={selectedPlayerId}
          onPlayerClick={onPlayerClick}
          onEmptyClick={onEmptyClick}
        />
        <PitchRow
          entries={rows.midfield}
          starters={starters}
          round={round}
          mode={mode}
          captainId={captainId}
          secondCaptainId={secondCaptainId}
          pointsById={pointsById}
          lockedPlayerIds={lockedPlayerIds}
          pendingOutId={pendingOutId}
          eligibleStarterIds={eligibleStarterIds}
          subbedInIds={subbedInIds}
          selectedPlayerId={selectedPlayerId}
          onPlayerClick={onPlayerClick}
          onEmptyClick={onEmptyClick}
        />
        <PitchRow
          entries={rows.defense}
          starters={starters}
          round={round}
          mode={mode}
          captainId={captainId}
          secondCaptainId={secondCaptainId}
          pointsById={pointsById}
          lockedPlayerIds={lockedPlayerIds}
          pendingOutId={pendingOutId}
          eligibleStarterIds={eligibleStarterIds}
          subbedInIds={subbedInIds}
          selectedPlayerId={selectedPlayerId}
          onPlayerClick={onPlayerClick}
          onEmptyClick={onEmptyClick}
        />
        <PitchRow
          entries={rows.goalkeeper}
          starters={starters}
          round={round}
          mode={mode}
          captainId={captainId}
          secondCaptainId={secondCaptainId}
          pointsById={pointsById}
          lockedPlayerIds={lockedPlayerIds}
          pendingOutId={pendingOutId}
          eligibleStarterIds={eligibleStarterIds}
          subbedInIds={subbedInIds}
          selectedPlayerId={selectedPlayerId}
          onPlayerClick={onPlayerClick}
          onEmptyClick={onEmptyClick}
        />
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
  onPlayerClick?: (playerId: string, index: number) => void;
  onEmptyClick?: (index: number, slot: Slot) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <div
      className="grid w-full items-center justify-items-center gap-1 sm:gap-2"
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
              className="group flex min-h-[92px] w-[62px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 bg-black/20 p-1 text-center transition hover:border-lime/50 hover:bg-lime/5 sm:w-[88px]"
            >
              <span className="text-lg leading-none text-[#9DB0A3] transition group-hover:text-[#B8F24C]">
                +
              </span>
              <span className="text-[8px] uppercase tracking-[0.1em] text-[#9DB0A3]">
                {entry.slot.label}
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
        const club = CLUBS_BY_ID[player.clubId];

        return (
          <button
            key={player.id}
            type="button"
            onClick={() => onPlayerClick?.(player.id, entry.index)}
            className={cn(
              "relative flex min-h-[92px] w-[62px] shrink-0 flex-col rounded-lg border p-1.5 text-center shadow-lg transition sm:w-[88px]",
              pending || selected
                ? "border-gold ring-2 ring-gold/40"
                : eligible
                  ? "border-gold/70 ring-2 ring-gold/25"
                  : mode === "round" && locked
                    ? "border-lime/50 bg-[#0a140e]"
                    : "border-white/15 bg-[#080d0a]/95",
            )}
            title={club?.name}
          >
            <p className="line-clamp-2 min-h-[22px] pr-3 text-[9px] font-semibold leading-[1.1] text-[#E9F0EA] sm:min-h-0 sm:text-[11px]">
              {player.name}
            </p>

            <div className="mt-0.5 flex items-center justify-center gap-1">
              <Kit clubId={player.clubId} size="xs" />
              <span className="truncate text-[7px] text-[#9DB0A3] sm:text-[8.5px]">
                {opponent ? `vs ${opponent.short}` : "sem jogo"}
              </span>
            </div>

            <p className="truncate text-[6.5px] text-[#8FA096] sm:text-[8px]">
              {fixture ? formatKickoff(fixture.kickoff) : ""}
            </p>

            {mode === "round" ? (
              <p className="mt-0.5 font-display text-base font-extrabold text-[#B8F24C] sm:text-lg">
                {locked && scored ? formatNumber(scored.finalPoints, 1) : "—"}
              </p>
            ) : null}

            <div className="absolute right-1 top-1 flex flex-col items-center gap-0.5">
              {isCaptain ? (
                <span className="grid h-4 w-4 place-items-center rounded-full bg-gold font-display text-[7px] font-extrabold text-bg">
                  C
                </span>
              ) : null}
              {isSecond ? (
                <span className="grid h-4 w-4 place-items-center rounded-full bg-white/20 font-display text-[7px] font-bold text-white">
                  2
                </span>
              ) : null}
            </div>

            {cameIn ? (
              <span className="absolute bottom-1 left-1 rounded bg-lime/20 px-1 font-mono text-[6px] font-bold text-[#B8F24C]">
                SUB
              </span>
            ) : null}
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
  pending: boolean;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const fixture = getPlayerFixture(player.id, round);
  const opponent = getPlayerOpponent(player.id, round);
  const club = CLUBS_BY_ID[player.clubId];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex min-h-[96px] w-full shrink-0 flex-col rounded-xl border p-2 text-left transition sm:w-[132px]",
        pending || selected
          ? "border-gold bg-gold/[0.08]"
          : mode === "round" && locked
            ? "border-lime/35 bg-lime/[0.035]"
            : "border-line bg-ink/[0.03] hover:border-lime/40",
        disabled && "cursor-not-allowed opacity-80",
      )}
      title={club?.name}
    >
      <div className="flex items-center gap-1.5">
        <Kit clubId={player.clubId} size="xs" />
        <span className="truncate text-[10px] font-semibold text-ink sm:text-[11px]">
          {player.name}
        </span>
      </div>

      <p className="mt-1 truncate text-[8.5px] text-muted">
        {opponent ? `vs ${opponent.short}` : "sem jogo"} ·{" "}
        {fixture ? formatKickoff(fixture.kickoff) : ""}
      </p>

      <div className="mt-auto flex items-end justify-between gap-1">
        <span className="rounded bg-ink/10 px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-muted">
          {player.position}
        </span>
        {mode === "round" ? (
          <span className="font-display text-base font-extrabold text-lime">
            {locked ? formatNumber(points, 1) : "—"}
          </span>
        ) : null}
      </div>
    </button>
  );
}
