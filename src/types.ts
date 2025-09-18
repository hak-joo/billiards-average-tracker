export type ScoringMode = "up" | "down";
export type BallColor = "yellow" | "white";

export type Player = {
  id: string;
  name: string;
  teamId: string | null;
  handicap: number;
  startOverride?: number;
  score: number; // up: visible = handicap + earned, down: remaining
  earned: number; // 에버리지 계산용 (핸디 제외, -1 포함)
  innings: number;
};

export type Team = {
  id: string;
  name: string;
  playerIds: string[];
};

export type GameSettings = {
  scoringMode: ScoringMode;
  isTeam: boolean;
  numPlayers: number;
  targetScore?: number;
  startScoreDown?: number;
  firstBall: BallColor;
  players: Array<
    Pick<Player, "id" | "name" | "teamId" | "handicap" | "startOverride">
  >;
  feeUnitMinutes?: number;
};

export type Action =
  | { type: "score"; playerId: string; delta: number } // +1 or -1 (up mode affects earned/score, down affects remaining & earned)
  | { type: "turn"; fromPlayerId: string; toPlayerId: string }
  | { type: "start"; playerId: string }
  | { type: "end" };

export type LogEntry = {
  id: string;
  ts: number;
  playerId: string;
  kind: "plus" | "minus" | "turn";
  note?: string;
};

export type Snapshot = {
  version: 2;
  phase: "setup" | "playing" | "result";
  settings: GameSettings | null;
  players: Record<string, Player>;
  teams: Record<string, Team>;
  order: string[];
  currentIdx: number;
  actions: Action[];
  logs: LogEntry[];
  startedAt: number | null;
  endedAt: number | null;
};
