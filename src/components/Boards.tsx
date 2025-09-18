import React from "react";
import { Player, ScoringMode, Team } from "../types";

export function TeamBoard(props: {
  title: string;
  team?: Team;
  players: Record<string, Player>;
  mode: ScoringMode;
  isActive?: boolean;
  currentPlayerId?: string;
}) {
  const { title, team, players, mode, isActive, currentPlayerId } = props;
  return (
    <div className={["team", isActive ? "active" : ""].join(" ")}>
      <div className="spaced">
        <h3 style={{ margin: 0 }}>{title}</h3>
      </div>
      <div className="vstack" style={{ marginTop: 8 }}>
        {team?.playerIds.map((pid) => {
          const p = players[pid];
          const avg = p.innings > 0 ? p.earned / p.innings : 0;
          const activeRow = currentPlayerId === p.id;
          return (
            <div
              key={pid}
              className={["playerrow", activeRow ? "active" : ""].join(" ")}
            >
              <div className="vstack">
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div className="small muted">
                  이닝 {p.innings} · 에버리지 {avg.toFixed(2)}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  className="tabular"
                  style={{ fontSize: 20, fontWeight: 700 }}
                >
                  {p.score}
                </div>
                <div className="micro">{mode === "up" ? "점" : "남음"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlayerCard(props: {
  player: Player;
  mode: ScoringMode;
  isActive?: boolean;
}) {
  const { player, mode, isActive } = props;
  const avg = player.innings > 0 ? player.earned / player.innings : 0;
  return (
    <div className={["card", "playercard", isActive ? "active" : ""].join(" ")}>
      <div className="spaced">
        <div className="vstack">
          <div style={{ fontSize: 18, fontWeight: 700 }}>{player.name}</div>
          <div className="small muted">
            이닝 {player.innings} · 에버리지 {avg.toFixed(2)}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 800 }}>
            {player.score}
          </div>
          <div className="micro">{mode === "up" ? "점" : "남음"}</div>
        </div>
      </div>
      {isActive && (
        <div className="micro" style={{ marginTop: 8, color: "#047857" }}>
          현재 턴
        </div>
      )}
    </div>
  );
}
