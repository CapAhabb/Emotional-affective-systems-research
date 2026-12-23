import { useState } from 'react';
import { POLE_COLORS } from '../observatory/colorField';
import type { EnrichedSnapshot } from '../observatory/types';

interface Props {
  snapshots: EnrichedSnapshot[];
  height?: number;
  highlightIndex?: number;
  visibleCoords?: boolean[];
  showBaseline?: boolean;
  showEscalation?: boolean;
  compact?: boolean;
}

export function TimeSeriesChart({
  snapshots,
  height = 240,
  highlightIndex,
  visibleCoords = [true, true, true, true, true, true],
  showBaseline = true,
  showEscalation = true,
  compact = false,
}: Props) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = compact ? 320 : 760;
  const chartH = compact ? 116 : height;
  const padL = compact ? 28 : 44;
  const padR = compact ? 8 : 16;
  const padT = compact ? 8 : 14;
  const padB = compact ? 18 : 26;
  const innerW = width - padL - padR;
  const innerH = chartH - padT - padB;

  if (snapshots.length === 0) {
    return (
      <div
        className={`${compact ? 'h-[88px]' : 'h-[180px]'} flex items-center justify-center text-xs text-slate-500 border border-[#1a2030] rounded bg-[#05070c]`}
      >
        No trajectory snapshots recorded yet.
      </div>
    );
  }

  const tMin = snapshots[0].t;
  const tMax = Math.max(tMin + 0.001, snapshots[snapshots.length - 1].t);
  const xOf = (t: number) => padL + ((t - tMin) / (tMax - tMin)) * innerW;
  const yOf = (v: number) => padT + (1 - Math.min(1, Math.max(0, v))) * innerH;

  const makePath = (getter: (s: EnrichedSnapshot) => number) =>
    snapshots
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'}${xOf(s.t).toFixed(2)},${yOf(getter(s)).toFixed(2)}`)
      .join(' ');

  const activeIdx = hoverIdx !== null ? hoverIdx : highlightIndex !== undefined ? highlightIndex : null;
  const activeSnap = activeIdx !== null && snapshots[activeIdx] ? snapshots[activeIdx] : null;

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const tTarget = tMin + Math.min(1, Math.max(0, (relX - padL) / innerW)) * (tMax - tMin);
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < snapshots.length; i++) {
      const d = Math.abs(snapshots[i].t - tTarget);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    setHoverIdx(best);
  };

  const yTicks = compact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
  const xFracs = compact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className={compact ? 'space-y-1' : 'space-y-2'}>
      <svg
        viewBox={`0 0 ${width} ${chartH}`}
        className="w-full h-auto bg-[#04060b] border border-[#1a2030] rounded cursor-crosshair select-none"
        onMouseMove={onMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((tick) => {
          const y = yOf(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#141926" strokeWidth={1} />
              <text
                x={padL - (compact ? 5 : 8)}
                y={y + 3}
                textAnchor="end"
                fill="#64748b"
                fontSize={compact ? '8.5' : '10'}
                fontFamily="JetBrains Mono, monospace"
              >
                {compact ? tick.toFixed(1) : tick.toFixed(2)}
              </text>
            </g>
          );
        })}

        {xFracs.map((f) => {
          const tVal = tMin + f * (tMax - tMin);
          const x = xOf(tVal);
          return (
            <text
              key={f}
              x={x}
              y={chartH - (compact ? 5 : 8)}
              textAnchor={compact && f === 0 ? 'start' : compact && f === 1 ? 'end' : 'middle'}
              fill="#64748b"
              fontSize={compact ? '8.5' : '10'}
              fontFamily="JetBrains Mono, monospace"
            >
              {tVal.toFixed(compact ? 0 : 1)}s
            </text>
          );
        })}

        {showBaseline &&
          POLE_COLORS.map((pole) =>
            visibleCoords[pole.index] ? (
              <path
                key={`b-${pole.index}`}
                d={makePath((s) => s.B[pole.index] ?? 0)}
                fill="none"
                stroke={pole.cssHex}
                strokeWidth={compact ? 0.9 : 1.1}
                strokeOpacity={0.38}
                strokeDasharray="3 3"
              />
            ) : null,
          )}

        {POLE_COLORS.map((pole) =>
          visibleCoords[pole.index] ? (
            <path
              key={`e-${pole.index}`}
              d={makePath((s) => s.E[pole.index] ?? 0)}
              fill="none"
              stroke={pole.cssHex}
              strokeWidth={compact ? 1.45 : 1.8}
              strokeOpacity={0.95}
            />
          ) : null,
        )}

        {showEscalation && (
          <path
            d={makePath((s) => Math.max(...s.P))}
            fill="none"
            stroke="#f8fafc"
            strokeWidth={compact ? 1.15 : 1.5}
            strokeOpacity={0.85}
            strokeDasharray="2 2"
          />
        )}

        {activeSnap && (
          <g>
            <line
              x1={xOf(activeSnap.t)}
              y1={padT}
              x2={xOf(activeSnap.t)}
              y2={chartH - padB}
              stroke="#e2e8f0"
              strokeWidth={compact ? 1.1 : 1}
              strokeOpacity={compact ? 0.7 : 0.55}
            />
          </g>
        )}
      </svg>

      {compact ? (
        <div className="flex items-center justify-between text-[9.5px] font-mono tabular-nums text-slate-500">
          <span>E solid · B dash · P dot</span>
          {activeSnap && <span className="text-slate-300">t={activeSnap.t.toFixed(1)}s</span>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>Solid: E(t)</span>
            <span className="text-slate-600">·</span>
            <span>Dashed: B(t)</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-200">Dotted white: max P(t)</span>
          </div>
          {activeSnap && (
            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span>t={activeSnap.t.toFixed(2)}s</span>
              {POLE_COLORS.map((p) => (
                <span key={p.name} style={{ color: p.cssHex }}>
                  {p.name}:{activeSnap.E[p.index].toFixed(3)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
