import type { ZodiacSign } from "./types";

const salts: Record<ZodiacSign, number> = {
  aries: 2, taurus: 5, gemini: 1, cancer: 6, leo: 3, virgo: 0,
  libra: 4, scorpio: 8, sagittarius: 11, capricorn: 7, aquarius: 10, pisces: 9
};

export function dayOfYear(date = new Date()): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return Math.floor((date.getTime() - start) / 86_400_000);
}

export function horoscopeSlot(sign: ZodiacSign, slots: number, date = new Date()): number {
  if (!Number.isInteger(slots) || slots < 1) throw new Error("slots must be a positive integer");
  return (dayOfYear(date) + salts[sign]) % slots;
}
