import { useState } from "react";
import { useRoom } from "./hooks/useRoom";
import CreateRoom from "./teacher/CreateRoom";
import Lobby from "./teacher/Lobby";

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

  const room = useRoom(code);

  function chooseRole(r: Role) {
    localStorage.setItem(LS_ROLE, r);
    setRole(r);
  }
  function reset() {
    localStorage.removeItem(LS_ROLE);
    localStorage.removeItem(LS_CODE);
    localStorage.removeItem(LS_PID);
    setRole(null); setCode(null); setPlayerId(null);
  }
  function saveCode(c: string) { localStorage.setItem(LS_CODE, c); setCode(c); }
  function savePlayerId(id: string) { localStorage.setItem(LS_PID, id); setPlayerId(id); }
  // Task 6에서 학생 화면에 props/값으로 전달되면 실제로 쓰인다. 지금은 미사용 경고 방지용.
  void savePlayerId;
  void playerId;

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
      {role === "teacher" && code && room?.meta.status === "waiting" && (
        <Lobby code={code} onStart={() => { /* status 구독으로 자동 전환 */ }} />
      )}
      {role === "teacher" && code && room?.meta.status === "playing" && (
        <p>게임 진행 중… (Task 8에서 리더보드로 교체)</p>
      )}
      {role === "teacher" && code && room?.meta.status === "ended" && (
        <p>게임 종료 (Task 9에서 시상대로 교체)</p>
      )}

      {role === "student" && (
        <p>학생 화면 (Task 6~7에서 채움) code={code ?? "-"}</p>
      )}
    </div>
  );
}
