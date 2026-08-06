import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        deep: "var(--bg-deep)",
        panel: "var(--bg-panel)",
        elevated: "var(--bg-elevated)",
        primary: "var(--text-primary)",
        muted: "var(--text-muted)",
        accent: "var(--accent)",
        candle: "var(--candle)",
        gold: { DEFAULT: "var(--gold)", light: "var(--gold-light)" },
        cream: { DEFAULT: "var(--cream)", muted: "var(--cream-muted)" },
        graphite: "var(--graphite)",
      },
      fontFamily: {
        display: "var(--font-display)",
        body: "var(--font-body)",
        serif: "var(--font-display)",
      },
      borderRadius: { s: "var(--radius-s)", m: "var(--radius-m)" },
    },
  },
  plugins: [],
} satisfies Config;
