import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";

const items = [
  { to: "/horoscope", label: "Гороскоп" },
  { to: "/dreams", label: "Сны" },
  { to: "/chat", label: "Чат" },
  { to: "/game", label: "Игра" },
  { to: "/", label: "Стол" },
];

export function MiniAppNav() {
  return (
    <nav className="mini-app-nav" aria-label="Разделы">
      <div className="mini-app-nav-inner">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) => cn("nav-link", isActive && "is-active")}
          >
            <span className="nav-link-text">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
