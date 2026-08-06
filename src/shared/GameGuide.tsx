import type { Stage } from "../genetics";

/** stage별 게임 방법 안내. 학생 대기실과 교사 대기실(칠판 투사)이 공유한다. */
const GUIDE_LINES: Record<Stage, string[]> = {
  S1: [
    "🎯 콩을 까기 전에 색을 맞히세요!",
    "🔍 힌트: 콩의 유전자 2개 중 1개를 미리 보여줍니다",
    "• Y가 보이면 → Y는 우성! 나머지가 뭐든 노랑",
    "• y가 보이면 → 나머지가 Y면 노랑, y면 초록 → 반반!",
    "💯 노랑 맞히면 115점, 초록 맞히면 200점, 틀리면 0점 (초록이 드물어서 배당이 큽니다)",
  ],
  S2: [
    "🎯 콩을 까기 전에 색을 맞히세요!",
    "👨‍👩‍👦 부모가 순종 노랑(YY) × 순종 초록(yy) → 자손은 전부 Yy",
    "🔍 y가 보여도 Y가 반드시 함께 있어요 → 노랑!",
    "초록 유전자를 가졌는데 초록이 안 나온다 = 우열의 원리",
    "💯 노랑 맞히면 100점",
    "초록은 나올 수 없어요 → 0점",
  ],
};

export default function GameGuide({ stage }: { stage: Stage }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #334155",
      borderRadius: 12, padding: 16, marginTop: 12, textAlign: "left",
    }}>
      <h3 style={{ margin: "0 0 8px" }}>게임 방법</h3>
      {(GUIDE_LINES[stage] ?? GUIDE_LINES.S1).map((line) => (
        <p key={line} style={{ margin: "6px 0", lineHeight: 1.6 }}>{line}</p>
      ))}
    </div>
  );
}
