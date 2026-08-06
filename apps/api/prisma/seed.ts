import { createHash, randomBytes, scryptSync } from "node:crypto";
import { PrismaClient, type HoroscopeCategory, type ZodiacSign } from "@prisma/client";

const prisma = new PrismaClient();
const signs: ZodiacSign[] = ["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];
const categories: HoroscopeCategory[] = ["general","finance","love"];
const labels: Record<string,string> = { aries:"Овен",taurus:"Телец",gemini:"Близнецы",cancer:"Рак",leo:"Лев",virgo:"Дева",libra:"Весы",scorpio:"Скорпион",sagittarius:"Стрелец",capricorn:"Козерог",aquarius:"Водолей",pisces:"Рыбы" };
const symbolWords = ["вода","дом","дорога","лес","море","кошка","собака","птица","рыба","лошадь","змея","паук","цветы","дерево","огонь","свеча","дождь","снег","ветер","солнце","луна","звезда","небо","гора","мост","лестница","дверь","окно","ключ","книга","зеркало","часы","кольцо","письмо","деньги","поезд","самолёт","машина","лодка","ребёнок","мать","бабушка","друг","незнакомец","свадьба","праздник","школа","работа","город","деревня","сад","яблоко","хлеб","молоко","чай","платье","обувь","волосы","руки","глаза","голос","смех","слёзы","танец","песня","фото","телефон","мостовая","река","остров","замок","корона","карта","подарок","сумка","фонарь","тень","ангел","бабочка","пчела","волк"];
function passwordHash(password: string) { const salt = randomBytes(16).toString("hex"); return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`; }
async function main() {
  const password = process.env.ADMIN_PASSWORD ?? "change-me-before-seeding";
  await prisma.adminUser.upsert({ where: { username: "admin" }, create: { username: "admin", passwordHash: passwordHash(password), role: "admin" }, update: {} });
  for (const [key, value] of Object.entries({ limits: { chat: { free: 3, premium: 100 }, dreams: { free: 3, premium: 30 } }, premium_expiry_days_notice: 2 })) {
    await prisma.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }
  for (const sign of signs) for (const category of categories) for (let slot = 0; slot < 7; slot++) {
    const topic = category === "general" ? "В общем ритме дня" : category === "finance" ? "В денежных вопросах" : "В любви";
    await prisma.horoscopeText.upsert({ where: { zodiacSign_category_slot: { zodiacSign: sign, category, slot } }, create: { zodiacSign: sign, category, slot, body: `${labels[sign]}, ${topic.toLocaleLowerCase()} для вас откроется спокойная подсказка. Не торопите события: внимательность приведёт к верному решению.`, ritualLine: "Зажгите свечу или просто уделите себе минуту тишины.", status: "published" }, update: {} });
  }
  for (const [index, keyword] of symbolWords.entries()) await prisma.dreamSymbol.upsert({ where: { keyword }, create: { keyword, label: keyword[0].toUpperCase() + keyword.slice(1), interpretation: `Образ «${keyword}» напоминает о внутреннем движении и о том, что стоит заметить в ближайшие дни.`, category: index % 2 ? "nature" : "life" }, update: {} });
  for (const [key, body] of Object.entries({ intro:"Ваш сон собрал тонкие знаки дня.", advice:"Запишите первую эмоцию после пробуждения: она часто важнее сюжета.", monthly:"Месяц снов складывается в личную историю." })) await prisma.dreamTemplate.upsert({ where: { key }, create: { key, body }, update: { body } });
  const intents = Array.from({ length: 40 }, (_, i) => ({ key: `intent_${i + 1}`, phrase: ["привет","любовь","деньги","работа","сон","страх","семья","выбор","будущее","совет"][i % 10], reply: ["Я слышу вас, {{name}}. Дайте этому вопросу немного тишины — ответ уже рядом.","Для {{sign}} сейчас важнее бережность к себе, чем поспешный вывод.","Посмотрите на ситуацию с другой стороны: маленький шаг сегодня меняет настроение завтра."][i % 3] }));
  for (const intent of intents) {
    const row = await prisma.chatIntent.upsert({ where: { key: intent.key }, create: { key: intent.key, phrases: [intent.phrase], priority: 40 - Number(intent.key.split("_")[1]) }, update: { phrases: [intent.phrase] } });
    await prisma.chatTemplate.upsert({ where: { id: createHash("sha256").update(intent.key).digest("hex").slice(0, 25) }, create: { id: createHash("sha256").update(intent.key).digest("hex").slice(0, 25), intentId: row.id, body: intent.reply }, update: { body: intent.reply } });
  }
}
main().finally(() => prisma.$disconnect());
