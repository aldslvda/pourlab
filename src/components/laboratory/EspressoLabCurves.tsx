import React, { useState } from 'react';
import type { EspressoPoint } from '../../core/espresso-engine/espressoEngine';
import { useI18n } from '../../i18n/locale';

interface EspressoLabCurvesProps {
  history: EspressoPoint[];
  compareHistory?: EspressoPoint[];
}

type CurveMode = 'pressure-flow' | 'ey-yield';

export const EspressoLabCurves: React.FC<EspressoLabCurvesProps> = ({ history, compareHistory }) => {
  const { L } = useI18n();
  const [mode, setMode] = useState<CurveMode>('pressure-flow');

  const W = 400;
  const H = 210;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxTime = Math.max(
    32,
    history.length > 0 ? history[history.length - 1].timeSec : 32,
    compareHistory && compareHistory.length > 0 ? compareHistory[compareHistory.length - 1].timeSec : 32
  );

  const xOf = (t: number) => padL + (t / maxTime) * plotW;

  const buildPath = (pts: EspressoPoint[], getVal: (p: EspressoPoint) => number, minV: number, maxV: number) => {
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
        <div className="text-xs font-semibold text-crema-200">{L('手压意式实时曲线', 'Espresso Live Curves')}</div>
        <div className="inline-flex rounded-lg bg-espresso-950 p-0.5 border border-crema-500/15 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('pressure-flow')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'pressure-flow' ? 'bg-amber-600/30 text-amber-200 font-medium' : 'text-crema-400'
            }`}
          >
            {L('压力 / 流速', 'Pressure / Flow')}
          </button>
          <button
            type="button"
            onClick={() => setMode('ey-yield')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'ey-yield' ? 'bg-amber-600/30 text-amber-200 font-medium' : 'text-crema-400'
            }`}
          >
            {L('萃取率 / 液重', 'EY % / Yield')}
          </button>
        </div>
      </div>

      {history.length < 2 ? (
        <div className="h-[190px] rounded-xl bg-espresso-950/80 border border-crema-500/10 flex items-center justify-center text-xs text-crema-400">
          {L('去「手压浓缩」拉杆萃取后，这里将展示完整压力与流速曲线…', 'Pull a shot on the Espresso tab to plot live curves…')}
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          <rect x={padL} y={padT} width={plotW} height={plotH} rx={6} fill="#140e0b" stroke="rgba(212,180,140,0.16)" />

          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const y = padT + plotH - f * plotH;
            const label = mode === 'pressure-flow' ? `${(f * 11).toFixed(0)}b` : `${Math.round(f * 26)}%`;
            return (
              <g key={f}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="rgba(212,180,140,0.08)" />
                <text x={padL - 5} y={y + 3} textAnchor="end" fill="#8c735b" fontSize={9} fontFamily="monospace">
                  {label}
                </text>
              </g>
            );
          })}

          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const t = Math.round(f * maxTime);
            return (
              <text key={f} x={xOf(t)} y={H - 10} textAnchor="middle" fill="#8c735b" fontSize={9} fontFamily="monospace">
                {t}s
              </text>
            );
          })}

          {mode === 'pressure-flow' ? (
            <>
              {compareHistory && compareHistory.length > 1 && (
                <path
                  d={buildPath(compareHistory, (p) => p.pressureBar, 0, 11)}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
              )}
              <path
                d={buildPath(history, (p) => p.pressureBar, 0, 11)}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2.2}
              />
              <path
                d={buildPath(history, (p) => p.flowGs, 0, 4.5)}
                fill="none"
                stroke="#34d399"
                strokeWidth={2}
              />
            </>
          ) : (
            <>
              {compareHistory && compareHistory.length > 1 && (
                <path
                  d={buildPath(compareHistory, (p) => p.eyPct, 0, 26)}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  opacity={0.75}
                />
              )}
              <path
                d={buildPath(history, (p) => p.eyPct, 0, 26)}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2.2}
              />
              <path
                d={buildPath(history, (p) => p.yieldG, 0, 55)}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={1.8}
                strokeDasharray="3 2"
              />
            </>
          )}
        </svg>
      )}

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-crema-300">
        {mode === 'pressure-flow' ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-500 inline-block" /> {L('实测压力 (0-11 Bar)', 'Pressure (0–11 Bar)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> {L('流速 (0-4.5 g/s)', 'Flow (0–4.5 g/s)')}
            </span>
            {compareHistory && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {L('对照组压力', 'Ref B Pressure')}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" /> {L('萃取率 EY (%)', 'EY (%)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-violet-400 inline-block" /> {L('累计液重 (0-55g)', 'Yield (0–55g)')}
            </span>
            {compareHistory && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {L('对照组 EY', 'Ref B EY')}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};
