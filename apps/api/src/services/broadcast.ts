import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export async function enqueueBroadcast(title: string, body: string, segment: Record<string, unknown>, createdBy?: string) {
  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (segment.plan === "premium") where.subscriptionUntil = { gt: new Date() };
  if (segment.plan === "free") where.OR = [{ subscriptionUntil: null }, { subscriptionUntil: { lte: new Date() } }];
  if (typeof segment.zodiacSign === "string") where.zodiacSign = segment.zodiacSign as never;
  const users = await prisma.user.findMany({ where, select: { id: true } });
  return prisma.$transaction(async (tx) => {
    const campaign = await tx.broadcastCampaign.create({ data: { title, body, segment: segment as Prisma.InputJsonValue, status: "queued", createdBy } });
    await tx.broadcastJob.createMany({ data: users.map((user) => ({ campaignId: campaign.id, userId: user.id })) });
    return { campaign, recipients: users.length };
  });
}
