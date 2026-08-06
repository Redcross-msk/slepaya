import type { ReactNode, SVGProps } from "react";

export type IconName = "home" | "star" | "moon" | "chat" | "game" | "arrow" | "plus" | "settings" | "lock" | "book" | "spark";

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<IconName, ReactNode> = {
    home: <><path {...common} d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path {...common} d="M9 21v-7h6v7"/></>,
    star: <path {...common} d="m12 3 2.2 5.7L20 9l-4.4 4 1.2 5.8-4.8-3-4.8 3 1.2-5.8L4 9l5.8-.3Z"/>,
    moon: <path {...common} d="M20.5 15.2A8.6 8.6 0 0 1 8.8 3.5 8.7 8.7 0 1 0 20.5 15.2Z"/>,
    chat: <><path {...common} d="M20 11.5a7.5 7.5 0 0 1-8 7.5 9 9 0 0 1-3.4-.7L4 20l1.1-3.4A7.1 7.1 0 0 1 4 13c0-4.1 3.6-7.5 8-7.5s8 2.8 8 6Z"/></>,
    game: <><path {...common} d="M5 8h14v12H5z"/><path {...common} d="M8 5h8M9 12h2m-1-1v2m5-1h.01m2 0h.01"/></>,
    arrow: <path {...common} d="M5 12h14m-6-6 6 6-6 6"/>,
    plus: <path {...common} d="M12 5v14M5 12h14"/>,
    settings: <><circle {...common} cx="12" cy="12" r="3"/><path {...common} d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-5l-.4 3.1a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 3.1h5l.4-3.1a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z"/></>,
    lock: <><rect {...common} x="5" y="10" width="14" height="11" rx="2"/><path {...common} d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    book: <><path {...common} d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22Z"/><path {...common} d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22Z"/></>,
    spark: <path {...common} d="m12 2 1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-2.8Z"/>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
