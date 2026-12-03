import { CLUBS_BY_ID } from "@/lib/data/seed";
import { cn } from "@/lib/utils";

const sizes = {
  xs: "h-4 w-4 text-[5px]",
  sm: "h-6 w-6 text-[6.5px]",
  md: "h-8 w-8 text-[8px]",
  lg: "h-10 w-10 text-[9px]",
};

export function Kit({
  clubId,
  size = "sm",
  className,
}: {
  clubId: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const club = CLUBS_BY_ID[clubId];
  const primary = club?.colors[0] ?? "#3A463D";
  const secondary = club?.colors[1] ?? "#1A241D";

  return (
    <span
      title={club?.name}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/35 shadow-[0_2px_6px_rgba(0,0,0,0.35)]",
        sizes[size],
        className,
      )}
      style={{
        background: `linear-gradient(90deg, ${primary} 0 50%, ${secondary} 50% 100%)`,
      }}
    >
      <span className="absolute inset-[1.5px] rounded-full bg-black/35" />
      <span className="relative font-display font-black tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
        {club?.short ?? "?"}
      </span>
    </span>
  );
}
