import type { BeanProfile, FlavorProfile } from '../types';
import { getBeanById } from '../../data/beans/beans';
import type { Locale } from '../../i18n/locale';
import { getBeanDisplay } from '../../i18n/dataLocale';

export type EspressoPhase = 'idle' | 'preinfusion' | 'extracting' | 'completed';

export type TampLevel = 'light' | 'standard' | 'heavy';

export interface EspressoProfilePreset {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  doseG: number;
  targetYieldG: number;
  grindMicrons: number;
  waterTempC: number;
  tamp: TampLevel;
  targetTimeRange: [number, number];
  /** Target pressure curve guide points [timeSec, bar] */
  guideCurve: Array<{ t: number; bar: number }>;
  tip: string;
}

export const ESPRESSO_PRESETS: EspressoProfilePreset[] = [
  {
    id: 'lever-decline',
    name: '经典拉杆衰减曲线 (Lever)',
    subtitle: '2.5 Bar 预浸 → 9 Bar 峰值 → 缓降至 4.5 Bar',
    description: 'Flair / La Pavoni 手压拉杆的灵魂曲线：前期低压润湿防通道，中段 9 Bar 压出丰厚油脂，尾段随粉饼侵蚀自然降压避免苦涩。',
    doseG: 18,
    targetYieldG: 36,
    grindMicrons: 230,
    waterTempC: 93,
    tamp: 'standard',
    targetTimeRange: [26, 36],
    guideCurve: [
      { t: 0, bar: 2.5 },
      { t: 7, bar: 2.5 },
      { t: 10, bar: 9.0 },
      { t: 18, bar: 8.5 },
      { t: 26, bar: 6.0 },
      { t: 32, bar: 4.5 },
    ],
    tip: '先轻压 2–3 Bar 预浸泡 6–8 秒见底液，再稳步下压至 9 Bar，20 秒后逐渐松力降压至 5 Bar 收尾。',
  },
  {
    id: 'classic-9bar',
    name: '标准意式 9 Bar 平压',
    subtitle: '2 Bar 短预浸 → 恒定 9 Bar → 1:2 浓缩',
    description: '咖啡馆经典商用机标准曲线，厚重糖浆感与高浓度醇厚体验，容错清晰。',
    doseG: 18,
    targetYieldG: 36,
    grindMicrons: 225,
    waterTempC: 92,
    tamp: 'standard',
    targetTimeRange: [25, 32],
    guideCurve: [
      { t: 0, bar: 2.0 },
      { t: 4, bar: 2.0 },
      { t: 6, bar: 9.0 },
      { t: 28, bar: 9.0 },
    ],
    tip: '短预浸 4 秒后稳住 9 Bar 压力直至达到 36g 目标液重，总时长控制在 25–32 秒。',
  },
  {
    id: 'turbo-shot',
    name: '现代 Turbo Shot 6 Bar 快萃',
    subtitle: '偏粗研磨 · 恒定 6 Bar · 16–22 秒高甜',
    description: '浅烘 SOE 热门玩法：略微调粗研磨并以 6 Bar 低压快速萃取，大幅减少通道效应，突出明亮果香与高甜度。',
    doseG: 18,
    targetYieldG: 45,
    grindMicrons: 275,
    waterTempC: 94,
    tamp: 'standard',
    targetTimeRange: [15, 23],
    guideCurve: [
      { t: 0, bar: 2.0 },
      { t: 3, bar: 2.0 },
      { t: 5, bar: 6.0 },
      { t: 20, bar: 6.0 },
    ],
    tip: '无需拉满 9 Bar，稳在 6 Bar 左右即可获得顺滑高甜的浅烘意式浓缩（1:2.5）。',
  },
];

export function getEspressoPresetById(id: string): EspressoProfilePreset {
  return ESPRESSO_PRESETS.find((p) => p.id === id) ?? ESPRESSO_PRESETS[0];
}

export interface EspressoConfig {
  beanId: string;
  presetId: string;
  doseG: number;
  targetYieldG: number;
  grindMicrons: number; // 180 - 340 µm
  waterTempC: number; // 88 - 96 °C
  tamp: TampLevel;
}

export interface PuckCell {
  r: number; // 0..7 radial (center to basket wall)
  d: number; // 0..3 depth (top screen to bottom basket)
  saturation: number; // 0..1
  extraction: number; // 0..maxExtractable
  channeling: number; // 0..1 local micro-channel intensity
}

export interface EspressoPoint {
  timeSec: number;
  pressureBar: number;
  flowGs: number;
  yieldG: number;
  eyPct: number;
  tdsPct: number;
}

export interface EspressoScore {
  overallScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  styleLabel: string;
  preinfusionQualityPct: number;
  pressureStabilityPct: number;
  channelingPct: number;
  cremaMm: number;
  feedback: string[];
}

export interface EspressoSnapshot {
  timeSec: number;
  phase: EspressoPhase;
  targetPressureBar: number;
  actualPressureBar: number;
  flowRateGs: number;
  yieldG: number;
  puckSaturationPct: number;
  puckIntegrityPct: number;
  channelingPct: number;
  cremaMm: number;
  tdsPct: number;
  extractionYieldPct: number;
  preinfusionSec: number;
  firstDripSec: number | null;
  peakPressureBar: number;
  isChoking: boolean;
  gridRows: number;
  gridCols: number;
  cells: PuckCell[];
  history: EspressoPoint[];
  flavor: FlavorProfile;
  score: EspressoScore;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class EspressoEngine {
  private config: EspressoConfig;
  private locale: Locale = 'zh';
  private timeSec = 0;
  private phase: EspressoPhase = 'idle';
  private targetPressureBar = 0;
  private actualPressureBar = 0;
  private yieldG = 0;
  private dissolvedSolidsG = 0;
  private flowRateGs = 0;
  private puckSaturation = 0; // 0..1
  private puckIntegrity = 1; // 1 -> ~0.55 as shot progresses
  private channeling = 0; // 0..1
  private cremaMm = 0;
  private preinfusionSec = 0;
  private firstDripSec: number | null = null;
  private peakPressureBar = 0;
  private prevPressureBar = 0;
  private hadMainPressure = false;
  private droppedToZeroMidShot = false;
  private unseatCount = 0;
  private pressureJitterAccum = 0;
  private overPressureSec = 0;
  private lastSampleSec = -1;
  private history: EspressoPoint[] = [];
  private cells: PuckCell[] = [];
  private readonly gridRows = 4;
  private readonly gridCols = 8;

  constructor(config: EspressoConfig) {
    this.config = { ...config };
    this.initCells();
  }

  private initCells(): void {
    this.cells = [];
    for (let d = 0; d < this.gridRows; d++) {
      for (let r = 0; r < this.gridCols; r++) {
        this.cells.push({ r, d, saturation: 0, extraction: 0, channeling: 0 });
      }
    }
  }

  public reset(newConfig?: EspressoConfig): void {
    if (newConfig) {
      this.config = { ...newConfig };
    }
    this.timeSec = 0;
    this.phase = 'idle';
    this.targetPressureBar = 0;
    this.actualPressureBar = 0;
    this.yieldG = 0;
    this.dissolvedSolidsG = 0;
    this.flowRateGs = 0;
    this.puckSaturation = 0;
    this.puckIntegrity = 1;
    this.channeling = 0;
    this.cremaMm = 0;
    this.preinfusionSec = 0;
    this.firstDripSec = null;
    this.peakPressureBar = 0;
    this.prevPressureBar = 0;
    this.hadMainPressure = false;
    this.droppedToZeroMidShot = false;
    this.unseatCount = 0;
    this.pressureJitterAccum = 0;
    this.overPressureSec = 0;
    this.lastSampleSec = -1;
    this.history = [];
    this.initCells();
  }

  public updateConfig(partial: Partial<EspressoConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
  }

  public setTargetPressure(bar: number): void {
    this.targetPressureBar = clamp(bar, 0, 11);
  }

  public finishNow(): void {
    if (this.phase !== 'idle') {
      this.phase = 'completed';
      this.targetPressureBar = 0;
      this.recordPoint(true);
    }
  }

  public tick(dt: number): void {
    if (this.phase === 'completed') {
      this.actualPressureBar += (0 - this.actualPressureBar) * Math.min(1, dt * 8);
      this.flowRateGs = Math.max(0, this.flowRateGs - dt * 4);
      return;
    }

    // Start shot as soon as user applies >= 0.4 bar pressure on the lever
    if (this.phase === 'idle') {
      if (this.targetPressureBar >= 0.4) {
        this.phase = 'preinfusion';
      } else {
        this.actualPressureBar = 0;
        return;
      }
    }

    const bean = getBeanById(this.config.beanId);
    this.timeSec += dt;

    // Hydraulic pressure response (manual lever has smooth mechanical inertia)
    const rampRate = this.targetPressureBar > this.actualPressureBar ? 6.5 : 8.0;
    this.prevPressureBar = this.actualPressureBar;
    this.actualPressureBar += (this.targetPressureBar - this.actualPressureBar) * Math.min(1, dt * rampRate);
    this.peakPressureBar = Math.max(this.peakPressureBar, this.actualPressureBar);

    const p = this.actualPressureBar;
    const dpDt = Math.abs(p - this.prevPressureBar) / Math.max(dt, 0.01);
    const tampResistance = this.config.tamp === 'light' ? 0.84 : this.config.tamp === 'heavy' ? 1.15 : 1.0;

    // Track mid-shot depressurization (unseating the puck!) & violent lever oscillations
    if (this.phase === 'extracting' && p >= 4.5) {
      this.hadMainPressure = true;
    }
    if (this.hadMainPressure && p < 1.0 && this.yieldG < this.config.targetYieldG * 0.88) {
      this.droppedToZeroMidShot = true;
    }
    if (this.droppedToZeroMidShot && p >= 3.0) {
      // Re-pressurizing after dropping to 0 Bar unseats & cracks the coffee puck!
      this.droppedToZeroMidShot = false;
      this.unseatCount += 1;
      this.channeling = Math.min(0.92, this.channeling + 0.18);
      this.puckIntegrity = Math.max(0.35, this.puckIntegrity - 0.1);
    }

    // Penalize violent pressure swings / jackhammering (> 4.5 Bar/s rate of change)
    if (this.timeSec > 1.0 && dpDt > 4.5) {
      const excessSwing = dpDt - 4.5;
      this.pressureJitterAccum += excessSwing * dt;
      this.channeling = Math.min(0.92, this.channeling + excessSwing * 0.016 * dt);
      this.puckIntegrity = Math.max(0.35, this.puckIntegrity - excessSwing * 0.008 * dt);
    }

    // 1. Puck wetting & pre-infusion dynamics
    if (this.puckSaturation < 1 && p > 0.25) {
      const satSpeed = (0.14 + p * 0.055) * Math.pow(this.config.grindMicrons / 230, 0.9) / tampResistance;
      this.puckSaturation = Math.min(1, this.puckSaturation + satSpeed * dt);
      if (p >= 1.2 && p <= 4.0) {
        this.preinfusionSec += dt;
      }
    }

    // Slamming high pressure onto an unsaturated puck or very light tamp causes channeling!
    if (p > 5.5 && this.puckSaturation < 0.82) {
      const shock = ((p - 5.5) / 5.5) * (1 - this.puckSaturation) * 0.55 * dt;
      this.channeling = Math.min(0.92, this.channeling + shock);
    }
    if (this.config.tamp === 'light' && p > 6.5) {
      this.channeling = Math.min(0.92, this.channeling + 0.025 * dt);
    }
    // Excessive pressure (>9.6 bar) compresses puck & fractures edge seal
    if (p > 9.6) {
      this.overPressureSec += dt;
      this.channeling = Math.min(0.92, this.channeling + (p - 9.6) * 0.11 * dt);
    }

    // Transition from pre-infusion to extracting once saturated or liquid drops
    if (this.phase === 'preinfusion' && (this.puckSaturation >= 0.92 || (p > 4.2 && this.puckSaturation >= 0.6))) {
      this.phase = 'extracting';
    }

    // 2. Darcy espresso flow physics (sensitive to grind size & pressure!)
    // Calibrated so 18g @ 230um, 9 bar yields ~1.4 - 1.8 g/s (36g in ~28-31s including preinfusion)
    const grindPerm = Math.pow(this.config.grindMicrons / 230, 2.55);
    const doseResistance = Math.pow(this.config.doseG / 18, 0.9);
    const highBarCompression = p > 8.5 ? 1 + (p - 8.5) * 0.075 : 1; // Real espresso puck compresses slightly at >9 bar!
    const erosionBoost = 1 + (1 - this.puckIntegrity) * 0.95;
    const channelBoost = 1 + this.channeling * 1.45;
    const tempVisc = 0.88 + ((this.config.waterTempC - 88) / 8) * 0.16;

    let flow = 0;
    if (this.puckSaturation > 0.68 && p > 0.4) {
      const wetGate = clamp((this.puckSaturation - 0.68) / 0.32, 0, 1);
      flow =
        (0.185 * p * grindPerm * erosionBoost * channelBoost * tempVisc * wetGate) /
        (doseResistance * tampResistance * highBarCompression);
      // Very fine grind + low pressure can choke nearly to 0
      if (this.config.grindMicrons < 195 && p < 7) {
        flow *= 0.35;
      }
    }

    this.flowRateGs = flow;
    const addedYieldG = flow * dt;
    this.yieldG += addedYieldG;

    if (this.firstDripSec === null && this.yieldG >= 0.4) {
      this.firstDripSec = Number(this.timeSec.toFixed(1));
    }

    // Gradual puck erosion as beverage passes through
    if (addedYieldG > 0) {
      this.puckIntegrity = Math.max(0.52, this.puckIntegrity - addedYieldG * 0.0085);
    }

    // Crema buildup (driven by pressure >= 5 bar & bean CO2/roast freshness)
    if (addedYieldG > 0 && p >= 4.0) {
      const pressureCrema = clamp((p - 3.5) / 5.5, 0.1, 1.15);
      const cremaGain = addedYieldG * 0.16 * bean.co2Factor * pressureCrema * (1 - this.channeling * 0.45);
      this.cremaMm = Math.min(8.5, this.cremaMm + cremaGain);
    }

    // 3. 4x8 Puck Cellular Extraction Kinetics
    const cellMassG = this.config.doseG / this.cells.length;
    const grindSurface = Math.pow(230 / this.config.grindMicrons, 1.05);
    const tempFactor = 0.84 + ((this.config.waterTempC - 88) / 8) * 0.28;

    let stepSolidsG = 0;
    for (const cell of this.cells) {
      // Depth-based wetting front
      const depthDelay = cell.d / this.gridRows;
      const targetSat = clamp((this.puckSaturation - depthDelay * 0.45) / (1 - depthDelay * 0.45), 0, 1);
      cell.saturation = Math.max(cell.saturation, targetSat);

      // Edge rings (r >= 6) are more prone to channeling
      const edgeBias = cell.r >= 6 ? 1.45 : cell.r <= 2 ? 0.75 : 1.0;
      cell.channeling = clamp(this.channeling * edgeBias, 0, 1);

      if (cell.saturation > 0.25 && (flow > 0.03 || p > 0.5)) {
        const remaining = Math.max(0, bean.maxExtractable - cell.extraction);
        const pressureExtract = 0.35 + Math.min(1.15, p / 8.0) * 0.75;
        const flowSweep = 0.45 + Math.min(1.3, flow / 1.5) * 0.65;
        // Channeling bypasses non-channel cells (reducing overall efficient extraction) while over-extracting channel paths
        const localEfficiency = cell.channeling > 0.35 ? 1.25 : 1 - this.channeling * 0.45;

        // Calibrated so 18g -> 36g in ~28-31s lands around 19.5 - 21.2% EY & ~9.5 - 10.6% TDS!
        const k = 0.031 * bean.solubility * grindSurface * tempFactor * pressureExtract * flowSweep * localEfficiency;
        const deltaEx = Math.min(remaining, remaining * k * dt);

        if (Number.isFinite(deltaEx) && deltaEx > 0) {
          cell.extraction += deltaEx;
          // Only extracted solids flushed into the cup count toward cup yield
          const flushFactor = flow > 0.02 ? 1.0 : 0.22;
          stepSolidsG += deltaEx * cellMassG * flushFactor;
        }
      }
    }

    this.dissolvedSolidsG += stepSolidsG;

    // Auto-complete gently if user reaches 115% of target yield or releases pressure to 0 after reaching >= 92% yield
    if (
      this.yieldG >= this.config.targetYieldG * 1.15 ||
      (this.yieldG >= this.config.targetYieldG * 0.92 && this.targetPressureBar < 0.2 && this.actualPressureBar < 0.4)
    ) {
      this.phase = 'completed';
      this.targetPressureBar = 0;
      this.recordPoint(true);
      return;
    }

    this.recordPoint(false);
  }

  private getMetrics() {
    // Solids in cup scale with extraction accumulated and beverage weight
    const yieldGate = clamp(this.yieldG / Math.max(8, this.config.doseG * 0.5), 0, 1);
    const cupSolidsG = this.dissolvedSolidsG * (0.25 + 0.75 * yieldGate);
    const eyPct = this.config.doseG > 0 ? Math.min(30, (cupSolidsG / this.config.doseG) * 100) : 0;
    const tdsPct = this.yieldG > 1.2 ? Math.min(18, (cupSolidsG / this.yieldG) * 100) : 0;
    return {
      eyPct: Number.isFinite(eyPct) ? eyPct : 0,
      tdsPct: Number.isFinite(tdsPct) ? tdsPct : 0,
    };
  }

  private recordPoint(force: boolean): void {
    if (!force && this.timeSec - this.lastSampleSec < 0.35) return;
    this.lastSampleSec = this.timeSec;
    const { eyPct, tdsPct } = this.getMetrics();
    this.history.push({
      timeSec: Number(this.timeSec.toFixed(1)),
      pressureBar: Number(this.actualPressureBar.toFixed(2)),
      flowGs: Number(this.flowRateGs.toFixed(2)),
      yieldG: Number(this.yieldG.toFixed(1)),
      eyPct: Number(eyPct.toFixed(1)),
      tdsPct: Number(tdsPct.toFixed(2)),
    });
  }

  private computeFlavor(bean: BeanProfile, ey: number, tds: number, channelingPct: number): FlavorProfile {
    const en = this.locale === 'en';
    const beanNotes = getBeanDisplay(bean, this.locale).tastingNotes;

    if (ey < 1 || this.yieldG < 2) {
      return {
        acidity: 0,
        sweetness: 0,
        bitterness: 0,
        body: 0,
        clarity: 0,
        balance: 0,
        notes: [],
        descriptor: en
          ? 'Pull lever to 2–3 Bar to start pre-infusion…'
          : '拉动压杆施加 2–3 Bar 开始预浸泡…',
      };
    }

    const acidCurve = ey < 19 ? 0.8 + (ey / 19) * 0.32 : Math.max(0.55, 1.12 - (ey - 19) * 0.05);
    const acidity = clamp(bean.baseFlavor.acidity * acidCurve + channelingPct * 0.18, 0, 100);

    const sweetDist = Math.abs(ey - 20.2);
    const sweetCurve = Math.max(0.35, 1.14 - sweetDist * sweetDist * 0.025);
    const sweetness = clamp(bean.baseFlavor.sweetness * sweetCurve * (1 - channelingPct / 220), 0, 100);

    const overBitter = ey > 21.5 ? (ey - 21.5) * 10 : 0;
    const chanBitter = channelingPct * 0.42;
    const bitterness = clamp(bean.baseFlavor.bitterness * (0.62 + ey / 34) + overBitter + chanBitter, 0, 100);

    // Espresso body is rich & syrupy at 8.5 - 11.5% TDS
    const tdsBody = clamp((tds / 9.8) * 88, 25, 100);
    const body = clamp(bean.baseFlavor.body * 0.45 + tdsBody * 0.58 + this.cremaMm * 1.4, 0, 100);

    const clarity = clamp(bean.baseFlavor.clarity * 0.88 - channelingPct * 0.55 - Math.max(0, ey - 22.5) * 4, 0, 100);

    const eyBal = 100 - Math.min(60, Math.abs(ey - 20.2) * 8);
    const tdsBal = 100 - Math.min(50, Math.abs(tds - 9.8) * 11);
    const balance = clamp(eyBal * 0.45 + tdsBal * 0.35 + (100 - channelingPct) * 0.2, 0, 100);

    const notes: string[] = [];
    if (this.cremaMm >= 3.5) notes.push(en ? 'Rich Golden Crema' : '绵密黄金油脂');
    if (ey < 17.5) {
      notes.push(en ? 'Sharp Acidity' : '尖锐果酸', en ? 'Thin Finish' : '尾段偏薄');
    } else if (ey <= 22.2) {
      notes.push(...beanNotes.slice(0, 3));
      if (body >= 82) notes.push(en ? 'Syrupy Body' : '糖浆醇厚感');
    } else {
      notes.push(en ? 'Intense Roast Bitter' : '焦苦浓烈', en ? 'Smoky Finish' : '烟熏余韵');
    }
    if (channelingPct > 28) notes.push(en ? 'Channeling Astringency' : '通道杂涩');

    let descriptor = en ? 'Silky crema with balanced espresso sweetness' : '油脂绵密、酸甜均衡的优质浓缩';
    if (channelingPct > 35) {
      descriptor = en
        ? 'Severe channeling: sour-bitter clash and astringency. Pre-infuse gently before ramping.'
        : '存在明显通道效应：前酸后苦且夹杂涩感，建议先低压预浸再平稳升压';
    } else if (ey < 17.5) {
      descriptor = en
        ? 'Under-extracted: sharp acidity with muted sweetness. Grind finer or slow the shot.'
        : '萃取不足，酸质偏锐且甜感未完全释放，可调细研磨或放慢流速';
    } else if (ey > 22.5) {
      descriptor = en
        ? 'Slightly over-extracted: bitter and dry finish. Grind coarser or taper pressure earlier.'
        : '略微过萃，苦感偏强、尾段发干，可调粗研磨或尾段顺势降压';
    } else if (balance >= 84 && channelingPct < 15) {
      descriptor = en
        ? 'Textbook manual lever shot! Syrupy texture, rich sweetness, and velvety crema.'
        : '教科书级拉杆浓缩！糖浆般醇厚顺滑，甜感饱满且油脂细腻';
    }

    return {
      acidity: Math.round(acidity),
      sweetness: Math.round(sweetness),
      bitterness: Math.round(bitterness),
      body: Math.round(body),
      clarity: Math.round(clarity),
      balance: Math.round(balance),
      notes: notes.slice(0, 4),
      descriptor,
    };
  }

  private computeScore(ey: number, tds: number, channelingPct: number): EspressoScore {
    const en = this.locale === 'en';
    const preset = getEspressoPresetById(this.config.presetId);
    const ratio = this.config.doseG > 0 ? this.yieldG / this.config.doseG : 0;

    let styleLabel = en ? 'Normale Espresso (1:2)' : '标准浓缩 Normale (1:2)';
    if (ratio < 1.65) styleLabel = en ? 'Ristretto (<1:1.6)' : '精萃 Ristretto (<1:1.6)';
    else if (ratio > 2.35) styleLabel = en ? 'Lungo (>1:2.4)' : '长萃 Lungo (>1:2.4)';

    if (ey < 1 || this.yieldG < 2) {
      return {
        overallScore: 0,
        grade: 'D',
        styleLabel: en ? 'Ready' : '待机就绪',
        preinfusionQualityPct: 0,
        pressureStabilityPct: 100,
        channelingPct: 0,
        cremaMm: 0,
        feedback: [
          en
            ? 'Pull lever to 2–3 Bar for 5–8s pre-infusion, then ramp smoothly to 9 Bar.'
            : '向下拉动压杆至 2–3 Bar 预浸泡 5–8 秒，再平稳压至 9 Bar 开始萃取。',
        ],
      };
    }

    const idealTds = this.config.presetId === 'turbo-shot' ? 8.2 : 9.8;
    const eyErr = ey < 18 ? 18 - ey : ey > 22 ? ey - 22 : Math.abs(ey - 20.2) * 0.25;
    const eyScore = clamp(100 - eyErr * 14, 0, 100);

    const tdsErr = Math.abs(tds - idealTds);
    const tdsScore = clamp(100 - Math.max(0, tdsErr - 1.3) * 18, 0, 100);

    const preinfusionQualityPct = Math.round(
      this.preinfusionSec >= 4 && this.preinfusionSec <= 10
        ? 98
        : clamp(100 - Math.abs(this.preinfusionSec - 6.5) * 12, 25, 95)
    );

    const jitterPenalty = this.pressureJitterAccum * 2.2;
    const unseatPenalty = this.unseatCount * 22;
    const overPressPenalty = this.overPressureSec * 7.5;
    const pressureStabilityPct = Math.round(clamp(100 - jitterPenalty - unseatPenalty - overPressPenalty, 0, 100));

    const chanScore = clamp(100 - channelingPct * 1.75, 5, 100);

    const [minT, maxT] = preset.targetTimeRange;
    const timeErr = this.timeSec < minT ? minT - this.timeSec : this.timeSec > maxT ? this.timeSec - maxT : 0;
    const timeScore = clamp(100 - timeErr * 4.5, 20, 100);

    let raw =
      eyScore * 0.28 +
      tdsScore * 0.18 +
      chanScore * 0.2 +
      pressureStabilityPct * 0.16 +
      preinfusionQualityPct * 0.1 +
      timeScore * 0.08;

    if (this.unseatCount >= 2 || pressureStabilityPct < 45) {
      raw = Math.min(raw, 64);
    } else if (this.unseatCount >= 1) {
      raw = Math.min(raw, 76);
    }

    const overallScore = Math.round(clamp(raw, 0, 100));
    const grade: EspressoScore['grade'] =
      overallScore >= 90 ? 'S' : overallScore >= 80 ? 'A' : overallScore >= 68 ? 'B' : overallScore >= 52 ? 'C' : 'D';

    const feedback: string[] = [];
    if (this.unseatCount > 0) {
      feedback.push(
        en
          ? `Pressure dropped to 0 Bar and re-ramped mid-shot (${this.unseatCount}×), unseating the puck and causing severe channeling!`
          : `萃取中途泄压归零后再次加压（${this.unseatCount} 次），粉饼移位开裂造成严重通道，请保持连续施压！`
      );
    }
    if (pressureStabilityPct < 70) {
      feedback.push(
        en
          ? `Erratic pressure profile (stability ${pressureStabilityPct}%): ramp and taper smoothly without spiking above 10 Bar.`
          : `控压曲线波动剧烈（稳定度 ${pressureStabilityPct}%），请平滑过渡压力，避免反复猛拉或超 10 Bar 过压。`
      );
    }
    if (ey < 18) {
      feedback.push(
        en
          ? 'Low extraction (<18%): grind 15–20µm finer or raise water temp 1–2°C.'
          : '萃取率偏低 (<18%)：建议调细研磨 15–20µm 或提高 1–2°C 水温，延长萃取时间。'
      );
    } else if (ey > 22) {
      feedback.push(
        en
          ? 'High extraction (>22%): grind coarser or taper pressure to 5–6 Bar in the second half.'
          : '萃取率偏高 (>22%)：可适当调粗研磨，或后半段顺势把压力降到 5–6 Bar 减少尾段苦涩。'
      );
    } else if (this.unseatCount === 0 && pressureStabilityPct >= 75) {
      feedback.push(
        en
          ? 'Extraction nailed the 18%–22% sweet spot with smooth lever control!'
          : '萃取率精准落在 18%–22% 黄金意式区间，控压稳定顺滑，风味表现优秀！'
      );
    }

    if (channelingPct > 22) {
      feedback.push(
        en
          ? `Channeling detected (${Math.round(channelingPct)}%): pre-infuse at 2–3 Bar for 5–8s and avoid jerky lever pulls.`
          : `检测到通道效应 (${Math.round(channelingPct)}%)：建议先用 2–3 Bar 预浸泡 5–8 秒润透粉饼，避免直接猛压或剧烈晃杆。`
      );
    }

    if (this.timeSec < minT - 3 && this.yieldG >= this.config.targetYieldG * 0.7) {
      feedback.push(
        en
          ? `Shot ran fast (${this.timeSec.toFixed(0)}s): grind finer or use a firmer tamp.`
          : `流速偏快（${this.timeSec.toFixed(0)}s），粉饼阻力偏小，建议调细研磨或加大填压力度。`
      );
    } else if (this.timeSec > maxT + 5) {
      feedback.push(
        en
          ? `Shot ran slow (${this.timeSec.toFixed(0)}s): puck resistance is high; grind 15–25µm coarser.`
          : `流速偏慢（${this.timeSec.toFixed(0)}s），粉饼阻力过大接近堵粉，建议调粗研磨 15–25µm。`
      );
    }

    if (this.peakPressureBar < 5.2 && this.yieldG > 10) {
      feedback.push(
        en
          ? 'Peak pressure was low with thin crema; aim for 7–9 Bar mid-shot for classic espresso.'
          : '峰值压力偏低，Crema 油脂较少，经典意式建议中段拉到 7–9 Bar。'
      );
    }

    return {
      overallScore,
      grade,
      styleLabel,
      preinfusionQualityPct,
      pressureStabilityPct,
      channelingPct: Math.round(channelingPct),
      cremaMm: Number(this.cremaMm.toFixed(1)),
      feedback: feedback.slice(0, 4),
    };
  }

  public getSnapshot(): EspressoSnapshot {
    const bean = getBeanById(this.config.beanId);
    const { eyPct, tdsPct } = this.getMetrics();
    const channelingPct = Math.round(this.channeling * 100);
    const isChoking = this.actualPressureBar >= 6.5 && this.puckSaturation >= 0.85 && this.flowRateGs < 0.25;

    return {
      timeSec: Number(this.timeSec.toFixed(1)),
      phase: this.phase,
      targetPressureBar: Number(this.targetPressureBar.toFixed(1)),
      actualPressureBar: Number(this.actualPressureBar.toFixed(1)),
      flowRateGs: Number(this.flowRateGs.toFixed(2)),
      yieldG: Number(this.yieldG.toFixed(1)),
      puckSaturationPct: Math.round(this.puckSaturation * 100),
      puckIntegrityPct: Math.round(this.puckIntegrity * 100),
      channelingPct,
      cremaMm: Number(this.cremaMm.toFixed(1)),
      tdsPct: Number(tdsPct.toFixed(2)),
      extractionYieldPct: Number(eyPct.toFixed(1)),
      preinfusionSec: Number(this.preinfusionSec.toFixed(1)),
      firstDripSec: this.firstDripSec,
      peakPressureBar: Number(this.peakPressureBar.toFixed(1)),
      isChoking,
      gridRows: this.gridRows,
      gridCols: this.gridCols,
      cells: this.cells.map((c) => ({ ...c })),
      history: this.history,
      flavor: this.computeFlavor(bean, eyPct, tdsPct, channelingPct),
      score: this.computeScore(eyPct, tdsPct, channelingPct),
    };
  }
}
