import { scryptSync, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { adminAuth, requireAdmin } from "../middleware/adminAuth";
import { grantPremium, revokePremium } from "../services/premium";
import { enqueueBroadcast } from "../services/broadcast";

function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  const actual = scryptSync(password, salt, 64).toString("hex");
  return actual.length === hex.length && timingSafeEqual(Buffer.from(actual), Buffer.from(hex));
}

function rangeBounds(range: "today" | "month" | "all") {
  const now = new Date();
  if (range === "all") return { from: null as Date | null, to: null as Date | null };
  if (range === "month") {
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return { from, to: now };
  }
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { from, to: now };
}

export async function adminRoutes(app: FastifyInstance) {
  app.post("/admin/login", async (request, reply) => {
    const input = z.object({ username: z.string().min(1), password: z.string().min(1) }).parse(request.body);
    const admin = await prisma.adminUser.findUnique({ where: { username: input.username } });
    if (!admin || !verifyPassword(input.password, admin.passwordHash)) {
      return reply.code(401).send({ error: "Invalid credentials", message: "Неверный логин или пароль" });
    }
    return { token: app.jwt.sign({ adminId: admin.id, role: admin.role }), role: admin.role };
  });

  app.get("/admin/dashboard", { preHandler: adminAuth }, async (request) => {
    const { range } = z.object({ range: z.enum(["today", "month", "all"]).default("today") }).parse(request.query);
    const { from, to } = rangeBounds(range);
    const inRange = from && to ? { gte: from, lte: to } : undefined;
    const createdFilter = inRange ? { createdAt: inRange } : {};
    const lastSeenFilter = inRange ? { lastSeenAt: inRange } : {};

    const [usersTotal, usersNew, usersActive, premiumActive, dreamsInRange, messagesInRange, broadcastErrors] =
      await Promise.all([
        prisma.user.count({ where: { deletedAt: null } }),
        prisma.user.count({ where: { deletedAt: null, ...createdFilter } }),
        prisma.user.count({ where: { deletedAt: null, ...lastSeenFilter } }),
        prisma.user.count({ where: { deletedAt: null, subscriptionUntil: { gt: new Date() } } }),
        prisma.dream.count({ where: createdFilter }),
        prisma.chatMessage.count({ where: createdFilter }),
        prisma.broadcastJob.count({
          where: { status: "failed", ...(inRange ? { sentAt: inRange } : {}) },
        }),
      ]);

    return {
      range,
      usersTotal,
      usersNew,
      usersActive,
      premiumActive,
      dreamsInRange,
      messagesInRange,
      broadcastErrors,
      // backward-compatible aliases
      dau: usersActive,
      newUsers: usersNew,
      premium: premiumActive,
      dreams: dreamsInRange,
      messages: messagesInRange,
    };
  });

  app.get("/admin/users", { preHandler: adminAuth }, async (request) => {
    const query = z
      .object({
        q: z.string().optional(),
        take: z.coerce.number().int().min(1).max(100).default(50),
      })
      .parse(request.query);
    const terms: Prisma.UserWhereInput[] = query.q
      ? [
          { displayName: { contains: query.q, mode: "insensitive" as const } },
          { username: { contains: query.q, mode: "insensitive" as const } },
        ]
      : [];
    if (query.q && /^\d+$/.test(query.q)) terms.push({ telegramId: BigInt(query.q) });
    const users = await prisma.user.findMany({
      where: terms.length ? { OR: terms } : {},
      take: query.take,
      orderBy: { createdAt: "desc" },
      select: { id: true, displayName: true, username: true, telegramId: true, subscriptionUntil: true, createdAt: true, lastSeenAt: true },
    });
    return users.map((user) => ({ ...user, telegramId: user.telegramId.toString() }));
  });

  app.post("/admin/users/:id/premium", { preHandler: adminAuth }, async (request) => {
    requireAdmin(request);
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const { days, action } = z
      .object({ days: z.number().int().min(1).max(3650).optional(), action: z.enum(["grant", "revoke"]).default("grant") })
      .parse(request.body);
    if (action === "revoke") {
      await revokePremium(id, `admin:${request.user.adminId}`);
      return { subscriptionUntil: null };
    }
    if (!days) throw Object.assign(new Error("Premium days are required"), { statusCode: 400 });
    return { subscriptionUntil: await grantPremium(id, days, `admin:${request.user.adminId}`) };
  });

  app.post("/admin/broadcasts", { preHandler: adminAuth }, async (request) => {
    requireAdmin(request);
    const input = z
      .object({
        title: z.string().min(1).max(120),
        body: z.string().min(1).max(4000),
        segment: z.union([z.enum(["all", "free", "premium"]), z.record(z.unknown())]).default("all"),
      })
      .parse(request.body);
    const segment =
      typeof input.segment === "string" ? (input.segment === "all" ? {} : { plan: input.segment }) : input.segment;
    return enqueueBroadcast(input.title, input.body, segment, request.user.adminId);
  });

  app.get("/admin/broadcasts", { preHandler: adminAuth }, async () => {
    const campaigns = await prisma.broadcastCampaign.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { _count: { select: { jobs: true } }, jobs: { select: { status: true } } },
    });
    return {
      items: campaigns.map(({ jobs, _count, ...campaign }) => ({
        ...campaign,
        recipients: _count.jobs,
        delivered: jobs.filter((job) => job.status === "delivered").length,
        failed: jobs.filter((job) => job.status === "failed").length,
      })),
    };
  });

  app.get("/admin/horoscopes/coverage", { preHandler: adminAuth }, async () => {
    const texts = await prisma.horoscopeText.groupBy({ by: ["zodiacSign", "category"], _count: { _all: true } });
    const signs = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
    return {
      items: signs.map((zodiacSign) => {
        const count = (category: "general" | "finance" | "love") =>
          texts.find((item) => item.zodiacSign === zodiacSign && item.category === category)?._count._all ?? 0;
        const general = count("general"),
          finance = count("finance"),
          love = count("love");
        return { zodiacSign, general, finance, love, coverage: Math.round(((general + finance + love) / 3) * 100) };
      }),
    };
  });

  app.get("/admin/dreams/symbols", { preHandler: adminAuth }, async () => {
    const symbols = await prisma.dreamSymbol.findMany({ orderBy: { createdAt: "desc" } });
    return {
      items: symbols.map((symbol) => ({
        id: symbol.id,
        name: symbol.label,
        label: symbol.label,
        keywords: [symbol.keyword],
        updatedAt: symbol.createdAt,
      })),
    };
  });

  app.get("/admin/chat/intents", { preHandler: adminAuth }, async () => {
    const intents = await prisma.chatIntent.findMany({ orderBy: { priority: "desc" } });
    return {
      items: intents.map((intent) => ({
        id: intent.id,
        name: intent.key,
        key: intent.key,
        examplesCount: Array.isArray(intent.phrases) ? intent.phrases.length : 0,
        enabled: intent.isActive,
      })),
    };
  });

  app.get("/admin/settings", { preHandler: adminAuth }, async () => {
    const entries = await prisma.appSetting.findMany();
    return { settings: Object.fromEntries(entries.map((setting) => [setting.key, setting.value])) };
  });

  app.put("/admin/settings", { preHandler: adminAuth }, async (request) => {
    requireAdmin(request);
    const { settings } = z.object({ settings: z.record(z.unknown()).optional() }).passthrough().parse(request.body);
    const values = settings ?? (request.body as Record<string, unknown>);
    await prisma.$transaction(
      Object.entries(values).map(([key, value]) =>
        prisma.appSetting.upsert({
          where: { key },
          create: { key, value: value as Prisma.InputJsonValue },
          update: { value: value as Prisma.InputJsonValue },
        })
      )
    );
    return { settings: values };
  });

  app.put("/admin/settings/:key", { preHandler: adminAuth }, async (request) => {
    requireAdmin(request);
    const { key } = z.object({ key: z.string().min(1) }).parse(request.params);
    const { value } = z.object({ value: z.unknown() }).parse(request.body);
    return prisma.appSetting.upsert({
      where: { key },
      create: { key, value: value as Prisma.InputJsonValue },
      update: { value: value as Prisma.InputJsonValue },
    });
  });
}
