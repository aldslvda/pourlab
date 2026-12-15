import React from 'react';
import { useI18n } from '../../i18n/locale';

interface PointData {
  label: string;
  ey: number;
  tds: number;
  color: string;
}

interface ScaBrewingChartProps {
  primary: PointData;
  secondary?: PointData | null;
}

export const ScaBrewingChart: React.FC<ScaBrewingChartProps> = ({ primary, secondary }) => {
  const { L } = useI18n();
  const W = 380;
  const H = 260;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minEy = 14;
  const maxEy = 26;
  const minTds = 0.8;
  const maxTds = 1.8;

  const xOf = (ey: number) => padL + ((Math.max(minEy, Math.min(maxEy, ey)) - minEy) / (maxEy - minEy)) * plotW;
  const yOf = (tds: number) =>
    padT + plotH - ((Math.max(minTds, Math.min(maxTds, tds)) - minTds) / (maxTds - minTds)) * plotH;

  const idealX1 = xOf(18);
  const idealX2 = xOf(22);
  const idealY1 = yOf(1.45);
  const idealY2 = yOf(1.15);

  const eyTicks = [14, 16, 18, 20, 22, 24, 26];
  const tdsTicks = [0.8, 1.0, 1.15, 1.3, 1.45, 1.6, 1.8];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        {/* Background */}
        <rect x={padL} y={padT} width={plotW} height={plotH} rx={6} fill="#140e0b" stroke="rgba(212,180,140,0.18)" />

        {/* Grid lines */}
        {eyTicks.map((ey) => (
          <g key={`ey-${ey}`}>
            <line
              x1={xOf(ey)}
              y1={padT}
              x2={xOf(ey)}
              y2={padT + plotH}
              stroke={ey === 18 || ey === 22 ? 'rgba(52,211,153,0.35)' : 'rgba(212,180,140,0.08)'}
              strokeDasharray={ey === 18 || ey === 22 ? '4 3' : undefined}
            />
            <text x={xOf(ey)} y={H - 14} textAnchor="middle" fill="#a89078" fontSize={9.5} fontFamily="monospace">
              {ey}%
            </text>
          </g>
        ))}

        {tdsTicks.map((tds) => (
          <g key={`tds-${tds}`}>
            <line
              x1={padL}
              y1={yOf(tds)}
              x2={padL + plotW}
              y2={yOf(tds)}
              stroke={tds === 1.15 || tds === 1.45 ? 'rgba(52,211,153,0.35)' : 'rgba(212,180,140,0.08)'}
              strokeDasharray={tds === 1.15 || tds === 1.45 ? '4 3' : undefined}
            />
            <text x={padL - 6} y={yOf(tds) + 3} textAnchor="end" fill="#a89078" fontSize={9} fontFamily="monospace">
              {tds.toFixed(2)}
            </text>
          </g>
        ))}

        {/* Golden Cup Ideal Zone */}
        <rect
          x={idealX1}
          y={idealY1}
          width={idealX2 - idealX1}
          height={idealY2 - idealY1}
          fill="rgba(16, 185, 129, 0.16)"
          stroke="rgba(52, 211, 153, 0.7)"
          strokeWidth={1.5}
          rx={4}
        />
        <text
          x={(idealX1 + idealX2) / 2}
          y={(idealY1 + idealY2) / 2 + 3}
          textAnchor="middle"
          fill="rgba(110, 231, 183, 0.85)"
          fontSize={10}
          fontWeight={600}
        >
          {L('SCA 黄金杯区', 'SCA Golden Cup')}
        </text>

        {/* Zone hints */}
        <text x={padL + 8} y={padT + 14} fill="#8c735b" fontSize={9}>
          {L('浓 · 欠萃', 'Strong · Under')}
        </text>
        <text x={padL + plotW - 8} y={padT + 14} textAnchor="end" fill="#8c735b" fontSize={9}>
          {L('浓 · 过萃', 'Strong · Over')}
        </text>
        <text x={padL + 8} y={padT + plotH - 8} fill="#8c735b" fontSize={9}>
          {L('淡 · 欠萃', 'Weak · Under')}
        </text>
        <text x={padL + plotW - 8} y={padT + plotH - 8} textAnchor="end" fill="#8c735b" fontSize={9}>
          {L('淡 · 过萃', 'Weak · Over')}
        </text>

        {/* Axis labels */}
        <text x={padL + plotW / 2} y={H - 2} textAnchor="middle" fill="#d4b48c" fontSize={10}>
          {L('萃取率 Extraction Yield (EY%)', 'Extraction Yield (EY %)')}
        </text>
        <text
          x={11}
          y={padT + plotH / 2}
          textAnchor="middle"
          fill="#d4b48c"
          fontSize={10}
          transform={`rotate(-90 11 ${padT + plotH / 2})`}
        >
          {L('浓度 TDS (%)', 'Strength TDS (%)')}
        </text>

        {/* Secondary A/B comparison dot */}
        {secondary && secondary.ey > 0.5 && (
          <g>
            <circle cx={xOf(secondary.ey)} cy={yOf(secondary.tds)} r={8} fill={secondary.color} opacity={0.22} />
            <circle cx={xOf(secondary.ey)} cy={yOf(secondary.tds)} r={4.5} fill={secondary.color} stroke="#120d0a" strokeWidth={1.5} />
          </g>
        )}

        {/* Primary brew dot */}
        {primary.ey > 0.5 && (
          <g>
            <circle cx={xOf(primary.ey)} cy={yOf(primary.tds)} r={10} fill={primary.color} opacity={0.24} />
            <circle cx={xOf(primary.ey)} cy={yOf(primary.tds)} r={5.5} fill={primary.color} stroke="#fff" strokeWidth={1.5} />
          </g>
        )}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mt-1.5 text-[11px] text-crema-300">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: primary.color }} />
          <span>
            {primary.label} ({primary.ey.toFixed(1)}% / {primary.tds.toFixed(2)}%)
          </span>
        </div>
        {secondary && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: secondary.color }} />
            <span>
              {secondary.label} ({secondary.ey.toFixed(1)}% / {secondary.tds.toFixed(2)}%)
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
