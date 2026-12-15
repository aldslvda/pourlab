import type {
  BrewConfig,
  BrewPhase,
  PourInput,
  SimulationSnapshot,
  TimeSeriesPoint,
} from '../types';
import { getBeanById } from '../../data/beans/beans';
import { getRecipeById } from '../../data/recipes/recipes';
import { V60_GEOMETRY } from '../../equipment/v60/v60';
import { computeBedFlatness, triggerSwirl, createInitialPhysicsState, stepPhysics, type PhysicsState } from '../physics-engine/physicsEngine';
import { computeFlavorProfile } from '../flavor-engine/flavorEngine';
import { computeBrewScore } from '../scoring-engine/scoringEngine';
import type { Locale } from '../../i18n/locale';

export class BrewingEngine {
  private config: BrewConfig;
  private locale: Locale = 'zh';
  private physics: PhysicsState;
  private timeSec = 0;
  private phase: BrewPhase = 'idle';
  private pourInput: PourInput = {
    isPouring: false,
    x: 0,
    y: 0,
    flowRateGs: 5.5,
    agitationSpeed: 0,
  };
  private history: TimeSeriesPoint[] = [];
  private lastSampleSec = -1;
  private bloomStartSec: number | null = null;
  private bloomDurationSec = 0;
  private bloomWaterG = 0;
  private bloomLocked = false;
  private pourTrail: Array<{ x: number; y: number; age: number }> = [];
  private trailSampleAccum = 0;
  private lowFlowTimerSec = 0;

  constructor(config: BrewConfig) {
    this.config = { ...config };
    const bean = getBeanById(this.config.beanId);
    this.physics = createInitialPhysicsState(this.config, bean);
  }

  public reset(newConfig?: BrewConfig): void {
    if (newConfig) {
      this.config = { ...newConfig };
    }
    const bean = getBeanById(this.config.beanId);
    this.physics = createInitialPhysicsState(this.config, bean);
    this.timeSec = 0;
    this.phase = 'idle';
    this.pourInput.isPouring = false;
    this.pourInput.agitationSpeed = 0;
    this.history = [];
    this.lastSampleSec = -1;
    this.bloomStartSec = null;
    this.bloomDurationSec = 0;
    this.bloomWaterG = 0;
    this.bloomLocked = false;
    this.pourTrail = [];
    this.trailSampleAccum = 0;
    this.lowFlowTimerSec = 0;
  }

  public updateConfig(partial: Partial<BrewConfig>): void {
    const prevBeanId = this.config.beanId;
    this.config = { ...this.config, ...partial };
    if (this.phase === 'idle') {
      const bean = getBeanById(this.config.beanId);
      if (prevBeanId !== this.config.beanId || partial.doseG !== undefined) {
        this.physics = createInitialPhysicsState(this.config, bean);
      }
    }
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
  }

  public setPourInput(input: Partial<PourInput>): void {
    this.pourInput = { ...this.pourInput, ...input };
  }

  public swirl(): void {
    if (this.phase !== 'idle' && this.phase !== 'completed') triggerSwirl(this.physics, this.config);
  }

  public finishNow(): void {
    if (this.phase !== 'idle') {
      this.phase = 'completed';
      this.pourInput.isPouring = false;
      this.recordHistoryPoint(true);
    }
  }

  public tick(dt: number): void {
    const bean = getBeanById(this.config.beanId);

    // Start clock as soon as user starts pouring
    if (this.phase === 'idle') {
      if (this.pourInput.isPouring) {
        this.phase = 'bloom';
        this.bloomStartSec = 0;
      } else {
        return;
      }
    }

    if (this.phase === 'completed') {
      return;
    }

    this.timeSec += dt;

    // Step deterministic cellular physics
    stepPhysics(this.physics, this.config, bean, this.pourInput, dt);

    // Update pour trail for visualization
    this.pourTrail = this.pourTrail
      .map((p) => ({ ...p, age: p.age + dt }))
      .filter((p) => p.age < 2.2);

    if (this.pourInput.isPouring) {
      this.trailSampleAccum += dt;
      if (this.trailSampleAccum >= 0.05) {
        this.trailSampleAccum = 0;
        this.pourTrail.push({ x: this.pourInput.x, y: this.pourInput.y, age: 0 });
        if (this.pourTrail.length > 48) {
          this.pourTrail.shift();
        }
      }
    }

    // Track bloom metrics
    if (this.phase === 'bloom') {
      if (!this.bloomLocked && this.physics.waterPouredG <= this.config.doseG * 4.2) {
        this.bloomWaterG = this.physics.waterPouredG;
      }
      if (this.bloomStartSec !== null) {
        this.bloomDurationSec = this.timeSec - this.bloomStartSec;
      }
      // Transition from bloom -> pouring once water exceeds ~4.2x dose or time > 45s & pouring again
      if (
        this.physics.waterPouredG > this.config.doseG * 4.2 ||
        (this.timeSec >= 25 && this.pourInput.isPouring && this.physics.waterPouredG > this.bloomWaterG + 5)
      ) {
        this.bloomLocked = true;
        this.phase = 'pouring';
      }
    } else if (this.phase === 'pouring') {
      if (!this.pourInput.isPouring && this.physics.waterPouredG >= this.config.targetWaterG * 0.85) {
        this.phase = 'drawdown';
      }
    } else if (this.phase === 'drawdown') {
      if (this.pourInput.isPouring) {
        this.phase = 'pouring';
        this.lowFlowTimerSec = 0;
      }
    }

    // Auto-complete when target water roughly reached and slurry has drained
    if (
      !this.pourInput.isPouring &&
      this.physics.waterPouredG >= this.config.targetWaterG * 0.8 &&
      this.physics.slurryWaterG < 1.2
    ) {
      this.lowFlowTimerSec += dt;
      if (this.lowFlowTimerSec >= 2.2) {
        this.phase = 'completed';
        this.recordHistoryPoint(true);
        return;
      }
    } else {
      this.lowFlowTimerSec = 0;
    }

    this.recordHistoryPoint(false);
  }

  private getMetrics() {
    const p = this.physics;
    // Only solids carried into the server (or proportional to beverage / total liquid) contribute to cup EY & TDS
    const totalLiquidG = p.beverageWeightG + p.slurryWaterG + p.retainedWaterG;
    const transferRatio = totalLiquidG > 1 ? Math.min(1, (p.beverageWeightG * 1.06) / totalLiquidG) : 0;
    const cupSolidsG = p.dissolvedSolidsG * transferRatio;

    const extractionYieldPct = this.config.doseG > 0 ? (cupSolidsG / this.config.doseG) * 100 : 0;
    const tdsPct = p.beverageWeightG > 2 ? (cupSolidsG / p.beverageWeightG) * 100 : 0;
    const bypassPct = p.waterPouredG > 1 ? (p.bypassWaterG / p.waterPouredG) * 100 : 0;

    return {
      extractionYieldPct: Math.min(32, extractionYieldPct),
      tdsPct: Math.min(3.5, tdsPct),
      bypassPct,
    };
  }

  private recordHistoryPoint(force: boolean): void {
    if (!force && this.timeSec - this.lastSampleSec < 0.5) return;
    this.lastSampleSec = this.timeSec;
    const { extractionYieldPct, tdsPct } = this.getMetrics();
    this.history.push({
      timeSec: Number(this.timeSec.toFixed(1)),
      waterPouredG: Number(this.physics.waterPouredG.toFixed(1)),
      beverageWeightG: Number(this.physics.beverageWeightG.toFixed(1)),
      pourRateGs: Number((this.pourInput.isPouring ? this.pourInput.flowRateGs : 0).toFixed(2)),
      drawdownRateGs: Number(this.physics.drawdownRateGs.toFixed(2)),
      slurryHeightMm: Number(this.physics.slurryHeightMm.toFixed(1)),
      bedAvgTempC: Number(this.physics.bedAvgTempC.toFixed(1)),
      tdsPct: Number(tdsPct.toFixed(3)),
      extractionYieldPct: Number(extractionYieldPct.toFixed(2)),
    });
  }

  public getSnapshot(): SimulationSnapshot {
    const bean = getBeanById(this.config.beanId);
    const recipe = getRecipeById(this.config.recipeId);
    const { extractionYieldPct, tdsPct, bypassPct } = this.getMetrics();

    const score = computeBrewScore({
      extractionYieldPct,
      tdsPct,
      cells: this.physics.cells,
      bypassPct,
      bloomDurationSec: this.bloomDurationSec,
      bloomWaterG: this.bloomWaterG,
      doseG: this.config.doseG,
      timeSec: this.timeSec,
      targetTimeSec: recipe.targetTimeSec,
      bedFlatnessPct: computeBedFlatness(this.physics),
      wallGroundsMm: this.physics.wallGroundsLeftMm + this.physics.wallGroundsRightMm,
      locale: this.locale,
    });

    const agitationAvg =
      this.physics.agitationSamples > 0
        ? this.physics.agitationAccum / this.physics.agitationSamples
        : 0;

    const flavor = computeFlavorProfile({
      bean,
      extractionYieldPct,
      tdsPct,
      uniformityPct: score.uniformityPct,
      bypassPct,
      avgBedTempC: this.physics.bedAvgTempC,
      agitationAvg,
      locale: this.locale,
    });

    return {
      timeSec: Number(this.timeSec.toFixed(1)),
      phase: this.phase,
      isPouring: this.pourInput.isPouring,
      pourX: this.pourInput.x,
      pourY: this.pourInput.y,
      pourRadius: Math.min(1, Math.hypot(this.pourInput.x, this.pourInput.y)),
      pourRateGs: this.pourInput.isPouring ? this.pourInput.flowRateGs : 0,
      agitationLevel: this.physics.agitationLevel,
      waterPouredG: Number(this.physics.waterPouredG.toFixed(1)),
      slurryWaterG: Number(this.physics.slurryWaterG.toFixed(1)),
      retainedWaterG: Number(this.physics.retainedWaterG.toFixed(1)),
      beverageWeightG: Number(this.physics.beverageWeightG.toFixed(1)),
      bypassWaterG: Number(this.physics.bypassWaterG.toFixed(1)),
      drawdownRateGs: Number(this.physics.drawdownRateGs.toFixed(2)),
      slurryHeightMm: Number(this.physics.slurryHeightMm.toFixed(1)),
      maxSlurryHeightMm: V60_GEOMETRY.maxHeightMm,
      bedProfileMm: this.physics.bedProfileMm.map(h => Number(h.toFixed(1))),
      wallGroundsLeftMm: this.physics.wallGroundsLeftMm,
      wallGroundsRightMm: this.physics.wallGroundsRightMm,
      swirlCount: this.physics.swirlCount,
      swirlCooldownSec: this.physics.swirlCooldownSec,
      swirlAnimPhase: Math.min(1, this.physics.swirlTimerSec / 1.1),
      bedHeightMm: Number(this.physics.bedHeightMm.toFixed(1)),
      tdsPct: Number(tdsPct.toFixed(2)),
      extractionYieldPct: Number(extractionYieldPct.toFixed(1)),
      bedAvgTempC: Number(this.physics.bedAvgTempC.toFixed(1)),
      co2RemainingPct: this.physics.co2RemainingPct,
      bloomDurationSec: Number(this.bloomDurationSec.toFixed(1)),
      bloomWaterG: Number(this.bloomWaterG.toFixed(1)),
      gridRows: this.physics.gridRows,
      gridCols: this.physics.gridCols,
      cells: this.physics.cells.map((c) => ({ ...c })),
      history: this.history,
      flavor,
      score,
      pourTrail: this.pourTrail,
    };
  }
}
