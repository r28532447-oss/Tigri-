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

export interface AIMoveDecision {
  nodeId: number;
}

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
  9: 8,
  10: 3,
  11: 8,
  12: 3,
  13: 8,
  14: 3,
  15: 8,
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
): number {
  let threats = 0;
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
      } else {
        // In moving phase, check if a 3rd piece of `player` (not in this mill) is adjacent to emptyIdx
        const canCompleteNext = ADJACENCY[emptyIdx].some(
          (adj) => board[adj] === player && !mill.includes(adj)
        );
        if (canCompleteNext) {
          threats++;
        }
      }
    }
  }
  return threats;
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

function countMobility(board: CellOwner[], player: Player): number {
  let mobility = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === player) {
      mobility += getValidDestinations(board, i, player).length;
    }
  }
  return mobility;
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
    let score = HUB_WEIGHTS[nodeId] ?? 2;

    // Prefer removing a piece that participates in a 2-in-a-row threat
    for (const mill of MILLS) {
      if (!mill.includes(nodeId)) continue;
      let oppCount = 0;
      let emptyCount = 0;
      for (const idx of mill) {
        if (board[idx] === opponent) oppCount++;
        else if (board[idx] === null) emptyCount++;
      }
      if (oppCount === 2 && emptyCount === 1) {
        score += 40;
      } else if (oppCount === 1 && emptyCount === 2) {
        score += 8;
      }
    }

    // Prefer removing pieces that have high mobility (harder to trap later)
    score += getValidDestinations(board, nodeId, opponent).length * 4;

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

  // Terminal evaluation
  if (humanTotal < 3) return 50000;
  if (aiTotal < 3) return -50000;
  if (!stillPlacing) {
    if (!hasAnyLegalMove(board, humanPlayer, piecesInHand)) return 50000;
    if (!hasAnyLegalMove(board, aiPlayer, piecesInHand)) return -50000;
  }

  let score = 0;

  // 1. Piece count advantage
  score += (aiTotal - humanTotal) * 180;

  // 2. Formed mills
  const aiMills = countCompletedMills(board, aiPlayer);
  const humanMills = countCompletedMills(board, humanPlayer);
  score += (aiMills - humanMills) * 65;

  // 3. Open 2-in-a-row mill threats
  const aiThreats = countOpenMillThreats(board, aiPlayer, stillPlacing);
  const humanThreats = countOpenMillThreats(board, humanPlayer, stillPlacing);
  score += aiThreats * 42 - humanThreats * 48;

  // 4. Mobility & blocked pieces
  const aiMob = countMobility(board, aiPlayer);
  const humanMob = countMobility(board, humanPlayer);
  score += (aiMob - humanMob) * (stillPlacing ? 4 : 11);

  // 5. Strategic hub control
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

function minimax(
  state: SearchState,
  depth: number,
  alpha: number,
  beta: number,
  turn: Player,
  aiPlayer: Player
): number {
  const winner = isTerminalSearchState(state, turn);
  if (winner !== null) {
    return winner === aiPlayer ? 50000 + depth * 100 : -50000 - depth * 100;
  }
  if (depth === 0) {
    return evaluateBoard(state.board, state.piecesInHand, aiPlayer);
  }

  const isMax = turn === aiPlayer;
  const nextTurn = getOpponent(turn);
  const stillPlacing = state.piecesInHand[1] > 0 || state.piecesInHand[2] > 0;

  if (stillPlacing && state.piecesInHand[turn] > 0) {
    const empty = getAllEmptyNodes(state.board);
    // Order empty nodes: immediate mills first, then opponent-mill blocks, then hubs
    const ordered = empty
      .map((nodeId) => {
        const testBoard = [...state.board];
        testBoard[nodeId] = turn;
        let priority = HUB_WEIGHTS[nodeId] ?? 2;
        if (getFormedMillsAtNode(testBoard, nodeId, turn).length > 0) {
          priority += 100;
        }
        testBoard[nodeId] = nextTurn;
        if (getFormedMillsAtNode(testBoard, nodeId, nextTurn).length > 0) {
          priority += 60;
        }
        return { nodeId, priority };
      })
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 12);

    if (isMax) {
      let best = -Infinity;
      for (const { nodeId } of ordered) {
        const nextState = simulatePlacement(state, nodeId, turn);
        const val = minimax(nextState, depth - 1, alpha, beta, nextTurn, aiPlayer);
        best = Math.max(best, val);
        alpha = Math.max(alpha, val);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const { nodeId } of ordered) {
        const nextState = simulatePlacement(state, nodeId, turn);
        const val = minimax(nextState, depth - 1, alpha, beta, nextTurn, aiPlayer);
        best = Math.min(best, val);
        beta = Math.min(beta, val);
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  const moves = getAllLegalMoves(state.board, turn);
  if (moves.length === 0) {
    return isMax ? -50000 - depth * 100 : 50000 + depth * 100;
  }

  // Order moves: mill-forming moves first
  const orderedMoves = moves
    .map((move) => {
      const testBoard = [...state.board];
      testBoard[move.from] = null;
      testBoard[move.to] = turn;
      let priority = HUB_WEIGHTS[move.to] ?? 2;
      if (getFormedMillsAtNode(testBoard, move.to, turn).length > 0) {
        priority += 100;
      }
      if (isNodeInMill(state.board, move.from, turn)) {
        priority += 10; // opening an existing mill can set up re-closing
      }
      return { move, priority };
    })
    .sort((a, b) => b.priority - a.priority);

  if (isMax) {
    let best = -Infinity;
    for (const { move } of orderedMoves) {
      const nextState = simulateMove(state, move.from, move.to, turn);
      const val = minimax(nextState, depth - 1, alpha, beta, nextTurn, aiPlayer);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const { move } of orderedMoves) {
      const nextState = simulateMove(state, move.from, move.to, turn);
      const val = minimax(nextState, depth - 1, alpha, beta, nextTurn, aiPlayer);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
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
    // 50% chance to take immediate mill if available
    const millNodes = empty.filter((nodeId) => {
      const b = [...state.board];
      b[nodeId] = aiPlayer;
      return getFormedMillsAtNode(b, nodeId, aiPlayer).length > 0;
    });
    if (millNodes.length > 0 && Math.random() < 0.55) {
      return pickRandom(millNodes);
    }
    // 30% chance to block opponent mill
    const blockNodes = empty.filter((nodeId) => {
      const b = [...state.board];
      b[nodeId] = humanPlayer;
      return getFormedMillsAtNode(b, nodeId, humanPlayer).length > 0;
    });
    if (blockNodes.length > 0 && Math.random() < 0.3) {
      return pickRandom(blockNodes);
    }
    return pickRandom(empty);
  }

  if (difficulty === 'MEDIUM') {
    let bestScore = -Infinity;
    let bestNodes: number[] = [];

    for (const nodeId of empty) {
      const next = simulatePlacement(
        { board: state.board, piecesInHand: state.piecesInHand },
        nodeId,
        aiPlayer
      );
      let score = evaluateBoard(next.board, next.piecesInHand, aiPlayer);

      // Bonus for blocking an immediate opponent mill
      const testHuman = [...state.board];
      testHuman[nodeId] = humanPlayer;
      if (getFormedMillsAtNode(testHuman, nodeId, humanPlayer).length > 0) {
        score += 110;
      }

      if (score > bestScore) {
        bestScore = score;
        bestNodes = [nodeId];
      } else if (score === bestScore) {
        bestNodes.push(nodeId);
      }
    }

    return pickRandom(bestNodes);
  }

  // HARD: 2-ply minimax with alpha-beta pruning
  let bestScore = -Infinity;
  let bestNodes: number[] = [];
  const baseState: SearchState = {
    board: state.board,
    piecesInHand: state.piecesInHand,
  };

  for (const nodeId of empty) {
    const nextState = simulatePlacement(baseState, nodeId, aiPlayer);
    const val = minimax(nextState, 2, -Infinity, Infinity, humanPlayer, aiPlayer);
    if (val > bestScore) {
      bestScore = val;
      bestNodes = [nodeId];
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

  if (difficulty === 'MEDIUM') {
    let bestScore = -Infinity;
    let bestMoves: AIMovePair[] = [];
    const baseState: SearchState = {
      board: state.board,
      piecesInHand: state.piecesInHand,
    };

    for (const move of moves) {
      const nextState = simulateMove(baseState, move.from, move.to, aiPlayer);
      let score = evaluateBoard(nextState.board, nextState.piecesInHand, aiPlayer);

      // Slight bonus if move forms a mill immediately
      const testBoard = [...state.board];
      testBoard[move.from] = null;
      testBoard[move.to] = aiPlayer;
      if (getFormedMillsAtNode(testBoard, move.to, aiPlayer).length > 0) {
        score += 140;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }

    return pickRandom(bestMoves);
  }

  // HARD: 3-ply minimax (or 2-ply if many legal moves)
  const depth = moves.length > 16 ? 2 : 3;
  let bestScore = -Infinity;
  let bestMoves: AIMovePair[] = [];
  const baseState: SearchState = {
    board: state.board,
    piecesInHand: state.piecesInHand,
  };

  for (const move of moves) {
    const nextState = simulateMove(baseState, move.from, move.to, aiPlayer);
    const val = minimax(
      nextState,
      depth,
      -Infinity,
      Infinity,
      humanPlayer,
      aiPlayer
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
