import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { telegramAuth } from "../middleware/telegramAuth";
import { prisma } from "../lib/prisma";
import { tapGame } from "../services/game";

export async function gameRoutes(app: FastifyInstance) {
  app.addHook("preHandler", telegramAuth);
  app.get("/game/profile", async (request) => prisma.gameProfile.upsert({ where: { userId: request.telegramUser!.id }, create: { userId: request.telegramUser!.id }, update: {} }));
  app.post("/game/tap", async (request) => tapGame(request.telegramUser!.id, z.object({ taps: z.number().int().min(1).max(50) }).parse(request.body).taps));
}
