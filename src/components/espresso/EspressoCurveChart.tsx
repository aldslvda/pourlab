import React from 'react';
import type { EspressoPoint, EspressoProfilePreset } from '../../core/espresso-engine/espressoEngine';
import { useI18n } from '../../i18n/locale';

interface EspressoCurveChartProps {
  hideGuide?: boolean;
  history: EspressoPoint[];
  preset: EspressoProfilePreset;
}

export const EspressoCurveChart: React.FC<EspressoCurveChartProps> = ({ history, preset, hideGuide }) => {
  const { L } = useI18n();
  const W = 380;
  const H = 155;
  const padL = 32;
  const padR = 32;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxT = Math.max(
    36,
    preset.targetTimeRange[1] + 4,
    history.length > 0 ? history[history.length - 1].timeSec + 2 : 36
  );

  const xOf = (t: number) => padL + (Math.min(maxT, t) / maxT) * plotW;
  const yBar = (b: number) => padT + plotH - (Math.max(0, Math.min(11, b)) / 11) * plotH;
  const yFlow = (f: number) => padT + plotH - (Math.max(0, Math.min(4.5, f)) / 4.5) * plotH;

  const guidePath = preset.guideCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xOf(pt.t).toFixed(1)},${yBar(pt.bar).toFixed(1)}`)
    .join(' ');

  const barPath = history
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.timeSec).toFixed(1)},${yBar(p.pressureBar).toFixed(1)}`)
    .join(' ');

  const flowPath = history
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.timeSec).toFixed(1)},${yFlow(p.flowGs).toFixed(1)}`)
    .join(' ');

  return (
    <div className="rounded-2xl bg-espresso-900/80 border border-crema-500/15 p-3 space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-crema-200">
          {L('实时压力 & 流速曲线', 'Live Pressure & Flow Curve')}
        </span>
        {!hideGuide && (
          <span className="text-[10px] text-crema-400">
            {L('虚线 = 推荐压杆曲线', 'Dashed = Target Profile')}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        <rect x={padL} y={padT} width={plotW} height={plotH} rx={6} fill="#140e0b" stroke="rgba(212,180,140,0.16)" />

        {/* Horizontal grid for Bar (0, 3, 6, 9) */}
        {[0, 3, 6, 9].map((b) => (
          <g key={b}>
            <line
              x1={padL}
              y1={yBar(b)}
              x2={padL + plotW}
              y2={yBar(b)}
              stroke={b === 9 ? 'rgba(52,211,153,0.28)' : 'rgba(212,180,140,0.08)'}
              strokeDasharray={b === 9 ? '3 3' : undefined}
            />
            <text x={padL - 5} y={yBar(b) + 3} textAnchor="end" fill="#d4b48c" fontSize={8.5} fontFamily="monospace">
              {b}b
            </text>
          </g>
        ))}

        {/* Right axis Flow labels */}
        {[0, 1.5, 3.0, 4.5].map((f) => (
          <text key={f} x={W - padR + 4} y={yFlow(f) + 3} textAnchor="start" fill="#38bdf8" fontSize={8} fontFamily="monospace">
            {f.toFixed(1)}
          </text>
        ))}

        {/* Time ticks */}
        {[0, 10, 20, 30].map((t) => (
          <text key={t} x={xOf(t)} y={H - 7} textAnchor="middle" fill="#8c735b" fontSize={8.5} fontFamily="monospace">
            {t}s
          </text>
        ))}

        {/* Target guide pressure curve */}
        {!hideGuide && (
          <path
            d={guidePath}
            fill="none"
            stroke="rgba(251, 191, 36, 0.35)"
            strokeWidth={1.8}
            strokeDasharray="5 4"
          />
        )}

        {/* Actual flow curve */}
        {history.length > 1 && (
          <path d={flowPath} fill="none" stroke="#38bdf8" strokeWidth={1.8} opacity={0.9} />
        )}

        {/* Actual pressure curve */}
        {history.length > 1 && (
          <path d={barPath} fill="none" stroke="#f59e0b" strokeWidth={2.2} />
        )}
      </svg>

      <div className="flex flex-wrap items-center gap-3.5 text-[10px] text-crema-300">
        <span className="flex items-center gap-1">
          <i className="w-3 h-0.5 bg-amber-500 inline-block" /> {L('实测压力 (Bar)', 'Pressure (Bar)')}
        </span>
        <span className="flex items-center gap-1">
          <i className="w-3 h-0.5 bg-sky-400 inline-block" /> {L('流速 (g/s)', 'Flow (g/s)')}
        </span>
        {!hideGuide && (
          <span className="flex items-center gap-1">
            <i className="w-3 h-0.5 border-b border-dashed border-amber-300/60 inline-block" />{' '}
            {L('目标压感参考', 'Target Guide')}
          </span>
        )}
      </div>
    </div>
  );
};
