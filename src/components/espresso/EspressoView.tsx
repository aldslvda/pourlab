import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Coffee, Flag, Flame, Gauge, RotateCcw, Sliders } from 'lucide-react';
import {
  ESPRESSO_PRESETS,
  getEspressoPresetById,
  type EspressoConfig,
  type TampLevel,
} from '../../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../../core/types';
import { BEAN_PROFILES, getBeanById } from '../../data/beans/beans';
import { useEspressoWorker } from '../../hooks/useEspressoWorker';
import { EspressoCanvas } from './EspressoCanvas';
import { EspressoCurveChart } from './EspressoCurveChart';
import { EspressoResultModal } from './EspressoResultModal';

interface EspressoViewProps {
  quality: QualityLevel;
  onOpenGuide?: () => void;
}

const DEFAULT_ESPRESSO_CONFIG: EspressoConfig = {
  beanId: 'modern-espresso-blend',
  presetId: 'lever-decline',
  doseG: 18,
  targetYieldG: 36,
  grindMicrons: 230,
  waterTempC: 93,
  tamp: 'standard',
};

function espressoGrindHint(microns: number): string {
  if (microns < 205) return '极细 (易堵粉/慢流)';
  if (microns < 245) return '经典意式细度';
  if (microns < 285) return '偏粗 (Turbo 适用)';
  return '过粗 (极速喷流)';
}

export const EspressoView: React.FC<EspressoViewProps> = ({ quality, onOpenGuide }) => {
  const [config, setConfig] = useState<EspressoConfig>(DEFAULT_ESPRESSO_CONFIG);
  const [sliderBar, setSliderBar] = useState<number>(0);
  const [paramsExpanded, setParamsExpanded] = useState<boolean>(true);
  const [showResult, setShowResult] = useState<boolean>(false);
  const prevPhaseRef = useRef<string>('idle');

  const { snapshot, updateConfig, setPressure, finishNow, reset, setQuality } =
    useEspressoWorker(DEFAULT_ESPRESSO_CONFIG, quality);

  useEffect(() => {
    setQuality(quality);
  }, [quality, setQuality]);

  useEffect(() => {
    if (!snapshot) return;
    if (snapshot.phase !== 'idle') {
      setParamsExpanded(false);
    } else {
      setParamsExpanded(true);
    }
    if (prevPhaseRef.current !== 'completed' && snapshot.phase === 'completed') {
      setSliderBar(0);
      setShowResult(true);
    }
    prevPhaseRef.current = snapshot.phase;
  }, [snapshot]);

  const handlePressureSet = (bar: number) => {
    setSliderBar(bar);
    setPressure(bar);
  };

  const handleConfigChange = (partial: Partial<EspressoConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      updateConfig(partial);
      return next;
    });
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = getEspressoPresetById(presetId);
    handleConfigChange({
      presetId,
      doseG: preset.doseG,
      targetYieldG: preset.targetYieldG,
      grindMicrons: preset.grindMicrons,
      waterTempC: preset.waterTempC,
      tamp: preset.tamp,
    });
  };

  const handleReset = () => {
    setShowResult(false);
    setSliderBar(0);
    reset(config);
  };

  if (!snapshot) {
    return (
      <div className="py-16 text-center text-sm text-crema-300">
        正在初始化手压意式压力引擎…
      </div>
    );
  }

  const preset = getEspressoPresetById(config.presetId);
  const bean = getBeanById(config.beanId);
  const locked = snapshot.phase !== 'idle';
  const ratio = (config.targetYieldG / Math.max(1, config.doseG)).toFixed(1);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Top: Interactive Lever Espresso Machine Canvas */}
        <div className="lg:col-span-7 xl:col-span-8">
          <EspressoCanvas
            snapshot={snapshot}
            preset={preset}
            quality={quality}
            targetYieldG={config.targetYieldG}
            onPressureChange={handlePressureSet}
            onOpenGuide={onOpenGuide}
          />
        </div>

        {/* Right/Bottom: Pressure Lever Control, Curve & Parameters */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-3">
          {/* 4 Live KPI boxes */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-2 text-center">
              <div className="text-[10px] text-crema-400">压力</div>
              <div className="text-sm font-mono font-bold text-amber-300 tabular-nums">
                {snapshot.actualPressureBar.toFixed(1)}b
              </div>
            </div>
            <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-2 text-center">
              <div className="text-[10px] text-crema-400">液重</div>
              <div className="text-sm font-mono font-bold text-crema-100 tabular-nums">
                {snapshot.yieldG.toFixed(1)}g
              </div>
            </div>
            <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-2 text-center">
              <div className="text-[10px] text-crema-400">TDS</div>
              <div className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
                {snapshot.tdsPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl bg-espresso-900/90 border border-crema-500/15 px-2 py-2 text-center">
              <div className="text-[10px] text-crema-400">萃取率</div>
              <div className="text-sm font-mono font-bold text-sky-300 tabular-nums">
                {snapshot.extractionYieldPct.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Manual Pressure Lever Slider + Quick Pressure Buttons */}
          <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-crema-200">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                手压拉杆压力控制
              </label>
              <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                {sliderBar.toFixed(1)} Bar
              </span>
            </div>

            <input
              type="range"
              disabled={snapshot.phase === 'completed'}
              min={0}
              max={11}
              step={0.5}
              value={sliderBar}
              onChange={(e) => handlePressureSet(Number(e.target.value))}
              className="w-full h-2 rounded-lg cursor-pointer disabled:opacity-40"
            />

            {/* Quick tactile pressure presets for effortless one-handed lever profiling */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '0 泄压', bar: 0, activeClass: 'bg-espresso-700 text-crema-100 border-crema-400/50' },
                { label: '2.5 预浸', bar: 2.5, activeClass: 'bg-amber-600/35 text-amber-200 border-amber-400/60' },
                { label: '6 尾段', bar: 6, activeClass: 'bg-sky-600/35 text-sky-200 border-sky-400/60' },
                { label: '9 Bar', bar: 9, activeClass: 'bg-emerald-600/35 text-emerald-200 border-emerald-400/60' },
              ].map((btn) => {
                const isActive = Math.abs(sliderBar - btn.bar) < 0.3 && snapshot.phase !== 'completed';
                return (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={snapshot.phase === 'completed'}
                    onClick={() => handlePressureSet(btn.bar)}
                    className={`py-2 px-1 rounded-xl text-[11px] font-semibold border transition disabled:opacity-40 ${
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

            <div className="flex items-center gap-2 pt-0.5">
              {snapshot.phase !== 'idle' && snapshot.phase !== 'completed' && (
                <button
                  type="button"
                  onClick={finishNow}
                  className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-900/75 hover:bg-emerald-800 text-emerald-100 border border-emerald-500/35 flex items-center justify-center gap-1.5 transition"
                >
                  <Flag className="w-3.5 h-3.5" />
                  收杯并杯测评分
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className={`${
                  snapshot.phase !== 'idle' && snapshot.phase !== 'completed' ? '' : 'flex-1'
                } py-2 px-3 rounded-xl text-xs font-medium bg-espresso-800 hover:bg-espresso-700 text-crema-200 border border-crema-500/20 flex items-center justify-center gap-1.5 transition`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置粉饼
              </button>
            </div>
          </div>

          {/* Real-time Pressure & Flow Chart */}
          <EspressoCurveChart history={snapshot.history} preset={preset} />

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
                    ? '意式豆种与萃取参数'
                    : `${bean.name.split('·')[1]?.trim() || bean.name} · ${config.grindMicrons}µm · ${config.doseG}g→${config.targetYieldG}g (1:${ratio})`}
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
                      onChange={(e) => handleConfigChange({ beanId: e.target.value })}
                      className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60"
                    >
                      {BEAN_PROFILES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.roastLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-crema-400 mb-1">推荐压力曲线</label>
                    <select
                      disabled={locked}
                      value={config.presetId}
                      onChange={(e) => handleSelectPreset(e.target.value)}
                      className="w-full rounded-xl bg-espresso-950 border border-crema-500/20 px-2.5 py-2 text-xs text-crema-100 disabled:opacity-60"
                    >
                      {ESPRESSO_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-[11px] text-amber-100/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-2.5 py-2 leading-relaxed">
                  {preset.tip}
                </p>

                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-crema-300 flex items-center gap-1">
                        <Sliders className="w-3 h-3 text-amber-400" />
                        意式研磨度
                      </span>
                      <span className="font-mono text-crema-100 tabular-nums">
                        {config.grindMicrons} µm · <span className="text-crema-400">{espressoGrindHint(config.grindMicrons)}</span>
                      </span>
                    </div>
                    <input
                      type="range"
                      disabled={locked}
                      min={180}
                      max={330}
                      step={5}
                      value={config.grindMicrons}
                      onChange={(e) => handleConfigChange({ grindMicrons: Number(e.target.value) })}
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
                        min={14}
                        max={22}
                        step={1}
                        value={config.doseG}
                        onChange={(e) => handleConfigChange({ doseG: Number(e.target.value) })}
                        className="w-full h-1.5 disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-crema-300">目标液重 (1:{ratio})</span>
                        <span className="font-mono text-crema-100 tabular-nums">{config.targetYieldG} g</span>
                      </div>
                      <input
                        type="range"
                        disabled={locked}
                        min={24}
                        max={54}
                        step={2}
                        value={config.targetYieldG}
                        onChange={(e) => handleConfigChange({ targetYieldG: Number(e.target.value) })}
                        className="w-full h-1.5 disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-center">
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
                        min={88}
                        max={96}
                        step={1}
                        value={config.waterTempC}
                        onChange={(e) => handleConfigChange({ waterTempC: Number(e.target.value) })}
                        className="w-full h-1.5 disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <div className="text-[11px] text-crema-300 mb-1">压粉力度</div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['light', '轻'],
                            ['standard', '标准'],
                            ['heavy', '重'],
                          ] as Array<[TampLevel, string]>
                        ).map(([lvl, label]) => (
                          <button
                            key={lvl}
                            type="button"
                            disabled={locked}
                            onClick={() => handleConfigChange({ tamp: lvl })}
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

      {showResult && (
        <EspressoResultModal
          snapshot={snapshot}
          beanName={bean.name}
          onPullAgain={handleReset}
          onClose={() => setShowResult(false)}
        />
      )}
    </>
  );
};
