import type { Dream } from "@/types";

export interface DreamAnalytics {
  total: number;
  recurringRate: number;
  tone: { positive: number; negative: number; neutral: number };
  atmosphere: { vivid: number; mysterious: number; heavy: number };
  moodBreakdown: { pct: number; color: string; label: string; emoji: string }[];
  sleepProfile: {
    score: number;
    title: string;
    description: string;
    traits: string[];
  };
  topSymbols: { symbol: string; count: number }[];
  topThemes: { theme: string; count: number }[];
  topEmotions: { emotion: string }[];
  monthlyActivity: { label: string; count: number }[];
}

const moodMeta: Record<string, { label: string; color: string; emoji: string; tone: "positive" | "negative" | "neutral"; atmosphere: "vivid" | "mysterious" | "heavy" }> = {
  peaceful: { label: "Спокойный", color: "#d8bc78", emoji: "🌙", tone: "positive", atmosphere: "vivid" },
  anxious: { label: "Тревожный", color: "#5a8ab0", emoji: "🌊", tone: "negative", atmosphere: "heavy" },
  mysterious: { label: "Загадочный", color: "#9a7ab8", emoji: "✨", tone: "neutral", atmosphere: "mysterious" },
  joyful: { label: "Радостный", color: "#d8bc78", emoji: "☀️", tone: "positive", atmosphere: "vivid" },
  sad: { label: "Грустный", color: "#955868", emoji: "🌧️", tone: "negative", atmosphere: "heavy" },
  neutral: { label: "Нейтральный", color: "#9a7ab8", emoji: "🍃", tone: "neutral", atmosphere: "mysterious" },
};

export function computeDreamAnalytics(dreams: Dream[]): DreamAnalytics | null {
  if (!dreams.length) return null;

  const tone = { positive: 0, negative: 0, neutral: 0 };
  const atmosphere = { vivid: 0, mysterious: 0, heavy: 0 };
  const moodCounts = new Map<string, number>();
  const symbolCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();

  for (const dream of dreams) {
    const meta = moodMeta[dream.mood] ?? moodMeta.neutral;
    tone[meta.tone] += 1;
    atmosphere[meta.atmosphere] += 1;
    moodCounts.set(dream.mood, (moodCounts.get(dream.mood) ?? 0) + 1);
    for (const s of dream.symbols) {
      symbolCounts.set(s, (symbolCounts.get(s) ?? 0) + 1);
    }
    const month = dream.date.slice(0, 7);
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }

  const total = dreams.length;
  const recurring = dreams.filter((d) => d.recurring).length;
  const moodBreakdown = [...moodCounts.entries()].map(([mood, count]) => {
    const meta = moodMeta[mood] ?? moodMeta.neutral;
    return {
      pct: Math.round((count / total) * 100),
      color: meta.color,
      label: meta.label,
      emoji: meta.emoji,
    };
  });

  const score = Math.round(
    40 +
      (tone.positive / total) * 35 +
      (atmosphere.vivid / total) * 15 +
      ((total - recurring) / total) * 10
  );

  return {
    total,
    recurringRate: Math.round((recurring / total) * 100),
    tone,
    atmosphere,
    moodBreakdown,
    sleepProfile: {
      score: Math.max(1, Math.min(99, score)),
      title: score >= 70 ? "Ясный сонник" : score >= 50 ? "Мягкий наблюдатель" : "Глубинный искатель",
      description:
        "Профиль собран по настроениям, атмосфере и повторяемости ваших записей.",
      traits: ["интуиция", "образы", "ритм"],
    },
    topSymbols: [...symbolCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([symbol, count]) => ({ symbol, count })),
    topThemes: (() => {
      const counts = new Map<string, number>();
      for (const d of dreams) {
        for (const theme of d.analysis?.themes ?? []) {
          counts.set(theme, (counts.get(theme) ?? 0) + 1);
        }
      }
      return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([theme, count]) => ({ theme, count }));
    })(),
    topEmotions: (() => {
      const seen = new Set<string>();
      for (const d of dreams) {
        for (const emotion of d.analysis?.emotions ?? []) seen.add(emotion);
      }
      return [...seen].slice(0, 8).map((emotion) => ({ emotion }));
    })(),
    monthlyActivity: [...monthCounts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, count]) => ({ label, count })),
  };
}
