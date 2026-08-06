import { ZodiacSign } from "./types";

export const zodiacLabels: Record<ZodiacSign, string> = {
  aries: "Овен", taurus: "Телец", gemini: "Близнецы", cancer: "Рак",
  leo: "Лев", virgo: "Дева", libra: "Весы", scorpio: "Скорпион",
  sagittarius: "Стрелец", capricorn: "Козерог", aquarius: "Водолей", pisces: "Рыбы"
};

const ranges: Array<[ZodiacSign, number, number, number, number]> = [
  ["capricorn", 12, 22, 1, 19], ["aquarius", 1, 20, 2, 18], ["pisces", 2, 19, 3, 20],
  ["aries", 3, 21, 4, 19], ["taurus", 4, 20, 5, 20], ["gemini", 5, 21, 6, 20],
  ["cancer", 6, 21, 7, 22], ["leo", 7, 23, 8, 22], ["virgo", 8, 23, 9, 22],
  ["libra", 9, 23, 10, 22], ["scorpio", 10, 23, 11, 21], ["sagittarius", 11, 22, 12, 21]
];

export function zodiacFromDate(date: Date | string): ZodiacSign {
  const value = typeof date === "string" ? new Date(`${date}T12:00:00Z`) : date;
  const month = value.getUTCMonth() + 1;
  const day = value.getUTCDate();
  for (const [sign, startMonth, startDay, endMonth, endDay] of ranges) {
    if ((month === startMonth && day >= startDay) || (month === endMonth && day <= endDay)) return sign;
  }
  return "capricorn";
}
