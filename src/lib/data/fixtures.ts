import type { Club, Fixture } from "@/lib/domain/types";

const KICKOFF_TIMES: Array<[number, number]> = [
  [16, 0],
  [18, 30],
  [21, 0],
  [16, 0],
  [18, 30],
];

const BASE_UTC = Date.UTC(2027, 3, 10);
const BRT_OFFSET_HOURS = 3; // America/Sao_Paulo (UTC-3)

function kickoffFor(round: number, index: number) {
  const weekOffset = (round - 1) * 7 * 24 * 60 * 60 * 1000;
  const dayOffset = (index < 5 ? 0 : 1) * 24 * 60 * 60 * 1000;
  const [hour, minute] = KICKOFF_TIMES[index % KICKOFF_TIMES.length];

  return new Date(
    BASE_UTC +
      weekOffset +
      dayOffset +
      (hour + BRT_OFFSET_HOURS) * 60 * 60 * 1000 +
      minute * 60 * 1000,
  ).toISOString();
}

/**
 * Gera turno e returno pelo método do círculo.
 * 20 clubes = 38 rodadas, 10 jogos por rodada.
 */
export function generateFixtures(clubs: Club[]): Fixture[] {
  const ids = clubs.map((club) => club.id);
  if (ids.length % 2 !== 0) {
    throw new Error("O gerador de calendário exige um número par de clubes.");
  }

  const total = ids.length;
  const rounds = total - 1;
  const half = total / 2;
  const rotation = [...ids];
  const firstTurn: Fixture[] = [];

  for (let round = 1; round <= rounds; round += 1) {
    for (let index = 0; index < half; index += 1) {
      const home = rotation[index];
      const away = rotation[total - 1 - index];
      const swap = (round + index) % 2 === 0;

      firstTurn.push({
        id: `r${round}-${index + 1}`,
        round,
        homeClubId: swap ? away : home,
        awayClubId: swap ? home : away,
        kickoff: kickoffFor(round, index),
      });
    }

    const fixed = rotation[0];
    const rest = rotation.slice(1);
    const last = rest.pop();
    if (last) rest.unshift(last);
    rotation.splice(0, rotation.length, fixed, ...rest);
  }

  const secondTurn = firstTurn.map((fixture) => {
    const matchNumber = Number(fixture.id.split("-")[1]);
    const round = fixture.round + rounds;

    return {
      ...fixture,
      id: `r${round}-${matchNumber}`,
      round,
      homeClubId: fixture.awayClubId,
      awayClubId: fixture.homeClubId,
      kickoff: kickoffFor(round, matchNumber - 1),
    };
  });

  return [...firstTurn, ...secondTurn];
}
