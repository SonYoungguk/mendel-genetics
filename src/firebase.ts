import { initializeApp } from "firebase/app";
import {
  getDatabase, ref, get, set, update, push, onValue, off,
  onDisconnect, increment,
} from "firebase/database";
import type { NameMode, RoomMeta, Player, Room } from "./types";
import type { Genotype, Stage } from "./genetics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingEnvKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);
if (missingEnvKeys.length > 0) {
  throw new Error(".env의 VITE_FIREBASE_* 값이 비어 있습니다: " + missingEnvKeys.join(", "));
}

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function newCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

// `.info/serverTimeOffset`은 일회성 get()으로는 읽을 수 없고(런타임 "Invalid token in path"),
// onValue로만 접근 가능하다. onValue 콜백이 동기적으로 즉시 실행될 수 있으므로
// resolve를 먼저 호출하고 unsub은 마이크로태스크로 미뤄 안전하게 처리한다.
// 어떤 이유로도 게임 시작이 멈추지 않도록, 오프셋 조회 실패/지연 시 로컬 시각으로 폴백한다.
function serverNow(): Promise<number> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (offset: number) => {
      if (settled) return;
      settled = true;
      resolve(Date.now() + offset);
    };
    const offsetRef = ref(db, ".info/serverTimeOffset");
    const unsub = onValue(
      offsetRef,
      (snap) => {
        finish((snap.val() as number) || 0);
        queueMicrotask(() => unsub());
      },
      () => finish(0),
    );
    // 안전장치: 오프셋 조회가 지연돼도 1.5초 뒤 로컬 시각으로 진행.
    setTimeout(() => {
      finish(0);
      try { unsub(); } catch { /* noop */ }
    }, 1500);
  });
}

export async function createRoom(
  nameMode: NameMode,
  timeLimitSec: number,
  stage: Stage,
): Promise<string> {
  let code = newCode();
  let found = false;
  for (let i = 0; i < 10; i++) {
    const snap = await get(ref(db, `rooms/${code}/meta`));
    if (!snap.exists()) { found = true; break; }
    code = newCode();
  }
  if (!found) {
    throw new Error("사용 가능한 방 코드를 찾지 못했습니다. 다시 시도하세요.");
  }
  const meta: RoomMeta = {
    status: "waiting", timeLimitSec, nameMode, stage, startedAt: null, endsAt: null,
  };
  await set(ref(db, `rooms/${code}/meta`), meta);
  return code;
}

export async function roomExists(code: string): Promise<RoomMeta | null> {
  const snap = await get(ref(db, `rooms/${code}/meta`));
  return snap.exists() ? (snap.val() as RoomMeta) : null;
}

export async function joinRoom(code: string, name: string): Promise<string> {
  const playerRef = push(ref(db, `rooms/${code}/players`));
  const player: Player = {
    name, score: 0, connected: true,
    tally: { YY: 0, Yy: 0, yy: 0 },
    predictions: { total: 0, correct: 0 },
  };
  await set(playerRef, player);
  const connRef = ref(db, `rooms/${code}/players/${playerRef.key}/connected`);
  await onDisconnect(connRef).set(false);
  return playerRef.key as string;
}

export async function startGame(code: string, timeLimitSec: number): Promise<void> {
  const now = await serverNow();
  await update(ref(db, `rooms/${code}/meta`), {
    status: "playing",
    startedAt: now,
    endsAt: now + timeLimitSec * 1000,
  });
}

export async function endGame(code: string): Promise<void> {
  await update(ref(db, `rooms/${code}/meta`), { status: "ended" });
}

export function recordDraw(
  code: string, playerId: string, genotype: Genotype,
  correct: boolean, payout: number,
): Promise<void> {
  const updates: Record<string, unknown> = {
    [`tally/${genotype}`]: increment(1),
    "predictions/total": increment(1),
  };
  if (correct) {
    updates["predictions/correct"] = increment(1);
    updates["score"] = increment(payout);
  }
  return update(ref(db, `rooms/${code}/players/${playerId}`), updates);
}

export function subscribeRoom(code: string, cb: (room: Room | null) => void): () => void {
  const roomRef = ref(db, `rooms/${code}`);
  const handler = onValue(roomRef, (snap) => {
    if (!snap.exists()) { cb(null); return; }
    const val = snap.val() as { meta: RoomMeta; players?: Record<string, Player> };
    cb({ meta: val.meta, players: val.players ?? {} });
  });
  return () => off(roomRef, "value", handler);
}

export function subscribeServerOffset(cb: (offsetMs: number) => void): () => void {
  const offsetRef = ref(db, ".info/serverTimeOffset");
  const handler = onValue(offsetRef, (snap) => cb((snap.val() as number) || 0));
  return () => off(offsetRef, "value", handler);
}
