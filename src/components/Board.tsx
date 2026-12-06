import React from 'react';
import {
  BOARD_EDGES,
  BOARD_NODES,
  getOpponent,
  getRemovableNodes,
  getValidDestinations,
} from '../engine/morris';
import { GameState } from '../types/game';

interface BoardProps {
  state: GameState;
  onNodeClick: (nodeId: number) => void;
}

const VIEWBOX_SIZE = 700;
const PADDING = 66;
const GRID_STEP = (VIEWBOX_SIZE - PADDING * 2) / 6;

function toSvgCoord(gridVal: number): number {
  return PADDING + gridVal * GRID_STEP;
}

export const Board: React.FC<BoardProps> = ({ state, onNodeClick }) => {
  const {
    board,
    currentTurn,
    phase,
    selectedNode,
    lastActionNode,
    lastMovedFromNode,
    highlightedMills,
  } = state;

  const validDestinations =
    phase === 'MOVING' && selectedNode !== null
      ? getValidDestinations(board, selectedNode, currentTurn)
      : [];

  const removableNodes =
    phase === 'REMOVING'
      ? getRemovableNodes(board, getOpponent(currentTurn))
      : [];

  const opponent = getOpponent(currentTurn);

  return (
    <div className="relative w-full aspect-square select-none touch-manipulation">
      {/* Outer crafted walnut frame */}
      <div
        className="w-full h-full rounded-[24px] sm:rounded-[28px] p-2 sm:p-3 bg-gradient-to-br from-[#3a2c20] via-[#2b2016] to-[#1e160f] shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,235,205,0.16)] border border-[#4d3b2b]"
        role="region"
        aria-label="Nine Men's Morris game board"
      >
        {/* Inner warm maple / sandstone playing field */}
        <div className="w-full h-full rounded-[18px] sm:rounded-[20px] overflow-hidden shadow-[inset_0_2px_8px_rgba(40,26,14,0.28)] border border-[#c9b79c]/60">
          <svg
            viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
            className="w-full h-full block"
          >
            <defs>
              {/* Warm tactile board surface */}
              <radialGradient id="boardSurface" cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor="#F8F2E6" />
                <stop offset="65%" stopColor="#EFE5D2" />
                <stop offset="100%" stopColor="#E4D6BD" />
              </radialGradient>

              {/* Player 1 Crimson Piece */}
              <radialGradient id="p1Gradient" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#F26450" />
                <stop offset="55%" stopColor="#C93725" />
                <stop offset="100%" stopColor="#8F1F13" />
              </radialGradient>

              {/* Player 2 Cobalt-Slate Piece */}
              <radialGradient id="p2Gradient" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#4F86EE" />
                <stop offset="55%" stopColor="#234CA3" />
                <stop offset="100%" stopColor="#122B66" />
              </radialGradient>

              {/* Soft drop shadow for pieces */}
              <filter
                id="pieceShadow"
                x="-30%"
                y="-30%"
                width="160%"
                height="160%"
              >
                <feDropShadow
                  dx="0"
                  dy="4"
                  stdDeviation="4"
                  floodColor="#1B120B"
                  floodOpacity="0.34"
                />
              </filter>

              <filter
                id="selectedShadow"
                x="-40%"
                y="-40%"
                width="180%"
                height="180%"
              >
                <feDropShadow
                  dx="0"
                  dy="7"
                  stdDeviation="6"
                  floodColor="#1B120B"
                  floodOpacity="0.45"
                />
              </filter>
            </defs>

            {/* Board background */}
            <rect
              x="0"
              y="0"
              width={VIEWBOX_SIZE}
              height={VIEWBOX_SIZE}
              fill="url(#boardSurface)"
            />

            {/* Subtle decorative inlaid border line */}
            <rect
              x="22"
              y="22"
              width={VIEWBOX_SIZE - 44}
              height={VIEWBOX_SIZE - 44}
              rx="14"
              fill="none"
              stroke="#B7A384"
              strokeWidth="1.5"
              opacity="0.55"
            />

            {/* Base board connection lines */}
            <g stroke="#49392B" strokeWidth="6.5" strokeLinecap="round">
              {BOARD_EDGES.map(([a, b]) => {
                const nA = BOARD_NODES[a];
                const nB = BOARD_NODES[b];
                return (
                  <line
                    key={`edge-${a}-${b}`}
                    x1={toSvgCoord(nA.gx)}
                    y1={toSvgCoord(nA.gy)}
                    x2={toSvgCoord(nB.gx)}
                    y2={toSvgCoord(nB.gy)}
                  />
                );
              })}
            </g>

            {/* Valid adjacent move path hints when a piece is selected */}
            {phase === 'MOVING' && selectedNode !== null && (
              <g
                stroke="#0F9F6E"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.55"
              >
                {validDestinations.map((destId) => {
                  const nFrom = BOARD_NODES[selectedNode];
                  const nTo = BOARD_NODES[destId];
                  return (
                    <line
                      key={`valid-edge-${selectedNode}-${destId}`}
                      x1={toSvgCoord(nFrom.gx)}
                      y1={toSvgCoord(nFrom.gy)}
                      x2={toSvgCoord(nTo.gx)}
                      y2={toSvgCoord(nTo.gy)}
                    />
                  );
                })}
              </g>
            )}

            {/* Highlighted newly formed 3-in-a-row mill lines */}
            {highlightedMills.map((mill, idx) => {
              const n0 = BOARD_NODES[mill[0]];
              const n2 = BOARD_NODES[mill[2]];
              return (
                <line
                  key={`mill-beam-${idx}`}
                  x1={toSvgCoord(n0.gx)}
                  y1={toSvgCoord(n0.gy)}
                  x2={toSvgCoord(n2.gx)}
                  y2={toSvgCoord(n2.gy)}
                  stroke="#EAB308"
                  strokeWidth="16"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              );
            })}

            {/* Last moved-from origin trail */}
            {lastMovedFromNode !== null &&
              board[lastMovedFromNode] === null && (
                <circle
                  cx={toSvgCoord(BOARD_NODES[lastMovedFromNode].gx)}
                  cy={toSvgCoord(BOARD_NODES[lastMovedFromNode].gy)}
                  r="14"
                  fill="none"
                  stroke="#8A765E"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  opacity="0.7"
                />
              )}

            {/* All 24 intersections: sockets, indicators, pieces, and >=44px hit targets */}
            {BOARD_NODES.map((node) => {
              const cx = toSvgCoord(node.gx);
              const cy = toSvgCoord(node.gy);
              const owner = board[node.id];
              const isSelected = selectedNode === node.id;
              const isValidDest = validDestinations.includes(node.id);
              const isRemovable =
                phase === 'REMOVING' && removableNodes.includes(node.id);
              const isShieldedOpponent =
                phase === 'REMOVING' &&
                owner === opponent &&
                !isRemovable;
              const isJustActed = lastActionNode === node.id && owner !== null;
              const isPlaceable = phase === 'PLACING' && owner === null;
              const isSelectableOwn =
                phase === 'MOVING' && owner === currentTurn;

              let ariaAction = '';
              if (isPlaceable) {
                ariaAction = `Empty point ${node.label}, tap to place piece`;
              } else if (isValidDest) {
                ariaAction = `Valid move destination ${node.label}`;
              } else if (isRemovable) {
                ariaAction = `Opponent piece at ${node.label}, tap to remove`;
              } else if (owner) {
                ariaAction = `Player ${owner} piece at ${node.label}`;
              } else {
                ariaAction = `Empty point ${node.label}`;
              }

              return (
                <g
                  key={node.id}
                  transform={`translate(${cx}, ${cy})`}
                  onClick={() => onNodeClick(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNodeClick(node.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaAction}
                  className="cursor-pointer focus:outline-none group"
                >
                  {/* Recessed board intersection socket */}
                  <circle
                    r="11"
                    fill="#D4C3A6"
                    stroke="#49392B"
                    strokeWidth="3.5"
                  />

                  {/* Subtle hover / placement affordance on empty spots */}
                  {isPlaceable && (
                    <circle
                      r="18"
                      fill={currentTurn === 1 ? '#C93725' : '#234CA3'}
                      opacity="0"
                      className="transition-opacity duration-150 group-hover:opacity-25 group-focus-visible:opacity-35"
                    />
                  )}

                  {/* Valid destination ring during Moving phase */}
                  {isValidDest && (
                    <g className="animate-target-ring">
                      <circle
                        r="23"
                        fill="#10B981"
                        fillOpacity="0.18"
                        stroke="#059669"
                        strokeWidth="3.5"
                      />
                      <circle r="7.5" fill="#059669" />
                    </g>
                  )}

                  {/* Selection halo */}
                  {isSelected && (
                    <circle
                      r="33"
                      fill="#FACC15"
                      fillOpacity="0.24"
                      stroke="#CA8A04"
                      strokeWidth="3.5"
                    />
                  )}

                  {/* Removable target ring */}
                  {isRemovable && (
                    <g className="animate-target-ring">
                      <circle
                        r="34"
                        fill="none"
                        stroke="#EF4444"
                        strokeWidth="3.5"
                        strokeDasharray="7 5"
                      />
                    </g>
                  )}

                  {/* Last placement / move highlight ring */}
                  {isJustActed && !isSelected && !isRemovable && (
                    <circle
                      r="31"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="2.5"
                      opacity="0.7"
                    />
                  )}

                  {/* Game Piece */}
                  {owner !== null && (
                    <g
                      filter={
                        isSelected
                          ? 'url(#selectedShadow)'
                          : 'url(#pieceShadow)'
                      }
                      transform={isSelected ? 'scale(1.13)' : 'scale(1)'}
                      opacity={isShieldedOpponent ? 0.58 : 1}
                      className={`transition-transform duration-150 ease-out ${
                        isJustActed ? 'animate-piece-pop' : ''
                      }`}
                    >
                      {/* Outer rim */}
                      <circle
                        r="26"
                        fill={owner === 1 ? '#7C1A0E' : '#0E214F'}
                      />
                      {/* Main tactile dome */}
                      <circle
                        r="23.5"
                        fill={
                          owner === 1 ? 'url(#p1Gradient)' : 'url(#p2Gradient)'
                        }
                      />
                      {/* Engraved inner ring */}
                      <circle
                        r="16.5"
                        fill="none"
                        stroke={owner === 1 ? '#FDE4E0' : '#DCE8FF'}
                        strokeWidth="1.8"
                        opacity="0.6"
                      />

                      {/* Distinct geometric emblem for non-hue accessibility */}
                      {owner === 1 ? (
                        <polygon
                          points="0,-7.5 7.5,0 0,7.5 -7.5,0"
                          fill="#FFF5F3"
                          opacity="0.92"
                        />
                      ) : (
                        <circle
                          r="6"
                          fill="none"
                          stroke="#EFF5FF"
                          strokeWidth="3"
                          opacity="0.92"
                        />
                      )}

                      {/* Subtle affordance ring on hover for own movable pieces */}
                      {isSelectableOwn && !isSelected && (
                        <circle
                          r="28"
                          fill="none"
                          stroke="#FACC15"
                          strokeWidth="2.5"
                          opacity="0"
                          className="transition-opacity duration-150 group-hover:opacity-75 group-focus-visible:opacity-90"
                        />
                      )}
                    </g>
                  )}

                  {/* Shield marker on protected opponent mill pieces */}
                  {isShieldedOpponent && (
                    <g transform="translate(17, -17)">
                      <circle
                        r="9.5"
                        fill="#27272A"
                        stroke="#E4E4E7"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M-3.5,-2 L0,-4 L3.5,-2 L3.5,1.5 C3.5,3.5 0,5 0,5 C0,5 -3.5,3.5 -3.5,1.5 Z"
                        fill="#E4E4E7"
                      />
                    </g>
                  )}

                  {/* Keyboard focus ring */}
                  <circle
                    r="35"
                    fill="none"
                    stroke="#FACC15"
                    strokeWidth="2.5"
                    className="opacity-0 group-focus-visible:opacity-100"
                  />

                  {/* Invisible generous touch hit area (>=44px on mobile screens) */}
                  <circle r="44" fill="transparent" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
};
