import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { telegramAuth } from "../middleware/telegramAuth";
import { prisma } from "../lib/prisma";
import { createDream, dreamAnalytics, findDreamInCurrentDay, monthlyReport } from "../services/dreams";

export async function dreamRoutes(app: FastifyInstance) {
  app.addHook("preHandler", telegramAuth);

  app.get("/dreams", async (request) =>
    prisma.dream.findMany({ where: { userId: request.telegramUser!.id }, orderBy: { dreamDate: "desc" } })
  );

  app.get("/dreams/analytics", async (request) => dreamAnalytics(request.telegramUser!.id));

  app.get("/dreams/monthly/:month", async (request) => {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(request.params);
    return monthlyReport(request.telegramUser!.id, new Date(`${month}-01T00:00:00.000Z`));
  });

  app.get("/dreams/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const dream = await prisma.dream.findFirst({ where: { id, userId: request.telegramUser!.id } });
    if (!dream) return reply.code(404).send({ error: "Dream not found" });
    return dream;
  });

  app.post("/dreams", async (request, reply) => {
    const input = z
      .object({
        title: z.string().min(2).max(120),
        body: z.string().max(5000).optional().default(""),
        atmosphere: z.string().max(40).optional(),
        dreamDate: z.string().date().optional(),
      })
      .parse(request.body);

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: request.telegramUser!.id },
      select: { timezone: true },
    });
    const { existing, nextAt } = await findDreamInCurrentDay(request.telegramUser!.id, user.timezone);
    if (existing) {
      return reply.code(429).send({ error: "daily_limit", nextAt });
    }

    const body = (input.body || input.title).trim();
    if (body.length < 2) {
      return reply.code(400).send({ error: "Dream body is too short" });
    }

    const dream = await createDream(
      request.telegramUser!.id,
      body,
      new Date(`${input.dreamDate ?? new Date().toISOString().slice(0, 10)}T00:00:00.000Z`),
      input.title.trim(),
      input.atmosphere
    );
    return reply.code(201).send(dream);
  });

  app.delete("/dreams/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    await prisma.dream.deleteMany({ where: { id, userId: request.telegramUser!.id } });
    return reply.code(204).send();
  });
}
