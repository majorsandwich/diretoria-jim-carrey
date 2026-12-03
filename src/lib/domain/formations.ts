import type { FormationId } from "./types";

export type Formation = {
  id: FormationId;
  defenders: number;
  midfielders: number;
  attackers: number;
  label: string;
};

export const FORMATIONS: Record<FormationId, Formation> = {
  "3-4-3": { id: "3-4-3", defenders: 3, midfielders: 4, attackers: 3, label: "Equilibrada" },
  "3-5-2": { id: "3-5-2", defenders: 3, midfielders: 5, attackers: 2, label: "Meio-campo forte" },
  "3-6-1": { id: "3-6-1", defenders: 3, midfielders: 6, attackers: 1, label: "Retranca" },
  "4-2-4": { id: "4-2-4", defenders: 4, midfielders: 2, attackers: 4, label: "All-in no ataque" },
  "4-3-3": { id: "4-3-3", defenders: 4, midfielders: 3, attackers: 3, label: "Clássica" },
  "4-4-2": { id: "4-4-2", defenders: 4, midfielders: 4, attackers: 2, label: "Clássica" },
  "4-5-1": { id: "4-5-1", defenders: 4, midfielders: 5, attackers: 1, label: "Cautelosa" },
  "5-2-3": { id: "5-2-3", defenders: 5, midfielders: 2, attackers: 3, label: "Contra-ataque" },
  "5-3-2": { id: "5-3-2", defenders: 5, midfielders: 3, attackers: 2, label: "Defesa fechada" },
  "5-4-1": { id: "5-4-1", defenders: 5, midfielders: 4, attackers: 1, label: "Retranca total" },
};

export const FORMATION_IDS = Object.keys(FORMATIONS) as FormationId[];

export function getFormation(id: FormationId): Formation {
  return FORMATIONS[id];
}

/**
 * 3 atrás: 2 ZAG obrigatórios + 1 flexível (ZAG ou LAT).
 * 4 atrás: exatamente 2 ZAG + 2 LAT.
 * 5 atrás: exatamente 3 ZAG + 2 LAT.
 */
export function isValidDefenseComposition(defenders: number, lat: number, zag: number) {
  if (lat + zag !== defenders) return false;

  if (defenders === 3) return zag >= 2 && lat <= 1;
  if (defenders === 4) return zag === 2 && lat === 2;
  if (defenders === 5) return zag === 3 && lat === 2;

  return false;
}
