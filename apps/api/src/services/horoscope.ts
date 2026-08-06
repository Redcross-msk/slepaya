import { DateTime } from "luxon";
import { horoscopeSlot, type HoroscopeCategory, type ZodiacSign } from "@slepaya/shared";
import { prisma } from "../lib/prisma";

export async function getTodayHoroscope(sign: ZodiacSign, timezone: string) {
  const local = DateTime.now().setZone(timezone);
  const date = local.toISODate()!;
  const cached = await prisma.horoscopeDailyCache.findUnique({ where: { zodiacSign_date: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`) } } });
  if (cached) return cached.payload;
  const texts = await prisma.horoscopeText.findMany({ where: { zodiacSign: sign, status: "published" } });
  const count = Math.max(...texts.map((item) => item.slot), -1) + 1;
  if (!count) throw Object.assign(new Error("Horoscope content is unavailable"), { statusCode: 503 });
  const slot = horoscopeSlot(sign, count, local.toUTC().toJSDate());
  const categories: HoroscopeCategory[] = ["general", "finance", "love"];
  const payload = {
    date, sign, slot,
    texts: Object.fromEntries(categories.map((category) => {
      const text = texts.find((item) => item.category === category && item.slot === slot);
      return [category, text ? { body: text.body, ritualLine: text.ritualLine } : null];
    }))
  };
  await prisma.horoscopeDailyCache.upsert({ where: { zodiacSign_date: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`) } }, create: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`), payload }, update: { payload } });
  return payload;
}
