import type { DifficultyLevel } from '../../core/types';
import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, AlertTriangle, BookOpen } from 'lucide-react';
import type { BrewRecipe, PourInput, QualityLevel, SimulationSnapshot } from '../../core/types';
import { V60_GEOMETRY } from '../../equipment/v60/v60';
import { useI18n } from '../../i18n/locale';
import { V60CanvasRenderer } from '../../rendering/canvas/V60CanvasRenderer';

interface PourCanvasProps {
  difficulty: DifficultyLevel;
  snapshot: SimulationSnapshot;
  recipe: BrewRecipe;
  quality: QualityLevel;
  flowRateGs: number;
  targetWaterG: number;
  onPourChange: (input: Partial<PourInput>) => void;
  onFlowRateWheel?: (delta: number) => void;
  onOpenGuide?: () => void;
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const PHASE_LABELS: Record<SimulationSnapshot['phase'], { text: string; color: string }> = {
  idle: { text: '准备就绪 · 按住画布开始注水', color: 'bg-espresso-800/90 text-crema-200 border-crema-500/30' },
  bloom: { text: '闷蒸排气 Bloom', color: 'bg-amber-900/80 text-amber-200 border-amber-500/40' },
  pouring: { text: '注水萃取中 Pouring', color: 'bg-emerald-900/80 text-emerald-200 border-emerald-500/40' },
  drawdown: { text: '自然滤干 Drawdown', color: 'bg-sky-900/80 text-sky-200 border-sky-500/40' },
  completed: { text: '冲煮完成 Completed', color: 'bg-amber-600/90 text-espresso-950 border-amber-300' },
};

export const PourCanvas: React.FC<PourCanvasProps> = ({
  difficulty,
  snapshot,
  recipe,
  quality,
  flowRateGs,
  targetWaterG,
  onPourChange,
  onFlowRateWheel,
  onOpenGuide,
}) => {
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<V60CanvasRenderer>(new V60CanvasRenderer());
  const snapshotRef = useRef<SimulationSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const qualityRef = useRef<QualityLevel>(quality);
  qualityRef.current = quality;

  const targetWaterRef = useRef<number>(targetWaterG);
  targetWaterRef.current = targetWaterG;

  const [showBedXray, setShowBedXray] = useState(false);
  const xrayRef = useRef(showBedXray);
  xrayRef.current = showBedXray;

  const pointerMetaRef = useRef({
    isTouch: false,
    canvasX: 0.5,
    canvasY: 0.5,
    active: false,
    lastNormX: 0,
    lastNormY: 0,
    lastTime: performance.now(),
  });

  // Animation loop with DPR scaling based on quality level
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      // Throttle low quality slightly for entry-level phones without altering simulation physics
      if (qualityRef.current === 'low' && dt < 0.03) return;
      lastTs = ts;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const maxDpr = qualityRef.current === 'high' ? 2 : qualityRef.current === 'medium' ? 1.35 : 1;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const targetW = Math.max(200, Math.floor(rect.width * dpr));
      const targetH = Math.max(220, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      rendererRef.current.render(ctx, rect.width, rect.height, snapshotRef.current, qualityRef.current, dt, {
        isTouch: pointerMetaRef.current.isTouch,
        pointerCanvasX: pointerMetaRef.current.canvasX,
        pointerCanvasY: pointerMetaRef.current.canvasY,
        pointerActive: pointerMetaRef.current.active,
        showBedXray: difficultyRef.current === 'low' && xrayRef.current,
        hideScaleWeight: difficultyRef.current === 'high' && snapshotRef.current.phase !== 'completed',
        targetWaterG: targetWaterRef.current,
      });
      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Map pointer position to normalized (-1..1) inside the V60 pour circle
  const mapPointerToPour = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const isTouch = e.pointerType === 'touch';
    // On mobile touch, offset target slightly upward so finger doesn't occlude the water stream
    const touchOffsetY = isTouch ? -44 : 0;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top + touchOffsetY;

    const cx = rect.width * 0.5;
    const coneCenterY = rect.height * 0.34;
    const controlRadiusX = Math.min(rect.width * 0.34, 125);
    const controlRadiusY = Math.min(rect.height * 0.22, 82);

    let nx = (px - cx) / controlRadiusX;
    let ny = (py - coneCenterY) / controlRadiusY;
    const dist = Math.hypot(nx, ny);
    if (dist > 1) {
      nx /= dist;
      ny /= dist;
    }

    const now = performance.now();
    const dt = Math.max(0.016, (now - pointerMetaRef.current.lastTime) / 1000);
    const speed = Math.min(
      1,
      Math.hypot(nx - pointerMetaRef.current.lastNormX, ny - pointerMetaRef.current.lastNormY) / (dt * 4.5)
    );

    pointerMetaRef.current = {
      isTouch,
      canvasX: px / rect.width,
      canvasY: py / rect.height,
      active: true,
      lastNormX: nx,
      lastNormY: ny,
      lastTime: now,
    };

    return { nx, ny, speed };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (snapshot.phase === 'completed') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { nx, ny, speed } = mapPointerToPour(e);
    onPourChange({
      isPouring: true,
      x: nx,
      y: ny,
      flowRateGs,
      agitationSpeed: speed,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (snapshot.phase === 'completed') return;
    const { nx, ny, speed } = mapPointerToPour(e);
    onPourChange({
      x: nx,
      y: ny,
      agitationSpeed: e.buttons > 0 || e.pointerType === 'touch' ? speed : 0,
    });
  };

  const handlePointerEnd = () => {
    pointerMetaRef.current.active = false;
    onPourChange({ isPouring: false, agitationSpeed: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!onFlowRateWheel) return;
    const delta = e.deltaY < 0 ? 0.5 : -0.5;
    onFlowRateWheel(delta);
  };

  const { L } = useI18n();
  const phaseInfo = PHASE_LABELS[snapshot.phase];
  const phaseText =
    snapshot.phase === 'idle'
      ? difficulty === 'high'
        ? L('盲冲模式 · 按住画布开始注水', 'Blind Pro · Hold canvas to pour')
        : L('准备就绪 · 按住画布开始注水', 'Ready · Hold canvas to pour')
      : snapshot.phase === 'bloom'
        ? L('闷蒸排气 Bloom', 'Blooming')
        : snapshot.phase === 'pouring'
          ? L('注水萃取中 Pouring', 'Pouring')
          : snapshot.phase === 'drawdown'
            ? L('自然滤干 Drawdown', 'Drawdown')
            : L('冲煮完成 Completed', 'Completed');
  const isBypassing = snapshot.isPouring && snapshot.pourRadius > V60_GEOMETRY.bypassRadiusThreshold;

  const activeStepIdx = Math.max(
    0,
    recipe.steps.findIndex(
      (s, idx) =>
        snapshot.timeSec >= s.startSec &&
        (snapshot.timeSec < s.endSec || idx === recipe.steps.length - 1)
    )
  );
  const activeStep = snapshot.phase === 'idle' ? recipe.steps[0] : recipe.steps[activeStepIdx];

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
        onWheel={handleWheel}
        className="w-full h-full block touch-none cursor-crosshair"
      />

      {/* Top Left: Phase badge & compact active recipe step HUD (always visible on mobile!) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5 max-w-[82%]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border backdrop-blur-md ${phaseInfo.color}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${snapshot.isPouring ? 'bg-amber-400 animate-ping' : 'bg-current'}`} />
              {phaseText}
            </span>

            {difficulty !== 'high' && activeStep && snapshot.phase !== 'completed' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-mono bg-espresso-950/80 text-amber-200 border border-amber-500/35 backdrop-blur-md">
                <span>
                  {activeStepIdx + 1}/{recipe.steps.length} · {activeStep.label}
                </span>
                <span className="text-amber-400 font-semibold">→ {activeStep.targetWaterG}g</span>
                <span className="text-crema-400 hidden sm:inline">
                  ({fmtSec(activeStep.startSec)}-{fmtSec(activeStep.endSec)})
                </span>
              </span>
            )}
          </div>

          {difficulty === 'low' && activeStep && snapshot.phase !== 'idle' && snapshot.phase !== 'completed' && (
            <div className="px-2.5 py-1 rounded-xl bg-espresso-950/75 border border-crema-500/20 text-[11px] text-crema-200 backdrop-blur-md leading-snug lg:hidden">
              {activeStep.tip}
            </div>
          )}

          {difficulty === 'low' && isBypassing && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-red-950/90 text-red-200 border border-red-500/40 backdrop-blur-md w-fit">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              {L('水流贴近滤纸壁，正在产生旁路水', 'Pouring on paper wall — filter bypass!')}
            </span>
          )}
        </div>

        {/* Top Right: Live X-ray bed toggle */}
        {difficulty === 'low' && (
          <button
            type="button"
            onClick={() => setShowBedXray((v) => !v)}
            className={`pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border backdrop-blur-md transition ${
              showBedXray
                ? 'bg-emerald-900/80 text-emerald-200 border-emerald-400/50'
                : 'bg-espresso-900/75 text-crema-300 border-crema-500/20 hover:bg-espresso-800'
            }`}
            title={L('切换粉床实时萃取透视', 'Toggle live bed extraction X-ray')}
          >
            {showBedXray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{L('粉床透视', 'Bed X-Ray')}</span>
          </button>
        )}
      </div>

      {/* Left floating compact live physics telemetry */}
      <div className="pointer-events-none absolute left-3 bottom-14 hidden sm:flex flex-col gap-1.5 text-[11px] font-mono">
        {difficulty === 'low' && (<>
          <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
            <div className="text-crema-400/80">{L('粉床均温', 'Bed Temp')} · {L('平整度', 'Flatness')}</div>
            <div className="text-crema-100 font-semibold tabular-nums">{snapshot.bedAvgTempC.toFixed(1)} °C · {snapshot.score.bedFlatnessPct}%</div>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
            <div className="text-crema-400/80">{L('实时 TDS / EY', 'Live TDS / EY')}</div>
            <div className="text-amber-300 font-semibold tabular-nums">
              {snapshot.tdsPct.toFixed(2)}% / {snapshot.extractionYieldPct.toFixed(1)}%
            </div>
          </div>
        </>)}
        {difficulty !== 'high' && (
          <div className="px-2.5 py-1.5 rounded-lg bg-espresso-950/75 border border-crema-500/15 backdrop-blur-sm">
            <div className="text-crema-400/80">{L('流速 (注 / 滤)', 'Flow (In / Out)')}</div>
            <div className="text-sky-300 font-semibold tabular-nums">
              {snapshot.pourRateGs.toFixed(1)} / {snapshot.drawdownRateGs.toFixed(1)} g/s
            </div>
          </div>
        )}
      </div>

      {/* Bottom idle hint & one-tap beginner guide button */}
      {snapshot.phase === 'idle' && (
        <div className="pointer-events-none absolute bottom-12 inset-x-2 flex flex-col items-center gap-1.5">
          <div className="px-3 py-1 rounded-full bg-espresso-900/85 border border-crema-500/25 text-[11px] text-crema-200 shadow-lg text-center">
            <span className="hidden sm:inline">
              {L('按住左键画圈注水 · 滚轮调流速', 'Hold click to spiral pour · Scroll to adjust flow')}
            </span>
            <span className="sm:hidden">
              {L('按住滤杯拖动绕圈，或长按下方橙色按钮注水', 'Drag on dripper to spiral pour, or hold orange button')}
            </span>
          </div>
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-[11px] font-medium text-amber-200 backdrop-blur-md shadow transition"
            >
              <BookOpen className="w-3 h-3" />
              <span>{L('第一次玩？查看 30 秒新手操作说明', 'New here? 30-sec Quick Guide')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
