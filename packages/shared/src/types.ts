export const ZodiacSign = {
  ARIES: "aries", TAURUS: "taurus", GEMINI: "gemini", CANCER: "cancer",
  LEO: "leo", VIRGO: "virgo", LIBRA: "libra", SCORPIO: "scorpio",
  SAGITTARIUS: "sagittarius", CAPRICORN: "capricorn", AQUARIUS: "aquarius", PISCES: "pisces"
} as const;
export type ZodiacSign = (typeof ZodiacSign)[keyof typeof ZodiacSign];

export const HoroscopeCategory = {
  GENERAL: "general", FINANCE: "finance", LOVE: "love"
} as const;
export type HoroscopeCategory = (typeof HoroscopeCategory)[keyof typeof HoroscopeCategory];
