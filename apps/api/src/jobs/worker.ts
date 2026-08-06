import { prisma } from "../lib/prisma";
import { expirePremiums } from "../services/premium";
import { env } from "../lib/env";

export function startWorker() {
  const tick = async () => {
    await expirePremiums();
    const jobs = await prisma.broadcastJob.findMany({ where: { status: "queued" }, take: 25, include: { campaign: true, user: true } });
    for (const job of jobs) {
      try {
        if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN is not configured");
        const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: job.user.telegramId.toString(), text: job.campaign.body })
        });
        if (!response.ok) throw new Error(`Telegram returned ${response.status}`);
        await prisma.broadcastJob.update({ where: { id: job.id }, data: { status: "delivered", sentAt: new Date(), attempts: { increment: 1 } } });
        await prisma.notificationLog.create({ data: { userId: job.userId, type: "broadcast", payload: { campaignId: job.campaignId, body: job.campaign.body }, deliveredAt: new Date() } });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown delivery error";
        await prisma.broadcastJob.update({ where: { id: job.id }, data: { status: "failed", error: message, attempts: { increment: 1 } } });
        await prisma.notificationLog.create({ data: { userId: job.userId, type: "broadcast", payload: { campaignId: job.campaignId }, error: message } });
      }
    }
  };
  const timer = setInterval(() => void tick().catch(console.error), 60_000);
  void tick().catch(console.error);
  return () => clearInterval(timer);
}
