import type { DifficultyLevel } from '../../core/types';
import React from 'react';
import { CheckCircle2, Circle, Clock } from 'lucide-react';
import type { BrewRecipe, SimulationSnapshot } from '../../core/types';
import { useI18n } from '../../i18n/locale';

interface PhaseGuideProps {
  difficulty: DifficultyLevel;
  recipe: BrewRecipe;
  snapshot: SimulationSnapshot;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const PhaseGuide: React.FC<PhaseGuideProps> = ({ difficulty, recipe, snapshot }) => {
  const { L } = useI18n();
  if (difficulty === 'high' && snapshot.phase !== 'completed') {
    return (
      <div className="rounded-2xl bg-espresso-900/80 border border-crema-500/15 p-3.5 text-xs">
        <strong className="text-rose-200">{L('高难度盲冲 · 配方步骤已隐藏', 'Blind Pro · Recipe Steps Hidden')}</strong>
        <p className="mt-1 text-crema-300">{L('凭滤杯液面、粉床状态与计时器完成冲煮，结束后揭晓全部萃取数据。', 'Watch the slurry, coffee bed and timer. Full data appears after brewing.')}</p>
      </div>
    );
  }
  const activeStepIndex = recipe.steps.findIndex(
    (s, idx) =>
      snapshot.timeSec >= s.startSec &&
      (snapshot.timeSec < s.endSec || idx === recipe.steps.length - 1)
  );
  const currentIdx = snapshot.phase === 'idle' ? 0 : Math.max(0, activeStepIndex);
  const activeStep = recipe.steps[currentIdx];

  return (
    <div className="rounded-2xl bg-espresso-900/80 border border-crema-500/15 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-crema-200">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>
            {L('冲煮步骤指南', 'Recipe Steps')} · {recipe.name}
          </span>
        </div>
        <span className="text-[11px] font-mono text-crema-400 tabular-nums">
          {L('目标', 'Target')} {fmtTime(recipe.targetTimeSec)}
        </span>
      </div>

      {/* Active step highlight tip */}
      {difficulty !== 'medium' && activeStep && (
        <div className="mb-2.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-100 leading-relaxed">
          <span className="font-semibold text-amber-300 mr-1.5">{activeStep.label}:</span>
          {activeStep.tip}
        </div>
      )}

      {/* Compact step list */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
        {recipe.steps.map((step, idx) => {
          const isDone = snapshot.phase === 'completed' || (snapshot.phase !== 'idle' && idx < currentIdx);
          const isCurrent = snapshot.phase !== 'idle' && snapshot.phase !== 'completed' && idx === currentIdx;
          return (
            <div
              key={step.id}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] border transition ${
                isCurrent
                  ? 'bg-amber-600/20 border-amber-500/40 text-amber-100'
                  : isDone
                    ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-300/80'
                    : 'bg-espresso-950/50 border-crema-500/10 text-crema-400'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className={`w-3.5 h-3.5 shrink-0 ${isCurrent ? 'text-amber-400' : 'text-crema-600'}`} />
                )}
                <span className="truncate font-medium">{step.label}</span>
              </div>
              <div className="font-mono tabular-nums shrink-0 text-[10px] opacity-85">
                {fmtTime(step.startSec)} · {step.targetWaterG}g
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
