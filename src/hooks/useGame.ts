import { useEffect, useMemo, useState } from "react";
import type {
  Action,
  GameSettings,
  LogEntry,
  Player,
  Snapshot,
  Team,
} from "../types";
import { interleaveTeams, uid } from "../utils";
import { useAutosave, loadSnapshot, clearSnapshot } from "./useAutosave";

export function useGame() {
  const [phase, setPhase] = useState<"setup" | "playing" | "result">("setup");
  const [settings, setSettings] = useState<GameSettings | null>(null);

  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [teams, setTeams] = useState<Record<string, Team>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [actions, setActions] = useState<Action[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);

  // try load snapshot on init
  useEffect(() => {
    const snap = loadSnapshot();
    if (snap && snap.phase !== "setup") {
      // keep in setup but expose a flag via settings null; App will show a resume banner by detecting snapshot existence via window event
      // We'll store snap in a hidden place? Simpler: we keep it accessible via window.
      (window as any).__BAT_SNAPSHOT__ = snap;
    }
  }, []);

  useAutosave(
    (): Snapshot => ({
      version: 2,
      phase,
      settings,
      players,
      teams,
      order,
      currentIdx,
      actions,
      logs,
      startedAt,
      endedAt,
    })
  );

  function resumeFromSnapshot(snap: Snapshot) {
    setPhase(snap.phase);
    setSettings(snap.settings);
    setPlayers(snap.players);
    setTeams(snap.teams);
    setOrder(snap.order);
    setCurrentIdx(snap.currentIdx);
    setActions(snap.actions);
    setLogs(snap.logs);
    setStartedAt(snap.startedAt);
    setEndedAt(snap.endedAt);
  }

  function initGame(s: GameSettings) {
    const teamA: Team = { id: "A", name: "TEAM A", playerIds: [] };
    const teamB: Team = { id: "B", name: "TEAM B", playerIds: [] };
    const P: Record<string, Player> = {};

    for (const p of s.players) {
      const pl: Player = {
        id: p.id,
        name: p.name.trim() || "Player",
        teamId: s.isTeam ? p.teamId ?? "A" : null,
        handicap: Math.max(0, Math.floor(p.handicap ?? 0)),
        startOverride: p.startOverride,
        score: 0,
        earned: 0,
        innings: 0,
      };
      if (s.scoringMode === "up") {
        pl.score = pl.handicap; // visible
        pl.earned = 0;
      } else {
        const start =
          typeof p.startOverride === "number" && p.startOverride >= 0
            ? Math.floor(p.startOverride)
            : Math.max(0, Math.floor(s.startScoreDown ?? 0));
        pl.score = start; // remaining
        pl.earned = 0; // earned computed via events
      }
      P[pl.id] = pl;
      if (s.isTeam) (pl.teamId === "B" ? teamB : teamA).playerIds.push(pl.id);
    }

    const T: Record<string, Team> = s.isTeam ? { A: teamA, B: teamB } : {};
    let ord: string[] = [];
    if (s.isTeam) ord = interleaveTeams(teamA.playerIds, teamB.playerIds);
    else ord = s.players.map((p) => p.id);

    setPlayers(P);
    setTeams(T);
    setOrder(ord);
    setCurrentIdx(0);
    setActions([]);
    setLogs([]);
    setStartedAt(Date.now());
    setEndedAt(null);
    setSettings(s);
    setPhase("playing");

    // first inning count
    const firstId = ord[0];
    setPlayers((prev) => ({
      ...prev,
      [firstId]: { ...prev[firstId], innings: prev[firstId].innings + 1 },
    }));
    setActions([{ type: "start", playerId: firstId }]);
  }

  function handlePlusOne() {
    if (!settings) return;
    const pid = order[currentIdx];
    setPlayers((prev) => {
      const cur = prev[pid];
      if (!cur) return prev;
      if (settings.scoringMode === "up") {
        return {
          ...prev,
          [pid]: { ...cur, earned: cur.earned + 1, score: cur.score + 1 },
        };
      } else {
        // down: remaining -1, earned +1
        return {
          ...prev,
          [pid]: {
            ...cur,
            earned: cur.earned + 1,
            score: Math.max(0, cur.score - 1),
          },
        };
      }
    });
    setActions((prev) => [
      ...prev,
      { type: "score", playerId: pid, delta: +1 },
    ]);
    setLogs((prev) => [
      ...prev,
      { id: uid("log"), ts: Date.now(), playerId: pid, kind: "plus" },
    ]);
    maybeAutoEnd();
  }

  function handleMinusOne() {
    if (!settings) return;
    const pid = order[currentIdx];
    setPlayers((prev) => {
      const cur = prev[pid];
      if (!cur) return prev;
      if (settings.scoringMode === "up") {
        // allow going below handicap (score may even go < 0)
        return {
          ...prev,
          [pid]: { ...cur, earned: cur.earned - 1, score: cur.score - 1 },
        };
      } else {
        // down: remaining +1, earned -1 (can exceed start)
        return {
          ...prev,
          [pid]: { ...cur, earned: cur.earned - 1, score: cur.score + 1 },
        };
      }
    });
    setActions((prev) => [
      ...prev,
      { type: "score", playerId: pid, delta: -1 },
    ]);
    setLogs((prev) => [
      ...prev,
      { id: uid("log"), ts: Date.now(), playerId: pid, kind: "minus" },
    ]);
    // foul ends inning → next turn
    nextTurn();
  }

  function nextTurn() {
    if (!settings) return;
    const fromId = order[currentIdx];
    const nextIndex = (currentIdx + 1) % order.length;
    const toId = order[nextIndex];
    setCurrentIdx(nextIndex);
    setPlayers((prev) => ({
      ...prev,
      [toId]: { ...prev[toId], innings: prev[toId].innings + 1 },
    }));
    setActions((prev) => [
      ...prev,
      { type: "turn", fromPlayerId: fromId, toPlayerId: toId },
    ]);
    setLogs((prev) => [
      ...prev,
      { id: uid("log"), ts: Date.now(), playerId: toId, kind: "turn" },
    ]);
  }

  function undo() {
    if (actions.length === 0) return;
    const last = actions[actions.length - 1];
    setActions((prev) => prev.slice(0, -1));
    setLogs((prev) => prev.slice(0, -1)); // rough sync (log length mirrors action count for our usage)

    if (last.type === "score") {
      const { playerId, delta } = last;
      setPlayers((prev) => {
        const p = prev[playerId];
        if (!p) return prev;
        if (!settings) return prev;
        if (delta === +1) {
          // revert +1
          if (settings.scoringMode === "up")
            return {
              ...prev,
              [playerId]: { ...p, earned: p.earned - 1, score: p.score - 1 },
            };
          else
            return {
              ...prev,
              [playerId]: { ...p, earned: p.earned - 1, score: p.score + 1 },
            };
        } else {
          // revert -1
          if (settings.scoringMode === "up")
            return {
              ...prev,
              [playerId]: { ...p, earned: p.earned + 1, score: p.score + 1 },
            };
          else
            return {
              ...prev,
              [playerId]: { ...p, earned: p.earned + 1, score: p.score - 1 },
            };
        }
      });
    } else if (last.type === "turn") {
      const { fromPlayerId, toPlayerId } = last;
      setPlayers((prev) => ({
        ...prev,
        [toPlayerId]: {
          ...prev[toPlayerId],
          innings: Math.max(0, prev[toPlayerId].innings - 1),
        },
      }));
      setCurrentIdx(order.indexOf(fromPlayerId));
    } else if (last.type === "start") {
      setPlayers((prev) => ({
        ...prev,
        [last.playerId]: {
          ...prev[last.playerId],
          innings: Math.max(0, prev[last.playerId].innings - 1),
        },
      }));
    }
  }

  function endGame() {
    setEndedAt(Date.now());
    setPhase("result");
    setActions((prev) => [...prev, { type: "end" }]);
  }

  function maybeAutoEnd() {
    if (!settings) return;
    if (
      settings.scoringMode === "up" &&
      settings.targetScore &&
      settings.targetScore > 0
    ) {
      const winner = Object.values(players).find(
        (p) => p.score >= settings.targetScore!
      );
      if (winner) endGame();
    }
    if (settings.scoringMode === "down") {
      const winner = Object.values(players).find((p) => p.score === 0);
      if (winner) endGame();
    }
  }

  const elapsedMs = useMemo(() => {
    if (!startedAt) return 0;
    const end = endedAt ?? Date.now();
    return Math.max(0, end - startedAt);
  }, [startedAt, endedAt, actions]);

  const totalInnings = useMemo(
    () => Object.values(players).reduce((s, p) => s + p.innings, 0),
    [players]
  );

  function resetStorage() {
    clearSnapshot();
  }

  return {
    // state
    phase,
    settings,
    players,
    teams,
    order,
    currentIdx,
    currentPlayer: players[order[currentIdx]],
    startedAt,
    endedAt,
    elapsedMs,
    totalInnings,
    actions,
    logs,
    // actions
    initGame,
    handlePlusOne,
    handleMinusOne,
    nextTurn,
    undo,
    endGame,
    resumeFromSnapshot,
    resetStorage,
    // setters
    setPhase,
    setSettings,
    setPlayers,
    setTeams,
    setOrder,
    setCurrentIdx,
    setActions,
    setStartedAt,
    setEndedAt,
  };
}
