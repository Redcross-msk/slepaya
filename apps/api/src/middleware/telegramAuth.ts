import { createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";
import { env } from "../lib/env";
import { prisma } from "../lib/prisma";

export type TelegramIdentity = { id: string; telegramId: bigint; username?: string; firstName?: string };
declare module "fastify" { interface FastifyRequest { telegramUser?: TelegramIdentity } }

function verifyInitData(initData: string): TelegramIdentity {
  if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN is required for Telegram authentication");
  const values = new URLSearchParams(initData);
  const receivedHash = values.get("hash");
  if (!receivedHash) throw new Error("initData hash is missing");
  values.delete("hash");
  const authDate = Number(values.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > env.TELEGRAM_INIT_DATA_MAX_AGE_SECONDS) throw new Error("initData expired");
  const checkString = [...values.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(env.BOT_TOKEN).digest();
  const actual = createHmac("sha256", secret).update(checkString).digest("hex");
  if (actual.length !== receivedHash.length || !timingSafeEqual(Buffer.from(actual), Buffer.from(receivedHash))) throw new Error("initData signature is invalid");
  const userRaw = values.get("user");
  if (!userRaw) throw new Error("initData user is missing");
  const user = JSON.parse(userRaw) as { id: number; username?: string; first_name?: string };
  return { id: "", telegramId: BigInt(user.id), username: user.username, firstName: user.first_name };
}

export async function telegramAuth(request: FastifyRequest) {
  let identity: TelegramIdentity;
  try {
    if (env.MOCK_TELEGRAM === "1" && request.headers["x-mock-user"]) {
      const source = String(request.headers["x-mock-user"]);
      const parsed = source.startsWith("{") ? JSON.parse(source) : { id: source, first_name: "Preview" };
      identity = { id: "", telegramId: BigInt(parsed.id), username: parsed.username, firstName: parsed.first_name };
    } else identity = verifyInitData(String(request.headers["x-telegram-init-data"] ?? ""));
  } catch (error) {
    throw Object.assign(new Error(error instanceof Error ? error.message : "Unauthorized"), { statusCode: 401 });
  }
  const user = await prisma.user.upsert({
    where: { telegramId: identity.telegramId },
    create: { telegramId: identity.telegramId, username: identity.username, tgFirstName: identity.firstName },
    update: { username: identity.username, tgFirstName: identity.firstName, lastSeenAt: new Date() },
    select: { id: true }
  });
  request.telegramUser = { ...identity, id: user.id };
}
