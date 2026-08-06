const glyphs: Record<string, string> = {
  aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍",
  libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓",
};

export function ZodiacScene({ sign = "scorpio" }: { sign?: string }) {
  const name = sign.toUpperCase();
  return <div className="zodiac-scene" aria-hidden="true">
    <div className="zodiac-halo halo-one" />
    <div className="zodiac-halo halo-two" />
    <div className="zodiac-stars" />
    <div className="zodiac-glyph">{glyphs[sign] ?? "✦"}</div>
    <span className="scene-caption">{name}</span>
  </div>;
}
