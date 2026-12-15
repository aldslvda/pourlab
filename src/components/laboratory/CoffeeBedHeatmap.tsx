import React, { useState } from 'react';
import type { BedCell } from '../../core/types';
import { useI18n, type Locale } from '../../i18n/locale';

type HeatmapMetric = 'extraction' | 'temp' | 'moisture';

interface CoffeeBedHeatmapProps {
  bedProfileMm?: number[];
  bedFlatnessPct?: number;
  baseBedHeightMm?: number;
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
  if (ey < 18) return '#14b8a6'; // Approaching ideal teal
  if (ey <= 22) return '#10b981'; // Ideal emerald
  if (ey <= 24.5) return '#f59e0b'; // Slightly high amber
  return '#ef4444'; // Over-extracted red
}

function extractionBandLabel(cell: BedCell, locale: Locale): string {
  const en = locale === 'en';
  if (cell.moisture < 0.1) return en ? 'Dry' : '未浸润';
  const ey = cell.extraction * 100;
  if (ey < 16) return en ? 'Under' : '欠萃';
  if (ey < 18) return en ? 'Slightly Low' : '略欠';
  if (ey <= 22) return en ? 'Ideal Golden' : '理想黄金';
  if (ey <= 24.5) return en ? 'High / Edge' : '偏高/过萃边缘';
  return en ? 'Over' : '过萃';
}

export const CoffeeBedHeatmap: React.FC<CoffeeBedHeatmapProps> = ({
  bedProfileMm, bedFlatnessPct, baseBedHeightMm,
  cells,
  gridRows,
  gridCols,
  uniformityPct,
  bedAvgTempC,
}) => {
  const { locale, L } = useI18n();
  const [metric, setMetric] = useState<HeatmapMetric>('extraction');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const W = 340;
  const H = 205;
  const cx = W / 2;
  const lateral = gridCols >= 10;
  const topY = lateral ? 72 : 20;
  const botY = 185;
  const coneH = botY - topY;
  const topHalfW = 132;
  const botHalfW = 24;

  const halfWAt = (fracFromTop: number) => topHalfW - (topHalfW - botHalfW) * fracFromTop;

  const base = baseBedHeightMm || (bedProfileMm?.reduce((a,b)=>a+b,0) || gridCols)/gridCols;
  const surface = Array.from({length:gridCols+1},(_,i)=>{
    const left=bedProfileMm?.[Math.max(0,i-1)]??base;
    const right=bedProfileMm?.[Math.min(gridCols-1,i)]??base;
    return Math.max(0.4, Math.min(1.45,(left+right)/(2*base)));
  });
  function point(i:number,d:number) {
    const height=surface[i]*(1-d/gridRows);
    const width=botHalfW+height*88;
    return `${cx+(2*i/gridCols-1)*width},${botY-height*coneH}`;
  }
  const selectedCell = selectedKey
    ? cells.find((c) => `${c.d}-${c.r}` === selectedKey) ?? null
    : null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-crema-200">{L('V60 粉床剖面单元热力图', 'V60 Coffee Bed Cross-Section')}</div>
        <div className="inline-flex rounded-lg bg-espresso-950 p-0.5 border border-crema-500/15 text-[11px]">
          {(
            [
              ['extraction', L('萃取度', 'Extraction')],
              ['temp', L('温度分布', 'Temp')],
              ['moisture', L('含水量', 'Moisture')],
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
        onPointerLeave={e => { if(e.pointerType==='mouse') setSelectedKey(null); }}
      >
        {/* Left-to-right columns; old records use mirrored rings */}
        {cells.map((cell) => {
          const key = `${cell.d}-${cell.r}`;
          const isSelected = key === selectedKey;
          const f0 = cell.d / gridRows;
          const f1 = (cell.d + 1) / gridRows;
          const y0 = topY + f0 * coneH;
          const y1 = topY + f1 * coneH;
          const hw0 = halfWAt(f0);
          const hw1 = halfWAt(f1);

          const r0 = cell.r / gridCols;
          const r1 = (cell.r + 1) / gridCols;
          const fill = colorForCell(cell, metric);

          if(lateral) {
            const {r,d}=cell;
            return <polygon key={key} className="cursor-pointer"
              points={[point(r,d),point(r+1,d),point(r+1,d+1),point(r,d+1)].join(' ')}
              fill={fill} stroke={isSelected?'#fff':'#140e0b'} strokeWidth={isSelected?1.8:0.7}
              onPointerEnter={e=>{if(e.pointerType==='mouse') setSelectedKey(key);}}
              onClick={()=>setSelectedKey(key)} />;
          }
          // Right half trapezoid
          const rightPts = `${cx + hw0 * r0},${y0} ${cx + hw0 * r1},${y0} ${cx + hw1 * r1},${y1} ${cx + hw1 * r0},${y1}`;
          // Left half trapezoid (mirrored)
          const leftPts = `${cx - hw0 * r1},${y0} ${cx - hw0 * r0},${y0} ${cx - hw1 * r0},${y1} ${cx - hw1 * r1},${y1}`;

          return (
            <g
              key={key}
              className="cursor-pointer"
              onPointerEnter={() => setSelectedKey(key)}
              onClick={() => setSelectedKey((prev) => (prev === key ? null : key))}
            >
              <polygon
                points={rightPts}
                fill={fill}
                stroke={isSelected ? '#ffffff' : '#140e0b'}
                strokeWidth={isSelected ? 1.8 : 0.7}
              />
              <polygon
                points={leftPts}
                fill={fill}
                stroke={isSelected ? '#ffffff' : '#140e0b'}
                strokeWidth={isSelected ? 1.8 : 0.7}
              />
            </g>
          );
        })}

        {/* V60 cone outline */}
        <polygon
          points={lateral ? [...surface.map((_,i)=>point(i,0)),point(gridCols,gridRows),point(0,gridRows)].join(' ') : `${cx - topHalfW},${topY} ${cx + topHalfW},${topY} ${cx + botHalfW},${botY} ${cx - botHalfW},${botY}`}
          fill="none"
          stroke="rgba(245, 232, 212, 0.45)"
          strokeWidth={2}
          className="pointer-events-none"
        />

        {/* Center axis dashed line */}
        <line
          x1={cx}
          y1={topY}
          x2={cx}
          y2={botY}
          stroke="rgba(255,255,255,0.22)"
          strokeDasharray="3 3"
          className="pointer-events-none"
        />
        <text x={cx} y={13} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          {lateral ? L('左滤纸壁 ← 中心 → 右滤纸壁','Left Wall ← Center → Right Wall') : L('中心轴线 ←→ 滤纸壁', 'Center Axis ←→ Filter Wall')}
        </text>
        <text x={cx} y={H - 4} textAnchor="middle" fill="#a89078" fontSize={9.5}>
          {L('底部滤孔出口', 'Bottom Orifice')}
        </text>
      </svg>

      {/* Interactive Cell Readout Bar */}
      <div className="rounded-xl bg-espresso-950/85 border border-crema-500/15 px-3 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
        {selectedCell ? (
          <>
            <span className="text-crema-300">
              {lateral && <>{Math.abs(selectedCell.r+0.5-gridCols/2)<1 ? L('中心','Center') : selectedCell.r<gridCols/2 ? L('左侧','Left') : L('右侧','Right')} · </>}
              {L('第', 'Layer')} <strong className="font-mono text-crema-100">{selectedCell.d + 1}</strong>{' '}
              {lateral ? L('层 · 第','· Column') : L('层 · 距中心第', '· Ring')}{' '}
              <strong className="font-mono text-crema-100">{selectedCell.r + 1}</strong> {L(lateral?'列':'圈', '')}
              <span className="ml-1.5 text-amber-300">({extractionBandLabel(selectedCell, locale)})</span>
            </span>
            <span className="font-mono tabular-nums text-crema-200 flex items-center gap-2.5">
              <span>
                {L('萃取', 'EY')}{' '}
                <strong className="text-emerald-300">{(selectedCell.extraction * 100).toFixed(1)}%</strong>
              </span>
              <span>
                {L('温度', 'Temp')} <strong className="text-orange-300">{selectedCell.tempC.toFixed(1)}°C</strong>
              </span>
              <span>
                {L('含水', 'Wet')}{' '}
                <strong className="text-sky-300">{Math.round(selectedCell.moisture * 100)}%</strong>
              </span>
            </span>
          </>
        ) : (
          <span className="text-crema-400">
            {L(
              '👆 悬停或点击上方任意粉床格子，查看该位置的局部萃取率、温度与含水量',
              '👆 Hover or tap any cell to inspect local extraction, temperature, and moisture'
            )}
          </span>
        )}
      </div>

      {/* Complete Legend & stats */}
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
        ) : metric === 'temp' ? (
          <div className="flex items-center gap-2 text-crema-300">
            <span>25°C</span>
            <span
              className="w-20 h-2 rounded-full inline-block"
              style={{ background: 'linear-gradient(90deg, rgb(45,80,190), rgb(160,185,105), rgb(250,80,25))' }}
            />
            <span>95°C</span>
            <span className="ml-1">
              {L('均温', 'Avg')} <strong className="font-mono text-orange-300">{bedAvgTempC.toFixed(1)}°C</strong>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-crema-300">
            <span>{L('干粉 0%', 'Dry 0%')}</span>
            <span
              className="w-20 h-2 rounded-full inline-block"
              style={{ background: 'linear-gradient(90deg, rgb(58,45,42), rgb(16,170,237))' }}
            />
            <span>{L('饱和 100%', 'Wet 100%')}</span>
          </div>
        )}
        <div className="font-mono text-emerald-300 shrink-0">
          {L('均匀度', 'Uniformity')} {uniformityPct}%{bedFlatnessPct !== undefined && ` · ${L('平整度','Flatness')} ${bedFlatnessPct}%`}
        </div>
      </div>
    </div>
  );
};
