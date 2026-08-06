import { DateTime } from "luxon";
import { horoscopeSlot, type HoroscopeCategory, type ZodiacSign } from "@slepaya/shared";
import { prisma } from "../lib/prisma";

const DISCLAIMER =
  "Гороскоп носит развлекательный характер и не является рекомендацией или призывом к действию.";

const DAILY_DECK: { slug: string; name: string; theme: string; meaning: string }[] = [
  { slug: "star", name: "Звезда", theme: "Надежда", meaning: "Тихий свет уже рядом — доверьтесь мягкому направлению." },
  { slug: "moon", name: "Луна", theme: "Интуиция", meaning: "Не всё нужно объяснять — почувствуйте, что откликается." },
  { slug: "sun", name: "Солнце", theme: "Ясность", meaning: "Один честный шаг осветит весь день." },
  { slug: "hermit", name: "Отшельник", theme: "Тишина", meaning: "Пауза сегодня полезнее спешки." },
  { slug: "temperance", name: "Умеренность", theme: "Баланс", meaning: "Смешайте противоположности без принуждения." },
  { slug: "strength", name: "Сила", theme: "Мягкая воля", meaning: "Спокойствие сильнее давления." },
  { slug: "wheel", name: "Колесо Фортуны", theme: "Перемена", meaning: "Цикл уже повернулся — не цепляйтесь за вчера." },
  { slug: "magician", name: "Маг", theme: "Намерение", meaning: "Соберите то, что уже есть, в одно действие." },
  { slug: "high-priestess", name: "Жрица", theme: "Тайна", meaning: "Ответ придёт образом, а не формулой." },
  { slug: "world", name: "Мир", theme: "Завершение", meaning: "Закройте один круг — и появится место для нового." },
];

function dayHash(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 1000;
  return h;
}

export function buildEnergies(sign: string, date: string, birthDate?: string | null) {
  const base = dayHash(`${sign}-${birthDate ?? sign}-${date}`);
  const dims = ["Энергия", "Интуиция", "Любовь", "Ясность", "Удача"];
  return dims.map((label, i) => ({
    label,
    value: 45 + ((base + i * 97) % 50),
  }));
}

export function pickDailyCard(sign: string, date: string) {
  const index = dayHash(`${sign}-${date}-card`) % DAILY_DECK.length;
  const card = DAILY_DECK[index]!;
  return { name: card.name, theme: card.theme, meaning: card.meaning, slug: card.slug };
}

export async function getTodayHoroscope(sign: ZodiacSign, timezone: string, birthDate?: Date | null) {
  const local = DateTime.now().setZone(timezone);
  const date = local.toISODate()!;
  const birthKey = birthDate ? DateTime.fromJSDate(birthDate).toISODate() : null;
  const extras = {
    energies: buildEnergies(sign, date, birthKey),
    dailyCard: pickDailyCard(sign, date),
    disclaimer: DISCLAIMER,
  };

  const cached = await prisma.horoscopeDailyCache.findUnique({
    where: { zodiacSign_date: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`) } },
  });
  if (cached) {
    const payload = cached.payload as Record<string, unknown>;
    return { ...payload, ...extras, date, sign };
  }

  const texts = await prisma.horoscopeText.findMany({ where: { zodiacSign: sign, status: "published" } });
  const count = Math.max(...texts.map((item) => item.slot), -1) + 1;
  if (!count) throw Object.assign(new Error("Horoscope content is unavailable"), { statusCode: 503 });
  const slot = horoscopeSlot(sign, count, local.toUTC().toJSDate());
  const categories: HoroscopeCategory[] = ["general", "finance", "love"];
  const payload = {
    date,
    sign,
    slot,
    texts: Object.fromEntries(
      categories.map((category) => {
        const text = texts.find((item) => item.category === category && item.slot === slot);
        return [category, text ? { body: text.body, ritualLine: text.ritualLine } : null];
      })
    ),
    ...extras,
  };
  await prisma.horoscopeDailyCache.upsert({
    where: { zodiacSign_date: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`) } },
    create: { zodiacSign: sign, date: new Date(`${date}T00:00:00.000Z`), payload },
    update: { payload },
  });
  return payload;
}
