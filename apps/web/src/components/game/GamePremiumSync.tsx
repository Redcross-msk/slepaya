import { useEffect } from "react";
import { useIdleGameStore } from "@/store/gameStore";

/**
 * Syncs Mini App premium status into idle-game store.
 * Pass `isPremium` from parent (e.g. /me) or leave false.
 */
export function GamePremiumSync({ isPremium }: { isPremium: boolean }) {
  useEffect(() => {
    useIdleGameStore.setState({ isPremiumDemo: isPremium });
  }, [isPremium]);

  return null;
}
