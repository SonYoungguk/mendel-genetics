import { useEffect, useState } from "react";
import { subscribeRoom } from "../firebase";
import type { Room } from "../types";

export function useRoom(code: string | null): Room | null {
  const [room, setRoom] = useState<Room | null>(null);
  useEffect(() => {
    if (!code) { setRoom(null); return; }
    const unsub = subscribeRoom(code, setRoom);
    return unsub;
  }, [code]);
  return room;
}
