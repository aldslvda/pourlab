import { getDifficultyBadge } from '../common/DifficultyBar';
import type { DifficultyLevel } from '../../core/types';
import React from 'react';
import { Award, FlaskConical, RotateCcw, Save, X } from 'lucide-react';
import type { EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import { useI18n } from '../../i18n/locale';
import { FlavorRadarChart } from '../laboratory/FlavorRadarChart';

interface EspressoResultModalProps {
  difficulty: DifficultyLevel;
  snapshot: EspressoSnapshot;
  beanName: string;
  saved: boolean;
  onSave: () => void;
  onGoLab: () => void;
  onPullAgain: () => void;
  onClose: () => void;
}

const GRADE_STYLE: Record<EspressoSnapshot['score']['grade'], string> = {
  S: 'from-amber-400 to-yellow-600 text-espresso-950',
  A: 'from-emerald-400 to-teal-600 text-espresso-950',
  B: 'from-sky-400 to-blue-600 text-espresso-950',
  C: 'from-orange-400 to-amber-700 text-espresso-950',
  D: 'from-rose-400 to-red-700 text-white',
};

export const EspressoResultModal: React.FC<EspressoResultModalProps> = ({
  difficulty,
  snapshot,
  beanName,
  saved,
  onSave,
  onGoLab,
  onPullAgain,
  onClose,
}) => {
  const { L } = useI18n();
  const badge = getDifficultyBadge(difficulty, L);
  const { score, flavor } = snapshot;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[88vh] flex flex-col rounded-3xl bg-espresso-900 border border-crema-500/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-crema-400 hover:bg-espresso-800 hover:text-crema-100 z-10"
          aria-label={L('关闭', 'Close')}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="overflow-y-auto p-5 space-y-3.5">
          {/* Grade Header */}
          <div className="flex items-center gap-3.5">
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${GRADE_STYLE[score.grade]} flex flex-col items-center justify-center shadow-lg shrink-0`}
            >
              <span className="text-2xl font-black leading-none">{score.grade}</span>
              <span className="text-[11px] font-mono font-bold mt-0.5">
                {score.overallScore}
                {L('分', 'pt')}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-amber-300 font-medium">
                <Award className="w-3.5 h-3.5" />
                <span>{L('手压意式浓缩杯测', 'Lever Espresso Cupping')}</span>
                {difficulty !== 'low' && <span className={badge.className}>{badge.label}</span>}
              </div>
              <h2 className="text-base font-bold text-crema-100 truncate">{beanName}</h2>
              <p className="text-xs text-crema-400">{score.styleLabel}</p>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-5 gap-1.5 text-center">
            <div className="rounded-xl bg-espresso-950/80 p-2 border border-crema-500/10">
              <div className="text-[10px] text-crema-400">{L('萃取率', 'EY')}</div>
              <div className="text-xs sm:text-sm font-mono font-bold text-amber-300">{snapshot.extractionYieldPct}%</div>
            </div>
            <div className="rounded-xl bg-espresso-950/80 p-2 border border-crema-500/10">
              <div className="text-[10px] text-crema-400">TDS</div>
              <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">{snapshot.tdsPct}%</div>
            </div>
            <div className="rounded-xl bg-espresso-950/80 p-2 border border-crema-500/10">
              <div className="text-[10px] text-crema-400">{L('油脂', 'Crema')}</div>
              <div className="text-xs sm:text-sm font-mono font-bold text-yellow-300">{snapshot.cremaMm}mm</div>
            </div>
            <div className="rounded-xl bg-espresso-950/80 p-2 border border-crema-500/10">
              <div className="text-[10px] text-crema-400">{L('通道率', 'Chan.')}</div>
              <div className="text-xs sm:text-sm font-mono font-bold text-orange-300">{score.channelingPct}%</div>
            </div>
            <div className="rounded-xl bg-espresso-950/80 p-2 border border-crema-500/10">
              <div className="text-[10px] text-crema-400">{L('控压稳', 'Stab.')}</div>
              <div className="text-xs sm:text-sm font-mono font-bold text-sky-300">{score.pressureStabilityPct}%</div>
            </div>
          </div>

          {/* Flavor Radar & Descriptor */}
          <div className="rounded-2xl bg-espresso-950/70 p-3 border border-crema-500/10 space-y-2">
            <FlavorRadarChart primary={flavor} />
            <div className="text-xs text-crema-200 leading-relaxed text-center">{flavor.descriptor}</div>
          </div>

          {/* Barista Dial-in Tips */}
          <ul className="space-y-1 text-xs text-crema-300">
            {score.feedback.slice(0, 3).map((tip, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-amber-400 mt-0.5">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={saved}
              onClick={onSave}
              className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-espresso-800 hover:bg-espresso-700 disabled:opacity-60 text-crema-100 border border-crema-500/20 flex items-center justify-center gap-1.5 transition"
            >
              <Save className="w-3.5 h-3.5 text-amber-400" />
              {saved ? L('已保存到实验室', 'Saved to Lab') : L('保存到实验室', 'Save to Lab')}
            </button>
            <button
              type="button"
              onClick={onGoLab}
              className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-espresso-950 flex items-center justify-center gap-1.5 transition"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              {L('意式实验室分析', 'Analyze in Lab')}
            </button>
          </div>
          <button
            type="button"
            onClick={onPullAgain}
            className="w-full py-2 rounded-xl text-xs text-crema-400 hover:text-crema-100 flex items-center justify-center gap-1 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {L('再压一杯浓缩', 'Pull Another Shot')}
          </button>
        </div>
      </div>
    </div>
  );
};
