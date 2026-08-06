import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { env } from "./lib/env";
import { appRoutes } from "./routes/app";
import { dreamRoutes } from "./routes/dreams";
import { chatRoutes } from "./routes/chat";
import { gameRoutes } from "./routes/game";
import { adminRoutes } from "./routes/admin";
import { internalBotRoutes } from "./routes/internalBot";
import { startWorker } from "./jobs/worker";

(BigInt.prototype as any).toJSON = function () { return this.toString(); };

async function main() {
  const app = Fastify({ logger: true });
  const allowedOrigins = new Set(
    [env.WEBAPP_URL, env.ADMIN_URL, "https://загадал.рф", "https://www.загадал.рф", "https://xn--80aaakgo7a.xn--p1ai", "https://www.xn--80aaakgo7a.xn--p1ai"]
      .filter(Boolean)
      .flatMap((value) => {
        try {
          const url = new URL(value);
          return [url.origin, `https://${url.hostname}`, `http://${url.hostname}`];
        } catch {
          return [value];
        }
      })
  );
  await app.register(cors, {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin)) return callback(null, true);
      if (env.MOCK_TELEGRAM === "1" && /^http:\/\/localhost(?::\d+)?$/.test(origin)) return callback(null, true);
      // Telegram WebView иногда шлёт Origin пустым или как IDN — не блокируем same-host запросы без Origin
      return callback(null, false);
    },
    credentials: true
  });
  await app.register(jwt, { secret: env.ADMIN_JWT_SECRET });
  app.get("/health", async () => ({ ok: true, now: new Date().toISOString() }));
  await app.register(appRoutes, { prefix: "/v1" });
  await app.register(dreamRoutes, { prefix: "/v1" });
  await app.register(chatRoutes, { prefix: "/v1" });
  await app.register(gameRoutes, { prefix: "/v1" });
  await app.register(adminRoutes, { prefix: "/v1" });
  await app.register(internalBotRoutes, { prefix: "/internal/bot" });
  app.setErrorHandler((error, _request, reply) => {
    const message = error instanceof Error ? error.message : "Internal server error";
    return reply.code((error as { statusCode?: number }).statusCode ?? 500).send({ error: message });
  });
  const stopWorker = startWorker();
  app.addHook("onClose", async () => stopWorker());
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
}
void main();
