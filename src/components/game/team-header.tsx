"use client";

import { ChevronDown, CircleDollarSign, CircleDot, RefreshCw } from "lucide-react";
import { formatFutereais } from "@/lib/utils";

export function TeamHeader({
  teamName,
  round,
  status,
  patrimony,
}: {
  teamName: string;
  round: number;
  status: string;
  patrimony?: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between rounded-xl bg-[#0B1A2B] px-3.5 py-2.5 text-white shadow-lg">
        <div className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#1E7A31] text-white">
            <CircleDot className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-bold leading-tight">
              Brasileirão 2027 <span className="font-medium text-slate-400">Rodada {round}</span>
            </p>
            <p className="text-[9.5px] text-slate-400">{status}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="h-4 w-4" />
          <span
            title={
              patrimony !== undefined ? `Patrimônio ${formatFutereais(patrimony)}` : undefined
            }
          >
            <CircleDollarSign className="h-4 w-4" aria-label="Patrimônio" />
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[#0B1A2B] px-3.5 py-2.5 text-white shadow-lg">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#D4AF37] to-[#8A6D1D] font-display text-sm font-black text-[#0B1A2B]">
            {teamName.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="text-[13px] font-bold leading-tight">{teamName}</p>
            <p className="text-[9.5px] text-slate-400">Treinador</p>
          </div>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </div>
    </div>
  );
}
