import { DateTime } from "luxon";
import { defaultLimits, type LimitKey } from "@slepaya/shared";
import { prisma } from "../lib/prisma";
import { isPremium } from "./premium";

function periodStart(timezone: string, period: "day" | "month") {
  const now = DateTime.now().setZone(timezone);
  return (period === "day" ? now.startOf("day") : now.startOf("month")).toUTC().toJSDate();
}

export async function consumeUsage(userId: string, key: LimitKey) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  const config = defaultLimits[key];
  const premium = await isPremium(userId);
  const limit = premium ? config.premium : config.free;
  const start = periodStart(user.timezone, config.period);
  return prisma.$transaction(async (tx) => {
    const record = await tx.usageCounter.upsert({
      where: { userId_key_periodStart: { userId, key, periodStart: start } },
      create: { userId, key, periodStart: start, count: 0 }, update: {}
    });
    if (record.count >= limit) return { allowed: false, remaining: 0, limit };
    const updated = await tx.usageCounter.update({ where: { id: record.id }, data: { count: { increment: 1 } } });
    return { allowed: true, remaining: limit - updated.count, limit };
  });
}

export async function getUsage(userId: string, key: LimitKey) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });
  const config = defaultLimits[key]; const premium = await isPremium(userId); const limit = premium ? config.premium : config.free;
  const count = await prisma.usageCounter.findUnique({ where: { userId_key_periodStart: { userId, key, periodStart: periodStart(user.timezone, config.period) } }, select: { count: true } });
  return { limit, used: count?.count ?? 0, remaining: Math.max(0, limit - (count?.count ?? 0)) };
}
