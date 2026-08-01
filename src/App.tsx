import { useState } from "react";
import { useRoom } from "./hooks/useRoom";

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
  // 다음 태스크에서 실제 화면이 이 setter들을 호출한다.
  function saveCode(c: string) { localStorage.setItem(LS_CODE, c); setCode(c); }
  function savePlayerId(id: string) { localStorage.setItem(LS_PID, id); setPlayerId(id); }
  // Task 5~9에서 하위 화면에 props로 전달되면 실제로 쓰인다. 지금은 미사용 경고 방지용.
  void saveCode;
  void savePlayerId;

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
      <p>
        role={role} code={code ?? "-"} playerId={playerId ?? "-"}{" "}
        room={room ? "connected" : "waiting"}
      </p>
      {/* Task 5~9에서 여기에 실제 화면을 채운다.
          saveCode / savePlayerId 를 하위 화면에 내려준다. */}
    </div>
  );
}
