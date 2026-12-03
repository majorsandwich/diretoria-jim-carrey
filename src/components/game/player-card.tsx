import { Check, Plus } from "lucide-react";
import { Badge } from "@/components/ui";
import { CLUBS_BY_ID } from "@/lib/data/seed";
import type { Player, PlayerStatus } from "@/lib/domain/types";
import { cn, formatFutereais } from "@/lib/utils";

const STATUS: Record<
  PlayerStatus,
  { label: string; tone: "default" | "lime" | "gold" | "danger" }
> = {
  PROVAVEL: { label: "Provável", tone: "lime" },
  DUVIDA: { label: "Dúvida", tone: "gold" },
  LESIONADO: { label: "Lesionado", tone: "danger" },
  SUSPENSO: { label: "Suspenso", tone: "danger" },
  FORA: { label: "Fora", tone: "default" },
};

export function Crest({
  clubId,
  size = "md",
}: {
  clubId: string;
  size?: "sm" | "md" | "lg";
}) {
  const club = CLUBS_BY_ID[clubId];
  const sizes = {
    sm: "h-8 w-8 text-[9px]",
    md: "h-10 w-10 text-[10px]",
    lg: "h-12 w-12 text-[11px]",
  };

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_10px_rgba(0,0,0,0.35)]",
        sizes[size],
      )}
      style={{
        background: `linear-gradient(135deg, ${club?.colors[0] ?? "#3A463D"}, ${
          club?.colors[1] ?? "#1A241D"
        })`,
      }}
      title={club?.name}
    >
      <span className="absolute inset-[2px] rounded-full bg-black/25" />
      <span className="relative font-display font-black tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
        {club?.short ?? "?"}
      </span>
    </span>
  );
}

export function StatusBadge({ status }: { status: PlayerStatus }) {
  const info = STATUS[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function PlayerCard({
  player,
  price,
  picked,
  disabled,
  disabledReason,
  onPick,
}: {
  player: Player;
  price: number;
  picked: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onPick: (playerId: string) => void;
}) {
  const club = CLUBS_BY_ID[player.clubId];

  return (
    <div
      className={cn(
        "group flex flex-col rounded-2xl border p-3.5 transition",
        picked
          ? "border-lime/30 bg-lime/[0.04]"
          : "border-line bg-surface/60 hover:border-lime/25 hover:bg-surface",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Crest clubId={player.clubId} />
        <StatusBadge status={player.status} />
      </div>

      <div className="mt-3 min-w-0">
        <p className="truncate text-sm font-semibold leading-tight">{player.name}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted">
          {club?.name ?? "Clube"} · <span className="text-ink-soft">{player.position}</span>
        </p>
        <p className="mt-1 truncate text-[10px] text-muted">
          Média {player.seasonStats.average.toFixed(1)} · Últ.{" "}
          {player.seasonStats.last.toFixed(1)} · {player.seasonStats.topScout}
        </p>
      </div>

      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div>
          <p className="font-mono text-[13px] leading-none text-lime">
            {formatFutereais(price)}
          </p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.16em] text-muted">preço</p>
        </div>

        {picked ? (
          <span className="inline-flex h-8 items-center gap-1 rounded-lg border border-lime/25 bg-lime/10 px-2.5 text-[10.5px] font-semibold text-lime">
            <Check className="h-3 w-3" /> No time
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onPick(player.id)}
            disabled={disabled}
            title={disabled ? (disabledReason ?? "Sem orçamento para este jogador") : "Escalar no primeiro slot livre"}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-lime px-2.5 text-[10.5px] font-semibold text-bg transition hover:bg-[#c9ff6a] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-muted"
          >
            <Plus className="h-3 w-3" />{" "}
            {disabled ? (disabledReason ?? "Sem verba") : "Escalar"}
          </button>
        )}
      </div>
    </div>
  );
}
