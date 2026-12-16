import type { DifficultyLevel } from '../../core/types';
import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Coffee, Flag, Flame, Gauge, RotateCcw, Sliders } from 'lucide-react';
import {
  ESPRESSO_PRESETS,
  getEspressoPresetById,
  type EspressoConfig,
  type EspressoSnapshot,
  type TampLevel,
} from '../../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../../core/types';
import { BEAN_PROFILES, getBeanById } from '../../data/beans/beans';
import { useI18n, type Locale } from '../../i18n/locale';
import { getBeanDisplay, localizeEspressoPreset } from '../../i18n/dataLocale';
import { EspressoCanvas } from './EspressoCanvas';
import { EspressoCurveChart } from './EspressoCurveChart';

interface EspressoViewProps {
  difficulty: DifficultyLevel;
  quality: QualityLevel;
  config: EspressoConfig;
  snapshot: EspressoSnapshot;
  sliderBar: number;
  onPressureChange: (bar: number) => void;
  onConfigChange: (partial: Partial<EspressoConfig>) => void;
  onSelectPreset: (presetId: string) => void;
  onFinishNow: () => void;
  onReset: () => void;
  onOpenGuide?: () => void;
}

function espressoGrindHint(microns: number, locale: Locale): string {
  if (locale === 'en') {
    if (microns < 205) return 'Extra Fine (Choke risk)';
    if (microns < 245) return 'Classic Espresso';
    if (microns < 285) return 'Coarser (Turbo Shot)';
    return 'Too Coarse (Gusher)';
  }
  if (microns < 205) return '极细 (易堵粉/慢流)';
  if (microns < 245) return '经典意式细度';
  if (microns < 285) return '偏粗 (Turbo 适用)';
  return '过粗 (极速喷流)';
}

export const EspressoView: React.FC<EspressoViewProps> = ({
  difficulty,
  quality,
  config,
  snapshot,
  sliderBar,
  onPressureChange,
  onConfigChange,
  onSelectPreset,
  onFinishNow,
  onReset,
  onOpenGuide,
}) => {
  const { locale, L } = useI18n();
  const [paramsExpanded, setParamsExpanded] = useState<boolean>(snapshot.phase === 'idle');

  useEffect(() => {
    setParamsExpanded(snapshot.phase === 'idle');
  }, [snapshot.phase]);

  const preset = localizeEspressoPreset(getEspressoPresetById(config.presetId), locale);
  const bean = getBeanDisplay(getBeanById(config.beanId), locale);
  const isDone = snapshot.phase === 'completed';
  const blind = difficulty === 'high' && !isDone;
  const hideExtraction = difficulty !== 'low' && !isDone;
  const locked = snapshot.phase !== 'idle';
  const ratio = (config.targetYieldG / Math.max(1, config.doseG)).toFixed(1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4 items-start">
      {/* Left/Top: Interactive Lever Espresso Machine Canvas */}
      <div className="lg:col-span-7 xl:col-span-8 min-w-0">
        <EspressoCanvas
          difficulty={difficulty}
          snapshot={snapshot}
          preset={preset}
          quality={quality}
          targetYieldG={config.targetYieldG}
          onPressureChange={onPressureChange}
          onOpenGuide={onOpenGuide}
        />
      </div>

      {/* Right/Bottom: Pressure Lever Control, Curve & Parameters */}
      <div className="lg:col-span-5 xl:col-span-4 min-w-0 space-y-2.5 sm:space-y-3">
        {/* 4 Live KPI boxes */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-1.5 sm:py-2 text-center">
            <div className="text-[10px] text-crema-400">{L('压力', 'Pressure')}</div>
            <div className="text-sm font-mono font-bold text-amber-300 tabular-nums">
              {blind ? '--' : `${snapshot.actualPressureBar.toFixed(1)}b`}
            </div>
          </div>
          <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-1.5 sm:py-2 text-center">
            <div className="text-[10px] text-crema-400">{L('液重', 'Yield')}</div>
            <div className="text-sm font-mono font-bold text-crema-100 tabular-nums">
              {blind ? '--' : `${snapshot.yieldG.toFixed(1)}g`}
            </div>
          </div>
          <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-1.5 sm:py-2 text-center">
            <div className="text-[10px] text-crema-400">TDS</div>
            <div className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
              {hideExtraction ? '--' : `${snapshot.tdsPct.toFixed(1)}%`}
            </div>
          </div>
          <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-1.5 sm:py-2 text-center">
            <div className="text-[10px] text-crema-400">{L('萃取率', 'EY %')}</div>
            <div className="text-sm font-mono font-bold text-sky-300 tabular-nums">
              {hideExtraction ? '--' : `${snapshot.extractionYieldPct.toFixed(1)}%`}
            </div>
          </div>
        </div>

        {/* Manual Pressure Lever Slider + Quick Pressure Buttons */}
        <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/20 p-3 sm:p-3.5 space-y-2 sm:space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-crema-200">
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              {L('手压拉杆压力控制', 'Manual Lever Pressure')}
            </label>
            <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
              {difficulty === 'high' ? '--' : `${sliderBar.toFixed(1)} Bar`}
            </span>
          </div>

          <input
            type="range"
            disabled={snapshot.phase === 'completed'}
            min={0}
            max={11}
            step={0.5}
            value={sliderBar}
            onChange={(e) => onPressureChange(Number(e.target.value))}
            className="w-full h-2 rounded-lg cursor-pointer disabled:opacity-40"
          />

          {difficulty !== 'high' && (
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: L('0 泄压', '0 Vent'), bar: 0, activeClass: 'bg-espresso-700 text-crema-100 border-crema-400/50' },
                { label: L('2.5 预浸', '2.5 Pre'), bar: 2.5, activeClass: 'bg-amber-600/35 text-amber-200 border-amber-400/60' },
                { label: L('6 尾段', '6 Taper'), bar: 6, activeClass: 'bg-sky-600/35 text-sky-200 border-sky-400/60' },
                { label: '9 Bar', bar: 9, activeClass: 'bg-emerald-600/35 text-emerald-200 border-emerald-400/60' },
              ].map((btn) => {
                const isActive = Math.abs(sliderBar - btn.bar) < 0.3 && snapshot.phase !== 'completed';
                return (
                  <button
                    key={btn.bar}
                    type="button"
                    disabled={snapshot.phase === 'completed'}
                    onClick={() => onPressureChange(btn.bar)}
                    className={`py-1.5 sm:py-2 px-1 rounded-xl text-[11px] font-semibold border transition disabled:opacity-40 ${
                      isActive
                        ? btn.activeClass
                        : 'bg-espresso-950/80 text-crema-300 border-crema-500/15 hover:bg-espresso-800'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2 pt-0.5">
            {snapshot.phase !== 'idle' && snapshot.phase !== 'completed' && (
              <button
                type="button"
                onClick={onFinishNow}
                className="flex-1 py-1.5 sm:py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-900/75 hover:bg-emerald-800 text-emerald-100 border border-emerald-500/35 flex items-center justify-center gap-1.5 transition"
              >
                <Flag className="w-3.5 h-3.5" />
                {L('收杯并杯测评分', 'Finish & Cup Shot')}
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className={`${
                snapshot.phase !== 'idle' && snapshot.phase !== 'completed' ? '' : 'flex-1'
              } py-1.5 sm:py-2 px-3 rounded-xl text-xs font-medium bg-espresso-800 hover:bg-espresso-700 text-crema-200 border border-crema-500/20 flex items-center justify-center gap-1.5 transition`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {L('重置粉饼', 'Reset Puck')}
            </button>
          </div>
        </div>

        {/* Real-time Pressure & Flow Chart */}
        {blind ? (
          <div className="rounded-2xl bg-espresso-900/80 border border-crema-500/15 p-3.5 text-xs">
            <strong className="text-rose-200">{L('高难度盲冲 · 实时曲线已隐藏', 'Blind Pro · Live Curves Hidden')}</strong>
            <p className="mt-1 text-crema-300">{L('收杯后将揭晓完整压力与流速曲线。', 'Full pressure and flow curves appear after the shot.')}</p>
          </div>
        ) : (
          <EspressoCurveChart history={snapshot.history} preset={preset} hideGuide={difficulty !== 'low'} />
        )}

        {/* Collapsible Espresso Bean, Preset & Dial-in Parameters */}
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
                  ? L('意式豆种与萃取参数', 'Espresso Bean & Parameters')
                  : `${bean.shortName} · ${config.grindMicrons}µm · ${config.doseG}g→${config.targetYieldG}g (1:${ratio})`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {locked && <span className="text-[10px] text-amber-400/80">{L('已锁定', 'Locked')}</span>}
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
                  <label className="block text-[11px] text-crema-400 mb-1">{L('选择咖啡豆', 'Coffee Bean')}</label>
                  <select
                    disabled={locked}
                    value={config.beanId}
                    onChange={(e) => onConfigChange({ beanId: e.target.value })}
                    className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60"
                  >
                    {BEAN_PROFILES.map((b) => {
                      const disp = getBeanDisplay(b, locale);
                      return (
                        <option key={b.id} value={b.id}>
                          {disp.name} ({disp.roastLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-crema-400 mb-1">
                    {L('推荐压力曲线', 'Pressure Profile')}
                  </label>
                  <select
                    disabled={locked}
                    value={config.presetId}
                    onChange={(e) => onSelectPreset(e.target.value)}
                    className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60"
                  >
                    {ESPRESSO_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {localizeEspressoPreset(p, locale).name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {difficulty === 'low' && (
                <p className="text-[11px] text-amber-100/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-2.5 py-2 leading-relaxed">
                  {preset.tip}
                </p>
              )}

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-crema-300 flex items-center gap-1">
                      <Sliders className="w-3 h-3 text-amber-400" />
                      {L('意式研磨度', 'Espresso Grind')}
                    </span>
                    <span className="font-mono text-crema-100 tabular-nums">
                      {config.grindMicrons} µm
                      {difficulty === 'low' && <span className="text-crema-400"> · {espressoGrindHint(config.grindMicrons, locale)}</span>}
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={locked}
                    min={180}
                    max={330}
                    step={5}
                    value={config.grindMicrons}
                    onChange={(e) => onConfigChange({ grindMicrons: Number(e.target.value) })}
                    className="w-full h-1.5 disabled:opacity-50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-crema-300">{L('粉量', 'Dose')}</span>
                      <span className="font-mono text-crema-100 tabular-nums">{config.doseG} g</span>
                    </div>
                    <input
                      type="range"
                      disabled={locked}
                      min={14}
                      max={22}
                      step={1}
                      value={config.doseG}
                      onChange={(e) => onConfigChange({ doseG: Number(e.target.value) })}
                      className="w-full h-1.5 disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-crema-300">
                        {L('目标液重', 'Target Yield')} (1:{ratio})
                      </span>
                      <span className="font-mono text-crema-100 tabular-nums">{config.targetYieldG} g</span>
                    </div>
                    <input
                      type="range"
                      disabled={locked}
                      min={24}
                      max={54}
                      step={2}
                      value={config.targetYieldG}
                      onChange={(e) => onConfigChange({ targetYieldG: Number(e.target.value) })}
                      className="w-full h-1.5 disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-crema-300 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-orange-400" />
                        {L('水温', 'Temp')}
                      </span>
                      <span className="font-mono text-crema-100 tabular-nums">{config.waterTempC} °C</span>
                    </div>
                    <input
                      type="range"
                      disabled={locked}
                      min={88}
                      max={96}
                      step={1}
                      value={config.waterTempC}
                      onChange={(e) => onConfigChange({ waterTempC: Number(e.target.value) })}
                      className="w-full h-1.5 disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] text-crema-300 mb-1">{L('压粉力度', 'Tamp')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['light', L('轻', 'Light')],
                          ['standard', L('标准', 'Std')],
                          ['heavy', L('重', 'Firm')],
                        ] as Array<[TampLevel, string]>
                      ).map(([lvl, label]) => (
                        <button
                          key={lvl}
                          type="button"
                          disabled={locked}
                          onClick={() => onConfigChange({ tamp: lvl })}
                          className={`py-1 rounded-lg text-[11px] border transition disabled:opacity-50 ${
                            config.tamp === lvl
                              ? 'bg-amber-600/30 border-amber-400/60 text-amber-200 font-medium'
                              : 'bg-espresso-950 border-crema-500/15 text-crema-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
