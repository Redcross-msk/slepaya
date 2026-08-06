import { useEffect } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Shell } from "./components/Shell";
import { ChatPage, DreamsPage, GamePage, HomePage, HoroscopePage, NotFoundPage, ProfilePage } from "./pages";

function DeepLink() {
  const navigate = useNavigate();
  useEffect(() => {
    const screen = new URLSearchParams(window.location.search).get("screen");
    const available = ["horoscope", "dreams", "chat", "game", "profile"];
    if (screen && available.includes(screen)) navigate(`/${screen}`, { replace: true });
  }, [navigate]);
  return null;
}

export default function App() {
  return <><DeepLink /><Routes>
    <Route element={<Shell />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/horoscope" element={<HoroscopePage />} />
      <Route path="/dreams" element={<DreamsPage />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/game" element={<GamePage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Route>
  </Routes></>;
}
