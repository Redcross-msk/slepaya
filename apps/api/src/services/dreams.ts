import { prisma } from "../lib/prisma";

export async function analyzeDream(body: string, zodiacSign?: string | null) {
  const normalized = body.toLocaleLowerCase("ru-RU");
  const symbols = await prisma.dreamSymbol.findMany();
  const matches = symbols.filter((symbol) => normalized.includes(symbol.keyword.toLocaleLowerCase("ru-RU"))).slice(0, 5);
  const intro = zodiacSign ? `Для вашего знака этот сон звучит особенно тонко.` : "В этом сне есть важный тихий знак.";
  const meanings = matches.length ? matches.map((s) => `${s.label}: ${s.interpretation}`).join(" ") : "Пока символы не сложились в точный узор — прислушайтесь к чувству, с которым вы проснулись.";
  return { text: `${intro} ${meanings} Не спешите с выводами: запишите, что отозвалось сильнее всего.`, symbols: matches.map((s) => ({ keyword: s.keyword, label: s.label })) };
}

export async function createDream(userId: string, body: string, dreamDate: Date, title?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { zodiacSign: true } });
  const result = await analyzeDream(body, user.zodiacSign);
  return prisma.dream.create({ data: { userId, body, title, dreamDate, status: "ready", analysis: result, matchedSymbols: result.symbols } });
}

export async function monthlyReport(userId: string, month: Date) {
  const from = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1));
  const to = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
  const dreams = await prisma.dream.findMany({ where: { userId, dreamDate: { gte: from, lt: to } } });
  const symbols = dreams.flatMap((dream) => Array.isArray(dream.matchedSymbols) ? dream.matchedSymbols : []);
  const body = dreams.length ? `За месяц вы записали ${dreams.length} ${dreams.length === 1 ? "сон" : "снов"}. Повторяющиеся образы подскажут, чему стоит уделить внимание.` : "В этом месяце записей пока нет — сонник ждёт ваших историй.";
  return prisma.dreamMonthlyReport.upsert({ where: { userId_month: { userId, month: from } }, create: { userId, month: from, body, symbols }, update: { body, symbols } });
}
