import React from 'react';
import {
  BOARD_EDGES,
  BOARD_NODES,
  getOpponent,
  getRemovableNodes,
  getValidDestinations,
} from '../engine/morris';
import { GameState } from '../types/game';
import {
  APP_THEMES,
  AppearanceSettings,
  DEFAULT_APPEARANCE,
  PIECE_COLORS,
} from '../utils/appearance';

interface BoardProps {
  state: GameState;
  onNodeClick: (nodeId: number) => void;
  appearance?: AppearanceSettings;
}

const VIEWBOX_SIZE = 700;
const PADDING = 66;
const GRID_STEP = (VIEWBOX_SIZE - PADDING * 2) / 6;

function toSvgCoord(gridVal: number): number {
  return PADDING + gridVal * GRID_STEP;
}

export const Board: React.FC<BoardProps> = ({
  state,
  onNodeClick,
  appearance = DEFAULT_APPEARANCE,
}) => {
  const {
    board,
    currentTurn,
    phase,
    selectedNode,
    lastActionNode,
    lastMovedFromNode,
    highlightedMills,
  } = state;

  const theme = APP_THEMES[appearance.themeId];
  const p1Spec = PIECE_COLORS[appearance.p1Color];
  const p2Spec = PIECE_COLORS[appearance.p2Color];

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
      {/* Outer Precision Chassis */}
      <div
        className={`w-full h-full rounded-[24px] sm:rounded-[28px] p-2 sm:p-2.5 bg-gradient-to-br ${theme.frameClass} shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_1px_rgba(255,255,255,0.2)] border`}
        role="region"
        aria-label="Nine Men's Morris game board"
      >
        {/* Inner Recessed Playing Field */}
        <div
          className={`w-full h-full rounded-[17px] sm:rounded-[20px] overflow-hidden shadow-[inset_0_3px_14px_rgba(2,6,16,0.72)] border ${theme.fieldBorderClass}`}
        >
          <svg
            viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
            shapeRendering="geometricPrecision"
            className="w-full h-full block"
          >
            <defs>
              {/* Themed Board Surface */}
              <radialGradient
                id="futuristicBoardSurface"
                cx="50%"
                cy="46%"
                r="68%"
              >
                <stop offset="0%" stopColor={theme.boardSurfaceCenter} />
                <stop offset="58%" stopColor={theme.boardSurfaceMid} />
                <stop offset="100%" stopColor={theme.boardSurfaceEdge} />
              </radialGradient>

              {/* Metallic board line conduit */}
              <linearGradient
                id="boardConduit"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={theme.conduitStart} />
                <stop offset="50%" stopColor={theme.conduitMid} />
                <stop offset="100%" stopColor={theme.conduitEnd} />
              </linearGradient>

              {/* Player 1 — Chosen Alloy Piece */}
              <radialGradient id="p1AlloyOuter" cx="32%" cy="28%" r="74%">
                <stop offset="0%" stopColor={p1Spec.stopLight} />
                <stop offset="28%" stopColor={p1Spec.stopMid} />
                <stop offset="72%" stopColor={p1Spec.stopDark} />
                <stop offset="100%" stopColor={p1Spec.stopDeep} />
              </radialGradient>
              <radialGradient id="p1CoreWell" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor={p1Spec.wellTop} />
                <stop offset="100%" stopColor={p1Spec.wellBottom} />
              </radialGradient>
              <linearGradient
                id="p1PrismTop"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={p1Spec.emblemLight} />
                <stop offset="100%" stopColor={p1Spec.emblemMid} />
              </linearGradient>

              {/* Player 2 — Chosen Alloy Piece */}
              <radialGradient id="p2AlloyOuter" cx="32%" cy="28%" r="74%">
                <stop offset="0%" stopColor={p2Spec.stopLight} />
                <stop offset="28%" stopColor={p2Spec.stopMid} />
                <stop offset="72%" stopColor={p2Spec.stopDark} />
                <stop offset="100%" stopColor={p2Spec.stopDeep} />
              </radialGradient>
              <radialGradient id="p2CoreWell" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor={p2Spec.wellTop} />
                <stop offset="100%" stopColor={p2Spec.wellBottom} />
              </radialGradient>
              <linearGradient
                id="p2PrismRim"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor={p2Spec.emblemLight} />
                <stop offset="100%" stopColor={p2Spec.emblemMid} />
              </linearGradient>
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
            <g
              stroke={theme.boardGridAccent}
              strokeOpacity="0.16"
              strokeWidth="1"
              fill="none"
            >
              <circle
                cx={VIEWBOX_SIZE / 2}
                cy={VIEWBOX_SIZE / 2}
                r="135"
                strokeDasharray="3 7"
              />
              <circle
                cx={VIEWBOX_SIZE / 2}
                cy={VIEWBOX_SIZE / 2}
                r="250"
                strokeDasharray="2 10"
              />
              <line
                x1={VIEWBOX_SIZE / 2}
                y1="22"
                x2={VIEWBOX_SIZE / 2}
                y2={VIEWBOX_SIZE - 22}
              />
              <line
                x1="22"
                y1={VIEWBOX_SIZE / 2}
                x2={VIEWBOX_SIZE - 22}
                y2={VIEWBOX_SIZE / 2}
              />
            </g>

            {/* Chamfered inner frame perimeter + precision corner brackets */}
            <rect
              x="22"
              y="22"
              width={VIEWBOX_SIZE - 44}
              height={VIEWBOX_SIZE - 44}
              rx="14"
              fill="none"
              stroke={theme.boardGridAccent}
              strokeWidth="1.2"
              opacity="0.24"
            />
            <g
              stroke={theme.boardGridAccent}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.58"
            >
              <path d="M22,48 L22,22 L48,22" />
              <path d="M652,22 L678,22 L678,48" />
              <path d="M22,652 L22,678 L48,678" />
              <path d="M652,678 L678,678 L678,652" />
            </g>

            {/* Recessed outer track groove */}
            <g
              stroke={theme.grooveColor}
              strokeWidth="10.5"
              strokeLinecap="round"
            >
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

            {/* Metallic board tracks */}
            <g
              stroke="url(#boardConduit)"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.9"
            >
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
                opacity="0.82"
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
                    opacity="0.45"
                  />
                  <line
                    x1={toSvgCoord(n0.gx)}
                    y1={toSvgCoord(n0.gy)}
                    x2={toSvgCoord(n2.gx)}
                    y2={toSvgCoord(n2.gy)}
                    stroke="#FDE68A"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    opacity="0.92"
                  />
                </g>
              );
            })}

            {/* Clear "From → To" directional move trail & origin marker */}
            {lastMovedFromNode !== null &&
              board[lastMovedFromNode] === null && (() => {
                const nFrom = BOARD_NODES[lastMovedFromNode];
                const x1 = toSvgCoord(nFrom.gx);
                const y1 = toSvgCoord(nFrom.gy);
                const hasDest =
                  lastActionNode !== null &&
                  lastActionNode !== lastMovedFromNode &&
                  board[lastActionNode] !== null;

                let arrowEl: React.ReactNode = null;
                if (hasDest && lastActionNode !== null) {
                  const nTo = BOARD_NODES[lastActionNode];
                  const x2 = toSvgCoord(nTo.gx);
                  const y2 = toSvgCoord(nTo.gy);
                  const dx = x2 - x1;
                  const dy = y2 - y1;
                  const dist = Math.hypot(dx, dy);
                  if (dist > 40) {
                    const ux = dx / dist;
                    const uy = dy / dist;
                    const sx = x1 + ux * 15;
                    const sy = y1 + uy * 15;
                    const ex = x2 - ux * 33;
                    const ey = y2 - uy * 33;
                    const headLen = 11;
                    const headWidth = 6.5;
                    const bx = ex - ux * headLen;
                    const by = ey - uy * headLen;
                    const p1x = bx + -uy * headWidth;
                    const p1y = by + ux * headWidth;
                    const p2x = bx - -uy * headWidth;
                    const p2y = by - ux * headWidth;
                    const trailStroke = theme.isLightBoard
                      ? '#B45309'
                      : '#FBBF24';

                    arrowEl = (
                      <g>
                        <line
                          x1={sx}
                          y1={sy}
                          x2={bx}
                          y2={by}
                          stroke={trailStroke}
                          strokeWidth="7"
                          strokeLinecap="round"
                          opacity="0.26"
                        />
                        <line
                          x1={sx}
                          y1={sy}
                          x2={bx}
                          y2={by}
                          stroke={trailStroke}
                          strokeWidth="3.2"
                          strokeDasharray="7 5"
                          strokeLinecap="round"
                          opacity="0.95"
                        />
                        <polygon
                          points={`${ex},${ey} ${p1x},${p1y} ${p2x},${p2y}`}
                          fill={trailStroke}
                          opacity="0.95"
                        />
                      </g>
                    );
                  }
                }

                return (
                  <g>
                    {arrowEl}
                    <circle
                      cx={x1}
                      cy={y1}
                      r="16.5"
                      fill={theme.isLightBoard ? '#FEF3C7' : '#F59E0B'}
                      fillOpacity={theme.isLightBoard ? '0.65' : '0.18'}
                      stroke={theme.isLightBoard ? '#B45309' : '#FBBF24'}
                      strokeWidth="2.4"
                      strokeDasharray="4 3"
                    />
                    <circle
                      cx={x1}
                      cy={y1}
                      r="4.5"
                      fill={theme.isLightBoard ? '#B45309' : '#FBBF24'}
                    />
                  </g>
                );
              })()}

            {/* All 24 intersections: pure-vector GPU-safe gotti without feDropShadow filters */}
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
              const ownerSpec = owner === 1 ? p1Spec : p2Spec;
              const turnSpec = currentTurn === 1 ? p1Spec : p2Spec;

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
                  {/* Machined Node Socket */}
                  <circle
                    r="12.5"
                    fill={theme.socketFill}
                    stroke={theme.socketStroke}
                    strokeWidth="2.5"
                  />
                  <circle
                    r="7.5"
                    fill={theme.boardSurfaceCenter}
                    stroke={theme.boardGridAccent}
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  <circle r="2.8" fill={theme.socketPin} opacity="0.78" />

                  {/* Subtle placement affordance on empty spots */}
                  {isPlaceable && (
                    <g className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <circle
                        r="19"
                        fill={turnSpec.stopMid}
                        fillOpacity="0.2"
                        stroke={turnSpec.rimStroke}
                        strokeWidth="1.8"
                        strokeDasharray="5 4"
                      />
                    </g>
                  )}

                  {/* Valid destination target reticle during Moving phase */}
                  {isValidDest && (
                    <g>
                      <circle
                        r="24"
                        fill="#10B981"
                        fillOpacity="0.22"
                        stroke="#10B981"
                        strokeWidth="2.6"
                      />
                      <circle
                        r="17"
                        fill="none"
                        stroke="#34D399"
                        strokeWidth="1.5"
                        strokeDasharray="6 5"
                      />
                      <circle r="6" fill="#10B981" />
                    </g>
                  )}

                  {/* Selected piece tactical lock-on reticle */}
                  {isSelected && (
                    <g>
                      <circle
                        r="34"
                        fill="#FBBF24"
                        fillOpacity={theme.isLightBoard ? '0.26' : '0.16'}
                        stroke={theme.isLightBoard ? '#B45309' : '#FBBF24'}
                        strokeWidth="2.8"
                        strokeDasharray="14 6"
                      />
                      <circle
                        r="29.5"
                        fill="none"
                        stroke={theme.isLightBoard ? '#D97706' : '#FEF08A'}
                        strokeWidth="1.4"
                        opacity="0.85"
                      />
                    </g>
                  )}

                  {/* Removable opponent piece target reticle */}
                  {isRemovable && (
                    <g>
                      <circle
                        r="35"
                        fill="#EF4444"
                        fillOpacity="0.18"
                        stroke="#EF4444"
                        strokeWidth="2.8"
                        strokeDasharray="8 5"
                      />
                    </g>
                  )}

                  {/* Last placement / move indicator ring */}
                  {isJustActed && !isSelected && !isRemovable && (
                    <circle
                      r="32"
                      fill="#10B981"
                      fillOpacity={theme.isLightBoard ? '0.16' : '0.14'}
                      stroke={theme.isLightBoard ? '#047857' : '#34D399'}
                      strokeWidth="2.5"
                      strokeDasharray="10 4"
                      opacity="0.92"
                    />
                  )}

                  {/* Futuristic Alloy Core Gotti (Pure SVG — Zero GPU Filter Corruption) */}
                  {owner !== null && (
                    <g
                      transform={isSelected ? 'scale(1.1)' : undefined}
                      opacity={isShieldedOpponent ? 0.54 : 1}
                    >
                      {/* Clean Vector Shadow */}
                      <circle
                        cy={isSelected ? 5 : 3.5}
                        r={isSelected ? 27.5 : 26.5}
                        fill="#02050D"
                        fillOpacity={isSelected ? 0.5 : 0.36}
                      />

                      {isSelected && (
                        <circle
                          r="29.5"
                          fill={theme.accentHex}
                          fillOpacity="0.18"
                        />
                      )}

                      {/* Anodized Chassis Base */}
                      <circle
                        r="26.5"
                        fill="#09101E"
                        stroke={ownerSpec.stopLight}
                        strokeOpacity="0.4"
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
                        stroke={ownerSpec.emblemLight}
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
                        stroke={ownerSpec.rimStroke}
                        strokeWidth="1.3"
                        strokeOpacity="0.8"
                      />

                      {/* Distinct Geometric Reactor Emblem (Non-Hue Accessible) */}
                      {owner === 1 ? (
                        <g>
                          <polygon
                            points="0,-8.5 8.5,0 0,8.5 -8.5,0"
                            fill="url(#p1PrismTop)"
                          />
                          <polygon
                            points="0,-8.5 8.5,0 0,0"
                            fill={p1Spec.emblemLight}
                            opacity="0.92"
                          />
                          <polygon
                            points="0,8.5 -8.5,0 0,0"
                            fill={p1Spec.stopDark}
                            opacity="0.55"
                          />
                          <circle r="2" fill="#FFFFFF" />
                        </g>
                      ) : (
                        <g>
                          <polygon
                            points="0,-8.2 7.1,-4.1 7.1,4.1 0,8.2 -7.1,4.1 -7.1,-4.1"
                            fill="none"
                            stroke="url(#p2PrismRim)"
                            strokeWidth="2.3"
                            strokeLinejoin="round"
                          />
                          <circle r="3.2" fill={p2Spec.emblemMid} />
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

                  {/* Active Selection Badge ("Which goti is being moved") */}
                  {isSelected && owner !== null && (
                    <g transform="translate(19, -19)">
                      <circle
                        r="10.5"
                        fill="#F59E0B"
                        stroke="#111114"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M-3.5,1 L0,-3.5 L3.5,1 M0,-3.5 L0,3.8"
                        fill="none"
                        stroke="#111114"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}

                  {/* Crisp Tick Badge on the last moved / placed goti */}
                  {isJustActed &&
                    !isSelected &&
                    !isRemovable &&
                    !isShieldedOpponent && (
                      <g transform="translate(19, -19)">
                        <circle
                          r="10.5"
                          fill="#10B981"
                          stroke="#062218"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M-4,0.4 L-1.2,3.2 L4.2,-2.8"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )}

                  {/* Keyboard focus ring */}
                  <circle
                    r="36"
                    fill="none"
                    stroke={theme.boardGridAccent}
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
