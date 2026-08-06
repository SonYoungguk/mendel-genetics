import type { Stage } from "../genetics";
import GameGuide from "../shared/GameGuide";

const EXPLANATIONS: Record<Stage, string> = {
  S1: "멘델은 순종 노랑(YY)과 순종 초록(yy)을 교배해 잡종 1대(Yy)를 얻고, 그 잡종끼리 다시 교배했어요. 노랑이 우성이라 초록이 숨어 있다가 다시 나타나요. 다음에 나올 콩의 색을 예측해 보세요! 이론값 노랑:초록 = 3:1",
  S2: "순종 노랑(YY)과 순종 초록(yy)을 교배했어요. 자손(잡종 1대)은 전부 노랑! 초록이 사라졌죠 = 우열의 원리. 다음에 나올 콩의 색을 예측해 보세요! 이론값: 전부 노랑 (초록 없음)",
};

export default function StudentLobby({ name, stage }: { name: string; stage: Stage }) {
  return (
    <div className="card">
      <h2>대기실</h2>
      <p><strong>{name}</strong> 님, 준비 완료!</p>
      <div style={{ background: "#0f172a", borderRadius: 12, padding: 16, marginTop: 12 }}>
        <p style={{ margin: 0, lineHeight: 1.7 }}>{EXPLANATIONS[stage] ?? EXPLANATIONS.S1}</p>
      </div>
      <GameGuide stage={stage} />
      <p style={{ marginTop: 12 }}>교사가 게임을 시작할 때까지 기다리세요…</p>
    </div>
  );
}
