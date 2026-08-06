import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { telegramAuth } from "../middleware/telegramAuth";
import { prisma } from "../lib/prisma";
import { createDream, monthlyReport } from "../services/dreams";
import { consumeUsage } from "../services/usage";

export async function dreamRoutes(app: FastifyInstance) {
  app.addHook("preHandler", telegramAuth);
  app.get("/dreams", async (request) => prisma.dream.findMany({ where: { userId: request.telegramUser!.id }, orderBy: { dreamDate: "desc" } }));
  app.post("/dreams", async (request, reply) => {
    const input = z.object({ body: z.string().min(10).max(5000), title: z.string().max(120).optional(), dreamDate: z.string().date().optional() }).parse(request.body);
    const usage = await consumeUsage(request.telegramUser!.id, "dreams");
    if (!usage.allowed) return reply.code(429).send({ error: "Dream limit reached", usage });
    const dream = await createDream(request.telegramUser!.id, input.body, new Date(`${input.dreamDate ?? new Date().toISOString().slice(0, 10)}T00:00:00.000Z`), input.title);
    return reply.code(201).send(dream);
  });
  app.get("/dreams/monthly/:month", async (request) => {
    const { month } = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(request.params);
    return monthlyReport(request.telegramUser!.id, new Date(`${month}-01T00:00:00.000Z`));
  });
  app.delete("/dreams/:id", async (request, reply) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    await prisma.dream.deleteMany({ where: { id, userId: request.telegramUser!.id } }); return reply.code(204).send();
  });
}
