import React from 'react';
import type { FlavorProfile } from '../../core/types';
import { useI18n } from '../../i18n/locale';

interface FlavorRadarChartProps {
  primary: FlavorProfile;
  primaryLabel?: string;
  secondary?: FlavorProfile | null;
  secondaryLabel?: string;
}

export const FlavorRadarChart: React.FC<FlavorRadarChartProps> = ({
  primary,
  primaryLabel,
  secondary,
  secondaryLabel,
}) => {
  const { L } = useI18n();
  const pLabel = primaryLabel ?? L('本次冲煮', 'Current');
  const sLabel = secondaryLabel ?? L('对照组', 'Ref B');

  const AXES: Array<{
    key: keyof Pick<FlavorProfile, 'acidity' | 'sweetness' | 'bitterness' | 'body' | 'clarity'>;
    label: string;
  }> = [
    { key: 'acidity', label: L('酸质 Acidity', 'Acidity') },
    { key: 'sweetness', label: L('甜感 Sweet', 'Sweetness') },
    { key: 'clarity', label: L('干净度 Clarity', 'Clarity') },
    { key: 'body', label: L('醇厚度 Body', 'Body') },
    { key: 'bitterness', label: L('苦感 Bitter', 'Bitterness') },
  ];
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 82;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;

  const polygonPoints = (profile: FlavorProfile) =>
    AXES.map((axis, idx) => {
      const val = Math.max(0, Math.min(100, profile[axis.key])) / 100;
      const a = angleFor(idx);
      return `${(cx + Math.cos(a) * maxR * val).toFixed(1)},${(cy + Math.sin(a) * maxR * val).toFixed(1)}`;
    }).join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[260px] mx-auto h-auto">
        {/* Concentric pentagons */}
        {[0.25, 0.5, 0.75, 1].map((scale) => {
          const pts = AXES.map((_, idx) => {
            const a = angleFor(idx);
            return `${(cx + Math.cos(a) * maxR * scale).toFixed(1)},${(cy + Math.sin(a) * maxR * scale).toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={scale}
              points={pts}
              fill="none"
              stroke="rgba(212,180,140,0.16)"
              strokeWidth={1}
            />
          );
        })}

        {/* Axis spokes & labels */}
        {AXES.map((axis, idx) => {
          const a = angleFor(idx);
          const x = cx + Math.cos(a) * maxR;
          const y = cy + Math.sin(a) * maxR;
          const lx = cx + Math.cos(a) * (maxR + 22);
          const ly = cy + Math.sin(a) * (maxR + 18);
          return (
            <g key={axis.key}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(212,180,140,0.16)" />
              <text x={lx} y={ly + 3} textAnchor="middle" fill="#d4b48c" fontSize={9.5}>
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* Secondary A/B overlay */}
        {secondary && (
          <polygon
            points={polygonPoints(secondary)}
            fill="rgba(56, 189, 248, 0.18)"
            stroke="#38bdf8"
            strokeWidth={1.8}
            strokeDasharray="4 2"
          />
        )}

        {/* Primary polygon */}
        <polygon
          points={polygonPoints(primary)}
          fill="rgba(245, 158, 11, 0.28)"
          stroke="#fbbf24"
          strokeWidth={2.2}
        />
      </svg>

      {/* Flavor tags */}
      {primary.notes.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {primary.notes.map((n) => (
            <span
              key={n}
              className="px-2 py-0.5 rounded-full text-[11px] bg-amber-500/15 text-amber-200 border border-amber-500/30"
            >
              {n}
            </span>
          ))}
        </div>
      )}

      {secondary && (
        <div className="flex justify-center gap-4 text-[11px] text-crema-300 pt-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> {pLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> {sLabel}
          </span>
        </div>
      )}
    </div>
  );
};
