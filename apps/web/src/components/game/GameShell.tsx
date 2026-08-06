import { GamePremiumSync } from "@/components/game/GamePremiumSync";

/** Обёртка layout игры: синхронизация премиума на всех страницах /game/* */
export function GameShell({
  children,
  isPremium = false,
}: {
  children: React.ReactNode;
  isPremium?: boolean;
}) {
  return (
    <>
      <GamePremiumSync isPremium={isPremium} />
      {children}
    </>
  );
}
