export default function StudentLobby({ name }: { name: string }) {
  return (
    <div className="card">
      <h2>대기실</h2>
      <p><strong>{name}</strong> 님, 준비 완료!</p>
      <p>교사가 게임을 시작할 때까지 기다리세요…</p>
    </div>
  );
}
