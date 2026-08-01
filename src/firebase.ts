import { initializeApp } from "firebase/app";
import {
  getDatabase, ref, get, set, update, push, onValue, off,
  onDisconnect, increment,
} from "firebase/database";
import type { NameMode, RoomMeta, Player, Room } from "./types";
import type { Genotype } from "./genetics";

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

async function serverNow(): Promise<number> {
  const snap = await get(ref(db, ".info/serverTimeOffset"));
  const offset = (snap.val() as number) || 0;
  return Date.now() + offset;
}

export async function createRoom(nameMode: NameMode, timeLimitSec: number): Promise<string> {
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
    status: "waiting", timeLimitSec, nameMode, startedAt: null, endsAt: null,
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
