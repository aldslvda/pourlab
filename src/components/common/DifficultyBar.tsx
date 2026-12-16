import { Target } from 'lucide-react';
import type { DifficultyLevel } from '../../core/types';
import { useI18n } from '../../i18n/locale';

const colors = {
  low: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
  medium: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
  high: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
};

export function getDifficultyBadge(difficulty: DifficultyLevel, L: ReturnType<typeof useI18n>['L']) {
  const label = { low: L('低难度', 'Easy'), medium: L('中难度', 'Medium'), high: L('高难度 · 盲冲', 'Hard · Blind') };
  return { label: label[difficulty], className: `inline-block rounded-full border px-2 py-0.5 text-[10px] whitespace-nowrap ${colors[difficulty]}` };
}

interface Props {
  difficulty: DifficultyLevel;
  onChange: (level: DifficultyLevel) => void;
}

export function DifficultyBar({ difficulty, onChange }: Props) {
  const { L } = useI18n();
  const labels = { low: L('低', 'Easy'), medium: L('中', 'Med'), high: L('高', 'Hard') };
  const descriptions = {
    low: L('全量数据 · 显示实时 TDS/EY、透视与步骤提示', 'Full HUD · Live TDS/EY, X-ray & step coaching'),
    medium: L('进阶模式 · 隐藏实时 TDS/EY、透视、告警与参考线', 'Barista · Hides live TDS/EY, X-ray, alerts & target guides'),
    high: L('盲冲挑战 · 隐藏称重、曲线与实时指标，收杯后揭晓', 'Blind Pro · Hides weight, curves & live sensors until finish'),
  };
  return (
    <div className="rounded-xl bg-espresso-900/75 border border-crema-500/15 px-3 py-1.5 mb-2.5 sm:mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-crema-200">
        <Target size={15} className="text-amber-400" />{L('难度', 'Difficulty')}
        <div role="radiogroup" aria-label={L('难度', 'Difficulty')} className="flex rounded-lg bg-espresso-950 p-0.5">
          {(['low', 'medium', 'high'] as const).map(level => (
            <label key={level} className="cursor-pointer">
              <input type="radio" className="sr-only peer" name="difficulty" value={level} checked={difficulty === level} onChange={() => onChange(level)} />
              <span className={`block rounded-md border py-1.5 px-4 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-300 ${difficulty === level ? colors[level] : 'border-transparent text-crema-400 hover:text-crema-100'}`}>
                {labels[level]}
              </span>
            </label>
          ))}
        </div>
      </div>
      <span className="text-[11px] text-crema-400 min-w-0">{descriptions[difficulty]}</span>
    </div>
  );
}
