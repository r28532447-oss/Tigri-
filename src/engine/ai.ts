import { AIDifficulty, CellOwner, GameState, Player } from '../types/game';
import {
  ADJACENCY,
  MILLS,
  countPiecesOnBoard,
  getFormedMillsAtNode,
  getOpponent,
  getRemovableNodes,
  getValidDestinations,
  hasAnyLegalMove,
  isNodeInMill,
} from './morris';

export interface AIMovePair {
  from: number;
  to: number;
}

const HUB_WEIGHTS: Record<number, number> = {
  0: 2,
  1: 5,
  2: 2,
  3: 5,
  4: 2,
  5: 5,
  6: 2,
  7: 5,
  8: 3,
  9: 9,
  10: 3,
  11: 9,
  12: 3,
  13: 9,
  14: 3,
  15: 9,
  16: 2,
  17: 5,
  18: 2,
  19: 5,
  20: 2,
  21: 5,
  22: 2,
  23: 5,
};

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function getAllEmptyNodes(board: CellOwner[]): number[] {
  const empty: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) empty.push(i);
  }
  return empty;
}

function getAllLegalMoves(
  board: CellOwner[],
  player: Player
): AIMovePair[] {
  const moves: AIMovePair[] = [];
  for (let from = 0; from < board.length; from++) {
    if (board[from] === player) {
      const dests = getValidDestinations(board, from, player);
      for (const to of dests) {
        moves.push({ from, to });
      }
    }
  }
  return moves;
}

function countOpenMillThreats(
  board: CellOwner[],
  player: Player,
  isPlacing: boolean
): { threats: number; forkNodes: number } {
  let threats = 0;
  const targetEmptyCounts = new Map<number, number>();

  for (const mill of MILLS) {
    let owned = 0;
    let emptyIdx = -1;
    let blocked = false;
    for (const idx of mill) {
      if (board[idx] === player) {
        owned++;
      } else if (board[idx] === null) {
        emptyIdx = idx;
      } else {
        blocked = true;
      }
    }
    if (!blocked && owned === 2 && emptyIdx !== -1) {
      if (isPlacing) {
        threats++;
        targetEmptyCounts.set(emptyIdx, (targetEmptyCounts.get(emptyIdx) ?? 0) + 1);
      } else {
        const canCompleteNext = ADJACENCY[emptyIdx].some(
          (adj) => board[adj] === player && !mill.includes(adj)
        );
        if (canCompleteNext) {
          threats++;
          targetEmptyCounts.set(emptyIdx, (targetEmptyCounts.get(emptyIdx) ?? 0) + 1);
        }
      }
    }
  }

  let forkNodes = 0;
  for (const count of targetEmptyCounts.values()) {
    if (count >= 2) forkNodes++;
  }

  return { threats, forkNodes };
}

function countCompletedMills(board: CellOwner[], player: Player): number {
  let count = 0;
  for (const mill of MILLS) {
    if (
      board[mill[0]] === player &&
      board[mill[1]] === player &&
      board[mill[2]] === player
    ) {
      count++;
    }
  }
  return count;
}

/**
 * Counts "seesaw" (sliding) mills: completed mills where one piece can slide
 * out to an adjacent empty spot with no opponent nearby to block it.
 */
function countSeesawMills(board: CellOwner[], player: Player): number {
  let seesaw = 0;
  const opp = getOpponent(player);
  for (const mill of MILLS) {
    if (
      board[mill[0]] !== player ||
      board[mill[1]] !== player ||
      board[mill[2]] !== player
    ) {
      continue;
    }
    for (const pieceNode of mill) {
      const emptyAdj = ADJACENCY[pieceNode].filter((n) => board[n] === null);
      if (emptyAdj.length > 0) {
        const oppThreatensSpot = ADJACENCY[pieceNode].some((n) => board[n] === opp);
        if (!oppThreatensSpot) {
          seesaw++;
          break;
        }
      }
    }
  }
  return seesaw;
}

function countMobilityAndBlocked(
  board: CellOwner[],
  player: Player
): { mobility: number; blockedPieces: number } {
  let mobility = 0;
  let blockedPieces = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === player) {
      const dests = getValidDestinations(board, i, player).length;
      mobility += dests;
      if (dests === 0) blockedPieces++;
    }
  }
  return { mobility, blockedPieces };
}

function chooseBestRemovalNode(
  board: CellOwner[],
  opponent: Player
): number {
  const removable = getRemovableNodes(board, opponent);
  if (removable.length <= 1) return removable[0];

  let bestScore = -Infinity;
  let bestNodes: number[] = [];

  for (const nodeId of removable) {
    let score = (HUB_WEIGHTS[nodeId] ?? 2) * 1.5;

    let threatLines = 0;
    for (const mill of MILLS) {
      if (!mill.includes(nodeId)) continue;
      let oppCount = 0;
      let emptyCount = 0;
      for (const idx of mill) {
        if (board[idx] === opponent) oppCount++;
        else if (board[idx] === null) emptyCount++;
      }
      if (oppCount === 2 && emptyCount === 1) {
        score += 55;
        threatLines++;
      } else if (oppCount === 1 && emptyCount === 2) {
        score += 12;
      }
    }

    // Breaking a double-threat piece is huge
    if (threatLines >= 2) score += 45;

    // Removing mobile opponent pieces hurts their movement phase
    score += getValidDestinations(board, nodeId, opponent).length * 6;

    if (score > bestScore) {
      bestScore = score;
      bestNodes = [nodeId];
    } else if (score === bestScore) {
      bestNodes.push(nodeId);
    }
  }

  return pickRandom(bestNodes);
}

function evaluateBoard(
  board: CellOwner[],
  piecesInHand: Record<Player, number>,
  aiPlayer: Player
): number {
  const humanPlayer = getOpponent(aiPlayer);
  const aiOnBoard = countPiecesOnBoard(board, aiPlayer);
  const humanOnBoard = countPiecesOnBoard(board, humanPlayer);
  const aiTotal = aiOnBoard + piecesInHand[aiPlayer];
  const humanTotal = humanOnBoard + piecesInHand[humanPlayer];

  const stillPlacing = piecesInHand[1] > 0 || piecesInHand[2] > 0;

  if (humanTotal < 3) return 50000;
  if (aiTotal < 3) return -50000;
  if (!stillPlacing) {
    if (!hasAnyLegalMove(board, humanPlayer, piecesInHand)) return 50000;
    if (!hasAnyLegalMove(board, aiPlayer, piecesInHand)) return -50000;
  }

  let score = 0;

  // 1. Piece count advantage (most important material factor)
  score += (aiTotal - humanTotal) * 210;

  // 2. Completed mills + seesaw (re-openable) mills
  const aiMills = countCompletedMills(board, aiPlayer);
  const humanMills = countCompletedMills(board, humanPlayer);
  score += (aiMills - humanMills) * 70;

  if (!stillPlacing) {
    score += countSeesawMills(board, aiPlayer) * 85;
    score -= countSeesawMills(board, humanPlayer) * 90;
  }

  // 3. Open 2-in-a-row threats and double-mill forks
  const aiThreats = countOpenMillThreats(board, aiPlayer, stillPlacing);
  const humanThreats = countOpenMillThreats(board, humanPlayer, stillPlacing);
  score += aiThreats.threats * 48 - humanThreats.threats * 56;
  score += aiThreats.forkNodes * 85 - humanThreats.forkNodes * 95;

  // 4. Mobility and trapping opponent pieces
  const aiMob = countMobilityAndBlocked(board, aiPlayer);
  const humanMob = countMobilityAndBlocked(board, humanPlayer);
  score += (aiMob.mobility - humanMob.mobility) * (stillPlacing ? 6 : 14);
  score += (humanMob.blockedPieces - aiMob.blockedPieces) * (stillPlacing ? 10 : 28);

  // 5. Strategic hub intersection control
  for (let i = 0; i < board.length; i++) {
    if (board[i] === aiPlayer) score += HUB_WEIGHTS[i] ?? 2;
    else if (board[i] === humanPlayer) score -= HUB_WEIGHTS[i] ?? 2;
  }

  return score;
}

interface SearchState {
  board: CellOwner[];
  piecesInHand: Record<Player, number>;
}

function makeStateKey(
  state: SearchState,
  turn: Player,
  depth: number
): string {
  let b = '';
  for (let i = 0; i < 24; i++) {
    b += state.board[i] === null ? '0' : String(state.board[i]);
  }
  return `${b}|${state.piecesInHand[1]}:${state.piecesInHand[2]}|${turn}|${depth}`;
}

function simulatePlacement(
  state: SearchState,
  nodeId: number,
  player: Player
): SearchState {
  const board = [...state.board];
  board[nodeId] = player;
  const piecesInHand = {
    ...state.piecesInHand,
    [player]: state.piecesInHand[player] - 1,
  };

  if (getFormedMillsAtNode(board, nodeId, player).length > 0) {
    const opp = getOpponent(player);
    const removeId = chooseBestRemovalNode(board, opp);
    if (removeId !== undefined) {
      board[removeId] = null;
    }
  }

  return { board, piecesInHand };
}

function simulateMove(
  state: SearchState,
  from: number,
  to: number,
  player: Player
): SearchState {
  const board = [...state.board];
  board[from] = null;
  board[to] = player;

  if (getFormedMillsAtNode(board, to, player).length > 0) {
    const opp = getOpponent(player);
    const removeId = chooseBestRemovalNode(board, opp);
    if (removeId !== undefined) {
      board[removeId] = null;
    }
  }

  return { board, piecesInHand: state.piecesInHand };
}

function isTerminalSearchState(
  state: SearchState,
  turn: Player
): Player | null {
  const opp = getOpponent(turn);
  const turnTotal =
    countPiecesOnBoard(state.board, turn) + state.piecesInHand[turn];
  const oppTotal =
    countPiecesOnBoard(state.board, opp) + state.piecesInHand[opp];

  if (turnTotal < 3) return opp;
  if (oppTotal < 3) return turn;

  const stillPlacing = state.piecesInHand[1] > 0 || state.piecesInHand[2] > 0;
  if (!stillPlacing && !hasAnyLegalMove(state.board, turn, state.piecesInHand)) {
    return opp;
  }
  return null;
}

interface TTEntry {
  val: number;
  flag: 'EXACT' | 'LOWER' | 'UPPER';
}

function minimax(
  state: SearchState,
  depth: number,
  alpha: number,
  beta: number,
  turn: Player,
  aiPlayer: Player,
  tt: Map<string, TTEntry>
): number {
  const winner = isTerminalSearchState(state, turn);
  if (winner !== null) {
    return winner === aiPlayer ? 50000 + depth * 120 : -50000 - depth * 120;
  }
  if (depth === 0) {
    return evaluateBoard(state.board, state.piecesInHand, aiPlayer);
  }

  const origAlpha = alpha;
  const key = makeStateKey(state, turn, depth);
  const cached = tt.get(key);
  if (cached) {
    if (cached.flag === 'EXACT') return cached.val;
    if (cached.flag === 'LOWER') alpha = Math.max(alpha, cached.val);
    else if (cached.flag === 'UPPER') beta = Math.min(beta, cached.val);
    if (alpha >= beta) return cached.val;
  }

  const isMax = turn === aiPlayer;
  const nextTurn = getOpponent(turn);
  const stillPlacing = state.piecesInHand[1] > 0 || state.piecesInHand[2] > 0;
  let bestVal = isMax ? -Infinity : Infinity;

  if (stillPlacing && state.piecesInHand[turn] > 0) {
    const empty = getAllEmptyNodes(state.board);
    const ordered = empty
      .map((nodeId) => {
        const testBoard = [...state.board];
        testBoard[nodeId] = turn;
        let priority = HUB_WEIGHTS[nodeId] ?? 2;
        if (getFormedMillsAtNode(testBoard, nodeId, turn).length > 0) {
          priority += 140;
        }
        testBoard[nodeId] = nextTurn;
        if (getFormedMillsAtNode(testBoard, nodeId, nextTurn).length > 0) {
          priority += 95;
        }
        return { nodeId, priority };
      })
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 11);

    for (const { nodeId } of ordered) {
      const nextState = simulatePlacement(state, nodeId, turn);
      const val = minimax(
        nextState,
        depth - 1,
        alpha,
        beta,
        nextTurn,
        aiPlayer,
        tt
      );
      if (isMax) {
        bestVal = Math.max(bestVal, val);
        alpha = Math.max(alpha, val);
      } else {
        bestVal = Math.min(bestVal, val);
        beta = Math.min(beta, val);
      }
      if (beta <= alpha) break;
    }
  } else {
    const moves = getAllLegalMoves(state.board, turn);
    if (moves.length === 0) {
      return isMax ? -50000 - depth * 120 : 50000 + depth * 120;
    }

    const orderedMoves = moves
      .map((move) => {
        const testBoard = [...state.board];
        testBoard[move.from] = null;
        testBoard[move.to] = turn;
        let priority = HUB_WEIGHTS[move.to] ?? 2;
        if (getFormedMillsAtNode(testBoard, move.to, turn).length > 0) {
          priority += 150;
        }
        if (isNodeInMill(state.board, move.from, turn)) {
          priority += 25;
        }
        // Check if destination blocks an opponent mill
        testBoard[move.to] = nextTurn;
        if (getFormedMillsAtNode(testBoard, move.to, nextTurn).length > 0) {
          priority += 65;
        }
        return { move, priority };
      })
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 16);

    for (const { move } of orderedMoves) {
      const nextState = simulateMove(state, move.from, move.to, turn);
      const val = minimax(
        nextState,
        depth - 1,
        alpha,
        beta,
        nextTurn,
        aiPlayer,
        tt
      );
      if (isMax) {
        bestVal = Math.max(bestVal, val);
        alpha = Math.max(alpha, val);
      } else {
        bestVal = Math.min(bestVal, val);
        beta = Math.min(beta, val);
      }
      if (beta <= alpha) break;
    }
  }

  if (tt.size < 12000) {
    let flag: TTEntry['flag'] = 'EXACT';
    if (bestVal <= origAlpha) flag = 'UPPER';
    else if (bestVal >= beta) flag = 'LOWER';
    tt.set(key, { val: bestVal, flag });
  }

  return bestVal;
}

export function chooseAIPlacement(
  state: GameState,
  difficulty: AIDifficulty
): number | null {
  const aiPlayer = state.currentTurn;
  const humanPlayer = getOpponent(aiPlayer);
  const empty = getAllEmptyNodes(state.board);
  if (empty.length === 0) return null;

  if (difficulty === 'EASY') {
    const millNodes = empty.filter((nodeId) => {
      const b = [...state.board];
      b[nodeId] = aiPlayer;
      return getFormedMillsAtNode(b, nodeId, aiPlayer).length > 0;
    });
    if (millNodes.length > 0 && Math.random() < 0.55) {
      return pickRandom(millNodes);
    }
    const blockNodes = empty.filter((nodeId) => {
      const b = [...state.board];
      b[nodeId] = humanPlayer;
      return getFormedMillsAtNode(b, nodeId, humanPlayer).length > 0;
    });
    if (blockNodes.length > 0 && Math.random() < 0.35) {
      return pickRandom(blockNodes);
    }
    return pickRandom(empty);
  }

  const baseState: SearchState = {
    board: state.board,
    piecesInHand: state.piecesInHand,
  };
  const tt = new Map<string, TTEntry>();

  if (difficulty === 'MEDIUM') {
    // 2-ply tactical search
    let bestScore = -Infinity;
    let bestNodes: number[] = [];

    for (const nodeId of empty) {
      const nextState = simulatePlacement(baseState, nodeId, aiPlayer);
      const val = minimax(
        nextState,
        1,
        -Infinity,
        Infinity,
        humanPlayer,
        aiPlayer,
        tt
      );
      if (val > bestScore) {
        bestScore = val;
        bestNodes = [nodeId];
      } else if (val === bestScore) {
        bestNodes.push(nodeId);
      }
    }

    return pickRandom(bestNodes);
  }

  // HARD: 3-to-4 ply deep lookahead with transposition table
  const depth = empty.length <= 12 ? 3 : 2;
  let bestScore = -Infinity;
  let bestNodes: number[] = [];

  // Order root candidates so alpha-beta prunes early
  const orderedRoot = empty
    .map((nodeId) => {
      const testBoard = [...state.board];
      testBoard[nodeId] = aiPlayer;
      let priority = HUB_WEIGHTS[nodeId] ?? 2;
      if (getFormedMillsAtNode(testBoard, nodeId, aiPlayer).length > 0) {
        priority += 150;
      }
      testBoard[nodeId] = humanPlayer;
      if (getFormedMillsAtNode(testBoard, nodeId, humanPlayer).length > 0) {
        priority += 95;
      }
      return { nodeId, priority };
    })
    .sort((a, b) => b.priority - a.priority);

  let alpha = -Infinity;
  for (const { nodeId } of orderedRoot) {
    const nextState = simulatePlacement(baseState, nodeId, aiPlayer);
    const val = minimax(
      nextState,
      depth,
      alpha,
      Infinity,
      humanPlayer,
      aiPlayer,
      tt
    );
    if (val > bestScore) {
      bestScore = val;
      bestNodes = [nodeId];
      alpha = Math.max(alpha, val);
    } else if (val === bestScore) {
      bestNodes.push(nodeId);
    }
  }

  return pickRandom(bestNodes);
}

export function chooseAIMove(
  state: GameState,
  difficulty: AIDifficulty
): AIMovePair | null {
  const aiPlayer = state.currentTurn;
  const humanPlayer = getOpponent(aiPlayer);
  const moves = getAllLegalMoves(state.board, aiPlayer);
  if (moves.length === 0) return null;

  if (difficulty === 'EASY') {
    const millMoves = moves.filter((move) => {
      const b = [...state.board];
      b[move.from] = null;
      b[move.to] = aiPlayer;
      return getFormedMillsAtNode(b, move.to, aiPlayer).length > 0;
    });
    if (millMoves.length > 0 && Math.random() < 0.6) {
      return pickRandom(millMoves);
    }
    return pickRandom(moves);
  }

  const baseState: SearchState = {
    board: state.board,
    piecesInHand: state.piecesInHand,
  };
  const tt = new Map<string, TTEntry>();

  if (difficulty === 'MEDIUM') {
    // 2-ply lookahead
    let bestScore = -Infinity;
    let bestMoves: AIMovePair[] = [];

    for (const move of moves) {
      const nextState = simulateMove(baseState, move.from, move.to, aiPlayer);
      const val = minimax(
        nextState,
        1,
        -Infinity,
        Infinity,
        humanPlayer,
        aiPlayer,
        tt
      );
      if (val > bestScore) {
        bestScore = val;
        bestMoves = [move];
      } else if (val === bestScore) {
        bestMoves.push(move);
      }
    }

    return pickRandom(bestMoves);
  }

  // HARD: 4-ply alpha-beta (or 5-ply when fewer moves remain) with move ordering & TT
  const depth = moves.length <= 10 ? 4 : 3;
  const orderedRoot = moves
    .map((move) => {
      const testBoard = [...state.board];
      testBoard[move.from] = null;
      testBoard[move.to] = aiPlayer;
      let priority = HUB_WEIGHTS[move.to] ?? 2;
      if (getFormedMillsAtNode(testBoard, move.to, aiPlayer).length > 0) {
        priority += 160;
      }
      if (isNodeInMill(state.board, move.from, aiPlayer)) {
        priority += 25;
      }
      return { move, priority };
    })
    .sort((a, b) => b.priority - a.priority);

  let bestScore = -Infinity;
  let bestMoves: AIMovePair[] = [];
  let alpha = -Infinity;

  for (const { move } of orderedRoot) {
    const nextState = simulateMove(baseState, move.from, move.to, aiPlayer);
    const val = minimax(
      nextState,
      depth,
      alpha,
      Infinity,
      humanPlayer,
      aiPlayer,
      tt
    );
    if (val > bestScore) {
      bestScore = val;
      bestMoves = [move];
      alpha = Math.max(alpha, val);
    } else if (val === bestScore) {
      bestMoves.push(move);
    }
  }

  return pickRandom(bestMoves);
}

export function chooseAIRemoval(
  state: GameState,
  difficulty: AIDifficulty
): number | null {
  const aiPlayer = state.currentTurn;
  const humanPlayer = getOpponent(aiPlayer);
  const removable = getRemovableNodes(state.board, humanPlayer);
  if (removable.length === 0) return null;

  if (difficulty === 'EASY') {
    return pickRandom(removable);
  }

  return chooseBestRemovalNode(state.board, humanPlayer);
}
