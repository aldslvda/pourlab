import React, { useState } from 'react';
import type { TimeSeriesPoint } from '../../core/types';
import { useI18n } from '../../i18n/locale';

interface FlowCurvesChartProps {
  history: TimeSeriesPoint[];
  compareHistory?: TimeSeriesPoint[];
}

type CurveMode = 'flow' | 'temp-tds';

export const FlowCurvesChart: React.FC<FlowCurvesChartProps> = ({ history, compareHistory }) => {
  const { L } = useI18n();
  const [mode, setMode] = useState<CurveMode>('flow');

  const W = 400;
  const H = 210;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxTime = Math.max(
    60,
    history.length > 0 ? history[history.length - 1].timeSec : 60,
    compareHistory && compareHistory.length > 0 ? compareHistory[compareHistory.length - 1].timeSec : 60
  );

  const xOf = (t: number) => padL + (t / maxTime) * plotW;

  const buildPath = (pts: TimeSeriesPoint[], getVal: (p: TimeSeriesPoint) => number, minV: number, maxV: number) => {
    if (pts.length === 0) return '';
    return pts
      .map((p, idx) => {
        const x = xOf(p.timeSec);
        const norm = (Math.max(minV, Math.min(maxV, getVal(p))) - minV) / Math.max(0.001, maxV - minV);
        const y = padT + plotH - norm * plotH;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-crema-200">{L('实时萃取动态曲线', 'Live Extraction Curves')}</div>
        <div className="inline-flex rounded-lg bg-espresso-950 p-0.5 border border-crema-500/15 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('flow')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'flow' ? 'bg-amber-600/30 text-amber-200 font-medium' : 'text-crema-400'
            }`}
          >
            {L('流速 (g/s)', 'Flow (g/s)')}
          </button>
          <button
            type="button"
            onClick={() => setMode('temp-tds')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'temp-tds' ? 'bg-amber-600/30 text-amber-200 font-medium' : 'text-crema-400'
            }`}
          >
            {L('萃取率 / 温度', 'EY % / Temp')}
          </button>
        </div>
      </div>

      {history.length < 2 ? (
        <div className="h-[190px] rounded-xl bg-espresso-950/80 border border-crema-500/10 flex items-center justify-center text-xs text-crema-400">
          {L('开始注水后将实时绘制曲线…', 'Start pouring to plot live curves…')}
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          <rect x={padL} y={padT} width={plotW} height={plotH} rx={6} fill="#140e0b" stroke="rgba(212,180,140,0.16)" />

          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const y = padT + plotH - f * plotH;
            const label = mode === 'flow' ? (f * 10).toFixed(0) : `${Math.round(f * 26)}%`;
            return (
              <g key={f}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(212,180,140,0.08)" />
                <text x={padL - 5} y={y + 3} textAnchor="end" fill="#8c735b" fontSize={9} fontFamily="monospace">
                  {label}
                </text>
              </g>
            );
          })}

          {/* Time axis ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const t = Math.round(f * maxTime);
            const m = Math.floor(t / 60);
            const s = t % 60;
            return (
              <text key={f} x={xOf(t)} y={H - 10} textAnchor="middle" fill="#8c735b" fontSize={9} fontFamily="monospace">
                {m}:{s.toString().padStart(2, '0')}
              </text>
            );
          })}

          {mode === 'flow' ? (
            <>
              {compareHistory && compareHistory.length > 1 && (
                <path
                  d={buildPath(compareHistory, (p) => p.drawdownRateGs, 0, 10)}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
              )}
              <path
                d={buildPath(history, (p) => p.pourRateGs, 0, 10)}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2}
              />
              <path
                d={buildPath(history, (p) => p.drawdownRateGs, 0, 10)}
                fill="none"
                stroke="#34d399"
                strokeWidth={2.2}
              />
            </>
          ) : (
            <>
              {compareHistory && compareHistory.length > 1 && (
                <path
                  d={buildPath(compareHistory, (p) => p.extractionYieldPct, 0, 26)}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
              )}
              <path
                d={buildPath(history, (p) => p.extractionYieldPct, 0, 26)}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2.2}
              />
              <path
                d={buildPath(history, (p) => p.bedAvgTempC, 65, 100)}
                fill="none"
                stroke="#f97316"
                strokeWidth={1.8}
                strokeDasharray="3 2"
              />
            </>
          )}
        </svg>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-crema-300">
        {mode === 'flow' ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-500 inline-block" /> {L('注水流速 (g/s)', 'Pour Rate (g/s)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> {L('下渗滴滤流速 (g/s)', 'Drawdown (g/s)')}
            </span>
            {compareHistory && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {L('对比组滤速', 'Ref B Drawdown')}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" /> {L('萃取率 EY (%)', 'EY (%)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-orange-500 inline-block" /> {L('粉床温度 (65-100°C)', 'Bed Temp (65–100°C)')}
            </span>
            {compareHistory && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {L('对比组 EY', 'Ref B EY')}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};
