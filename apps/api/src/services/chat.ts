import { prisma } from "../lib/prisma";

const fallback = "Я рядом. Прислушайтесь к тому, что сейчас тревожит сильнее всего, и сделайте один спокойный шаг.";

export async function replyToChat(userId: string, threadId: string | undefined, body: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { displayName: true, zodiacSign: true } });
  const thread = threadId
    ? await prisma.chatThread.findFirstOrThrow({ where: { id: threadId, userId } })
    : await prisma.chatThread.create({ data: { userId, title: body.slice(0, 60) } });
  const intents = await prisma.chatIntent.findMany({ where: { isActive: true }, include: { templates: { where: { isActive: true } } }, orderBy: { priority: "desc" } });
  const query = body.toLocaleLowerCase("ru-RU");
  const intent = intents.find((candidate) => (candidate.phrases as string[]).some((phrase) => query.includes(phrase.toLocaleLowerCase("ru-RU"))));
  const template = intent?.templates[Math.floor(Math.random() * (intent.templates.length || 1))];
  const answer = (template?.body ?? fallback)
    .replaceAll("{{name}}", user.displayName ?? "дорогая")
    .replaceAll("{{sign}}", user.zodiacSign ?? "ваш знак");
  await prisma.$transaction([
    prisma.chatMessage.create({ data: { threadId: thread.id, role: "user", body } }),
    prisma.chatMessage.create({ data: { threadId: thread.id, role: "assistant", body: answer, intentKey: intent?.key } })
  ]);
  return { threadId: thread.id, answer, intent: intent?.key ?? null };
}
