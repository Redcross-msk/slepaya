import { prisma } from "../lib/prisma";
import { expirePremiums } from "../services/premium";
import { env } from "../lib/env";

export function startWorker() {
  const tick = async () => {
    await expirePremiums();
    // VPS в РФ часто не достучится до api.telegram.org — доставка через GitHub Actions / relay.
    if (process.env.BROADCAST_RELAY_ONLY === "1") return;
    const jobs = await prisma.broadcastJob.findMany({
      where: { status: "queued" },
      take: 25,
      include: { campaign: true, user: true },
    });
    const apiRoot = (process.env.TELEGRAM_API_ROOT || "https://api.telegram.org").replace(/\/+$/, "");
    for (const job of jobs) {
      try {
        if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN is not configured");
        const text = `${job.campaign.title}\n\n${job.campaign.body}`;
        const response = await fetch(`${apiRoot}/bot${env.BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: job.user.telegramId.toString(),
            text,
            disable_notification: false,
          }),
        });
        if (!response.ok) throw new Error(`Telegram returned ${response.status}`);
        await prisma.broadcastJob.update({
          where: { id: job.id },
          data: { status: "delivered", sentAt: new Date(), attempts: { increment: 1 } },
        });
        await prisma.notificationLog.create({
          data: {
            userId: job.userId,
            type: "broadcast",
            payload: { campaignId: job.campaignId, title: job.campaign.title, body: job.campaign.body },
            deliveredAt: new Date(),
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown delivery error";
        // Не помечаем failed при сетевых таймаутах — оставим queued для внешнего relay
        const soft = /timeout|fetch failed|ECONN|ENETUNREACH|Telegram returned/i.test(message);
        await prisma.broadcastJob.update({
          where: { id: job.id },
          data: soft
            ? { attempts: { increment: 1 }, error: message }
            : { status: "failed", error: message, attempts: { increment: 1 } },
        });
      }
    }
  };
  const timer = setInterval(() => void tick().catch(console.error), 30_000);
  void tick().catch(console.error);
  return () => clearInterval(timer);
}
