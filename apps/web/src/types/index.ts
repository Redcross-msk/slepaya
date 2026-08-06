export type ZodiacSign =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export interface NatalChart {
  birthDate: string;
  birthTime?: string;
  birthPlace?: string;
}

export interface DreamSymbolReading {
  keyword: string;
  title: string;
  interpretation: string;
}

export interface DreamAnalysis {
  summary: string;
  emotions: string[];
  foundSymbols: string[];
  themes: string[];
  questions: string[];
  symbolReadings: DreamSymbolReading[];
  disclaimer: string;
}

export interface Dream {
  id: string;
  title: string;
  description: string;
  date: string;
  mood: string;
  characters: string[];
  places: string[];
  symbols: string[];
  recurring: boolean;
  personalNote: string;
  analysis: DreamAnalysis;
}

export interface TarotCard {
  slug: string;
  name: string;
  arcana: "major" | "minor";
  shortMeaning: string;
  imageUrl?: string;
}
