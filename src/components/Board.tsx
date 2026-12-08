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
      {/* Outer Titanium-Obsidian Precision Chassis */}
      <div
        className="w-full h-full rounded-[24px] sm:rounded-[28px] p-2 sm:p-2.5 bg-gradient-to-br from-[#233352] via-[#131E33] to-[#080E1C] shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_1px_rgba(186,230,253,0.22)] border border-sky-300/20"
        role="region"
        aria-label="Nine Men's Morris game board"
      >
        {/* Inner Recessed Carbon-Slate Playing Field */}
        <div className="w-full h-full rounded-[17px] sm:rounded-[20px] overflow-hidden shadow-[inset_0_3px_14px_rgba(2,6,16,0.92)] border border-sky-400/20 bg-[#070D1B]">
          <svg
            viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
            className="w-full h-full block"
          >
            <defs>
              {/* Deep Space Carbon-Slate Board Surface */}
              <radialGradient id="futuristicBoardSurface" cx="50%" cy="46%" r="68%">
                <stop offset="0%" stopColor="#13203B" />
                <stop offset="58%" stopColor="#0B1325" />
                <stop offset="100%" stopColor="#060B16" />
              </radialGradient>

              {/* Subtle architectural board line conduit */}
              <linearGradient id="boardConduit" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="50%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>

              {/* Player 1 — Solar Ruby Titanium Piece */}
              <radialGradient id="p1AlloyOuter" cx="32%" cy="28%" r="74%">
                <stop offset="0%" stopColor="#FDA4AF" />
                <stop offset="28%" stopColor="#F43F5E" />
                <stop offset="72%" stopColor="#BE123C" />
                <stop offset="100%" stopColor="#4C0519" />
              </radialGradient>
              <radialGradient id="p1CoreWell" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#3B0816" />
                <stop offset="100%" stopColor="#140308" />
              </radialGradient>
              <linearGradient id="p1PrismTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="100%" stopColor="#FB7185" />
              </linearGradient>

              {/* Player 2 — Cryo Sapphire Titanium Piece */}
              <radialGradient id="p2AlloyOuter" cx="32%" cy="28%" r="74%">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="28%" stopColor="#38BDF8" />
                <stop offset="72%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#082F49" />
              </radialGradient>
              <radialGradient id="p2CoreWell" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#08203E" />
                <stop offset="100%" stopColor="#030D1E" />
              </radialGradient>
              <linearGradient id="p2PrismRim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F0F9FF" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>

              {/* Soft drop shadow for futuristic alloy pieces */}
              <filter
                id="pieceShadow"
                x="-35%"
                y="-35%"
                width="170%"
                height="170%"
              >
                <feDropShadow
                  dx="0"
                  dy="5"
                  stdDeviation="4.5"
                  floodColor="#02050D"
                  floodOpacity="0.72"
                />
              </filter>

              <filter
                id="selectedShadow"
                x="-45%"
                y="-45%"
                width="190%"
                height="190%"
              >
                <feDropShadow
                  dx="0"
                  dy="7"
                  stdDeviation="6.5"
                  floodColor="#38BDF8"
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
              fill="url(#futuristicBoardSurface)"
            />

            {/* Subtle tactical corner crosshair & geometric inlays */}
            <g stroke="#38BDF8" strokeOpacity="0.14" strokeWidth="1" fill="none">
              <circle cx={VIEWBOX_SIZE / 2} cy={VIEWBOX_SIZE / 2} r="135" strokeDasharray="3 7" />
              <circle cx={VIEWBOX_SIZE / 2} cy={VIEWBOX_SIZE / 2} r="250" strokeDasharray="2 10" />
              <line x1={VIEWBOX_SIZE / 2} y1="22" x2={VIEWBOX_SIZE / 2} y2={VIEWBOX_SIZE - 22} />
              <line x1="22" y1={VIEWBOX_SIZE / 2} x2={VIEWBOX_SIZE - 22} y2={VIEWBOX_SIZE / 2} />
            </g>

            {/* Chamfered inner frame perimeter + precision corner brackets */}
            <rect
              x="22"
              y="22"
              width={VIEWBOX_SIZE - 44}
              height={VIEWBOX_SIZE - 44}
              rx="14"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.2"
              opacity="0.22"
            />
            <g stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.55">
              <path d="M22,48 L22,22 L48,22" />
              <path d="M652,22 L678,22 L678,48" />
              <path d="M22,652 L22,678 L48,678" />
              <path d="M652,678 L678,678 L678,652" />
            </g>

            {/* Recessed outer track shadow */}
            <g stroke="#020612" strokeWidth="10.5" strokeLinecap="round">
              {BOARD_EDGES.map(([a, b]) => {
                const nA = BOARD_NODES[a];
                const nB = BOARD_NODES[b];
                return (
                  <line
                    key={`edge-groove-${a}-${b}`}
                    x1={toSvgCoord(nA.gx)}
                    y1={toSvgCoord(nA.gy)}
                    x2={toSvgCoord(nB.gx)}
                    y2={toSvgCoord(nB.gy)}
                  />
                );
              })}
            </g>

            {/* Metallic titanium board tracks */}
            <g stroke="url(#boardConduit)" strokeWidth="4.5" strokeLinecap="round" opacity="0.88">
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
                stroke="#10B981"
                strokeWidth="6.5"
                strokeLinecap="round"
                opacity="0.78"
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

            {/* Highlighted newly formed 3-in-a-row energy mill beams */}
            {highlightedMills.map((mill, idx) => {
              const n0 = BOARD_NODES[mill[0]];
              const n2 = BOARD_NODES[mill[2]];
              return (
                <g key={`mill-beam-${idx}`}>
                  <line
                    x1={toSvgCoord(n0.gx)}
                    y1={toSvgCoord(n0.gy)}
                    x2={toSvgCoord(n2.gx)}
                    y2={toSvgCoord(n2.gy)}
                    stroke="#F59E0B"
                    strokeWidth="15"
                    strokeLinecap="round"
                    opacity="0.4"
                  />
                  <line
                    x1={toSvgCoord(n0.gx)}
                    y1={toSvgCoord(n0.gy)}
                    x2={toSvgCoord(n2.gx)}
                    y2={toSvgCoord(n2.gy)}
                    stroke="#FDE68A"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </g>
              );
            })}

            {/* Last moved-from origin trail */}
            {lastMovedFromNode !== null &&
              board[lastMovedFromNode] === null && (
                <circle
                  cx={toSvgCoord(BOARD_NODES[lastMovedFromNode].gx)}
                  cy={toSvgCoord(BOARD_NODES[lastMovedFromNode].gy)}
                  r="15"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  opacity="0.55"
                />
              )}

            {/* All 24 intersections: machined sockets, reticles, futuristic gotti, and >=44px hit targets */}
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
                  {/* Machined Titanium Node Socket */}
                  <circle
                    r="12.5"
                    fill="#070D1B"
                    stroke="#64748B"
                    strokeWidth="2.5"
                  />
                  <circle
                    r="7.5"
                    fill="#111C33"
                    stroke="#38BDF8"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  <circle r="2.8" fill="#94A3B8" opacity="0.7" />

                  {/* Subtle holographic placement affordance on empty spots */}
                  {isPlaceable && (
                    <g className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <circle
                        r="19"
                        fill={currentTurn === 1 ? '#F43F5E' : '#38BDF8'}
                        fillOpacity="0.18"
                        stroke={currentTurn === 1 ? '#FB7185' : '#38BDF8'}
                        strokeWidth="1.8"
                        strokeDasharray="5 4"
                      />
                    </g>
                  )}

                  {/* Valid destination target reticle during Moving phase */}
                  {isValidDest && (
                    <g className="animate-target-ring">
                      <circle
                        r="24"
                        fill="#10B981"
                        fillOpacity="0.18"
                        stroke="#34D399"
                        strokeWidth="2.5"
                      />
                      <circle
                        r="17"
                        fill="none"
                        stroke="#6EE7B7"
                        strokeWidth="1.5"
                        strokeDasharray="6 5"
                      />
                      <circle r="6" fill="#34D399" />
                    </g>
                  )}

                  {/* Selected piece tactical lock-on reticle */}
                  {isSelected && (
                    <g>
                      <circle
                        r="34"
                        fill="#FBBF24"
                        fillOpacity="0.14"
                        stroke="#FBBF24"
                        strokeWidth="2.4"
                        strokeDasharray="14 6"
                      />
                      <circle
                        r="29.5"
                        fill="none"
                        stroke="#FEF08A"
                        strokeWidth="1.2"
                        opacity="0.75"
                      />
                    </g>
                  )}

                  {/* Removable opponent piece target reticle */}
                  {isRemovable && (
                    <g className="animate-target-ring">
                      <circle
                        r="35"
                        fill="#EF4444"
                        fillOpacity="0.12"
                        stroke="#FB7185"
                        strokeWidth="2.8"
                        strokeDasharray="8 5"
                      />
                    </g>
                  )}

                  {/* Last placement / move indicator ring */}
                  {isJustActed && !isSelected && !isRemovable && (
                    <circle
                      r="31.5"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeDasharray="10 4"
                      opacity="0.65"
                    />
                  )}

                  {/* Brand-New Futuristic Alloy Core Gotti */}
                  {owner !== null && (
                    <g
                      filter={
                        isSelected
                          ? 'url(#selectedShadow)'
                          : 'url(#pieceShadow)'
                      }
                      transform={isSelected ? 'scale(1.13)' : 'scale(1)'}
                      opacity={isShieldedOpponent ? 0.54 : 1}
                      className={`transition-transform duration-150 ease-out ${
                        isJustActed ? 'animate-piece-pop' : ''
                      }`}
                    >
                      {/* Anodized Obsidian-Titanium Chassis Base */}
                      <circle
                        r="26.5"
                        fill="#09101E"
                        stroke={owner === 1 ? '#FDA4AF' : '#BAE6FD'}
                        strokeOpacity="0.38"
                        strokeWidth="1.4"
                      />

                      {/* Brushed Metallic Alloy Ring */}
                      <circle
                        r="23.5"
                        fill={
                          owner === 1
                            ? 'url(#p1AlloyOuter)'
                            : 'url(#p2AlloyOuter)'
                        }
                      />

                      {/* Precision Segmented Orbital HUD Ring */}
                      <circle
                        r="18.2"
                        fill="none"
                        stroke={owner === 1 ? '#FFE4E6' : '#E0F2FE'}
                        strokeWidth="1.5"
                        strokeDasharray="9 4.5"
                        opacity="0.75"
                      />

                      {/* Recessed Reactor Core Well */}
                      <circle
                        r="13.2"
                        fill={
                          owner === 1
                            ? 'url(#p1CoreWell)'
                            : 'url(#p2CoreWell)'
                        }
                        stroke={owner === 1 ? '#FB7185' : '#38BDF8'}
                        strokeWidth="1.3"
                        strokeOpacity="0.75"
                      />

                      {/* Distinct Geometric Reactor Emblem (Non-Hue Accessible) */}
                      {owner === 1 ? (
                        <g>
                          {/* Player 1: Faceted Solar Ruby Diamond Prism */}
                          <polygon
                            points="0,-8.5 8.5,0 0,8.5 -8.5,0"
                            fill="url(#p1PrismTop)"
                          />
                          <polygon
                            points="0,-8.5 8.5,0 0,0"
                            fill="#FFF1F2"
                            opacity="0.9"
                          />
                          <polygon
                            points="0,8.5 -8.5,0 0,0"
                            fill="#E11D48"
                            opacity="0.55"
                          />
                          <circle r="2" fill="#FFFFFF" />
                        </g>
                      ) : (
                        <g>
                          {/* Player 2: Precision Cryo Hexagonal Core */}
                          <polygon
                            points="0,-8.2 7.1,-4.1 7.1,4.1 0,8.2 -7.1,4.1 -7.1,-4.1"
                            fill="none"
                            stroke="url(#p2PrismRim)"
                            strokeWidth="2.3"
                            strokeLinejoin="round"
                          />
                          <circle r="3.2" fill="#7DD3FC" />
                          <circle r="1.4" fill="#FFFFFF" />
                        </g>
                      )}

                      {/* Top specular titanium rim arc */}
                      <path
                        d="M -16,-15 A 22,22 0 0,1 16,-15"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        opacity="0.45"
                      />

                      {/* Hover / Focus Ring for Movable Own Pieces */}
                      {isSelectableOwn && !isSelected && (
                        <circle
                          r="29"
                          fill="none"
                          stroke="#FBBF24"
                          strokeWidth="2.2"
                          strokeDasharray="8 5"
                          opacity="0"
                          className="transition-opacity duration-150 group-hover:opacity-85 group-focus-visible:opacity-95"
                        />
                      )}
                    </g>
                  )}

                  {/* Shield badge on protected opponent mill pieces */}
                  {isShieldedOpponent && (
                    <g transform="translate(17, -17)">
                      <circle
                        r="10"
                        fill="#0F172A"
                        stroke="#94A3B8"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M-3.5,-2.2 L0,-4.2 L3.5,-2.2 L3.5,1.5 C3.5,3.6 0,5.2 0,5.2 C0,5.2 -3.5,3.6 -3.5,1.5 Z"
                        fill="#E2E8F0"
                      />
                    </g>
                  )}

                  {/* Keyboard focus ring */}
                  <circle
                    r="36"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.4"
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
