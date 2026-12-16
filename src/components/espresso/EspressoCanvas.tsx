import type { DifficultyLevel } from '../../core/types';
import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, Eye, EyeOff, Gauge } from 'lucide-react';
import type { EspressoProfilePreset, EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../../core/types';
import { useI18n } from '../../i18n/locale';
import { EspressoCanvasRenderer } from '../../rendering/canvas/EspressoCanvasRenderer';

interface EspressoCanvasProps {
  difficulty: DifficultyLevel;
  snapshot: EspressoSnapshot;
  preset: EspressoProfilePreset;
  quality: QualityLevel;
  targetYieldG: number;
  onPressureChange: (bar: number) => void;
  onOpenGuide?: () => void;
}

const PHASE_BADGE: Record<EspressoSnapshot['phase'], { style: string }> = {
  idle: { style: 'bg-espresso-800/90 text-crema-200 border-crema-500/30' },
  preinfusion: { style: 'bg-amber-900/85 text-amber-200 border-amber-500/45' },
  extracting: { style: 'bg-emerald-900/85 text-emerald-200 border-emerald-500/45' },
  completed: { style: 'bg-amber-500 text-espresso-950 border-amber-300' },
};

export const EspressoCanvas: React.FC<EspressoCanvasProps> = ({
  difficulty,
  snapshot,
  preset,
  quality,
  targetYieldG,
  onPressureChange,
  onOpenGuide,
}) => {
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<EspressoCanvasRenderer>(new EspressoCanvasRenderer());
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const qualityRef = useRef(quality);
  qualityRef.current = quality;
  const targetYieldRef = useRef(targetYieldG);
  targetYieldRef.current = targetYieldG;

  const [showPuckXray, setShowPuckXray] = useState(false);
  const xrayRef = useRef(showPuckXray);
  xrayRef.current = showPuckXray;

  const [isDragging, setIsDragging] = useState(false);
  const draggingRef = useRef(false);
  draggingRef.current = isDragging;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      if (qualityRef.current === 'low' && dt < 0.03) return;
      lastTs = ts;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const maxDpr = qualityRef.current === 'high' ? 2 : qualityRef.current === 'medium' ? 1.35 : 1;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(220, Math.floor(rect.width * dpr));
      const h = Math.max(200, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      rendererRef.current.render(ctx, rect.width, rect.height, snapshotRef.current, qualityRef.current, dt, {
        showPuckXray: difficultyRef.current === 'low' && xrayRef.current,
        hideScaleWeight: difficultyRef.current === 'high' && snapshotRef.current.phase !== 'completed',
        targetYieldG: targetYieldRef.current,
        minimalGauge: difficultyRef.current === 'high',
        isDraggingLever: draggingRef.current,
        pullLabel: pullLabelRef.current,
      });
      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Map vertical pointer position in canvas to direct-lever pressure (0 -> 11 Bar)
  const mapYToBar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    // Top 12% = 0 Bar, 78% = 11 Bar
    const frac = Math.max(0, Math.min(1, (relY - 0.12) / 0.66));
    return Number((frac * 11).toFixed(1));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (snapshot.phase === 'completed') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    onPressureChange(mapYToBar(e));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || snapshot.phase === 'completed') return;
    onPressureChange(mapYToBar(e));
  };

  const handlePointerEnd = () => {
    if (!draggingRef.current) return;
    setIsDragging(false);
    // Releasing the physical lever releases pressure back to 0 Bar (like a real Flair 58)
    onPressureChange(0);
  };

  const { L } = useI18n();
  const pullLabelRef = useRef('');
  pullLabelRef.current = L('下拉压杆', 'Pull');
  const badge = PHASE_BADGE[snapshot.phase];
  const badgeText = {
    idle: L('待机就绪', 'Ready'),
    preinfusion: L('低压预浸泡', 'Pre-Infusion'),
    extracting: L('高压萃取中', 'Extracting'),
    completed: L('萃取完成', 'Completed'),
  }[snapshot.phase];

  return (
    <div className="min-w-0 w-full rounded-2xl overflow-hidden border border-crema-500/20 bg-espresso-950 shadow-2xl select-none flex flex-col">
      <div className="px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2 border-b border-crema-500/15 bg-espresso-950/95">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] font-medium border truncate ${badge.style}`}>
            <Gauge className="w-3 h-3" />
            {badgeText}
          </span>
          {(difficulty !== 'high' || snapshot.phase === 'completed') && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-full text-[11px] font-mono bg-espresso-900/90 text-amber-200 border border-amber-500/30 shrink-0">
              <span className="hidden sm:inline">{preset.name.split(' ')[0]} ·</span>
              {L('浸润', 'Wet')} {snapshot.puckSaturationPct}%
            </span>
          )}
        </div>
        {difficulty === 'low' && (
          <button
            type="button"
            aria-pressed={showPuckXray}
            aria-label={L('粉饼透视', 'Puck X-Ray')}
            onClick={() => setShowPuckXray((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-xl text-[11px] sm:text-xs font-medium border transition ${
              showPuckXray
                ? 'bg-emerald-900/80 text-emerald-200 border-emerald-400/50'
                : 'bg-espresso-900/75 text-crema-300 border-crema-500/20 hover:bg-espresso-800'
            }`}
            title={L('切换 58mm 粉饼实时透视', 'Toggle live 58mm puck X-ray')}
          >
            {showPuckXray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{L('粉饼透视', 'Puck X-Ray')}</span>
          </button>
        )}
      </div>

      <div ref={containerRef} className="relative w-full h-[35vh] min-h-[255px] sm:h-[44vh] lg:h-[calc(100vh-204px)] lg:min-h-[450px]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="w-full h-full block touch-none cursor-ns-resize"
        />
        {/* Desktop Left Floating Telemetry */}
        <div className="pointer-events-none absolute left-3 bottom-12 hidden sm:flex flex-col gap-1.5 text-[11px] font-mono">
          {difficulty !== 'high' && (
            <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
              <div className="text-crema-400/80">{L('压力 / 流速', 'Pressure / Flow')}</div>
              <div className="text-amber-300 font-semibold tabular-nums">
                {snapshot.actualPressureBar.toFixed(1)} Bar · {snapshot.flowRateGs.toFixed(2)} g/s
              </div>
            </div>
          )}
          {difficulty === 'low' && (<>
            <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
              <div className="text-crema-400/80">{L('意式 TDS / EY', 'Espresso TDS / EY')}</div>
              <div className="text-emerald-300 font-semibold tabular-nums">
                {snapshot.tdsPct.toFixed(2)}% / {snapshot.extractionYieldPct.toFixed(1)}%
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
              <div className="text-crema-400/80">{L('油脂 Crema / 通道', 'Crema / Channeling')}</div>
              <div className="text-sky-300 font-semibold tabular-nums">
                {snapshot.cremaMm.toFixed(1)} mm · {snapshot.channelingPct}%
              </div>
            </div>
          </>)}
        </div>
      </div>

      <div className="px-2.5 sm:px-3 py-1.5 border-t border-crema-500/15 bg-espresso-950/90 flex flex-wrap items-center justify-between gap-1.5 min-w-0 min-h-[34px] text-[11px] text-crema-300">
        {difficulty === 'low' && snapshot.isChoking ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-950/90 text-orange-200 border border-orange-500/40">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {L('研磨过细接近堵粉，重置后请调粗研磨', 'Choking! Reset and grind coarser')}
          </span>
        ) : difficulty === 'low' && snapshot.channelingPct > 22 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/90 text-red-200 border border-red-500/40">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {L(`通道效应偏高 (${snapshot.channelingPct}%) · 尝试平稳降压`, `Channeling (${snapshot.channelingPct}%) · Ease pressure smoothly`)}
          </span>
        ) : snapshot.phase === 'idle' ? (
          <>
            <span>{L('下拉压杆或用下方快捷档控压', 'Pull lever or tap presets below')}</span>
            {onOpenGuide && (
              <button type="button" onClick={onOpenGuide} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 font-medium text-amber-200">
                <BookOpen className="w-3 h-3" />
                {L('意式操作说明', 'Espresso Guide')}
              </button>
            )}
          </>
        ) : snapshot.phase === 'completed' ? (
          <span className="min-w-0 flex-1 truncate">{preset.name} · {L('萃取已完成，可重置粉饼再试', 'Shot finished — reset puck to pull again')}</span>
        ) : difficulty !== 'low' ? (
          <span>{difficulty === 'high'
            ? L('盲冲模式 · 凭压杆手感、无底出液与杯中液面控压', 'Blind Pro · Judge by lever feel, stream and cup fill')
            : L('进阶模式 · 观察压力表与无底手柄出液状态', 'Barista · Watch the gauge and bottomless extraction')}</span>
        ) : (
          <span className="min-w-0 flex-1 truncate" title={preset.tip}>{preset.tip}</span>
        )}
      </div>
    </div>
  );
};
