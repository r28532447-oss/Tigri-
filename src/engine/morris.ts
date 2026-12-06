import {
  BoardNode,
  CellOwner,
  GameState,
  MoveRecord,
  Player,
  SoundEvent,
} from '../types/game';

/**
 * Standard 24 intersections of a Nine Men's Morris board
 * mapped onto a 7x7 coordinate grid (0..6, 0..6).
 */
export const BOARD_NODES: BoardNode[] = [
  // Outer square (0..7)
  { id: 0, gx: 0, gy: 0, label: 'A7' },
  { id: 1, gx: 3, gy: 0, label: 'D7' },
  { id: 2, gx: 6, gy: 0, label: 'G7' },
  { id: 3, gx: 6, gy: 3, label: 'G4' },
  { id: 4, gx: 6, gy: 6, label: 'G1' },
  { id: 5, gx: 3, gy: 6, label: 'D1' },
  { id: 6, gx: 0, gy: 6, label: 'A1' },
  { id: 7, gx: 0, gy: 3, label: 'A4' },

  // Middle square (8..15)
  { id: 8, gx: 1, gy: 1, label: 'B6' },
  { id: 9, gx: 3, gy: 1, label: 'D6' },
  { id: 10, gx: 5, gy: 1, label: 'F6' },
  { id: 11, gx: 5, gy: 3, label: 'F4' },
  { id: 12, gx: 5, gy: 5, label: 'F2' },
  { id: 13, gx: 3, gy: 5, label: 'D2' },
  { id: 14, gx: 1, gy: 5, label: 'B2' },
  { id: 15, gx: 1, gy: 3, label: 'B4' },

  // Inner square (16..23)
  { id: 16, gx: 2, gy: 2, label: 'C5' },
  { id: 17, gx: 3, gy: 2, label: 'D5' },
  { id: 18, gx: 4, gy: 2, label: 'E5' },
  { id: 19, gx: 4, gy: 3, label: 'E4' },
  { id: 20, gx: 4, gy: 4, label: 'E3' },
  { id: 21, gx: 3, gy: 4, label: 'D3' },
  { id: 22, gx: 2, gy: 4, label: 'C3' },
  { id: 23, gx: 2, gy: 3, label: 'C4' },
];

/**
 * Adjacency connections strictly along orthogonal board lines (no diagonals).
 */
export const ADJACENCY: Record<number, number[]> = {
  0: [1, 7],
  1: [0, 2, 9],
  2: [1, 3],
  3: [2, 4, 11],
  4: [3, 5],
  5: [4, 6, 13],
  6: [5, 7],
  7: [6, 0, 15],

  8: [9, 15],
  9: [8, 10, 1, 17],
  10: [9, 11],
  11: [10, 12, 3, 19],
  12: [11, 13],
  13: [12, 14, 5, 21],
  14: [13, 15],
  15: [14, 8, 7, 23],

  16: [17, 23],
  17: [16, 18, 9],
  18: [17, 19],
  19: [18, 20, 11],
  20: [19, 21],
  21: [20, 22, 13],
  22: [21, 23],
  23: [22, 16, 15],
};

/**
 * Unique undirected edges for rendering connecting lines cleanly.
 */
export const BOARD_EDGES: [number, number][] = (() => {
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const [fromStr, neighbors] of Object.entries(ADJACENCY)) {
    const from = Number(fromStr);
    for (const to of neighbors) {
      const a = Math.min(from, to);
      const b = Math.max(from, to);
      const key = `${a}-${b}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([a, b]);
      }
    }
  }
  return edges;
})();

/**
 * All 16 possible 3-in-a-row mills on a Nine Men's Morris board.
 */
export const MILLS: [number, number, number][] = [
  // Outer square
  [0, 1, 2],
  [2, 3, 4],
  [4, 5, 6],
  [6, 7, 0],
  // Middle square
  [8, 9, 10],
  [10, 11, 12],
  [12, 13, 14],
  [14, 15, 8],
  // Inner square
  [16, 17, 18],
  [18, 19, 20],
  [20, 21, 22],
  [22, 23, 16],
  // Cross-square midlines
  [1, 9, 17],
  [3, 11, 19],
  [5, 13, 21],
  [7, 15, 23],
];

export function createInitialState(): GameState {
  return {
    board: Array<CellOwner>(24).fill(null),
    currentTurn: 1,
    phase: 'PLACING',
    piecesInHand: { 1: 9, 2: 9 },
    selectedNode: null,
    lastActionNode: null,
    lastMovedFromNode: null,
    highlightedMills: [],
    winner: null,
    winReason: null,
    moveCount: 0,
    millsFormed: { 1: 0, 2: 0 },
    captures: { 1: 0, 2: 0 },
    statusMessage: null,
    history: [],
  };
}

export function getOpponent(player: Player): Player {
  return player === 1 ? 2 : 1;
}

export function countPiecesOnBoard(board: CellOwner[], player: Player): number {
  let count = 0;
  for (const cell of board) {
    if (cell === player) count++;
  }
  return count;
}

export function getFormedMillsAtNode(
  board: CellOwner[],
  nodeId: number,
  player: Player
): number[][] {
  return MILLS.filter(
    (mill) =>
      mill.includes(nodeId) && mill.every((idx) => board[idx] === player)
  );
}

export function isNodeInMill(
  board: CellOwner[],
  nodeId: number,
  player: Player
): boolean {
  return getFormedMillsAtNode(board, nodeId, player).length > 0;
}

/**
 * Standard Nine Men's Morris rule:
 * You cannot remove an opponent's piece that is part of a mill,
 * UNLESS all of the opponent's pieces on the board are currently in mills.
 */
export function getRemovableNodes(
  board: CellOwner[],
  opponent: Player
): number[] {
  const opponentNodes: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === opponent) opponentNodes.push(i);
  }

  const nonMillNodes = opponentNodes.filter(
    (id) => !isNodeInMill(board, id, opponent)
  );

  return nonMillNodes.length > 0 ? nonMillNodes : opponentNodes;
}

/**
 * Returns only adjacent empty intersections directly connected by a board line.
 * Diagonal and disconnected moves are never allowed.
 */
export function getValidDestinations(
  board: CellOwner[],
  fromNode: number,
  player: Player
): number[] {
  if (board[fromNode] !== player) return [];
  return ADJACENCY[fromNode].filter((neighbor) => board[neighbor] === null);
}

export function hasAnyLegalMove(
  board: CellOwner[],
  player: Player,
  piecesInHand: Record<Player, number>
): boolean {
  if (piecesInHand[player] > 0) {
    return board.some((cell) => cell === null);
  }

  for (let i = 0; i < board.length; i++) {
    if (board[i] === player) {
      if (getValidDestinations(board, i, player).length > 0) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Rule 8: Returns true when a player has 0 pieces in hand, exactly 3 pieces
 * remaining on the board, and all 3 pieces form a completed 3-in-a-row line.
 */
export function isThreePieceCompletedLineState(
  board: CellOwner[],
  player: Player,
  piecesInHand: Record<Player, number>
): boolean {
  if (piecesInHand[player] > 0) return false;
  const nodes: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === player) nodes.push(i);
  }
  if (nodes.length !== 3) return false;
  return MILLS.some(
    (mill) =>
      mill[0] === nodes[0] && mill[1] === nodes[1] && mill[2] === nodes[2]
  ) || MILLS.some((mill) => nodes.every((n) => mill.includes(n)));
}

function advanceTurnAfterAction(
  board: CellOwner[],
  previousPlayer: Player,
  piecesInHand: Record<Player, number>,
  partial: Omit<
    GameState,
    'board' | 'currentTurn' | 'phase' | 'piecesInHand' | 'winner' | 'winReason'
  >
): { state: GameState; sound: SoundEvent } {
  const nextPlayer = getOpponent(previousPlayer);

  const nextOnBoard = countPiecesOnBoard(board, nextPlayer);
  const nextTotalRemaining = piecesInHand[nextPlayer] + nextOnBoard;

  // If a player has zero pieces remaining on the board (and none left to place), they lose immediately
  if (piecesInHand[nextPlayer] === 0 && nextOnBoard === 0) {
    return {
      state: {
        ...partial,
        board,
        piecesInHand,
        currentTurn: previousPlayer,
        phase: 'GAME_OVER',
        winner: previousPlayer,
        winReason: 'ZERO_PIECES',
        selectedNode: null,
        statusMessage: `Player ${previousPlayer} wins!`,
      },
      sound: 'win',
    };
  }

  // Standard Nine Men's Morris rule: fewer than 3 total pieces remaining loses
  if (nextTotalRemaining < 3) {
    return {
      state: {
        ...partial,
        board,
        piecesInHand,
        currentTurn: previousPlayer,
        phase: 'GAME_OVER',
        winner: previousPlayer,
        winReason: 'FEWER_THAN_THREE',
        selectedNode: null,
        statusMessage: `Player ${previousPlayer} wins!`,
      },
      sound: 'win',
    };
  }

  const stillPlacing = piecesInHand[1] > 0 || piecesInHand[2] > 0;
  if (!stillPlacing) {
    // Placement phase has ended; verify nextPlayer has at least one legal adjacent move
    if (!hasAnyLegalMove(board, nextPlayer, piecesInHand)) {
      return {
        state: {
          ...partial,
          board,
          piecesInHand,
          currentTurn: previousPlayer,
          phase: 'GAME_OVER',
          winner: previousPlayer,
          winReason: 'NO_LEGAL_MOVES',
          selectedNode: null,
          statusMessage: `Player ${previousPlayer} wins!`,
        },
        sound: 'win',
      };
    }

    return {
      state: {
        ...partial,
        board,
        piecesInHand,
        currentTurn: nextPlayer,
        phase: 'MOVING',
        winner: null,
        winReason: null,
        selectedNode: null,
      },
      sound: partial.statusMessage ? 'remove' : 'move',
    };
  }

  return {
    state: {
      ...partial,
      board,
      piecesInHand,
      currentTurn: nextPlayer,
      phase: 'PLACING',
      winner: null,
      winReason: null,
      selectedNode: null,
    },
    sound: partial.statusMessage ? 'remove' : 'place',
  };
}

export interface StepResult {
  state: GameState;
  sound: SoundEvent | null;
}

export function applyNodeClick(state: GameState, nodeId: number): StepResult {
  if (state.phase === 'GAME_OVER') {
    return { state, sound: null };
  }

  const player = state.currentTurn;
  const opponent = getOpponent(player);

  // 1. REMOVING PHASE (after forming a 3-in-a-row mill)
  if (state.phase === 'REMOVING') {
    if (state.board[nodeId] !== opponent) {
      return {
        state: {
          ...state,
          statusMessage: `Tap one of Player ${opponent}'s pieces to remove it.`,
        },
        sound: 'invalid',
      };
    }

    const removable = getRemovableNodes(state.board, opponent);
    if (!removable.includes(nodeId)) {
      return {
        state: {
          ...state,
          statusMessage:
            'Protected in a 3-in-a-row mill. Choose an unshielded piece.',
        },
        sound: 'invalid',
      };
    }

    const newBoard = [...state.board];
    newBoard[nodeId] = null;

    const record: MoveRecord = {
      id: (state.history[0]?.id ?? 0) + 1,
      player,
      action: 'REMOVE',
      to: BOARD_NODES[nodeId].label,
    };

    const result = advanceTurnAfterAction(
      newBoard,
      player,
      state.piecesInHand,
      {
        selectedNode: null,
        lastActionNode: nodeId,
        lastMovedFromNode: null,
        highlightedMills: [],
        moveCount: state.moveCount,
        millsFormed: state.millsFormed,
        captures: {
          ...state.captures,
          [player]: state.captures[player] + 1,
        },
        statusMessage: `Removed Player ${opponent}'s piece at ${BOARD_NODES[nodeId].label}.`,
        history: [record, ...state.history].slice(0, 30),
      }
    );

    return {
      state: result.state,
      sound: result.state.phase === 'GAME_OVER' ? 'win' : 'remove',
    };
  }

  // 2. PLACING PHASE (strictly blocked once both players have placed 9 pieces)
  if (state.phase === 'PLACING') {
    if (state.piecesInHand[player] <= 0) {
      return { state, sound: 'invalid' };
    }

    if (state.board[nodeId] !== null) {
      return {
        state: {
          ...state,
          statusMessage: 'That point is occupied. Tap an empty intersection.',
        },
        sound: 'invalid',
      };
    }

    const newBoard = [...state.board];
    newBoard[nodeId] = player;

    const newHand: Record<Player, number> = {
      ...state.piecesInHand,
      [player]: state.piecesInHand[player] - 1,
    };

    const formedMills = getFormedMillsAtNode(newBoard, nodeId, player);
    const record: MoveRecord = {
      id: (state.history[0]?.id ?? 0) + 1,
      player,
      action: 'PLACE',
      to: BOARD_NODES[nodeId].label,
      formedMill: formedMills.length > 0,
    };

    if (formedMills.length > 0) {
      return {
        state: {
          ...state,
          board: newBoard,
          piecesInHand: newHand,
          phase: 'REMOVING',
          selectedNode: null,
          lastActionNode: nodeId,
          lastMovedFromNode: null,
          highlightedMills: formedMills,
          moveCount: state.moveCount + 1,
          millsFormed: {
            ...state.millsFormed,
            [player]: state.millsFormed[player] + formedMills.length,
          },
          statusMessage: `3 in a row! Tap a Player ${opponent} piece to remove.`,
          history: [record, ...state.history].slice(0, 30),
        },
        sound: 'mill',
      };
    }

    const result = advanceTurnAfterAction(newBoard, player, newHand, {
      selectedNode: null,
      lastActionNode: nodeId,
      lastMovedFromNode: null,
      highlightedMills: [],
      moveCount: state.moveCount + 1,
      millsFormed: state.millsFormed,
      captures: state.captures,
      statusMessage: null,
      history: [record, ...state.history].slice(0, 30),
    });

    return {
      state: result.state,
      sound: result.state.phase === 'GAME_OVER' ? 'win' : 'place',
    };
  }

  // 3. MOVING PHASE (adjacent connected empty positions only; no diagonal/disconnected moves)
  if (state.phase === 'MOVING') {
    const clickedOwner = state.board[nodeId];

    // Selecting, switching, or deselecting one of current player's own pieces
    if (clickedOwner === player) {
      if (state.selectedNode === nodeId) {
        return {
          state: {
            ...state,
            selectedNode: null,
            statusMessage: null,
          },
          sound: 'select',
        };
      }

      const validDests = getValidDestinations(state.board, nodeId, player);

      return {
        state: {
          ...state,
          selectedNode: nodeId,
          statusMessage:
            validDests.length === 0
              ? 'This piece is blocked. Select another piece.'
              : null,
        },
        sound: 'select',
      };
    }

    // Attempting to move selected piece to an empty intersection
    if (clickedOwner === null && state.selectedNode !== null) {
      const validDests = getValidDestinations(
        state.board,
        state.selectedNode,
        player
      );

      if (!validDests.includes(nodeId)) {
        return {
          state: {
            ...state,
            statusMessage:
              'Invalid move. Move only to an adjacent empty position along a board line.',
          },
          sound: 'invalid',
        };
      }

      const fromNode = state.selectedNode;
      const newBoard = [...state.board];
      newBoard[fromNode] = null;
      newBoard[nodeId] = player;

      const formedMills = getFormedMillsAtNode(newBoard, nodeId, player);
      const record: MoveRecord = {
        id: (state.history[0]?.id ?? 0) + 1,
        player,
        action: 'MOVE',
        from: BOARD_NODES[fromNode].label,
        to: BOARD_NODES[nodeId].label,
        formedMill: formedMills.length > 0,
      };

      if (formedMills.length > 0) {
        return {
          state: {
            ...state,
            board: newBoard,
            phase: 'REMOVING',
            selectedNode: null,
            lastActionNode: nodeId,
            lastMovedFromNode: fromNode,
            highlightedMills: formedMills,
            moveCount: state.moveCount + 1,
            millsFormed: {
              ...state.millsFormed,
              [player]: state.millsFormed[player] + formedMills.length,
            },
            statusMessage: `3 in a row! Tap a Player ${opponent} piece to remove.`,
            history: [record, ...state.history].slice(0, 30),
          },
          sound: 'mill',
        };
      }

      const result = advanceTurnAfterAction(
        newBoard,
        player,
        state.piecesInHand,
        {
          selectedNode: null,
          lastActionNode: nodeId,
          lastMovedFromNode: fromNode,
          highlightedMills: [],
          moveCount: state.moveCount + 1,
          millsFormed: state.millsFormed,
          captures: state.captures,
          statusMessage: null,
          history: [record, ...state.history].slice(0, 30),
        }
      );

      return {
        state: result.state,
        sound: result.state.phase === 'GAME_OVER' ? 'win' : 'move',
      };
    }

    return {
      state: {
        ...state,
        statusMessage:
          state.selectedNode === null
            ? `Select one of Player ${player}'s pieces first.`
            : 'Tap a highlighted adjacent empty point to move there.',
      },
      sound: 'invalid',
    };
  }

  return { state, sound: null };
}
