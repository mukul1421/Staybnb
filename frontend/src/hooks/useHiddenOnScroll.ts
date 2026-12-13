import { useEffect, useState } from "react";

const MIN_MOVE = 8; // ignores finger jitter

/** True while the visitor scrolls down, false as soon as they scroll back up. */
export function useHiddenOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < MIN_MOVE) return;
      setHidden(y > last && y > 100);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}
