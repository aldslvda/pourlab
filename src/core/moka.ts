import { getBeanById } from '../data/beans/beans';
import type { FlavorProfile } from './types';
import type { Locale } from '../i18n/locale';
import { getBeanDisplay } from '../i18n/dataLocale';

export interface MokaConfig {
  beanId: string;
  dose: number;
  water: number;
  grind: number;
  startTemp: number;
}
export interface MokaPoint {
  time: number;
  temp: number;
  heat: number;
  flow: number;
  yieldG: number;
}
export interface MokaRun extends MokaPoint {
  id: string;
  config: MokaConfig;
  phase: 'idle' | 'heating' | 'brewing' | 'sputtering' | 'done';
  first: number | null;
  tds: number;
  ey: number;
  score: number;
  grade: string;
  feedback: string[];
  flavor: FlavorProfile;
  history: MokaPoint[];
}
export const defaults: MokaConfig = {
  beanId: 'brazil-santos-dark',
  dose: 16,
  water: 150,
  grind: 420,
  startTemp: 70,
};
export const target = (c: MokaConfig) => Math.round(c.water - c.dose * 1.6 - 18);
const limit = (x: number, max = 100) => Math.min(max, Math.max(0, x));
const rating = (x: number) => Math.round(limit(x));
export function fresh(config: MokaConfig, locale: Locale = 'zh'): MokaRun {
  return {
    id: 'idle',
    config,
    phase: 'idle',
    time: 0,
    temp: config.startTemp,
    heat: 60,
    flow: 0,
    yieldG: 0,
    first: null,
    tds: 0,
    ey: 0,
    score: 0,
    grade: '—',
    feedback: [],
    history: [],
    flavor: {
      acidity: 0,
      sweetness: 0,
      bitterness: 0,
      body: 0,
      clarity: 0,
      balance: 0,
      notes: [],
      descriptor: locale === 'en' ? 'Waiting for first drops…' : '等待第一滴咖啡',
    },
  };
}

// Game model, not instrument readings. One step = 0.2 simulated seconds.
export class MokaEngine {
  run: MokaRun;
  private locale: Locale;
  private ticks = 0;
  private stress = 0;
  private tail = 0;
  private solids = 0;
  constructor(config: MokaConfig, id: string, heat: number, locale: Locale = 'zh') {
    this.locale = locale;
    this.run = { ...fresh(config, locale), id, phase: 'heating', heat };
    this.sample();
  }
  setLocale(locale: Locale) {
    this.locale = locale;
    this.evaluate();
  }
  private sample() {
    const { history, time, temp, heat, flow, yieldG } = this.run;
    const point = { time, temp, heat, flow, yieldG };
    if (history[history.length - 1]?.time === time) history.pop();
    history.push(point);
  }
  step() {
    const s = this.run,
      c = s.config;
    if (s.phase === 'done') return;
    const dt = 0.2,
      goal = target(c),
      bean = getBeanById(c.beanId);
    s.time = ++this.ticks / 5;
    const power = s.heat / 100;
    const resistance = (c.dose / 16) * Math.pow(420 / c.grind, 1.35);
    const onset = 85 + 3 * resistance;
    // Heat inertia: liquid leaving the boiler carries energy away.
    s.temp = Math.min(
      104,
      s.temp + (dt * (1.48 * power - 0.0018 * (s.temp - 22) - 0.245 * s.flow) * 150) / c.water,
    );
    const late = s.yieldG >= goal * 1.06;
    const desired = limit(((s.temp - onset) * 0.39) / resistance, 5.5);
    s.flow += (desired * (late ? 0.65 + 0.55 * Math.sin(s.time * 4) : 1) - s.flow) * 0.16;
    if (s.flow > 0.05 && s.first === null) s.first = s.time;
    if (s.first !== null) {
      s.phase = late ? 'sputtering' : 'brewing';
      const delta = Math.min(s.flow * dt, goal + 12 - s.yieldG);
      if (late) this.tail += dt;
      this.stress += delta * (limit((s.flow - 2.5) / 2, 1) + limit((s.temp - 97) / 6, 1));
      // Diminishing soluble fraction per gram of passing water.
      const k =
        0.151 *
        Math.pow(bean.solubility, 0.45) *
        Math.pow(420 / c.grind, 0.65) *
        (1 + (s.temp - 92) * 0.017) *
        (1 + 0.09 * (1.6 - s.flow));
      this.solids += (c.dose * bean.maxExtractable - this.solids) * (1 - Math.exp((-k * delta) / c.dose));
      s.yieldG += delta;
      s.ey = (100 * this.solids) / c.dose;
      s.tds = s.yieldG > 0 ? (100 * this.solids) / s.yieldG : 0;
      this.evaluate();
    }
    if (this.ticks % 5 === 0) this.sample();
    if (s.yieldG >= goal + 11.99 || this.tail >= 8 || s.time >= 300) this.finish();
  }
  finish() {
    const s = this.run;
    if (s.phase === 'done') return;
    this.sample();
    s.phase = 'done';
    s.heat = 0;
    s.flow = 0;
    this.evaluate();
  }
  private evaluate() {
    const en = this.locale === 'en';
    const s = this.run,
      bean = getBeanById(s.config.beanId),
      b = bean.baseFlavor;
    const beanNotes = getBeanDisplay(bean, this.locale).tastingNotes;
    const ratio = s.yieldG / target(s.config),
      stress = this.stress / Math.max(1, s.yieldG);
    const under = limit(18 - s.ey),
      over = limit(s.ey - 22);
    const score = rating(100 - 80 * Math.abs(1 - ratio) - 4 * (under + over) - 38 * stress - 4 * this.tail);
    s.score = score;
    s.grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 68 ? 'B' : score >= 52 ? 'C' : 'D';
    const feedback: string[] = [];
    if (ratio < 0.9)
      feedback.push(
        en
          ? 'Pulled off heat too early; wait until yield nears target.'
          : '收杯偏早，下次等出液量接近目标再离火。'
      );
    if (this.tail > 0)
      feedback.push(
        en
          ? 'Entered sputtering phase; pull off heat as the stream lightens near target.'
          : '进入喷溅段了，下一壶在液柱变浅、接近目标时离火。'
      );
    if (stress > 0.15)
      feedback.push(
        en
          ? 'Flow ran too fast or hot; drop to low heat as soon as first drops appear.'
          : '出液太急或温度偏高，看到第一滴时就转小火。'
      );
    if (under > 0)
      feedback.push(
        en ? 'Under-extracted; try grinding one notch finer.' : '萃取不足，可尝试调细一档研磨。'
      );
    if (over > 0)
      feedback.push(
        en
          ? 'Over-extracted; try grinding coarser or pulling off heat earlier.'
          : '萃取偏高，试着调粗一档或提前收杯。'
      );
    if (!feedback.length)
      feedback.push(
        en
          ? 'Smooth extraction and spot-on cutoff! Try changing only starting water temp next.'
          : '出液平稳，收杯时机合适。试试只改变起始水温，对比首滴时间。'
      );
    s.feedback = feedback;
    const bitter = over * 5 + stress * 24 + this.tail * 2;
    s.flavor = {
      acidity: rating(b.acidity + under * 3),
      sweetness: rating(b.sweetness - under * 3 - bitter),
      bitterness: rating(b.bitterness + bitter),
      body: rating(22 * s.tds + b.body * 0.18),
      clarity: rating(b.clarity - bitter),
      balance: score,
      notes:
        s.yieldG < 1
          ? []
          : [
              ...beanNotes.slice(0, 2),
              bitter > 10
                ? en
                  ? 'Roasty Bitter Tail'
                  : '焦苦尾韵'
                : under > 0
                  ? en
                    ? 'Bright Acidity'
                    : '明亮酸质'
                  : en
                    ? 'Round Sweet Finish'
                    : '圆润回甘',
            ],
      descriptor:
        s.yieldG < 1
          ? en
            ? 'No output yet'
            : '尚未出液'
          : bitter > 10
            ? en
              ? 'Noticeable bitterness in the finish'
              : '尾段苦感明显'
            : under > 0
              ? en
                ? 'Lighter body with prominent acidity'
                : '口感偏薄，酸质突出'
              : en
                ? 'Full-bodied with clear sweetness'
                : '口感饱满，甜感清晰',
    };
  }
}

// Generate comparisons using the same model as a player, not fixed scores.
export function reference(beanId: string, locale: Locale = 'zh') {
  const c = { ...defaults, beanId };
  const engine = new MokaEngine(c, `ref-${beanId}`, 60, locale);
  while (engine.run.phase !== 'done' && engine.run.yieldG < target(c)) {
    if (engine.run.first !== null) engine.run.heat = 35;
    engine.step();
  }
  engine.finish();
  return engine.run;
}
