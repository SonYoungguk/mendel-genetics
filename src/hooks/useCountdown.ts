import { useEffect, useRef, useState } from "react";
import { subscribeServerOffset } from "../firebase";

/** endsAt(서버 절대시각, ms)까지 남은 초. serverTimeOffset으로 시계 보정. */
export function useCountdown(endsAt: number | null): number {
  const offsetRef = useRef(0);

  const compute = (): number => {
    if (endsAt === null) return 0;
    const now = Date.now() + offsetRef.current;
    return Math.max(0, Math.ceil((endsAt - now) / 1000));
  };

  const [remaining, setRemaining] = useState<number>(compute);

  // endsAt가 바뀌면(게임 시작 등) 렌더 중 즉시 재계산해 stale 0을 노출하지 않는다.
  const prevEndsAtRef = useRef<number | null>(endsAt);
  if (prevEndsAtRef.current !== endsAt) {
    prevEndsAtRef.current = endsAt;
    setRemaining(compute());
  }

  useEffect(() => subscribeServerOffset((o) => { offsetRef.current = o; }), []);

  useEffect(() => {
    if (endsAt === null) {
      setRemaining(0);
      return;
    }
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
