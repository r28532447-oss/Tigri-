export type Player = 1 | 2;
export type CellOwner = Player | null;

export type GameMode = 'VS_COMPUTER' | 'TWO_PLAYER' | 'ONLINE_FRIENDS';
export type AIDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type GamePhase = 'PLACING' | 'MOVING' | 'REMOVING' | 'GAME_OVER';

export type WinReason =
  | 'ZERO_PIECES'
  | 'FEWER_THAN_THREE'
  | 'NO_LEGAL_MOVES'
  | 'OPPONENT_LEFT';

export interface BoardNode {
  id: number;
  gx: number; // 0..6 grid column
  gy: number; // 0..6 grid row
  label: string; // e.g. A7, D7, G7
}

export interface MoveRecord {
  id: number;
  player: Player;
  action: 'PLACE' | 'MOVE' | 'REMOVE';
  from?: string;
  to: string;
  formedMill?: boolean;
}

export interface GameState {
  board: CellOwner[]; // length 24
  currentTurn: Player;
  phase: GamePhase;
  piecesInHand: Record<Player, number>;
  selectedNode: number | null;
  lastActionNode: number | null;
  lastMovedFromNode: number | null;
  highlightedMills: number[][];
  winner: Player | null;
  winReason: WinReason | null;
  moveCount: number;
  millsFormed: Record<Player, number>;
  captures: Record<Player, number>;
  statusMessage: string | null;
  history: MoveRecord[];
}

export type SoundEvent =
  | 'place'
  | 'select'
  | 'move'
  | 'mill'
  | 'remove'
  | 'win'
  | 'invalid';
