import React, { useMemo } from "react";
import { GameSettings, Player, Team, LogEntry } from "../types";
import { fmtTime } from "../utils";

function computeTeamScore(
  players: Record<string, Player>,
  ids: string[],
  mode: "up" | "down"
) {
  if (mode === "up")
    return ids.reduce((s, pid) => s + (players[pid]?.score ?? 0), 0);
  return ids.reduce((s, pid) => s + (players[pid]?.score ?? 0), 0); // 남은 합계(참고)
}
function computeTeamAverage(players: Record<string, Player>, ids: string[]) {
  const earned = ids.reduce((s, pid) => s + (players[pid]?.earned ?? 0), 0);
  const innings = ids.reduce((s, pid) => s + (players[pid]?.innings ?? 0), 0);
  return innings > 0 ? earned / innings : 0;
}

export default function ResultView({
  settings,
  players,
  teams,
  order,
  elapsedMs,
  logs,
  onRestart,
}: {
  settings: GameSettings;
  players: Record<string, Player>;
  teams: Record<string, Team>;
  order: string[];
  elapsedMs: number;
  logs: LogEntry[];
  onRestart: () => void;
}) {
  const list = order.map((pid) => players[pid]);
  const rows = list.map((p) => ({
    id: p.id,
    name: p.name,
    team: settings.isTeam ? (p.teamId === "A" ? "TEAM A" : "TEAM B") : "-",
    score: p.score,
    innings: p.innings,
    avg: p.innings > 0 ? Number((p.earned / p.innings).toFixed(3)) : 0,
  }));

  let winnerLabel = "무승부/수동 종료";
  if (settings.isTeam) {
    const aIds = teams["A"]?.playerIds ?? [];
    const bIds = teams["B"]?.playerIds ?? [];
    const aSum = computeTeamScore(players, aIds, settings.scoringMode);
    const bSum = computeTeamScore(players, bIds, settings.scoringMode);
    if (settings.scoringMode === "up" && settings.targetScore) {
      if (aSum >= settings.targetScore && aSum !== bSum)
        winnerLabel = aSum > bSum ? "TEAM A 승" : "TEAM B 승";
    } else if (settings.scoringMode === "down") {
      const aZero = aIds.some((id) => players[id]?.score === 0);
      const bZero = bIds.some((id) => players[id]?.score === 0);
      if (aZero !== bZero) winnerLabel = aZero ? "TEAM A 승" : "TEAM B 승";
    }
  } else {
    if (settings.scoringMode === "up" && settings.targetScore) {
      const top = rows.reduce(
        (best, r) => (r.score > best.score ? r : best),
        rows[0]
      );
      if (top.score >= settings.targetScore) winnerLabel = `${top.name} 승`;
    } else if (settings.scoringMode === "down") {
      const zero = rows.find((r) => r.score === 0);
      if (zero) winnerLabel = `${zero.name} 승`;
    }
  }

  const totalInnings = rows.reduce((s, r) => s + r.innings, 0);
  const inningsPerHour =
    elapsedMs > 0 ? totalInnings / (elapsedMs / 3600000) : 0;
  const feeUnit = settings.feeUnitMinutes ?? 10;
  const consumedDama = useMemo(() => {
    const minutes = Math.ceil(elapsedMs / 60000);
    return Math.max(1, Math.ceil(minutes / feeUnit));
  }, [elapsedMs, feeUnit]);

  const teamAIds = teams["A"]?.playerIds ?? [];
  const teamBIds = teams["B"]?.playerIds ?? [];
  const teamAAverage = computeTeamAverage(players, teamAIds);
  const teamBAverage = computeTeamAverage(players, teamBIds);

  return (
    <div className="grid">
      <div className="card">
        <div className="spaced">
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            경기 결과
          </h2>
          <div className="small muted">{winnerLabel}</div>
        </div>

        <div style={{ overflowX: "auto", marginTop: 10 }}>
          <table style={{ borderSpacing: "0 8px" }}>
            <thead>
              <tr>
                <th>선수</th>
                {settings.isTeam && <th>팀</th>}
                <th>점수/{settings.scoringMode === "up" ? "득점" : "남음"}</th>
                <th>이닝</th>
                <th>에버리지</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  {settings.isTeam && <td>{r.team}</td>}
                  <td className="tabular">{r.score}</td>
                  <td className="tabular">{r.innings}</td>
                  <td className="tabular">{r.avg.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {settings.isTeam && (
        <div className="grid two">
          <div className="card">
            <div className="muted small">TEAM A 평균</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
              {teamAAverage.toFixed(2)}
            </div>
            <div className="micro">팀 전체 (핸디 제외 득점 / 이닝)</div>
          </div>
          <div className="card">
            <div className="muted small">TEAM B 평균</div>
            <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
              {teamBAverage.toFixed(2)}
            </div>
            <div className="micro">팀 전체 (핸디 제외 득점 / 이닝)</div>
          </div>
        </div>
      )}

      <div className="grid">
        <div className="card">
          <div className="muted small">경과 시간</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
            {fmtTime(elapsedMs)}
          </div>
          <div className="micro">시:분:초</div>
        </div>
        <div className="card">
          <div className="muted small">총 이닝</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
            {totalInnings}
          </div>
          <div className="micro">모든 선수 합산</div>
        </div>
        <div className="card">
          <div className="muted small">페이스</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
            {inningsPerHour.toFixed(1)} 이닝/시간
          </div>
          <div className="micro">대략적인 진행 속도</div>
        </div>
        <div className="card">
          <div className="muted small">소비 다마</div>
          <div className="tabular" style={{ fontSize: 24, fontWeight: 700 }}>
            {consumedDama}
          </div>
          <div className="micro">{feeUnit}분 단위 기준</div>
        </div>
      </div>

      <div className="card">
        <div className="spaced">
          <div className="label">세부 로그</div>
          <div className="micro">가장 최근 항목이 마지막에 표시</div>
        </div>
        <div className="vstack" style={{ marginTop: 8 }}>
          {logs.map((l) => {
            const p = players[l.playerId];
            const label =
              l.kind === "plus" ? "+1" : l.kind === "minus" ? "-1" : "턴";
            return (
              <div
                key={l.id}
                className="spaced small"
                style={{
                  borderBottom: "1px solid var(--border)",
                  padding: "6px 0",
                }}
              >
                <div>{new Date(l.ts).toLocaleTimeString()}</div>
                <div>{p?.name ?? "—"}</div>
                <div className="tabular" style={{ fontWeight: 700 }}>
                  {label}
                </div>
              </div>
            );
          })}
          {logs.length === 0 && <div className="micro muted">기록 없음</div>}
        </div>
      </div>

      <div className="spaced">
        <span className="micro">
          결과는 화면 캡처하거나 향후 CSV/이미지 익스포트로 확장 가능
        </span>
        <button className="btn" onClick={onRestart}>
          다시 설정
        </button>
      </div>
    </div>
  );
}
