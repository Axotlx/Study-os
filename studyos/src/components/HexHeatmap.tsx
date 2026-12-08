import { useMemo, useState } from 'react';
import { Flame, Layers, Sparkles } from 'lucide-react';
import { getSubjectColorMeta, HeatmapCell } from '../utils/studyLogic';

function hexPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i - 30); // pointy-top
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

function diamondPoints(cx: number, cy: number, r: number): string {
  return `${cx.toFixed(1)},${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + r).toFixed(1)} ${(cx - r).toFixed(1)},${cy.toFixed(1)}`;
}

function getIntensityOpacity(intensity: 0 | 1 | 2 | 3 | 4): number {
  if (intensity === 0) return 1;
  if (intensity === 1) return 0.25;
  if (intensity === 2) return 0.48;
  if (intensity === 3) return 0.74;
  return 0.96;
}

export function HexHeatmap({
  weeks,
  dailyGoalMinutes,
}: {
  weeks: HeatmapCell[][];
  dailyGoalMinutes: number;
}) {
  const allCells = useMemo(() => weeks.flat(), [weeks]);
  const todayCell = useMemo(
    () => allCells.find((c) => c.isToday) ?? allCells[allCells.length - 1] ?? null,
    [allCells],
  );
  const [activeCell, setActiveCell] = useState<HeatmapCell | null>(null);
  const inspected = activeCell ?? todayCell;

  const totalMinutes = useMemo(
    () => allCells.reduce((sum, c) => sum + c.minutes, 0),
    [allCells],
  );
  const activeDays = useMemo(
    () => allCells.filter((c) => c.minutes > 0).length,
    [allCells],
  );
  const goalDays = useMemo(
    () => allCells.filter((c) => c.goalReached).length,
    [allCells],
  );

  // Staggered pointy-top honeycomb geometry
  const radius = 16.5;
  const colPitch = 32.5;
  const rowPitch = 28.0;
  const leftPad = 48;
  const topPad = 30;
  const colsCount = Math.max(1, weeks.length);
  const svgWidth = Math.round(leftPad + (colsCount - 1) * colPitch + colPitch / 2 + radius + 16);
  const svgHeight = Math.round(topPad + 6 * rowPitch + radius + 14);

  const monthMarkers = useMemo(() => {
    const out: { colIdx: number; label: string }[] = [];
    let lastMonth = '';
    weeks.forEach((col, wIdx) => {
      const m = col[0]?.monthLabel ?? '';
      if (m && m !== lastMonth) {
        out.push({ colIdx: wIdx, label: m });
        lastMonth = m;
      }
    });
    return out;
  }, [weeks]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_268px] gap-5 items-start">
      {/* Main Interactive Honeycomb Lattice */}
      <div className="space-y-3 min-w-0">
        <div
          role="img"
          aria-label={`12-week hexagonal focus heatmap: ${totalMinutes} minutes across ${activeDays} active days and ${goalDays} daily goals met.`}
          className="overflow-x-auto pb-1"
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full max-w-[660px] min-w-[440px] h-auto select-none block"
          >
            {/* Subtle axis divider hairlines */}
            <line
              x1={leftPad - 12}
              y1={topPad - 10}
              x2={svgWidth - 12}
              y2={topPad - 10}
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />

            {/* Top month markers aligned to week columns */}
            {monthMarkers.map((m) => (
              <text
                key={`${m.colIdx}-${m.label}`}
                x={leftPad + m.colIdx * colPitch - 4}
                y={14}
                fontSize="10.5"
                fontWeight="600"
                fill="var(--muted)"
                fontFamily="JetBrains Mono, monospace"
              >
                {m.label}
              </text>
            ))}

            {/* Left weekday labels matched accurately to first column's rows */}
            {(weeks[0] ?? []).map((cell, rowIdx) => {
              if (rowIdx % 2 !== 0 && rowIdx !== 6) return null;
              const cy = topPad + rowIdx * rowPitch + 3.5;
              return (
                <text
                  key={`wd-${rowIdx}`}
                  x={leftPad - 22}
                  y={cy}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="500"
                  fill="var(--muted)"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {cell.dayLabel.slice(0, 3)}
                </text>
              );
            })}

            {/* Interlocking Hex Cells */}
            {weeks.map((week, wIdx) =>
              week.map((cell, dIdx) => {
                const cx = leftPad + wIdx * colPitch + (dIdx % 2 === 1 ? colPitch / 2 : 0);
                const cy = topPad + dIdx * rowPitch;
                const isSelected = inspected?.dateKey === cell.dateKey;
                const opacity = getIntensityOpacity(cell.intensity);

                return (
                  <g
                    key={cell.dateKey}
                    role="button"
                    tabIndex={0}
                    aria-label={`${cell.dayLabel} ${cell.shortDate}: ${cell.minutes} focus minutes, ${cell.sessionsCount} ${cell.sessionsCount === 1 ? 'session' : 'sessions'}`}
                    onMouseEnter={() => setActiveCell(cell)}
                    onFocus={() => setActiveCell(cell)}
                    onClick={() => setActiveCell(cell)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveCell(cell);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {/* Base Hexagon */}
                    <polygon
                      points={hexPoints(cx, cy, radius)}
                      fill={cell.intensity === 0 ? 'var(--surface-2)' : 'var(--primary)'}
                      fillOpacity={opacity}
                      stroke={
                        cell.isToday
                          ? 'var(--text)'
                          : cell.intensity > 0
                            ? 'var(--primary)'
                            : 'var(--border)'
                      }
                      strokeWidth={cell.isToday ? 2 : 1.15}
                    />

                    {/* Empty Blueprint Center Micro-Dot */}
                    {cell.intensity === 0 && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="1.35"
                        fill="var(--border-strong)"
                        opacity="0.7"
                      />
                    )}

                    {/* Concentric Inner Facet for Multi-Session / Intense Days */}
                    {cell.intensity > 0 && (cell.sessionsCount >= 2 || cell.intensity >= 2) && (
                      <polygon
                        points={hexPoints(cx, cy, radius * 0.56)}
                        fill="var(--on-primary)"
                        fillOpacity={cell.intensity >= 3 ? 0.24 : 0.16}
                        stroke="var(--on-primary)"
                        strokeOpacity="0.45"
                        strokeWidth="0.9"
                      />
                    )}

                    {/* Goal Reached Reward Diamond Spark */}
                    {cell.goalReached && (
                      <polygon
                        points={diamondPoints(cx, cy, 4.1)}
                        fill="var(--reward)"
                        stroke="var(--surface)"
                        strokeWidth="1"
                      />
                    )}

                    {/* Outer Focus / Selection Halo */}
                    {isSelected && (
                      <polygon
                        points={hexPoints(cx, cy, radius + 2.7)}
                        fill="none"
                        stroke="var(--focus-ring)"
                        strokeWidth="1.75"
                      />
                    )}
                  </g>
                );
              }),
            )}
          </svg>
        </div>

        {/* Compact Honeycomb Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[var(--muted)] pt-1">
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            <svg width="86" height="16" viewBox="0 0 86 16" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((lvl, idx) => (
                <polygon
                  key={lvl}
                  points={hexPoints(9 + idx * 17, 8, 6.8)}
                  fill={lvl === 0 ? 'var(--surface-2)' : 'var(--primary)'}
                  fillOpacity={getIntensityOpacity(lvl as 0 | 1 | 2 | 3 | 4)}
                  stroke={lvl === 0 ? 'var(--border)' : 'var(--primary)'}
                  strokeWidth="1"
                />
              ))}
            </svg>
            <span>More</span>
          </div>

          <span className="inline-flex items-center gap-1">
            <Layers className="w-3 h-3 text-[var(--link)]" aria-hidden="true" />
            <span>Inner facet: 2+ blocks</span>
          </span>

          <span className="inline-flex items-center gap-1">
            <Flame className="w-3 h-3 text-[var(--reward)]" aria-hidden="true" />
            <span>Diamond: goal met ({dailyGoalMinutes}m+)</span>
          </span>
        </div>
      </div>

      {/* Live Hex Cell Inspector Card */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Selected Hex Tile
          </span>
          {inspected?.isToday && (
            <span className="px-1.5 py-0.5 rounded bg-[var(--primary-soft)] text-[var(--link)] font-mono text-[10px] font-semibold">
              TODAY
            </span>
          )}
        </div>

        {inspected ? (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                {inspected.dayLabel}, {inspected.shortDate}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono tabular-nums text-[var(--link)]">
                  {inspected.minutes}m
                </span>
                <span className="text-xs font-mono tabular-nums text-[var(--muted)]">
                  · {inspected.sessionsCount}{' '}
                  {inspected.sessionsCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>
            </div>

            {inspected.goalReached ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--reward)] bg-[var(--reward-soft)] text-[var(--reward)] font-semibold text-xs">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Daily goal met ({dailyGoalMinutes}m+)</span>
              </div>
            ) : (
              <p className="text-xs text-[var(--muted)]">
                {inspected.minutes === 0
                  ? 'No focus blocks logged on this day.'
                  : `${Math.max(0, dailyGoalMinutes - inspected.minutes)}m short of ${dailyGoalMinutes}m goal.`}
              </p>
            )}

            {inspected.subjectBreakdown.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-[11px] font-medium text-[var(--muted)]">Subject breakdown</p>
                <div className="flex flex-wrap gap-1.5">
                  {inspected.subjectBreakdown.map((sub) => {
                    const meta = getSubjectColorMeta(sub.color);
                    return (
                      <span
                        key={sub.code}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] text-[var(--text)]"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.tokenVar }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold">{sub.code}</span>
                        <span className="text-[var(--muted)]">{sub.minutes}m</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[var(--muted)]">
            Hover or focus any hex tile to inspect session breakdown.
          </p>
        )}
      </div>
    </div>
  );
}

export function MiniHexHeatmap({ weeks }: { weeks: HeatmapCell[][] }) {
  const radius = 8.4;
  const colPitch = 16.5;
  const rowPitch = 14.5;
  const leftPad = 14;
  const topPad = 12;
  const colsCount = Math.max(1, weeks.length);
  const svgWidth = Math.round(leftPad + (colsCount - 1) * colPitch + colPitch / 2 + radius + 8);
  const svgHeight = Math.round(topPad + 6 * rowPitch + radius + 6);

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className="w-full max-w-[205px] h-auto block"
      aria-hidden="true"
    >
      {weeks.map((week, wIdx) =>
        week.map((cell, dIdx) => {
          const cx = leftPad + wIdx * colPitch + (dIdx % 2 === 1 ? colPitch / 2 : 0);
          const cy = topPad + dIdx * rowPitch;
          const opacity = getIntensityOpacity(cell.intensity);

          return (
            <g key={cell.dateKey}>
              <title>{`${cell.dayLabel} ${cell.shortDate}: ${cell.minutes}m (${cell.sessionsCount} sessions)`}</title>
              <polygon
                points={hexPoints(cx, cy, radius)}
                fill={cell.intensity === 0 ? 'var(--surface)' : 'var(--primary)'}
                fillOpacity={opacity}
                stroke={
                  cell.isToday
                    ? 'var(--text)'
                    : cell.intensity > 0
                      ? 'var(--primary)'
                      : 'var(--border)'
                }
                strokeWidth={cell.isToday ? 1.5 : 0.9}
              />
              {cell.intensity === 0 && (
                <circle cx={cx} cy={cy} r="0.9" fill="var(--border-strong)" opacity="0.65" />
              )}
              {cell.goalReached && (
                <polygon
                  points={diamondPoints(cx, cy, 2.5)}
                  fill="var(--reward)"
                  stroke="var(--surface)"
                  strokeWidth="0.7"
                />
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
