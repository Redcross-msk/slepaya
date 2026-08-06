import { NavLink } from "react-router-dom";
import { Icon, type IconName } from "./Icons";

const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Стол", icon: "home" },
  { to: "/horoscope", label: "Звёзды", icon: "star" },
  { to: "/dreams", label: "Сны", icon: "moon" },
  { to: "/chat", label: "Беседа", icon: "chat" },
  { to: "/game", label: "Игра", icon: "game" },
];

export function TabBar() {
  return <nav className="tabbar" aria-label="Основная навигация">
    {tabs.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.to === "/"} className={({ isActive }) => `tab ${isActive ? "active" : ""}`}>
      <Icon name={tab.icon} /><span>{tab.label}</span>
    </NavLink>)}
  </nav>;
}
