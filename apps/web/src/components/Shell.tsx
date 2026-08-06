import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { telegram } from "../lib/telegram";
import { DisclaimerModal } from "./DisclaimerModal";
import { TabBar } from "./TabBar";

export function Shell() {
  useEffect(() => telegram.init(), []);
  return <main className="app-shell">
    <div className="page-wrap"><Outlet /></div>
    <TabBar />
    <DisclaimerModal />
  </main>;
}
