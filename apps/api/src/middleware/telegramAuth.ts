import { createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../lib/env";
import { prisma } from "../lib/prisma";

export type TelegramIdentity = { id: string; telegramId: bigint; username?: string; firstName?: string };
declare module "fastify" {
  interface FastifyRequest {
    telegramUser?: TelegramIdentity;
  }
}

const SESSION_COOKIE = "slepaya_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

function sessionSecret() {
  return env.BOT_TOKEN || env.ADMIN_JWT_SECRET;
}

function signTelegramId(telegramId: bigint) {
  const payload = telegramId.toString();
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifySessionCookie(raw?: string): bigint | null {
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !/^\d+$/.test(payload)) return null;
  const expected = createHmac("sha256", sessionSecret()).update(payload).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return BigInt(payload);
}

function readCookie(request: FastifyRequest, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function setSessionCookie(reply: FastifyReply, telegramId: bigint) {
  const value = signTelegramId(telegramId);
  reply.header(
    "Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; Path=/; Max-Age=${SESSION_MAX_AGE}; SameSite=None`
  );
}

function verifyInitData(initData: string): TelegramIdentity {
  if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN is required for Telegram authentication");
  const values = new URLSearchParams(initData);
  const receivedHash = values.get("hash");
  if (!receivedHash) throw new Error("initData hash is missing");
  values.delete("hash");
  const authDate = Number(values.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > env.TELEGRAM_INIT_DATA_MAX_AGE_SECONDS) {
    throw new Error("initData expired");
  }
  const checkString = [...values.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(env.BOT_TOKEN).digest();
  const actual = createHmac("sha256", secret).update(checkString).digest("hex");
  if (actual.length !== receivedHash.length || !timingSafeEqual(Buffer.from(actual), Buffer.from(receivedHash))) {
    throw new Error("initData signature is invalid");
  }
  const userRaw = values.get("user");
  if (!userRaw) throw new Error("initData user is missing");
  const user = JSON.parse(userRaw) as { id: number; username?: string; first_name?: string };
  return { id: "", telegramId: BigInt(user.id), username: user.username, firstName: user.first_name };
}

export async function telegramAuth(request: FastifyRequest, reply: FastifyReply) {
  let identity: TelegramIdentity | null = null;
  const initData = String(request.headers["x-telegram-init-data"] ?? "");
  const mockHeader = request.headers["x-mock-user"];

  try {
    if (env.MOCK_TELEGRAM === "1" && mockHeader) {
      const source = String(mockHeader);
      const parsed = source.startsWith("{") ? JSON.parse(source) : { id: source, first_name: "Preview" };
      identity = { id: "", telegramId: BigInt(parsed.id), username: parsed.username, firstName: parsed.first_name };
    } else if (initData) {
      identity = verifyInitData(initData);
      setSessionCookie(reply, identity.telegramId);
    } else {
      const telegramId = verifySessionCookie(readCookie(request, SESSION_COOKIE));
      if (telegramId != null) identity = { id: "", telegramId };
    }
  } catch (error) {
    throw Object.assign(new Error(error instanceof Error ? error.message : "Unauthorized"), { statusCode: 401 });
  }

  if (!identity) {
    throw Object.assign(new Error("Unauthorized"), { statusCode: 401 });
  }

  const user = await prisma.user.upsert({
    where: { telegramId: identity.telegramId },
    create: {
      telegramId: identity.telegramId,
      username: identity.username,
      tgFirstName: identity.firstName,
    },
    update: {
      ...(identity.username !== undefined ? { username: identity.username } : {}),
      ...(identity.firstName !== undefined ? { tgFirstName: identity.firstName } : {}),
      lastSeenAt: new Date(),
    },
    select: { id: true },
  });
  request.telegramUser = { ...identity, id: user.id };
}
