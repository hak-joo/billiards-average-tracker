import React, { useMemo, useState } from "react";
import { useGame } from "./hooks/useGame";
import SetupForm from "./components/SetupForm";
import ResultView from "./components/ResultView";
import { PlayerCard, TeamBoard } from "./components/Boards";
import type { Player, BallColor, Snapshot } from "./types";
import { fmtTime } from "./utils";

function computeTeamScore(
  players: Record<string, Player>,
  ids: string[],
  mode: "up" | "down"
) {
  if (mode === "up")
    return ids.reduce((s, pid) => s + (players[pid]?.score ?? 0), 0);
  return ids.reduce((s, pid) => s + (players[pid]?.score ?? 0), 0);
}
function otherBall(b: BallColor): BallColor {
  return b === "yellow" ? "white" : "yellow";
}

export default function App() {
  const G = useGame();
  const {
    phase,
    settings,
    players,
    teams,
    order,
    currentPlayer,
    elapsedMs,
    totalInnings,
  } = G;
  const [resumeAvailable] = useState<Snapshot | null>(
    () => (window as any).__BAT_SNAPSHOT__ ?? null
  );

  const teamA = teams["A"];
  const teamB = teams["B"];
  const teamAScore = teamA
    ? computeTeamScore(players, teamA.playerIds, settings?.scoringMode ?? "up")
    : 0;
  const teamBScore = teamB
    ? computeTeamScore(players, teamB.playerIds, settings?.scoringMode ?? "up")
    : 0;

  const inningsPerHour =
    elapsedMs > 0 ? totalInnings / (elapsedMs / 3600000) : 0;

  const currentBall: BallColor | null = useMemo(() => {
    if (!settings || !currentPlayer) return null;
    if (settings.isTeam) {
      const tid = players[currentPlayer.id]?.teamId === "B" ? "B" : "A";
      return tid === "A" ? settings.firstBall : otherBall(settings.firstBall);
    } else {
      // 개인전: 순서 index에 따라 첫 선수는 firstBall, 그 다음은 반대
      const idx = order.indexOf(currentPlayer.id);
      return idx % 2 === 0 ? settings.firstBall : otherBall(settings.firstBall);
    }
  }, [settings, currentPlayer, players, order]);

  return (
    <div>
      <div className="container safe">
        <header className="appbar">
          <div className="title">당구 에버리지 측정 도구</div>
          <div className="badges">
            {phase !== "setup" && (
              <div className="badge">
                경과시간 <strong>{fmtTime(elapsedMs)}</strong>
              </div>
            )}
            {phase !== "setup" && (
              <div className="badge">
                페이스 <strong>{inningsPerHour.toFixed(1)} 이닝/시간</strong>
              </div>
            )}
            <button
              className="btn ghost"
              onClick={() => {
                G.resetStorage();
                alert("저장 초기화 완료");
              }}
            >
              저장 초기화
            </button>
          </div>
        </header>

        <main style={{ marginTop: 16 }}>
          {phase === "setup" && (
            <SetupForm
              onStart={G.initGame}
              onResume={
                resumeAvailable
                  ? () => G.resumeFromSnapshot(resumeAvailable)
                  : undefined
              }
            />
          )}

          {phase === "playing" && settings && (
            <div className="grid">
              <div className="card">
                <div className="spaced">
                  <div className="muted small">현재 타석</div>
                  <div className="controls">
                    <button className="btn primary" onClick={G.handlePlusOne}>
                      +1 득점
                    </button>
                    <button className="btn" onClick={G.handleMinusOne}>
                      -1 (파울·다음 타)
                    </button>
                    <button className="btn dark" onClick={G.nextTurn}>
                      다음 타
                    </button>
                    <button className="btn ghost" onClick={G.undo}>
                      되돌리기
                    </button>
                    <button className="btn danger" onClick={G.endGame}>
                      경기 종료
                    </button>
                  </div>
                </div>
                <div className="spaced" style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>
                    {currentPlayer ? (
                      <>
                        <span
                          className="muted small"
                          style={{ marginRight: 8 }}
                        >
                          {settings.isTeam
                            ? players[currentPlayer.id]?.teamId === "A"
                              ? "TEAM A"
                              : "TEAM B"
                            : "개인전"}
                        </span>
                        <span>{currentPlayer.name}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </div>
                  <div className="hstack">
                    <div className="small muted">
                      이닝{" "}
                      <strong style={{ color: "#111827" }}>
                        {currentPlayer?.innings ?? 0}
                      </strong>
                    </div>
                    {currentBall && (
                      <div className="ball">
                        <span className={["dot", currentBall].join(" ")} /> 현재
                        큐볼
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {settings.isTeam ? (
                <div className="grid two">
                  <div className="card">
                    <div className="spaced">
                      <div className="hstack">
                        <h3 style={{ margin: 0 }}>TEAM A</h3>
                        <div className="badge">
                          합계 <strong>{teamAScore}</strong>
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <TeamBoard
                        title=""
                        team={teamA}
                        players={players}
                        mode={settings.scoringMode}
                        isActive={
                          !!currentPlayer &&
                          players[currentPlayer.id]?.teamId === "A"
                        }
                        currentPlayerId={currentPlayer?.id}
                      />
                    </div>
                  </div>

                  <div className="card">
                    <div className="spaced">
                      <div className="hstack">
                        <h3 style={{ margin: 0 }}>TEAM B</h3>
                        <div className="badge">
                          합계 <strong>{teamBScore}</strong>
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <TeamBoard
                        title=""
                        team={teamB}
                        players={players}
                        mode={settings.scoringMode}
                        isActive={
                          !!currentPlayer &&
                          players[currentPlayer.id]?.teamId === "B"
                        }
                        currentPlayerId={currentPlayer?.id}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid two">
                  {order.map((pid) => (
                    <PlayerCard
                      key={pid}
                      player={players[pid]}
                      mode={settings.scoringMode}
                      isActive={pid === currentPlayer?.id}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {phase === "result" && settings && (
            <ResultView
              settings={settings}
              players={players}
              teams={teams}
              order={order}
              elapsedMs={elapsedMs}
              logs={G.logs}
              onRestart={() => {
                G.setPhase("setup");
                G.setSettings(null);
                G.setPlayers({});
                G.setTeams({});
                G.setOrder([]);
                G.setCurrentIdx(0);
                G.setActions([]);
                G.setStartedAt(null);
                G.setEndedAt(null);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
