import { useState } from "react";
import { useRoom } from "./hooks/useRoom";
import CreateRoom from "./teacher/CreateRoom";
import Lobby from "./teacher/Lobby";
import Leaderboard from "./teacher/Leaderboard";
import Podium from "./teacher/Podium";
import ClassStats from "./teacher/ClassStats";
import JoinRoom from "./student/JoinRoom";
import EnterName from "./student/EnterName";
import StudentLobby from "./student/StudentLobby";
import GameLoop from "./student/GameLoop";
import StageResult from "./student/StageResult";
import { joinRoom } from "./firebase";
import { useCountdown } from "./hooks/useCountdown";
import type { RoomMeta } from "./types";

type Role = "teacher" | "student";

const LS_ROLE = "mendel.role";
const LS_CODE = "mendel.code";
const LS_PID = "mendel.playerId";

export default function App() {
  const [role, setRole] = useState<Role | null>(
    () => (localStorage.getItem(LS_ROLE) as Role | null),
  );
  const [code, setCode] = useState<string | null>(
    () => localStorage.getItem(LS_CODE),
  );
  const [playerId, setPlayerId] = useState<string | null>(
    () => localStorage.getItem(LS_PID),
  );
  const [joinMeta, setJoinMeta] = useState<RoomMeta | null>(null);
  const [showStats, setShowStats] = useState(false);

  const room = useRoom(code);
  const remaining = useCountdown(room?.meta.endsAt ?? null);
  const stage = room?.meta.stage ?? "S1";

  function chooseRole(r: Role) {
    localStorage.setItem(LS_ROLE, r);
    setRole(r);
  }
  function reset() {
    localStorage.removeItem(LS_ROLE);
    localStorage.removeItem(LS_CODE);
    localStorage.removeItem(LS_PID);
    setRole(null); setCode(null); setPlayerId(null);
    setShowStats(false); setJoinMeta(null);
  }
  function saveCode(c: string) { localStorage.setItem(LS_CODE, c); setCode(c); }
  function savePlayerId(id: string) { localStorage.setItem(LS_PID, id); setPlayerId(id); }

  // 학생이 코드 확인에 성공하면 code 저장 + meta 기억(이름 모드 알기 위해)
  function onFound(c: string, meta: RoomMeta) { saveCode(c); setJoinMeta(meta); }

  // 이름 제출 → 방 참여 → playerId 저장
  async function submitName(name: string) {
    if (!code) return;
    const id = await joinRoom(code, name);
    savePlayerId(id);
  }

  if (!role) {
    return (
      <div className="screen">
        <h1>🧬 멘델 유전 예측 게임</h1>
        <div className="row" style={{ marginTop: 24 }}>
          <button className="btn btn-primary" onClick={() => chooseRole("teacher")}>
            교사 — 방 열기
          </button>
          <button className="btn btn-primary" onClick={() => chooseRole("student")}>
            학생 — 참여하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{role === "teacher" ? "교사" : "학생"} 모드</strong>
        <button className="btn" onClick={reset}>처음으로</button>
      </div>

      {role === "teacher" && !code && (
        <CreateRoom onCreated={saveCode} />
      )}
      {code && room === undefined && (role === "teacher" || !!playerId) && (
        <div className="card">연결 중…</div>
      )}
      {code && room === null && (role === "teacher" || !!playerId) && (
        <div className="card">
          <p>방을 찾을 수 없어요. 코드를 확인하세요.</p>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={reset}>
            처음으로
          </button>
        </div>
      )}
      {role === "teacher" && code && room?.meta.status === "waiting" && (
        <Lobby
          code={code}
          players={room.players}
          timeLimitSec={room.meta.timeLimitSec}
          stage={stage}
          onStart={() => { /* status 구독으로 자동 전환 */ }}
        />
      )}
      {role === "teacher" && code && room?.meta.status === "playing" && (
        <Leaderboard
          code={code}
          players={room.players}
          endsAt={room.meta.endsAt}
          timeLimitSec={room.meta.timeLimitSec}
          stage={stage}
        />
      )}
      {role === "teacher" && code && room?.meta.status === "ended" && !showStats && (
        <Podium players={room.players} onShowStats={() => setShowStats(true)} stage={stage} />
      )}
      {role === "teacher" && code && room?.meta.status === "ended" && showStats && (
        <ClassStats players={room.players} stage={stage} />
      )}

      {role === "student" && !code && (
        <JoinRoom onFound={onFound} />
      )}
      {role === "student" && code && !playerId && (
        <EnterName
          nameMode={(joinMeta ?? room?.meta)?.nameMode ?? "number"}
          onSubmit={submitName}
        />
      )}
      {role === "student" && code && playerId && room?.meta.status === "waiting" && (
        <StudentLobby name={room.players[playerId]?.name ?? ""} stage={stage} />
      )}
      {role === "student" && code && playerId && room?.meta.status === "playing" &&
        !(room.meta.endsAt !== null && remaining <= 0) && (
        <GameLoop
          code={code}
          playerId={playerId}
          endsAt={room.meta.endsAt}
          me={room.players[playerId]}
          stage={stage}
        />
      )}
      {role === "student" && code && playerId &&
        (room?.meta.status === "ended" ||
         (room?.meta.status === "playing" && room.meta.endsAt !== null && remaining <= 0)) && (
        <StageResult me={room.players[playerId]} stage={stage} />
      )}
    </div>
  );
}
