import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { telegram } from "../lib/telegram";
import { DisclaimerModal } from "./DisclaimerModal";
import { MiniAppNav } from "./MiniAppNav";
import { ScrollAtmosphere } from "./platform/ScrollAtmosphere";

export function Shell() {
  const { pathname } = useLocation();
  const hideNav = pathname.startsWith("/chat");
  useEffect(() => telegram.init(), []);
  return (
    <main className="app-shell card-back-surface">
      <ScrollAtmosphere />
      <div className={`page-wrap ${hideNav ? "page-wrap-no-nav" : ""}`}>
        <Outlet />
      </div>
      {!hideNav && <MiniAppNav />}
      <DisclaimerModal />
    </main>
  );
}
