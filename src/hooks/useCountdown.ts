import { useEffect, useRef, useState } from "react";
import { subscribeServerOffset } from "../firebase";

/** endsAt(서버 절대시각, ms)까지 남은 초. serverTimeOffset으로 시계 보정. */
export function useCountdown(endsAt: number | null): number {
  const [remaining, setRemaining] = useState(0);
  const offsetRef = useRef(0);

  useEffect(() => subscribeServerOffset((o) => { offsetRef.current = o; }), []);

  useEffect(() => {
    if (!endsAt) { setRemaining(0); return; }
    const tick = () => {
      const now = Date.now() + offsetRef.current;
      setRemaining(Math.max(0, Math.ceil((endsAt - now) / 1000)));
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return remaining;
}
