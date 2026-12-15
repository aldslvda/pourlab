import React, { useState } from 'react';
import type { PuckCell } from '../../core/espresso-engine/espressoEngine';
import { useI18n } from '../../i18n/locale';

type PuckMetric = 'extraction' | 'channeling' | 'saturation';

interface PuckHeatmapProps {
  cells: PuckCell[];
  gridRows: number;
  gridCols: number;
  channelingPct: number;
  puckIntegrityPct: number;
}

function colorForPuckCell(cell: PuckCell, metric: PuckMetric): string {
  if (metric === 'saturation') {
    const s = Math.max(0, Math.min(1, cell.saturation));
    const r = Math.round(58 - s * 42);
    const g = Math.round(45 + s * 125);
    const b = Math.round(42 + s * 195);
    return `rgb(${r}, ${g}, ${b})`;
  }
  if (metric === 'channeling') {
    const c = Math.max(0, Math.min(1, cell.channeling));
    if (c < 0.12) return '#10b981';
    if (c < 0.28) return '#eab308';
    if (c < 0.48) return '#f97316';
    return '#ef4444';
  }
  // Extraction 5-level scale
  if (cell.saturation < 0.15) return '#29201b';
  const ey = cell.extraction * 100;
  if (ey < 16) return '#0284c7';
  if (ey < 18) return '#14b8a6';
  if (ey <= 22) return '#10b981';
  if (ey <= 24.5) return '#f59e0b';
  return '#ef4444';
}

export const PuckHeatmap: React.FC<PuckHeatmapProps> = ({
  cells,
  gridRows,
  gridCols,
  channelingPct,
  puckIntegrityPct,
}) => {
  const { L } = useI18n();
  const [metric, setMetric] = useState<PuckMetric>('extraction');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const W = 340;
  const H = 180;
  const cx = W / 2;
  const basketHalfW = 132;
  const topY = 34;
  const botY = 148;
  const puckH = botY - topY;

  const selectedCell = selectedKey
    ? cells.find((c) => `${c.d}-${c.r}` === selectedKey) ?? null
    : null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-crema-200">{L('58mm 意式粉饼剖面热力图', '58mm Puck Cross-Section')}</div>
        <div className="inline-flex rounded-lg bg-espresso-950 p-0.5 border border-crema-500/15 text-[11px]">
          {(
            [
              ['extraction', L('萃取度', 'Extraction')],
              ['channeling', L('通道风险', 'Channeling')],
              ['saturation', L('浸润度', 'Saturation')],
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

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-[360px] mx-auto h-auto select-none"
        onPointerLeave={() => setSelectedKey(null)}
      >
        {/* Top shower screen label */}
        <text x={cx} y={14} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          {L('分水网入水层（中心 ←→ 粉碗壁）', 'Shower Screen (Center ←→ Basket Wall)')}
        </text>
        <rect x={cx - basketHalfW} y={24} width={basketHalfW * 2} height={7} rx={2} fill="#57534e" />

        {/* Symmetrical 4x8 cylindrical puck grid */}
        {cells.map((cell) => {
          const key = `${cell.d}-${cell.r}`;
          const isSelected = key === selectedKey;
          const y0 = topY + (cell.d / gridRows) * puckH;
          const hCell = puckH / gridRows;
          const xOff = (cell.r / gridCols) * basketHalfW;
          const wCell = basketHalfW / gridCols;
          const fill = colorForPuckCell(cell, metric);

          return (
            <g
              key={key}
              className="cursor-pointer"
              onPointerEnter={() => setSelectedKey(key)}
              onClick={() => setSelectedKey((prev) => (prev === key ? null : key))}
            >
              <rect
                x={cx + xOff}
                y={y0}
                width={wCell}
                height={hCell}
                fill={fill}
                stroke={isSelected ? '#ffffff' : '#140e0b'}
                strokeWidth={isSelected ? 1.8 : 0.7}
              />
              <rect
                x={cx - xOff - wCell}
                y={y0}
                width={wCell}
                height={hCell}
                fill={fill}
                stroke={isSelected ? '#ffffff' : '#140e0b'}
                strokeWidth={isSelected ? 1.8 : 0.7}
              />
            </g>
          );
        })}

        {/* Stainless 58mm basket walls & perforated bottom */}
        <path
          d={`M${cx - basketHalfW},${topY - 2} L${cx - basketHalfW},${botY} L${cx + basketHalfW},${botY} L${cx + basketHalfW},${topY - 2}`}
          fill="none"
          stroke="rgba(245, 232, 212, 0.55)"
          strokeWidth={2.4}
          className="pointer-events-none"
        />
        <line
          x1={cx}
          y1={topY}
          x2={cx}
          y2={botY}
          stroke="rgba(255,255,255,0.22)"
          strokeDasharray="3 3"
          className="pointer-events-none"
        />
        <text x={cx} y={H - 12} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          {L('无底手柄滤网出口（58mm Precision Basket）', 'Bottomless Filter Screen (58mm Precision Basket)')}
        </text>
      </svg>

      {/* Interactive cell readout */}
      <div className="rounded-xl bg-espresso-950/85 border border-crema-500/15 px-3 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
        {selectedCell ? (
          <>
            <span className="text-crema-300">
              {L('第', 'Layer')} <strong className="font-mono text-crema-100">{selectedCell.d + 1}</strong>{' '}
              {L('层 · 距中心第', '· Ring')}{' '}
              <strong className="font-mono text-crema-100">{selectedCell.r + 1}</strong> {L('圈', '')}
            </span>
            <span className="font-mono tabular-nums text-crema-200 flex items-center gap-2.5">
              <span>
                {L('萃取', 'EY')}{' '}
                <strong className="text-emerald-300">{(selectedCell.extraction * 100).toFixed(1)}%</strong>
              </span>
              <span>
                {L('通道', 'Chan')}{' '}
                <strong className="text-orange-300">{Math.round(selectedCell.channeling * 100)}%</strong>
              </span>
              <span>
                {L('浸润', 'Wet')}{' '}
                <strong className="text-sky-300">{Math.round(selectedCell.saturation * 100)}%</strong>
              </span>
            </span>
          </>
        ) : (
          <span className="text-crema-400">
            {L(
              '👆 悬停或点击任意粉饼单元，查看该处局部萃取率、通道强度与浸润度',
              '👆 Hover or tap any puck cell to inspect local extraction, channeling, and saturation'
            )}
          </span>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-espresso-950/70 rounded-xl px-3 py-2 border border-crema-500/10">
        {metric === 'extraction' ? (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-crema-300">
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#0284c7] inline-block" /> {L('欠萃', 'Under')} &lt;16%
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#14b8a6] inline-block" /> {L('略欠', 'Low')} 16-18%
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#10b981] inline-block" /> {L('理想', 'Ideal')} 18-22%
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b] inline-block" /> {L('偏高', 'High')} 22-24.5%
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#ef4444] inline-block" /> {L('过萃', 'Over')} &gt;24.5%
            </span>
          </div>
        ) : metric === 'channeling' ? (
          <div className="flex flex-wrap items-center gap-2.5 text-crema-300">
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#10b981] inline-block" /> {L('致密均匀', 'Uniform')}
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#eab308] inline-block" /> {L('轻微偏流', 'Mild Bias')}
            </span>
            <span className="flex items-center gap-1">
              <i className="w-2.5 h-2.5 rounded-sm bg-[#ef4444] inline-block" /> {L('严重通道裂纹', 'Channeling')}
            </span>
          </div>
        ) : (
          <div className="text-crema-300">{L('深褐 = 干粉 ｜ 亮蓝 = 完全饱和浸润', 'Brown = Dry | Blue = Saturated')}</div>
        )}
        <div className="font-mono text-amber-300 shrink-0">
          {L('通道', 'Chan')} {channelingPct}% · {L('结构', 'Integrity')} {puckIntegrityPct}%
        </div>
      </div>
    </div>
  );
};
