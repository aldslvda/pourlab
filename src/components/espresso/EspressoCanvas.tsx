import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, Eye, EyeOff, Gauge } from 'lucide-react';
import type { EspressoProfilePreset, EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../../core/types';
import { useI18n } from '../../i18n/locale';
import { EspressoCanvasRenderer } from '../../rendering/canvas/EspressoCanvasRenderer';

interface EspressoCanvasProps {
  snapshot: EspressoSnapshot;
  preset: EspressoProfilePreset;
  quality: QualityLevel;
  targetYieldG: number;
  onPressureChange: (bar: number) => void;
  onOpenGuide?: () => void;
}

const PHASE_BADGE: Record<EspressoSnapshot['phase'], { text: string; style: string }> = {
  idle: { text: '待机 · 向下拉动压杆或拖动压力条', style: 'bg-espresso-800/90 text-crema-200 border-crema-500/30' },
  preinfusion: { text: '低压预浸泡 Pre-Infusion', style: 'bg-amber-900/85 text-amber-200 border-amber-500/45' },
  extracting: { text: '高压萃取中 Extracting', style: 'bg-emerald-900/85 text-emerald-200 border-emerald-500/45' },
  completed: { text: '浓缩萃取完成 Completed', style: 'bg-amber-500 text-espresso-950 border-amber-300' },
};

export const EspressoCanvas: React.FC<EspressoCanvasProps> = ({
  snapshot,
  preset,
  quality,
  targetYieldG,
  onPressureChange,
  onOpenGuide,
}) => {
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
      const h = Math.max(240, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      rendererRef.current.render(ctx, rect.width, rect.height, snapshotRef.current, qualityRef.current, dt, {
        showPuckXray: xrayRef.current,
        targetYieldG: targetYieldRef.current,
        isDraggingLever: draggingRef.current,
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
    // Top 15% = 0 Bar, Bottom 75% = 11 Bar
    const frac = Math.max(0, Math.min(1, (relY - 0.14) / 0.6));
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
  const badge = PHASE_BADGE[snapshot.phase];
  const badgeText =
    snapshot.phase === 'idle'
      ? L('待机 · 向下拉动压杆或拖动压力条', 'Ready · Pull lever or use pressure bar')
      : snapshot.phase === 'preinfusion'
        ? L('低压预浸泡 Pre-Infusion', 'Pre-Infusion')
        : snapshot.phase === 'extracting'
          ? L('高压萃取中 Extracting', 'Extracting')
          : L('浓缩萃取完成 Completed', 'Shot Completed');

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[46vh] min-h-[300px] sm:h-[52vh] lg:h-[calc(100vh-128px)] lg:min-h-[520px] rounded-2xl overflow-hidden border border-crema-500/20 bg-espresso-950 shadow-2xl select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="w-full h-full block touch-none cursor-ns-resize"
      />

      {/* Top HUD overlay */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5 max-w-[80%]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border backdrop-blur-md ${badge.style}`}
            >
              <Gauge className="w-3 h-3" />
              {badgeText}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-mono bg-espresso-950/80 text-amber-200 border border-amber-500/30 backdrop-blur-md">
              {preset.name.split(' ')[0]} · {L('浸润', 'Wet')} {snapshot.puckSaturationPct}%
            </span>
          </div>

          {snapshot.phase !== 'completed' && (
            <div className="px-2.5 py-1 rounded-xl bg-espresso-950/75 border border-crema-500/20 text-[11px] text-crema-200 backdrop-blur-md leading-snug lg:hidden">
              {preset.tip}
            </div>
          )}

          {snapshot.channelingPct > 22 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-red-950/90 text-red-200 border border-red-500/40 backdrop-blur-md w-fit">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              {L(
                `通道效应偏高 (${snapshot.channelingPct}%) · 尝试平稳降压`,
                `Channeling (${snapshot.channelingPct}%) · Ease pressure smoothly`
              )}
            </span>
          )}

          {snapshot.isChoking && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-orange-950/90 text-orange-200 border border-orange-500/40 backdrop-blur-md w-fit">
              <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
              {L('研磨过细接近堵粉，重置后请调粗研磨', 'Choking! Reset and grind coarser')}
            </span>
          )}
        </div>

        {/* Puck X-ray toggle */}
        <button
          type="button"
          onClick={() => setShowPuckXray((v) => !v)}
          className={`pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border backdrop-blur-md transition ${
            showPuckXray
              ? 'bg-emerald-900/80 text-emerald-200 border-emerald-400/50'
              : 'bg-espresso-900/75 text-crema-300 border-crema-500/20 hover:bg-espresso-800'
          }`}
          title={L('切换 58mm 粉饼实时透视', 'Toggle live 58mm puck X-ray')}
        >
          {showPuckXray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{L('粉饼透视', 'Puck X-Ray')}</span>
        </button>
      </div>

      {/* Desktop Left Floating Telemetry */}
      <div className="pointer-events-none absolute left-3 bottom-14 hidden sm:flex flex-col gap-1.5 text-[11px] font-mono">
        <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
          <div className="text-crema-400/80">{L('压力 / 流速', 'Pressure / Flow')}</div>
          <div className="text-amber-300 font-semibold tabular-nums">
            {snapshot.actualPressureBar.toFixed(1)} Bar · {snapshot.flowRateGs.toFixed(2)} g/s
          </div>
        </div>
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
      </div>

      {/* Idle hint cleanly below the digital scale + one-tap Espresso guide */}
      {snapshot.phase === 'idle' && (
        <div className="pointer-events-none absolute bottom-1.5 inset-x-2 flex flex-wrap items-center justify-center gap-1.5">
          <div className="px-2.5 py-0.5 rounded-full bg-espresso-900/85 border border-crema-500/25 text-[10px] sm:text-[11px] text-crema-200 shadow text-center">
            {L('下拉压杆或用下方 2.5 / 9 Bar 快捷档控压', 'Pull lever or tap 2.5 / 9 Bar presets below')}
          </div>
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-[10px] sm:text-[11px] font-medium text-amber-200 backdrop-blur-md shadow transition"
            >
              <BookOpen className="w-3 h-3" />
              <span>{L('意式操作说明', 'Espresso Guide')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
