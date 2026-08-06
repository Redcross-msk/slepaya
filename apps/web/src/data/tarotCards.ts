import type { TarotCard } from "@/types";

/** Minimal deck stub so daily/card widgets compile without the full Platform dataset. */
export const tarotCards: TarotCard[] = [
  {
    slug: "mag",
    name: "Маг",
    arcana: "major",
    shortMeaning: "Воля и намерение открывают путь.",
  },
  {
    slug: "imperatritsa",
    name: "Императрица",
    arcana: "major",
    shortMeaning: "Забота и рост в спокойном ритме.",
  },
  {
    slug: "vlyublyonnye",
    name: "Влюблённые",
    arcana: "major",
    shortMeaning: "Выбор, где важны сердце и ясность.",
  },
  {
    slug: "luna",
    name: "Луна",
    arcana: "major",
    shortMeaning: "Интуиция и мягкие границы.",
  },
  {
    slug: "solntse",
    name: "Солнце",
    arcana: "major",
    shortMeaning: "Ясность и тёплое самовыражение.",
  },
  {
    slug: "otshchelnik",
    name: "Отшельник",
    arcana: "major",
    shortMeaning: "Тишина помогает увидеть главное.",
  },
  {
    slug: "spravedlivost",
    name: "Справедливость",
    arcana: "major",
    shortMeaning: "Честный баланс важнее видимого мира.",
  },
  {
    slug: "smert",
    name: "Смерть",
    arcana: "major",
    shortMeaning: "Завершение цикла и обновление.",
  },
  {
    slug: "kolesnitsa",
    name: "Колесница",
    arcana: "major",
    shortMeaning: "Движение к горизонту короткими шагами.",
  },
  {
    slug: "imperator",
    name: "Император",
    arcana: "major",
    shortMeaning: "Структура закрепляет результат.",
  },
  {
    slug: "zvezda",
    name: "Звезда",
    arcana: "major",
    shortMeaning: "Надежда и новый практичный взгляд.",
  },
  {
    slug: "verkhovnaya-zhestitsa",
    name: "Верховная Жрица",
    arcana: "major",
    shortMeaning: "Образы и тихая интуиция.",
  },
];

export function getTarotCardBySlug(slug: string): TarotCard | undefined {
  return tarotCards.find((c) => c.slug === slug);
}
