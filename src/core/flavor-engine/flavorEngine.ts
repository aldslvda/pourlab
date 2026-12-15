import type { BeanProfile, FlavorProfile } from '../types';
import type { Locale } from '../../i18n/locale';
import { getBeanDisplay } from '../../i18n/dataLocale';

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

export interface FlavorInputs {
  bean: BeanProfile;
  extractionYieldPct: number;
  tdsPct: number;
  uniformityPct: number;
  bypassPct: number;
  avgBedTempC: number;
  agitationAvg: number;
  locale?: Locale;
}

/**
 * Computes sensory flavor profile from extraction physics & bean characteristics.
 */
export function computeFlavorProfile(input: FlavorInputs): FlavorProfile {
  const {
    bean,
    extractionYieldPct: ey,
    tdsPct: tds,
    uniformityPct,
    bypassPct,
    avgBedTempC,
    agitationAvg,
    locale = 'zh',
  } = input;
  const en = locale === 'en';
  const beanNotes = getBeanDisplay(bean, locale).tastingNotes;

  if (ey < 1 || tds < 0.05) {
    return {
      acidity: 0,
      sweetness: 0,
      bitterness: 0,
      body: 0,
      clarity: 0,
      balance: 0,
      notes: [],
      descriptor: en ? 'Waiting for extraction to begin…' : '等待萃取开始…',
    };
  }

  // Acidity peaks around 15-19% EY, softens slightly at high EY
  const acidCurve = ey < 19 ? 0.72 + (ey / 19) * 0.35 : Math.max(0.55, 1.07 - (ey - 19) * 0.045);
  const tempAcidMod = avgBedTempC < 88 ? 1.06 : 1.0;
  const acidity = clamp(bean.baseFlavor.acidity * acidCurve * tempAcidMod);

  // Sweetness has a sweet spot around 19.5 - 21.5% EY
  const sweetDist = Math.abs(ey - 20.3);
  const sweetCurve = Math.max(0.35, 1.12 - sweetDist * sweetDist * 0.022);
  const uniformBonus = 0.8 + (uniformityPct / 100) * 0.25;
  const sweetness = clamp(bean.baseFlavor.sweetness * sweetCurve * uniformBonus);

  // Bitterness rises sharply above 21.5% EY, also increases with uneven extraction
  const overExtractBoost = ey > 21 ? (ey - 21) * 9.5 : 0;
  const unevennessPenalty = (100 - uniformityPct) * 0.28;
  const highTempBitter = avgBedTempC > 94 ? (avgBedTempC - 94) * 2.5 : 0;
  const bitterness = clamp(
    bean.baseFlavor.bitterness * (0.55 + ey / 32) + overExtractBoost + unevennessPenalty + highTempBitter
  );

  // Body scales primarily with TDS% and roast/fines agitation
  const tdsFactor = clamp((tds / 1.35) * 85, 10, 110) / 85;
  const body = clamp(bean.baseFlavor.body * tdsFactor + agitationAvg * 8 - bypassPct * 0.45);

  // Clarity benefits from high uniformity, low fines agitation, moderate bypass, and clean extraction
  const clarity = clamp(
    bean.baseFlavor.clarity * (0.65 + (uniformityPct / 100) * 0.38) - agitationAvg * 14 - Math.max(0, ey - 22.5) * 4
  );

  // Balance: proximity to harmonious sweet/acid/bitter ratio
  const sweetAcidHarmony = 100 - Math.abs(sweetness - acidity) * 0.55;
  const bitterControl = bitterness > 65 ? 100 - (bitterness - 65) * 1.8 : 100;
  const eyBalance = 100 - Math.min(60, Math.abs(ey - 20.0) * 7.5);
  const balance = clamp(sweetAcidHarmony * 0.35 + bitterControl * 0.3 + eyBalance * 0.35);

  // Dynamic tasting notes
  const notes: string[] = [];
  if (ey < 17.5) {
    notes.push(en ? 'Sharp Lime' : '青柠锐酸', en ? 'Herbal Tartness' : '草本微涩');
    if (beanNotes[0]) notes.push(beanNotes[0]);
  } else if (ey <= 22.2) {
    notes.push(...beanNotes.slice(0, 3));
    if (sweetness >= 78) notes.push(en ? 'Honey Finish' : '蜂蜜回甘');
    if (clarity >= 82) notes.push(en ? 'Tea-like Clarity' : '茶感通透');
  } else {
    notes.push(en ? 'Roasty Bitter' : '焦苦余韵', en ? 'Dry Tannin' : '木质单宁');
    if (beanNotes[beanNotes.length - 1]) {
      notes.push(beanNotes[beanNotes.length - 1]);
    }
  }

  let descriptor = en ? 'Balanced sweetness and clean aromatics' : '风味均衡甜美，层次清晰';
  if (ey < 17.5 && tds < 1.15) {
    descriptor = en
      ? 'Under-extracted & weak: sharp acidity with thin sweetness'
      : '萃取不足且偏淡，酸质尖锐、甜感单薄';
  } else if (ey < 17.5) {
    descriptor = en
      ? 'Under-extracted: bright sour front with underdeveloped sweetness'
      : '萃取不足，前段尖酸明显，尾段甜感未充分展开';
  } else if (ey > 22.5 && tds > 1.45) {
    descriptor = en
      ? 'Over-extracted & intense: bitterness masks origin aromatics'
      : '过萃浓苦，涩感与焦苦盖过了产地花果香';
  } else if (ey > 22.5) {
    descriptor = en
      ? 'Slightly over-extracted: dry, woody bitterness in the finish'
      : '略微过萃，尾段出现干涩与木质苦味';
  } else if (tds < 1.15) {
    descriptor = en
      ? 'Ideal extraction but delicate strength, like fine tea'
      : '萃取率理想但浓度偏淡，类似精致淡茶';
  } else if (tds > 1.48) {
    descriptor = en
      ? 'Rich and full-bodied; consider a slightly higher water ratio'
      : '浓郁饱满，醇厚度高，可适当提高水粉比';
  } else if (uniformityPct >= 82 && balance >= 82) {
    descriptor = en
      ? 'SCA Golden Cup! Expressive aromatics, sweet-acid harmony, and a lingering finish'
      : '黄金杯标准！花果香气绽放，酸甜平衡且余韵悠长';
  }

  return {
    acidity: Math.round(acidity),
    sweetness: Math.round(sweetness),
    bitterness: Math.round(bitterness),
    body: Math.round(body),
    clarity: Math.round(clarity),
    balance: Math.round(balance),
    notes,
    descriptor,
  };
}
