import { prisma } from "../lib/prisma";

export async function isPremium(userId: string): Promise<boolean> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { subscriptionUntil: true } });
  return Boolean(user.subscriptionUntil && user.subscriptionUntil > new Date());
}

export async function grantPremium(userId: string, days: number, actor = "admin") {
  if (!Number.isInteger(days) || days <= 0) throw new Error("days must be a positive integer");
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const base = user.subscriptionUntil && user.subscriptionUntil > new Date() ? user.subscriptionUntil : new Date();
    const until = new Date(base.getTime() + days * 86_400_000);
    await tx.user.update({ where: { id: userId }, data: { subscriptionUntil: until } });
    await tx.subscriptionEvent.create({ data: { userId, type: user.subscriptionUntil ? "extended" : "granted", actor, previousUntil: user.subscriptionUntil, subscriptionUntil: until } });
    return until;
  });
}

export async function revokePremium(userId: string, actor = "admin") {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    await tx.user.update({ where: { id: userId }, data: { subscriptionUntil: null } });
    await tx.subscriptionEvent.create({ data: { userId, type: "revoked", actor, previousUntil: user.subscriptionUntil } });
  });
}

export async function expirePremiums() {
  const expired = await prisma.user.findMany({ where: { subscriptionUntil: { lte: new Date() } }, select: { id: true, subscriptionUntil: true } });
  for (const user of expired) {
    await prisma.$transaction([
      prisma.subscriptionEvent.create({ data: { userId: user.id, type: "expired", actor: "system", previousUntil: user.subscriptionUntil } }),
      prisma.user.update({ where: { id: user.id }, data: { subscriptionUntil: null } })
    ]);
  }
  return expired.length;
}
