import { DateTime } from "luxon";
import { prisma } from "../lib/prisma";
import { isPremium } from "./premium";

const REGEN_MS = 60_000;
export async function tapGame(userId: string, taps: number) {
  if (!Number.isInteger(taps) || taps < 1 || taps > 50) throw new Error("taps must be an integer from 1 to 50");
  const premium = await isPremium(userId);
  return prisma.$transaction(async (tx) => {
    const current = await tx.gameProfile.upsert({ where: { userId }, create: { userId, energy: premium ? 150 : 100, maxEnergy: premium ? 150 : 100 }, update: {} });
    const maxEnergy = premium ? 150 : 100;
    const regenerated = Math.min(maxEnergy, current.energy + Math.floor((Date.now() - current.lastEnergyAt.getTime()) / REGEN_MS));
    const applied = Math.min(taps, regenerated);
    const today = DateTime.now().toISODate()!;
    const lastDate = current.lastTapDate ? DateTime.fromJSDate(current.lastTapDate).toISODate() : null;
    const streak = lastDate === today ? current.streak : lastDate === DateTime.now().minus({ days: 1 }).toISODate() ? current.streak + 1 : 1;
    const xp = current.xp + applied;
    const level = Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
    return tx.gameProfile.update({ where: { id: current.id }, data: { energy: regenerated - applied, maxEnergy, xp, level, streak, lastTapDate: new Date(`${today}T00:00:00.000Z`), lastEnergyAt: new Date() } });
  });
}
