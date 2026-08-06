import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

const zodiac = z.enum(["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"]);

export async function internalBotRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (request, reply) => {
    if (!process.env.INTERNAL_API_KEY || request.headers["x-internal-api-key"] !== process.env.INTERNAL_API_KEY) {
      return reply.code(401).send({ error: "Internal API key required" });
    }
  });
  app.get("/users/:telegramId", async (request) => {
    const telegramId = BigInt(z.object({ telegramId: z.string() }).parse(request.params).telegramId);
    const user = await prisma.user.findUnique({ where: { telegramId } });
    return user ? { onboardingCompletedAt: user.onboardingCompletedAt, displayName: user.displayName, onboardingDraft: user.onboardingDraft } : {};
  });
  app.put("/users/:telegramId/onboarding", async (request) => {
    const telegramId = BigInt(z.object({ telegramId: z.string() }).parse(request.params).telegramId);
    const body = z.object({
      draft: z.record(z.unknown()),
      telegram: z.object({ username: z.string().optional(), first_name: z.string().optional() }).optional()
    }).parse(request.body);
    await prisma.user.upsert({
      where: { telegramId },
      create: { telegramId, username: body.telegram?.username, tgFirstName: body.telegram?.first_name, onboardingDraft: body.draft as Prisma.InputJsonValue },
      update: { username: body.telegram?.username, tgFirstName: body.telegram?.first_name, onboardingDraft: body.draft as Prisma.InputJsonValue }
    });
    return { ok: true };
  });
  app.put("/users/:telegramId", async (request) => {
    const telegramId = BigInt(z.object({ telegramId: z.string() }).parse(request.params).telegramId);
    const body = z.object({ telegram: z.object({ username: z.string().optional(), first_name: z.string().optional() }).optional(), displayName: z.string(), birthDate: z.string().date(), zodiacSign: zodiac, birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(), timezone: z.string(), onboardingCompleted: z.literal(true) }).parse(request.body);
    await prisma.user.upsert({
      where: { telegramId },
      create: { telegramId, username: body.telegram?.username, tgFirstName: body.telegram?.first_name, displayName: body.displayName, birthDate: new Date(`${body.birthDate}T00:00:00.000Z`), zodiacSign: body.zodiacSign, birthTime: body.birthTime ? new Date(`1970-01-01T${body.birthTime}:00.000Z`) : null, timezone: body.timezone, onboardingCompletedAt: new Date(), onboardingDraft: Prisma.JsonNull },
      update: { username: body.telegram?.username, tgFirstName: body.telegram?.first_name, displayName: body.displayName, birthDate: new Date(`${body.birthDate}T00:00:00.000Z`), zodiacSign: body.zodiacSign, birthTime: body.birthTime ? new Date(`1970-01-01T${body.birthTime}:00.000Z`) : null, timezone: body.timezone, onboardingCompletedAt: new Date(), onboardingDraft: Prisma.JsonNull }
    });
    return { ok: true };
  });
}
