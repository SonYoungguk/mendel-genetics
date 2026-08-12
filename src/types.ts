import type { Stage } from "./genetics";

export type RoomStatus = "waiting" | "playing" | "ended";
export type NameMode = "number" | "nickname";

export interface RoomMeta {
  status: RoomStatus;
  timeLimitSec: number;
  nameMode: NameMode;
  stage?: Stage; // 없으면 2대(S1)로 처리 (하위호환)
  startedAt: number | null;
  endsAt: number | null;
}

export interface Tally { YY: number; Yy: number; yy: number; }
export interface Predictions { total: number; correct: number; }

export interface Player {
  name: string;
  score: number;
  connected: boolean;
  tally: Tally;
  predictions: Predictions;
}

export interface Room {
  meta: RoomMeta;
  players: Record<string, Player>;
}
