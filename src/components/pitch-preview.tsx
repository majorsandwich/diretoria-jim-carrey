import { cn } from "@/lib/utils";

type Chip = { number: number; position: string; captain?: boolean };

const rows: Chip[][] = [
  [
    { number: 9, position: "ATA" },
    { number: 10, position: "ATA", captain: true },
    { number: 11, position: "ATA" },
  ],
  [
    { number: 7, position: "MEI" },
    { number: 8, position: "MEI" },
    { number: 5, position: "MEI" },
  ],
  [
    { number: 2, position: "LAT" },
    { number: 3, position: "ZAG" },
    { number: 4, position: "ZAG" },
    { number: 6, position: "LAT" },
  ],
  [{ number: 1, position: "GOL" }],
];

export function PitchPreview({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative aspect-[3/4] w-full overflow-hidden rounded-[1.35rem] border border-lime/20 p-4 pitch-bg shadow-card",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/10" />
      <div className="pointer-events-none absolute left-3 right-3 top-1/2 h-px bg-white/10" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute left-1/2 top-3 h-[14%] w-[46%] -translate-x-1/2 rounded-b-lg border border-t-0 border-white/10" />
      <div className="pointer-events-none absolute bottom-3 left-1/2 h-[14%] w-[46%] -translate-x-1/2 rounded-t-lg border border-b-0 border-white/10" />

      <div className="relative z-10 flex h-full flex-col justify-between">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center justify-around gap-1.5">
            {row.map((chip) => (
              <div
                key={`${chip.number}-${chip.position}`}
                className={cn(
                  "relative min-w-0 rounded-lg border border-white/15 bg-[#080d0a]/85 px-2 py-1.5 text-center shadow-lg backdrop-blur-sm",
                  chip.captain && "border-gold/70 shadow-[0_0_0_1px_rgba(255,211,77,0.25),0_8px_20px_rgba(255,211,77,0.16)]",
                )}
              >
                <span className="block font-display text-[11px] font-bold leading-none text-white">
                  {chip.number}
                </span>
                <span className="mt-1 block text-[7px] uppercase tracking-[0.12em] text-[#9DB0A3]">
                  {chip.position}
                </span>
                {chip.captain ? (
                  <span className="absolute -right-1.5 -top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-gold font-display text-[7px] font-extrabold text-bg">
                    C
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
