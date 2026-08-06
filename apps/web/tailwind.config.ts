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
      },
      fontFamily: { display: "var(--font-display)", body: "var(--font-body)" },
      borderRadius: { s: "var(--radius-s)", m: "var(--radius-m)" },
    },
  },
  plugins: [],
} satisfies Config;
