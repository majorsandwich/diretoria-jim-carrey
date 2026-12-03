import { FORMATIONS } from "./formations";
import type { FormationId, Position } from "./types";

export type Slot = {
  id: string;
  label: string;
  positions: Position[];
};

export function formationSlots(formation: FormationId): Slot[] {
  const spec = FORMATIONS[formation];
  const slots: Slot[] = [{ id: "GOL", label: "GOL", positions: ["GOL"] }];

  if (spec.defenders === 3) {
    slots.push({ id: "DEF-1", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-2", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-3", label: "ZAG/LAT", positions: ["ZAG", "LAT"] });
  } else if (spec.defenders === 4) {
    slots.push({ id: "DEF-1", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-2", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-3", label: "LAT", positions: ["LAT"] });
    slots.push({ id: "DEF-4", label: "LAT", positions: ["LAT"] });
  } else {
    slots.push({ id: "DEF-1", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-2", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-3", label: "ZAG", positions: ["ZAG"] });
    slots.push({ id: "DEF-4", label: "LAT", positions: ["LAT"] });
    slots.push({ id: "DEF-5", label: "LAT", positions: ["LAT"] });
  }

  for (let index = 0; index < spec.midfielders; index += 1) {
    slots.push({ id: `MEI-${index}`, label: "MEI", positions: ["MEI"] });
  }

  for (let index = 0; index < spec.attackers; index += 1) {
    slots.push({ id: `ATA-${index}`, label: "ATA", positions: ["ATA"] });
  }

  return slots;
}

export const BENCH_SLOTS: Slot[] = [
  { id: "B-GOL", label: "GOL", positions: ["GOL"] },
  { id: "B-LAT", label: "LAT", positions: ["LAT"] },
  { id: "B-ZAG", label: "ZAG", positions: ["ZAG"] },
  { id: "B-MEI", label: "MEI", positions: ["MEI"] },
  { id: "B-ATA", label: "ATA", positions: ["ATA"] },
];

export function slotRows(formation: FormationId) {
  const slots = formationSlots(formation).map((slot, index) => ({ slot, index }));

  return {
    attack: slots.filter(
      (entry) => entry.slot.positions.length === 1 && entry.slot.positions[0] === "ATA",
    ),
    midfield: slots.filter(
      (entry) => entry.slot.positions.length === 1 && entry.slot.positions[0] === "MEI",
    ),
    defense: slots.filter(
      (entry) =>
        entry.slot.positions.includes("ZAG") || entry.slot.positions.includes("LAT"),
    ),
    goalkeeper: slots.filter(
      (entry) => entry.slot.positions.length === 1 && entry.slot.positions[0] === "GOL",
    ),
  };
}
