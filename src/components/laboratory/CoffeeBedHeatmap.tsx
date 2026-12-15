import React, { useState } from 'react';
import type { BedCell } from '../../core/types';

type HeatmapMetric = 'extraction' | 'temp' | 'moisture';

interface CoffeeBedHeatmapProps {
  cells: BedCell[];
  gridRows: number;
  gridCols: number;
  uniformityPct: number;
  bedAvgTempC: number;
}

function colorForCell(cell: BedCell, metric: HeatmapMetric): string {
  if (metric === 'moisture') {
    const m = Math.max(0, Math.min(1, cell.moisture));
    const r = Math.round(58 - m * 42);
    const g = Math.round(45 + m * 125);
    const b = Math.round(42 + m * 195);
    return `rgb(${r}, ${g}, ${b})`;
  }
  if (metric === 'temp') {
    const t = Math.max(0, Math.min(1, (cell.tempC - 25) / 70));
    const r = Math.round(45 + t * 205);
    const g = Math.round(80 + Math.sin(t * Math.PI) * 110);
    const b = Math.round(190 - t * 165);
    return `rgb(${r}, ${g}, ${b})`;
  }
  // Extraction yield % (0 - 28%)
  const ey = cell.extraction * 100;
  if (cell.moisture < 0.1) return '#29201b';
  if (ey < 16) return '#0284c7'; // Under-extracted cool blue
  if (ey < 18) return '#14b8a6'; // Approaching ideal
  if (ey <= 22) return '#10b981'; // Ideal emerald
  if (ey <= 24.5) return '#f59e0b'; // Slightly high
  return '#ef4444'; // Over-extracted
}

export const CoffeeBedHeatmap: React.FC<CoffeeBedHeatmapProps> = ({
  cells,
  gridRows,
  gridCols,
  uniformityPct,
  bedAvgTempC,
}) => {
  const [metric, setMetric] = useState<HeatmapMetric>('extraction');

  const W = 340;
  const H = 205;
  const cx = W / 2;
  const topY = 20;
  const botY = 185;
  const coneH = botY - topY;
  const topHalfW = 132;
  const botHalfW = 24;

  const halfWAt = (fracFromTop: number) => topHalfW - (topHalfW - botHalfW) * fracFromTop;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-crema-200">V60 粉床剖面单元热力图</div>
        <div className="inline-flex rounded-lg bg-espresso-950 p-0.5 border border-crema-500/15 text-[11px]">
          {(
            [
              ['extraction', '萃取度'],
              ['temp', '温度分布'],
              ['moisture', '含水量'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={`px-2 py-1 rounded-md transition ${
                metric === key ? 'bg-amber-600/30 text-amber-200 font-medium' : 'text-crema-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[360px] mx-auto h-auto">
        {/* Symmetrical 2D V60 cone cellular grid */}
        {cells.map((cell) => {
          const f0 = cell.d / gridRows;
          const f1 = (cell.d + 1) / gridRows;
          const y0 = topY + f0 * coneH;
          const y1 = topY + f1 * coneH;
          const hw0 = halfWAt(f0);
          const hw1 = halfWAt(f1);

          const r0 = cell.r / gridCols;
          const r1 = (cell.r + 1) / gridCols;
          const fill = colorForCell(cell, metric);

          // Right half trapezoid
          const rightPts = `${cx + hw0 * r0},${y0} ${cx + hw0 * r1},${y0} ${cx + hw1 * r1},${y1} ${cx + hw1 * r0},${y1}`;
          // Left half trapezoid (mirrored)
          const leftPts = `${cx - hw0 * r1},${y0} ${cx - hw0 * r0},${y0} ${cx - hw1 * r0},${y1} ${cx - hw1 * r1},${y1}`;

          return (
            <g key={`${cell.d}-${cell.r}`}>
              <polygon points={rightPts} fill={fill} stroke="#140e0b" strokeWidth={0.7} />
              <polygon points={leftPts} fill={fill} stroke="#140e0b" strokeWidth={0.7} />
            </g>
          );
        })}

        {/* V60 cone outline */}
        <polygon
          points={`${cx - topHalfW},${topY} ${cx + topHalfW},${topY} ${cx + botHalfW},${botY} ${cx - botHalfW},${botY}`}
          fill="none"
          stroke="rgba(245, 232, 212, 0.45)"
          strokeWidth={2}
        />

        {/* Center axis dashed line */}
        <line x1={cx} y1={topY} x2={cx} y2={botY} stroke="rgba(255,255,255,0.22)" strokeDasharray="3 3" />
        <text x={cx} y={13} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          中心轴线 ←→ 滤纸壁
        </text>
        <text x={cx} y={H - 4} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          底部滤孔出口
        </text>
      </svg>

      {/* Legend & stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-espresso-950/70 rounded-xl px-3 py-2 border border-crema-500/10">
        {metric === 'extraction' ? (
          <div className="flex items-center gap-2.5 text-crema-300">
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" /> 欠萃
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> 理想 (18-22%)
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" /> 过萃
            </span>
          </div>
        ) : metric === 'temp' ? (
          <div className="text-crema-300">
            粉床均温：<span className="font-mono text-orange-300 font-semibold">{bedAvgTempC.toFixed(1)} °C</span>
          </div>
        ) : (
          <div className="text-crema-300">深褐 = 干粉 ｜ 亮蓝 = 完全饱和浸润</div>
        )}
        <div className="font-mono text-emerald-300">均匀度 {uniformityPct}%</div>
      </div>
    </div>
  );
};
