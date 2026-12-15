import React, { useEffect, useState } from 'react';
import { Coffee, Droplets, Flame, RotateCcw, Flag, Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import type { BrewConfig, PourInput, SimulationSnapshot } from '../../core/types';
import { BEAN_PROFILES, getBeanById } from '../../data/beans/beans';
import { BREW_RECIPES } from '../../data/recipes/recipes';

interface BrewControlsProps {
  config: BrewConfig;
  snapshot: SimulationSnapshot;
  flowRateGs: number;
  onFlowRateChange: (val: number) => void;
  onConfigChange: (partial: Partial<BrewConfig>) => void;
  onSelectRecipe: (recipeId: string) => void;
  onPourChange: (input: Partial<PourInput>) => void;
  onReset: () => void;
  onFinishNow: () => void;
}

function grindLabel(microns: number): string {
  if (microns < 560) return '极细 (易过萃/慢流)';
  if (microns < 680) return '中细 (浅烘推荐)';
  if (microns < 780) return '中度 (V60 通用)';
  if (microns < 900) return '中粗 (4:6 / 深烘)';
  return '粗研磨 (快流偏酸)';
}

export const BrewControls: React.FC<BrewControlsProps> = ({
  config,
  snapshot,
  flowRateGs,
  onFlowRateChange,
  onConfigChange,
  onSelectRecipe,
  onPourChange,
  onReset,
  onFinishNow,
}) => {
  const locked = snapshot.phase !== 'idle';
  const [paramsExpanded, setParamsExpanded] = useState(true);
  const bean = getBeanById(config.beanId);
  const ratio = (config.targetWaterG / Math.max(1, config.doseG)).toFixed(1);

  useEffect(() => {
    if (locked) {
      setParamsExpanded(false);
    } else {
      setParamsExpanded(true);
    }
  }, [locked]);

  return (
    <div className="space-y-3">
      {/* Live compact telemetry bar (especially useful on mobile portrait) */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2.5 py-2 text-center">
          <div className="text-[10px] text-crema-400">已注水</div>
          <div className="text-sm font-mono font-bold text-amber-300 tabular-nums">
            {snapshot.waterPouredG.toFixed(0)}g
          </div>
        </div>
        <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2.5 py-2 text-center">
          <div className="text-[10px] text-crema-400">咖啡液</div>
          <div className="text-sm font-mono font-bold text-crema-100 tabular-nums">
            {snapshot.beverageWeightG.toFixed(0)}g
          </div>
        </div>
        <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2.5 py-2 text-center">
          <div className="text-[10px] text-crema-400">TDS</div>
          <div className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
            {snapshot.tdsPct.toFixed(2)}%
          </div>
        </div>
        <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2.5 py-2 text-center">
          <div className="text-[10px] text-crema-400">萃取率 EY</div>
          <div className="text-sm font-mono font-bold text-sky-300 tabular-nums">
            {snapshot.extractionYieldPct.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Real-time Flow Rate & One-Handed Mobile Hold-to-Pour */}
      <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/20 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-crema-200">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            注水流速控制
          </label>
          <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
            {flowRateGs.toFixed(1)} g/s
          </span>
        </div>
        <input
          type="range"
          min={2}
          max={11}
          step={0.5}
          value={flowRateGs}
          onChange={(e) => {
            const val = Number(e.target.value);
            onFlowRateChange(val);
            onPourChange({ flowRateGs: val });
          }}
          className="w-full h-2 rounded-lg cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-crema-400">
          <span>2.0 细流</span>
          <span>5.5 均衡</span>
          <span>11.0 强冲击</span>
        </div>

        {/* Action buttons: Hold-to-Pour (mobile friendly), Finish, Reset */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={snapshot.phase === 'completed'}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onPourChange({ isPouring: true, flowRateGs });
            }}
            onPointerUp={() => onPourChange({ isPouring: false })}
            onPointerCancel={() => onPourChange({ isPouring: false })}
            className="flex-1 py-2.5 px-3 rounded-xl font-semibold text-xs bg-gradient-to-r from-amber-600 to-amber-500 text-espresso-950 active:scale-[0.98] disabled:opacity-40 transition shadow-lg shadow-amber-900/30 select-none touch-none"
          >
            {snapshot.isPouring ? '正在注水中…' : '按住单手注水'}
          </button>

          {snapshot.phase !== 'idle' && snapshot.phase !== 'completed' && (
            <button
              type="button"
              onClick={onFinishNow}
              className="py-2.5 px-3 rounded-xl text-xs font-medium bg-emerald-900/70 hover:bg-emerald-800/80 text-emerald-100 border border-emerald-500/30 flex items-center gap-1 transition"
              title="提前结束并评分"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>完成</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="py-2.5 px-3 rounded-xl text-xs font-medium bg-espresso-800 hover:bg-espresso-700 text-crema-200 border border-crema-500/20 flex items-center gap-1 transition"
            title="重置冲煮"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>
      </div>

      {/* Bean & Recipe Setup (auto-collapses while brewing so PhaseGuide stays visible on mobile) */}
      <div className="rounded-2xl bg-espresso-900/80 border border-crema-500/15 p-3.5 space-y-3">
        <button
          type="button"
          onClick={() => setParamsExpanded((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-crema-200 min-w-0">
            <Coffee className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              {paramsExpanded
                ? '咖啡豆与冲煮参数'
                : `${bean.name.split('·')[1]?.trim() || bean.name} · ${config.waterTempC}°C · ${config.grindMicrons}µm · 1:${ratio}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {locked && <span className="text-[10px] text-amber-400/80">已锁定</span>}
            {paramsExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-crema-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-crema-400" />
            )}
          </div>
        </button>

        {paramsExpanded && (
          <>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-crema-400 mb-1">选择咖啡豆</label>
            <select
              disabled={locked}
              value={config.beanId}
              onChange={(e) => {
                const nextBean = getBeanById(e.target.value);
                onConfigChange({
                  beanId: nextBean.id,
                  waterTempC: nextBean.recommendedTempC,
                  grindMicrons: nextBean.recommendedGrindMicrons,
                });
              }}
              className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60 focus:outline-none focus:border-amber-500"
            >
              {BEAN_PROFILES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.roastLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-crema-400 mb-1">选择冲煮配方</label>
            <select
              disabled={locked}
              value={config.recipeId}
              onChange={(e) => onSelectRecipe(e.target.value)}
              className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60 focus:outline-none focus:border-amber-500"
            >
              {BREW_RECIPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-[11px] text-crema-300/85 leading-relaxed bg-espresso-950/60 rounded-xl px-2.5 py-2 border border-crema-500/10">
          <span className="text-amber-300 font-medium">{bean.process} · </span>
          {bean.description}
        </p>

        {/* Parameter Sliders */}
        <div className="space-y-2.5 pt-1">
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-crema-300 flex items-center gap-1">
                <Flame className="w-3 h-3 text-orange-400" />
                水温
              </span>
              <span className="font-mono text-crema-100 tabular-nums">{config.waterTempC} °C</span>
            </div>
            <input
              type="range"
              disabled={locked}
              min={84}
              max={98}
              step={1}
              value={config.waterTempC}
              onChange={(e) => onConfigChange({ waterTempC: Number(e.target.value) })}
              className="w-full h-1.5 disabled:opacity-50"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-crema-300 flex items-center gap-1">
                <Sliders className="w-3 h-3 text-amber-400" />
                研磨度
              </span>
              <span className="font-mono text-crema-100 tabular-nums">
                {config.grindMicrons} µm · <span className="text-crema-400">{grindLabel(config.grindMicrons)}</span>
              </span>
            </div>
            <input
              type="range"
              disabled={locked}
              min={450}
              max={1050}
              step={20}
              value={config.grindMicrons}
              onChange={(e) => onConfigChange({ grindMicrons: Number(e.target.value) })}
              className="w-full h-1.5 disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-crema-300">粉量</span>
                <span className="font-mono text-crema-100 tabular-nums">{config.doseG} g</span>
              </div>
              <input
                type="range"
                disabled={locked}
                min={10}
                max={24}
                step={1}
                value={config.doseG}
                onChange={(e) => onConfigChange({ doseG: Number(e.target.value) })}
                className="w-full h-1.5 disabled:opacity-50"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-crema-300">目标水量 (1:{ratio})</span>
                <span className="font-mono text-crema-100 tabular-nums">{config.targetWaterG} g</span>
              </div>
              <input
                type="range"
                disabled={locked}
                min={160}
                max={360}
                step={10}
                value={config.targetWaterG}
                onChange={(e) => onConfigChange({ targetWaterG: Number(e.target.value) })}
                className="w-full h-1.5 disabled:opacity-50"
              />
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
};
