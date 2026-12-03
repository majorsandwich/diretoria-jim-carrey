import { describe, expect, it } from "vitest";
import { FORMATIONS, isValidDefenseComposition } from "../formations";
import { hasErrors, validateLineup, validateStartingXI } from "../lineup";
import { emptyStats, scorePlayer } from "../scoring";
import {
  applyManualSubstitution,
  resolveDoubledPlayer,
} from "../substitution";
import { settleRound } from "../settle";
import { initialPrice, nextPrice } from "../pricing";
import { simulateRound, simulateWindowedRound } from "../simulation";
import { formationSlots } from "../slots";
import type { FormationId, Lineup, PlayerMatchStats, Position } from "../types";
import { CLUBS, CLUBS_BY_ID, FIXTURES, PLAYERS, PLAYERS_BY_ID } from "@/lib/data/seed";

function buildLineup(formation: FormationId = "4-3-3"): Lineup {
  const used = new Set<string>();
  const spec = FORMATIONS[formation];

  const take = (position: Position, count: number) => {
    const ids = PLAYERS.filter(
      (player) => player.position === position && !used.has(player.id),
    )
      .sort((a, b) => a.price - b.price)
      .slice(0, count)
      .map((player) => player.id);

    for (const id of ids) used.add(id);
    return ids;
  };

  const goalkeeper = take("GOL", 1);

  let lat = 2;
  let zag = 2;
  if (spec.defenders === 3) {
    lat = 0;
    zag = 3;
  }
  if (spec.defenders === 5) {
    lat = 2;
    zag = 3;
  }

  const defenders = [...take("LAT", lat), ...take("ZAG", zag)];
  const midfielders = take("MEI", spec.midfielders);
  const attackers = take("ATA", spec.attackers);
  const starters = [...goalkeeper, ...defenders, ...midfielders, ...attackers];

  const bench = [
    ...take("GOL", 1),
    ...take("LAT", 1),
    ...take("ZAG", 1),
    ...take("MEI", 1),
    ...take("ATA", 1),
  ];

  return {
    formation,
    starters,
    bench,
    captainId: starters[1],
    viceCaptainId: starters[2],
  };
}

function playedStats(ids: string[], minutes = 90): Record<string, PlayerMatchStats> {
  return Object.fromEntries(
    ids.map((id) => [id, { ...emptyStats(id), minutes }]),
  ) as Record<string, PlayerMatchStats>;
}

describe("formações", () => {
  it("valida a composição da defesa nas três faixas", () => {
    expect(isValidDefenseComposition(3, 0, 3)).toBe(true);
    expect(isValidDefenseComposition(3, 1, 2)).toBe(true);
    expect(isValidDefenseComposition(3, 2, 1)).toBe(false);
    expect(isValidDefenseComposition(3, 2, 2)).toBe(false);

    expect(isValidDefenseComposition(4, 2, 2)).toBe(true);
    expect(isValidDefenseComposition(4, 1, 3)).toBe(false);
    expect(isValidDefenseComposition(4, 3, 1)).toBe(false);

    expect(isValidDefenseComposition(5, 2, 3)).toBe(true);
    expect(isValidDefenseComposition(5, 3, 2)).toBe(false);
    expect(isValidDefenseComposition(5, 2, 2)).toBe(false);
  });

  it("ordena laterais nas pontas e zagueiros no centro", () => {
    expect(formationSlots("4-3-3").slice(1, 5).map((slot) => slot.label)).toEqual([
      "LAT",
      "ZAG",
      "ZAG",
      "LAT",
    ]);
    expect(formationSlots("5-3-2").slice(1, 6).map((slot) => slot.label)).toEqual([
      "LAT",
      "ZAG",
      "ZAG",
      "ZAG",
      "LAT",
    ]);
    expect(formationSlots("3-4-3").slice(1, 4).map((slot) => slot.label)).toEqual([
      "ZAG/LAT",
      "ZAG",
      "ZAG",
    ]);
  });
});

describe("escalação", () => {
  it("aceita uma escalação válida", () => {
    const lineup = buildLineup("4-3-3");
    const issues = validateLineup(lineup, PLAYERS_BY_ID);
    expect(issues.filter((issue) => issue.severity === "error")).toEqual([]);
  });

  it("bloqueia orçamento estourado", () => {
    const lineup = buildLineup("4-3-3");
    const issues = validateLineup(lineup, PLAYERS_BY_ID, 100);
    expect(hasErrors(issues)).toBe(true);
    expect(issues.some((issue) => issue.code === "budget")).toBe(true);
  });

  it("exige um reserva por posição", () => {
    const lineup = buildLineup("4-3-3");
    const extra = PLAYERS.find(
      (player) =>
        player.position === "LAT" &&
        !lineup.starters.includes(player.id) &&
        !lineup.bench.includes(player.id),
    );
    expect(extra).toBeTruthy();

    const bench = [...lineup.bench];
    bench[0] = extra!.id;

    const issues = validateLineup({ ...lineup, bench }, PLAYERS_BY_ID);
    expect(issues.some((issue) => issue.code === "bench_position")).toBe(true);
  });

  it("rejeita formação incompatível", () => {
    const lineup = buildLineup("3-4-3");
    const issues = validateStartingXI("4-3-3", lineup.starters, PLAYERS_BY_ID);
    expect(issues.some((issue) => issue.code === "defenders_count")).toBe(true);
  });
});

describe("pontuação", () => {
  it("pontua um atacante com gol, assistência e scouts", () => {
    const stats = {
      ...emptyStats("ata"),
      minutes: 90,
      goals: 1,
      assists: 1,
      shotsSaved: 1,
      shotsOffTarget: 1,
      tackles: 1,
      yellowCards: 1,
    };

    expect(scorePlayer(stats, "ATA")).toBe(15.5);
  });

  it("pontua goleiro com defesas e jogo sem sofrer gol", () => {
    const stats = { ...emptyStats("gol"), minutes: 90, saves: 3, cleanSheet: true };
    expect(scorePlayer(stats, "GOL")).toBe(8.9);
  });

  it("dá SG para defensor e não para atacante", () => {
    const defender = { ...emptyStats("zag"), minutes: 90, cleanSheet: true };
    const attacker = { ...emptyStats("ata"), minutes: 90, cleanSheet: true };

    expect(scorePlayer(defender, "ZAG")).toBe(5);
    expect(scorePlayer(attacker, "ATA")).toBe(0);
  });
});

describe("capitão", () => {
  it("dobra o capitão que jogou, inclusive negativo", () => {
    const lineup = buildLineup("4-3-3");
    const stats = playedStats(lineup.starters);

    const positive = settleRound({
      lineup,
      playersById: PLAYERS_BY_ID,
      statsByPlayerId: {
        ...stats,
        [lineup.captainId]: { ...stats[lineup.captainId], goals: 1 },
      },
    });

    const captain = positive.players.find((player) => player.playerId === lineup.captainId);
    expect(positive.doubledPlayerId).toBe(lineup.captainId);
    expect(captain?.points).toBe(8);
    expect(captain?.finalPoints).toBe(16);

    const negative = settleRound({
      lineup,
      playersById: PLAYERS_BY_ID,
      statsByPlayerId: {
        ...stats,
        [lineup.captainId]: {
          ...emptyStats(lineup.captainId),
          minutes: 90,
          redCards: 1,
        },
      },
    });

    const negativeCaptain = negative.players.find(
      (player) => player.playerId === lineup.captainId,
    );
    expect(negativeCaptain?.points).toBe(-3);
    expect(negativeCaptain?.finalPoints).toBe(-6);
  });

  it("passa o bônus para o vice quando o capitão não joga, sem auto-sub", () => {
    const lineup = buildLineup("4-3-3");
    const stats = playedStats(lineup.starters);
    stats[lineup.captainId] = { ...emptyStats(lineup.captainId), minutes: 0 };
    stats[lineup.viceCaptainId] = {
      ...stats[lineup.viceCaptainId],
      goals: 1,
    };

    const settlement = settleRound({
      lineup,
      playersById: PLAYERS_BY_ID,
      statsByPlayerId: stats,
    });

    expect(settlement.doubledPlayerId).toBe(lineup.viceCaptainId);
    expect(settlement.lineup.starters).toContain(lineup.captainId);

    const captain = settlement.players.find(
      (player) => player.playerId === lineup.captainId,
    );
    expect(captain?.points).toBe(0);
    expect(captain?.multiplier).toBe(1);
  });

  it("não dobra ninguém quando o vice foi substituído", () => {
    const lineup = buildLineup("4-3-3");
    const vice = lineup.viceCaptainId;
    const vicePosition = PLAYERS_BY_ID[vice].position;
    const benchReplacement = lineup.bench.find(
      (id) => PLAYERS_BY_ID[id].position === vicePosition,
    );

    expect(benchReplacement).toBeTruthy();

    const starters = lineup.starters.filter((id) => id !== vice);
    starters.push(benchReplacement!);
    const bench = lineup.bench.filter((id) => id !== benchReplacement);

    const stats = playedStats(starters);
    stats[lineup.captainId] = { ...emptyStats(lineup.captainId), minutes: 0 };

    const settlement = settleRound({
      lineup: { ...lineup, starters, bench },
      playersById: PLAYERS_BY_ID,
      statsByPlayerId: stats,
    });

    expect(settlement.doubledPlayerId).toBeNull();
  });

  it("retorna nulo quando capitão e vice não jogam", () => {
    const lineup = buildLineup("4-3-3");
    const starters = lineup.starters;
    const stats = playedStats(starters);
    stats[lineup.captainId] = { ...emptyStats(lineup.captainId), minutes: 0 };
    stats[lineup.viceCaptainId] = { ...emptyStats(lineup.viceCaptainId), minutes: 0 };

    expect(
      resolveDoubledPlayer({
        starters,
        captainId: lineup.captainId,
        viceCaptainId: lineup.viceCaptainId,
        statsByPlayerId: stats,
      }),
    ).toBeNull();
  });
});

describe("substituições", () => {
  it("permite três trocas e bloqueia a quarta", () => {
    let lineup = buildLineup("4-3-3");

    const swap = (position: Position, used: number) => {
      const outId = lineup.starters.find(
        (id) => PLAYERS_BY_ID[id].position === position && id !== lineup.captainId,
      );
      const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === position);
      expect(outId).toBeTruthy();
      expect(inId).toBeTruthy();

      const result = applyManualSubstitution({
        lineup,
        outId: outId!,
        inId: inId!,
        playersById: PLAYERS_BY_ID,
        usedSubstitutions: used,
      });

      expect(result.error).toBeNull();
      lineup = result.lineup;
    };

    swap("MEI", 0);
    swap("ATA", 1);
    swap("GOL", 2);

    const outId = lineup.starters.find(
      (id) => PLAYERS_BY_ID[id].position === "LAT" && id !== lineup.captainId,
    );
    const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === "LAT");

    const blocked = applyManualSubstitution({
      lineup,
      outId: outId!,
      inId: inId!,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 3,
    });

    expect(blocked.error).toMatch(/já usou as 3/);
  });

  it("bloqueia a troca do capitão", () => {
    const lineup = buildLineup("4-3-3");
    const position = PLAYERS_BY_ID[lineup.captainId].position;
    const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === position);

    const result = applyManualSubstitution({
      lineup,
      outId: lineup.captainId,
      inId: inId!,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 0,
    });

    expect(result.error).toMatch(/capitão/);
  });

  it("bloqueia jogador que já entrou em campo", () => {
    const lineup = buildLineup("4-3-3");
    const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === "MEI");
    const outId = lineup.starters.find(
      (id) => PLAYERS_BY_ID[id].position === "MEI" && id !== lineup.captainId,
    );

    const result = applyManualSubstitution({
      lineup,
      outId: outId!,
      inId: inId!,
      playersById: PLAYERS_BY_ID,
      lockedPlayerIds: [inId!],
      usedSubstitutions: 0,
    });

    expect(result.error).toMatch(/já começou/);
  });

  it("impede zagueiro por lateral em formação com 4 atrás", () => {
    const lineup = buildLineup("4-3-3");
    const outId = lineup.starters.find((id) => PLAYERS_BY_ID[id].position === "ZAG");
    const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === "LAT");

    const result = applyManualSubstitution({
      lineup,
      outId: outId!,
      inId: inId!,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 0,
    });

    expect(result.error).toBeTruthy();
  });

  it("permite zagueiro por lateral em formação com 3 atrás", () => {
    const lineup = buildLineup("3-4-3");
    const zagIds = lineup.starters.filter(
      (id) => PLAYERS_BY_ID[id].position === "ZAG" && id !== lineup.captainId,
    );
    const inId = lineup.bench.find((id) => PLAYERS_BY_ID[id].position === "LAT");

    const result = applyManualSubstitution({
      lineup,
      outId: zagIds[0],
      inId: inId!,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 0,
    });

    expect(result.error).toBeNull();
    expect(result.lineup.starters).toContain(inId);
  });

  it("não substitui automaticamente quem fez 0 minutos", () => {
    const lineup = buildLineup("4-3-3");
    const stats = playedStats(lineup.starters);
    const outId = lineup.starters.find((id) => PLAYERS_BY_ID[id].position === "ZAG")!;
    stats[outId] = { ...emptyStats(outId), minutes: 0 };

    const settlement = settleRound({
      lineup,
      playersById: PLAYERS_BY_ID,
      statsByPlayerId: stats,
    });

    const stayed = settlement.players.find((player) => player.playerId === outId);
    expect(stayed?.points).toBe(0);
    expect(settlement.lineup.starters).toContain(outId);
  });

  it("só libera a saída do capitão com allowCaptainOut", () => {
    const lineup = buildLineup("4-3-3");
    const captain = lineup.captainId;
    const inId = lineup.bench.find(
      (id) => PLAYERS_BY_ID[id].position === PLAYERS_BY_ID[captain].position,
    )!;

    const blocked = applyManualSubstitution({
      lineup,
      outId: captain,
      inId,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 0,
    });
    expect(blocked.error).toMatch(/capitão/);

    const allowed = applyManualSubstitution({
      lineup,
      outId: captain,
      inId,
      playersById: PLAYERS_BY_ID,
      usedSubstitutions: 0,
      allowCaptainOut: true,
    });
    expect(allowed.error).toBeNull();
    expect(allowed.lineup.starters).not.toContain(captain);
  });
});

describe("preços", () => {
  it("sobe e desce com limite de 15%", () => {
    expect(
      nextPrice({ currentPrice: 100, score: 30, expectedScore: 5, demand: 500 }).newPrice,
    ).toBe(115);

    expect(
      nextPrice({ currentPrice: 100, score: 0, expectedScore: 5, demand: -500 }).newPrice,
    ).toBe(85);

    expect(
      nextPrice({ currentPrice: 390, score: 30, expectedScore: 5, demand: 500 }).newPrice,
    ).toBe(400);

    expect(
      nextPrice({ currentPrice: 5.5, score: 0, expectedScore: 5, demand: -500 }).newPrice,
    ).toBe(5);
  });

  it("calcula preço inicial dentro da faixa", () => {
    const star = initialPrice("ATA", 1.55, 1.6);
    expect(star).toBeGreaterThan(110);
    expect(star).toBeLessThan(150);
  });
});

describe("dados e simulação", () => {
  it("tem 20 clubes, 160 jogadores e 380 jogos", () => {
    expect(CLUBS).toHaveLength(20);
    expect(PLAYERS).toHaveLength(160);
    expect(FIXTURES).toHaveLength(380);

    for (let round = 1; round <= 38; round += 1) {
      expect(FIXTURES.filter((fixture) => fixture.round === round)).toHaveLength(10);
    }
  });

  it("simula de forma determinística e fecha o placar", () => {
    const input = {
      fixtures: FIXTURES.filter((fixture) => fixture.round === 1),
      players: PLAYERS,
      clubsById: CLUBS_BY_ID,
      seed: 2027,
    };

    const first = simulateRound(input);
    const second = simulateRound(input);

    expect(first).toEqual(second);
    expect(first.matches).toHaveLength(10);
    expect(Object.keys(first.statsByPlayerId)).toHaveLength(160);

    const matchGoals = first.matches.reduce(
      (total, match) => total + match.homeGoals + match.awayGoals,
      0,
    );
    const playerGoals = Object.values(first.statsByPlayerId).reduce(
      (total, stats) => total + stats.goals,
      0,
    );

    expect(playerGoals).toBe(matchGoals);
  });

  it("gera estatísticas de temporada para todos os jogadores", () => {
    for (const player of PLAYERS) {
      expect(player.seasonStats.average).toBeGreaterThan(0);
      expect(player.seasonStats.total).toBeGreaterThan(0);
      expect(player.seasonStats.topScout.length).toBeGreaterThan(0);
    }
  });

  it("agrupa a rodada por janela de horário", () => {
    const input = {
      fixtures: FIXTURES.filter((fixture) => fixture.round === 1),
      players: PLAYERS,
      clubsById: CLUBS_BY_ID,
      seed: 2027,
    };

    const full = simulateRound(input);
    const windowed = simulateWindowedRound(input);

    expect(windowed.windows.length).toBeGreaterThan(1);
    expect(
      windowed.windows.reduce((sum, window) => sum + window.matches.length, 0),
    ).toBe(full.matches.length);

    const kickoffs = windowed.windows.map((window) => window.kickoff);
    expect(new Set(kickoffs).size).toBe(kickoffs.length);

    for (const window of windowed.windows) {
      expect(window.fixtures.every((fixture) => fixture.kickoff === window.kickoff)).toBe(
        true,
      );
      expect(window.matches.length).toBe(window.fixtures.length);

      const clubIds = new Set(
        window.fixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId]),
      );
      expect(
        Object.keys(window.statsByPlayerId).every((id) =>
          clubIds.has(PLAYERS_BY_ID[id].clubId),
        ),
      ).toBe(true);
    }

    expect(windowed).toEqual(simulateWindowedRound(input));
  });
});
