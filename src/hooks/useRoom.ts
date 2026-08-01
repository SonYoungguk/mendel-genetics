import { useEffect, useState } from "react";
import { subscribeRoom } from "../firebase";
import type { Room } from "../types";

// undefined = 아직 로딩 중, null = 방 없음(확정), Room = 존재
export function useRoom(code: string | null): Room | null | undefined {
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  useEffect(() => {
    if (!code) { setRoom(undefined); return; }
    setRoom(undefined); // code가 바뀌면 로딩 상태로 리셋
    const unsub = subscribeRoom(code, setRoom);
    return unsub;
  }, [code]);
  return room;
}
