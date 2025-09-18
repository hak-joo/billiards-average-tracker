import React, { useEffect, useMemo, useState } from "react";
import { BallColor, GameSettings, ScoringMode } from "../types";
import { uid } from "../utils";

type Row = {
  id: string;
  name: string;
  teamId: "A" | "B";
  handicap: number;
  startOverride: number | "";
};

export default function SetupForm({
  onStart,
  onResume,
}: {
  onStart: (s: GameSettings) => void;
  onResume?: () => void;
}) {
  const [scoringMode, setScoringMode] = useState<ScoringMode>("up");
  const [isTeam, setIsTeam] = useState(true);
  const [firstBall, setFirstBall] = useState<BallColor>("yellow");
  const [numPlayers, setNumPlayers] = useState(2);
  const [targetScore, setTargetScore] = useState<number | "">(30);
  const [startScoreDown, setStartScoreDown] = useState<number | "">(30);
  const [feeUnit, setFeeUnit] = useState<number | "">(10);

  const [rows, setRows] = useState<Row[]>(
    Array.from({ length: 2 }, (_, i) => ({
      id: uid("P"),
      name: `선수${i + 1}`,
      teamId: i % 2 === 0 ? "A" : "B",
      handicap: 0,
      startOverride: "",
    }))
  );

  // keep teams interleaved by index for team mode
  useEffect(() => {
    setRows((prev) =>
      prev.map((r, i) => ({ ...r, teamId: i % 2 === 0 ? "A" : "B" }))
    );
  }, [isTeam]);

  useEffect(() => {
    setNumPlayers(rows.length);
  }, [rows.length]);

  const canStart = useMemo(() => {
    if (rows.length < 2 || rows.length > 4) return false;
    if (isTeam) {
      const a = rows.filter((r) => r.teamId === "A").length;
      const b = rows.filter((r) => r.teamId === "B").length;
      if (a === 0 || b === 0) return false;
    }
    return true;
  }, [rows, isTeam]);

  function addPlayer() {
    if (rows.length >= 4) return;
    const i = rows.length;
    setRows((prev) => [
      ...prev,
      {
        id: uid("P"),
        name: `선수${i + 1}`,
        teamId: i % 2 === 0 ? "A" : "B",
        handicap: 0,
        startOverride: "",
      },
    ]);
  }
  function removePlayer(idx: number) {
    if (rows.length <= 2) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  }

  function start() {
    const players = rows.map((r) => ({
      id: r.id,
      name: r.name,
      teamId: isTeam ? r.teamId : null,
      handicap: Math.max(0, Number(r.handicap) || 0),
      startOverride:
        scoringMode === "down" && r.startOverride !== ""
          ? Math.max(0, Number(r.startOverride))
          : undefined,
    }));

    onStart({
      scoringMode,
      isTeam,
      numPlayers: rows.length,
      targetScore:
        scoringMode === "up" && targetScore !== ""
          ? Math.max(1, Number(targetScore))
          : undefined,
      startScoreDown:
        scoringMode === "down" && startScoreDown !== ""
          ? Math.max(1, Number(startScoreDown))
          : undefined,
      players,
      feeUnitMinutes: feeUnit !== "" ? Math.max(1, Number(feeUnit)) : 10,
      firstBall,
    });
  }

  return (
    <div className="card">
      <div className="grid two">
        <div>
          <h2 className="label" style={{ fontSize: 18 }}>
            경기 설정
          </h2>

          <div className="field">
            <div className="label">점수 측정 방식</div>
            <div className="chiprow">
              <button
                className={["chip", scoringMode === "up" ? "active" : ""].join(
                  " "
                )}
                onClick={() => setScoringMode("up")}
              >
                0점부터 올리기
              </button>
              <button
                className={[
                  "chip",
                  scoringMode === "down" ? "active" : "",
                ].join(" ")}
                onClick={() => setScoringMode("down")}
              >
                목표에서 내리기
              </button>
            </div>
          </div>

          <div className="field">
            <div className="label">경기 유형</div>
            <div className="chiprow">
              <button
                className={["chip", !isTeam ? "active" : ""].join(" ")}
                onClick={() => setIsTeam(false)}
              >
                개인전
              </button>
              <button
                className={["chip", isTeam ? "active" : ""].join(" ")}
                onClick={() => setIsTeam(true)}
              >
                팀전
              </button>
            </div>
          </div>

          <div className="field">
            <div className="label">첫 턴 큐볼 색상</div>
            <div className="chiprow">
              <button
                className={[
                  "chip",
                  firstBall === "yellow" ? "active" : "",
                ].join(" ")}
                onClick={() => setFirstBall("yellow")}
              >
                <span className="dot yellow" /> 노란색
              </button>
              <button
                className={["chip", firstBall === "white" ? "active" : ""].join(
                  " "
                )}
                onClick={() => setFirstBall("white")}
              >
                <span className="dot white" /> 하얀색
              </button>
            </div>
          </div>

          {scoringMode === "up" ? (
            <div className="field">
              <div className="label">목표 점수 (선택)</div>
              <input
                className="input"
                type="number"
                min={1}
                placeholder="예: 30"
                value={targetScore}
                onChange={(e) =>
                  setTargetScore(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              />
              <div className="micro">입력 시 목표 도달로 자동 종료</div>
            </div>
          ) : (
            <div className="field">
              <div className="label">시작 점수 (전체)</div>
              <input
                className="input"
                type="number"
                min={1}
                placeholder="예: 30"
                value={startScoreDown}
                onChange={(e) =>
                  setStartScoreDown(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              />
              <div className="micro">
                개인별 시작점은 아래 표에서 "개별 시작점" 입력
              </div>
            </div>
          )}

          <div className="field">
            <div className="label">다마(요금 단위, 분)</div>
            <input
              className="input"
              type="number"
              min={1}
              value={feeUnit}
              onChange={(e) =>
                setFeeUnit(e.target.value === "" ? "" : Number(e.target.value))
              }
            />
            <div className="micro">
              예: 10분 단위 과금 → 경과시간 기반 "소비 다마" 계산
            </div>
          </div>
        </div>

        <div>
          <h2 className="label" style={{ fontSize: 18 }}>
            선수 & 핸디
          </h2>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>순서</th>
                  <th>이름</th>
                  {isTeam && <th>팀</th>}
                  <th>핸디</th>
                  {scoringMode === "down" && <th>개별 시작점</th>}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={r.id}>
                    <td>
                      <span className="circle-index">{idx + 1}</span>
                    </td>
                    <td>
                      <input
                        className="input"
                        value={r.name}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, name: e.target.value } : x
                            )
                          )
                        }
                      />
                    </td>
                    {isTeam && (
                      <td>
                        <select
                          className="select"
                          value={r.teamId}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      teamId: e.target.value as "A" | "B",
                                    }
                                  : x
                              )
                            )
                          }
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                        </select>
                      </td>
                    )}
                    <td>
                      <input
                        className="input"
                        type="number"
                        min={0}
                        value={r.handicap}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, handicap: Number(e.target.value) }
                                : x
                            )
                          )
                        }
                      />
                    </td>
                    {scoringMode === "down" && (
                      <td>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          placeholder="빈칸=전체값"
                          value={r.startOverride}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? {
                                      ...x,
                                      startOverride:
                                        e.target.value === ""
                                          ? ""
                                          : Number(e.target.value),
                                    }
                                  : x
                              )
                            )
                          }
                        />
                      </td>
                    )}
                    <td style={{ width: 1, whiteSpace: "nowrap" }}>
                      <button
                        className="btn ghost"
                        onClick={() => removePlayer(idx)}
                        disabled={rows.length <= 2}
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="spaced">
            <div className="micro">최소 2명, 최대 4명</div>
            <button
              className="btn"
              onClick={addPlayer}
              disabled={rows.length >= 4}
            >
              선수 추가
            </button>
          </div>
        </div>
      </div>

      <div className="spaced" style={{ marginTop: 16 }}>
        <div className="micro">
          Up: 핸디는 에버리지에 미포함 · Down: 시작점→0
        </div>
        <div className="hstack">
          {onResume && (
            <button className="btn ghost" onClick={onResume}>
              이전 경기 복구
            </button>
          )}
          <button className="btn primary" disabled={!canStart} onClick={start}>
            경기 시작
          </button>
        </div>
      </div>
    </div>
  );
}
