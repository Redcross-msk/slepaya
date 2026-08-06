import type { ZodiacSign } from "@/types";

export const zodiacSigns: { id: ZodiacSign; name: string }[] = [
  { id: "aries", name: "Овен" },
  { id: "taurus", name: "Телец" },
  { id: "gemini", name: "Близнецы" },
  { id: "cancer", name: "Рак" },
  { id: "leo", name: "Лев" },
  { id: "virgo", name: "Дева" },
  { id: "libra", name: "Весы" },
  { id: "scorpio", name: "Скорпион" },
  { id: "sagittarius", name: "Стрелец" },
  { id: "capricorn", name: "Козерог" },
  { id: "aquarius", name: "Водолей" },
  { id: "pisces", name: "Рыбы" },
];

const texts: Record<ZodiacSign, string> = {
  aries: "Сегодня ваша энергия просит короткого смелого шага.",
  taurus: "Опирайтесь на то, что уже работает и даёт устойчивость.",
  gemini: "Один честный разговор может прояснить приоритет.",
  cancer: "Бережность к себе важнее внешних ожиданий.",
  leo: "Покажите свет там, где вы обычно молчите.",
  virgo: "Сделайте хорошо одно дело, не идеально всё.",
  libra: "Честность сегодня сильнее компромисса ради формы.",
  scorpio: "Что готово измениться — не держите силой.",
  sagittarius: "Короткий шаг обновит взгляд на горизонт.",
  capricorn: "Закрепите один результат — этого достаточно.",
  aquarius: "Необычная идея может оказаться самой практичной.",
  pisces: "Обратите внимание на знак или повторяющийся образ.",
};

export function getZodiacName(sign: ZodiacSign): string {
  return zodiacSigns.find((z) => z.id === sign)?.name ?? sign;
}

export function getTodayHoroscope(sign: ZodiacSign) {
  const today = new Date().toISOString().split("T")[0];
  return {
    sign,
    date: today,
    text: texts[sign],
  };
}
