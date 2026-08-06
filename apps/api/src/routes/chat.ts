import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { telegramAuth } from "../middleware/telegramAuth";
import { prisma } from "../lib/prisma";
import { replyToChat } from "../services/chat";
import { consumeUsage } from "../services/usage";

export async function chatRoutes(app: FastifyInstance) {
  app.addHook("preHandler", telegramAuth);
  app.get("/chat/threads", async (request) => prisma.chatThread.findMany({ where: { userId: request.telegramUser!.id }, orderBy: { updatedAt: "desc" }, include: { messages: { take: 1, orderBy: { createdAt: "desc" } } } }));
  app.get("/chat/threads/:id", async (request) => prisma.chatThread.findFirstOrThrow({ where: { id: z.object({ id: z.string() }).parse(request.params).id, userId: request.telegramUser!.id }, include: { messages: { orderBy: { createdAt: "asc" } } } }));
  app.post("/chat/messages", async (request, reply) => {
    const input = z.object({ threadId: z.string().optional(), body: z.string().min(1).max(2000) }).parse(request.body);
    const usage = await consumeUsage(request.telegramUser!.id, "chat");
    if (!usage.allowed) return reply.code(429).send({ error: "Chat limit reached", usage });
    return reply.send({ ...(await replyToChat(request.telegramUser!.id, input.threadId, input.body)), usage });
  });
}
