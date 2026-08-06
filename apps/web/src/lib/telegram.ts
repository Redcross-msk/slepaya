type TelegramWebApp = {
  initData?: string;
  viewportStableHeight?: number;
  ready?: () => void;
  expand?: () => void;
  HapticFeedback?: { impactOccurred: (style: "light" | "medium" | "heavy") => void };
};

declare global {
  interface Window { Telegram?: { WebApp: TelegramWebApp } }
}

export const telegram = {
  get app() { return window.Telegram?.WebApp; },
  init() {
    const app = this.app;
    app?.ready?.();
    app?.expand?.();
    const height = app?.viewportStableHeight;
    if (height) document.documentElement.style.setProperty("--tg-viewport-height", `${height}px`);
    document.documentElement.style.setProperty("--safe-top", "env(safe-area-inset-top, 0px)");
    document.documentElement.style.setProperty("--safe-bottom", "env(safe-area-inset-bottom, 0px)");
  },
  haptic(style: "light" | "medium" | "heavy" = "light") {
    this.app?.HapticFeedback?.impactOccurred(style);
  },
};
