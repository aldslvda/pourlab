import React from 'react';
import { useI18n } from '../../i18n/locale';

interface PointData {
  label: string;
  ey: number;
  tds: number;
  color: string;
}

interface EspressoControlChartProps {
  primary: PointData;
  secondary?: PointData | null;
}

export const EspressoControlChart: React.FC<EspressoControlChartProps> = ({ primary, secondary }) => {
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
  const minTds = 5;
  const maxTds = 15;

  const xOf = (ey: number) => padL + ((Math.max(minEy, Math.min(maxEy, ey)) - minEy) / (maxEy - minEy)) * plotW;
  const yOf = (tds: number) =>
    padT + plotH - ((Math.max(minTds, Math.min(maxTds, tds)) - minTds) / (maxTds - minTds)) * plotH;

  const idealX1 = xOf(18);
  const idealX2 = xOf(22);
  const idealY1 = yOf(11.5);
  const idealY2 = yOf(8.0);

  const eyTicks = [14, 16, 18, 20, 22, 24, 26];
  const tdsTicks = [5, 7, 8, 10, 11.5, 13, 15];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        <rect x={padL} y={padT} width={plotW} height={plotH} rx={6} fill="#140e0b" stroke="rgba(212,180,140,0.18)" />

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
              stroke={tds === 8 || tds === 11.5 ? 'rgba(52,211,153,0.35)' : 'rgba(212,180,140,0.08)'}
              strokeDasharray={tds === 8 || tds === 11.5 ? '4 3' : undefined}
            />
            <text x={padL - 6} y={yOf(tds) + 3} textAnchor="end" fill="#a89078" fontSize={9} fontFamily="monospace">
              {tds.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Golden Espresso Ideal Box */}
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
          fill="rgba(110, 231, 183, 0.9)"
          fontSize={10}
          fontWeight={600}
        >
          {L('黄金浓缩区', 'Golden Espresso')}
        </text>

        <text x={padL + 8} y={padT + 14} fill="#8c735b" fontSize={9}>
          {L('Ristretto · 欠萃', 'Ristretto · Under')}
        </text>
        <text x={padL + plotW - 8} y={padT + 14} textAnchor="end" fill="#8c735b" fontSize={9}>
          {L('极浓 · 过萃', 'Intense · Over')}
        </text>
        <text x={padL + 8} y={padT + plotH - 8} fill="#8c735b" fontSize={9}>
          {L('Lungo · 欠萃', 'Lungo · Under')}
        </text>
        <text x={padL + plotW - 8} y={padT + plotH - 8} textAnchor="end" fill="#8c735b" fontSize={9}>
          {L('稀薄 · 过萃', 'Thin · Over')}
        </text>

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
          {L('意式浓度 TDS (%)', 'Espresso TDS (%)')}
        </text>

        {secondary && secondary.ey > 0.5 && (
          <g>
            <circle cx={xOf(secondary.ey)} cy={yOf(secondary.tds)} r={8} fill={secondary.color} opacity={0.22} />
            <circle cx={xOf(secondary.ey)} cy={yOf(secondary.tds)} r={4.5} fill={secondary.color} stroke="#120d0a" strokeWidth={1.5} />
          </g>
        )}

        {primary.ey > 0.5 && (
          <g>
            <circle cx={xOf(primary.ey)} cy={yOf(primary.tds)} r={10} fill={primary.color} opacity={0.24} />
            <circle cx={xOf(primary.ey)} cy={yOf(primary.tds)} r={5.5} fill={primary.color} stroke="#fff" strokeWidth={1.5} />
          </g>
        )}
      </svg>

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
