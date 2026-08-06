export const defaultLimits = {
  chat: { free: 3, premium: 100, period: "day" },
  dreams: { free: 3, premium: 30, period: "month" }
} as const;

export type LimitKey = keyof typeof defaultLimits;
