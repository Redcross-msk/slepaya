import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { zodiacFromDate } from "@slepaya/shared";
import { telegramAuth } from "../middleware/telegramAuth";
import { prisma } from "../lib/prisma";
import { getUsage } from "../services/usage";
import { getTodayHoroscope } from "../services/horoscope";

const profileSchema = z.object({
  displayName: z.string().min(1).max(80).optional(), zodiacSign: z.enum(["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"]).optional(),
  birthDate: z.string().date().optional(), birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(), timezone: z.string().min(1).max(80).optional(),
  notifications: z.record(z.boolean()).optional(), onboardingCompleted: z.boolean().optional()
});
export async function appRoutes(app: FastifyInstance) {
  app.addHook("preHandler", telegramAuth);
  app.get("/me", async (request) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: request.telegramUser!.id } });
    return { user, premium: Boolean(user.subscriptionUntil && user.subscriptionUntil > new Date()), limits: { chat: await getUsage(user.id, "chat"), dreams: await getUsage(user.id, "dreams") } };
  });
  app.patch("/profile", async (request) => {
    const data = profileSchema.parse(request.body);
    const birthDate = data.birthDate ? new Date(`${data.birthDate}T00:00:00.000Z`) : undefined;
    const zodiacSign = data.zodiacSign ?? (birthDate ? zodiacFromDate(birthDate) : undefined);
    return prisma.user.update({ where: { id: request.telegramUser!.id }, data: { ...data, zodiacSign, birthDate, birthTime: data.birthTime === undefined ? undefined : data.birthTime ? new Date(`1970-01-01T${data.birthTime}:00.000Z`) : null, onboardingCompletedAt: data.onboardingCompleted ? new Date() : undefined } });
  });
  app.get("/horoscope/today", async (request) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: request.telegramUser!.id },
      select: { zodiacSign: true, timezone: true, birthDate: true },
    });
    if (!user.zodiacSign) throw Object.assign(new Error("Complete your zodiac profile first"), { statusCode: 409 });
    return getTodayHoroscope(user.zodiacSign, user.timezone, user.birthDate);
  });
}
