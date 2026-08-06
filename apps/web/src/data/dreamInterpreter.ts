export interface InterpretedDreamSymbol {
  keyword: string;
  title: string;
  interpretation: string;
}

export function interpretDream(text: string): {
  summary: string;
  symbols: InterpretedDreamSymbol[];
  disclaimer: string;
} {
  const lower = text.toLowerCase();
  const catalog: InterpretedDreamSymbol[] = [
    { keyword: "дверь", title: "Возможность", interpretation: "Переход к новому." },
    { keyword: "зеркало", title: "Самопознание", interpretation: "Взгляд на себя." },
    { keyword: "вода", title: "Чувства", interpretation: "Эмоциональная сфера." },
    { keyword: "птица", title: "Весть", interpretation: "Новые идеи или известия." },
    { keyword: "окно", title: "Новый взгляд", interpretation: "Изменение перспективы." },
  ];

  const symbols = catalog.filter((s) => lower.includes(s.keyword));
  return {
    summary:
      symbols.length > 0
        ? `Сон затрагивает темы: ${symbols.map((s) => s.title.toLowerCase()).join(", ")}.`
        : "Сон отражает внутренний поиск и мягкие перемены.",
    symbols: symbols.length > 0 ? symbols : [catalog[0]],
    disclaimer: "Толкование носит исключительно развлекательный и символический характер.",
  };
}
