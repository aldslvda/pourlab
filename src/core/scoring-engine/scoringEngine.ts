import type { BedCell, BrewScore, ScaZone } from '../types';
import type { Locale } from '../../i18n/locale';
import { getScaZoneLabel } from '../../i18n/dataLocale';

export interface ScoreInputs {
  extractionYieldPct: number;
  tdsPct: number;
  cells: BedCell[];
  bypassPct: number;
  bloomDurationSec: number;
  bloomWaterG: number;
  doseG: number;
  timeSec: number;
  targetTimeSec: number;
  bedFlatnessPct: number;
  wallGroundsMm: number;
  locale?: Locale;
}

export function classifyScaZone(ey: number, tds: number, locale: Locale = 'zh'): { zone: ScaZone; label: string } {
  const eyBand = ey < 18 ? 'under' : ey > 22 ? 'over' : 'ideal';
  const tdsBand = tds < 1.15 ? 'weak' : tds > 1.45 ? 'strong' : 'ideal';

  const zone = eyBand === 'ideal' && tdsBand === 'ideal' ? 'ideal' : (`${eyBand}-${tdsBand}` as ScaZone);
  return { zone, label: getScaZoneLabel(zone, locale) };
}

export function computeBrewScore(input: ScoreInputs): BrewScore {
  const {
    extractionYieldPct: ey,
    tdsPct: tds,
    cells,
    bypassPct,
    bloomDurationSec,
    bloomWaterG,
    doseG,
    timeSec,
    targetTimeSec, bedFlatnessPct, wallGroundsMm,
    locale = 'zh',
  } = input;
  const en = locale === 'en';

  if (!Number.isFinite(ey) || !Number.isFinite(tds) || ey < 0.5 || tds < 0.05) {
    return {
      overallScore: 0,
      grade: 'D',
      scaZone: 'under-weak',
      scaZoneLabel: en ? 'Not started' : '未开始萃取',
      bedFlatnessPct: timeSec === 0 ? 100 : bedFlatnessPct,
      uniformityPct: 100,
      bypassPct: 0,
      bloomQualityPct: 0,
      feedback: [
        en
          ? 'Hold on the canvas to pour hot water. Start with 2–3× coffee weight for bloom.'
          : '按住画面开始注入热水，先以 2-3 倍粉重进行闷蒸。',
      ],
    };
  }

  // 1. Cell extraction uniformity (coefficient of variation)
  const wettedCells = cells.filter((c) => c.moisture > 0.15);
  let uniformityPct = 70;
  if (wettedCells.length > 0) {
    const mean = wettedCells.reduce((acc, c) => acc + c.extraction, 0) / wettedCells.length;
    const variance =
      wettedCells.reduce((acc, c) => acc + (c.extraction - mean) * (c.extraction - mean), 0) /
      wettedCells.length;
    const std = Math.sqrt(variance);
    const cv = mean > 0.001 ? std / mean : 1;
    const wetRatio = wettedCells.length / Math.max(1, cells.length);
    uniformityPct = Math.max(20, Math.min(100, (1 - cv * 1.45) * 100 * (0.5 + 0.5 * wetRatio)));
  }

  // 2. Bloom quality (ideal: 2-3.5x dose water, 25-45s duration)
  const bloomRatio = doseG > 0 ? bloomWaterG / doseG : 0;
  const ratioScore =
    bloomRatio >= 1.8 && bloomRatio <= 3.8
      ? 100
      : Math.max(0, 100 - Math.abs(bloomRatio - 2.7) * 32);
  const durScore =
    bloomDurationSec >= 22 && bloomDurationSec <= 48
      ? 100
      : Math.max(15, 100 - Math.abs(bloomDurationSec - 35) * 2.5);
  const bloomQualityPct = Math.round(ratioScore * 0.55 + durScore * 0.45);

  // 3. SCA Extraction & TDS proximity
  const eyError = ey < 18 ? 18 - ey : ey > 22 ? ey - 22 : Math.abs(ey - 20.0) * 0.25;
  const eyScore = Math.max(0, 100 - eyError * 14);

  const tdsError = tds < 1.15 ? (1.15 - tds) * 100 : tds > 1.45 ? (tds - 1.45) * 100 : Math.abs(tds - 1.3) * 15;
  const tdsScore = Math.max(0, 100 - tdsError * 1.9);

  // 4. Bypass penalty (ideal < 6%)
  const bypassScore = Math.max(20, 100 - Math.max(0, bypassPct - 5) * 4.2);

  // Overall weighted score
  const rawScore =
    eyScore * 0.34 +
    tdsScore * 0.22 +
    uniformityPct * 0.18 + bedFlatnessPct * 0.08 +
    bloomQualityPct * 0.09 +
    bypassScore * 0.09;

  const overallScore = Math.round(Math.max(0, Math.min(100, rawScore)));
  const grade: BrewScore['grade'] =
    overallScore >= 90 ? 'S' : overallScore >= 80 ? 'A' : overallScore >= 68 ? 'B' : overallScore >= 52 ? 'C' : 'D';

  const { zone, label } = classifyScaZone(ey, tds, locale);

  // Construct actionable barista feedback
  const feedback: string[] = [];
  if (bedFlatnessPct < 74) feedback.push(en ? 'Uneven bed: keep the stream moving and swirl gently while there is enough water.' : '粉床起伏较大，避免定点大水流，水位充足时可轻摇整平。');
  if (wallGroundsMm > 7) feedback.push(en ? 'Grounds stuck to the filter. Rinse the inner edge gently or swirl once.' : '挂壁粉较多，可用小水流沿内圈冲回，或轻摇一次。');
  if (ey < 18) {
    feedback.push(
      en
        ? 'Extraction is low (<18%): try grinding finer, raising water temp 1–2°C, or pouring slower.'
        : '萃取率偏低 (<18%)：可尝试调细研磨、提高 1-2°C 水温，或放慢注水延长萃取时间。'
    );
  } else if (ey > 22) {
    feedback.push(
      en
        ? 'Extraction is high (>22%): try grinding coarser, lowering water temp, or reducing agitation.'
        : '萃取率偏高 (>22%)：可调粗研磨、降低水温，或减少过度翻搅避免尾段苦涩。'
    );
  } else {
    feedback.push(
      en
        ? 'Extraction landed right inside the 18%–22% Golden Cup sweet spot!'
        : '萃取率精准落入 18%-22% 黄金区间，风味甜感与香气表现优秀！'
    );
  }

  if (tds < 1.15) {
    feedback.push(
      en
        ? 'Strength is light (TDS < 1.15%): reduce total water slightly or avoid pouring on the paper wall.'
        : '浓度偏低 (TDS < 1.15%)：可减少总注水量（提高粉水比）或减少绕圈贴壁旁路水流。'
    );
  } else if (tds > 1.45) {
    feedback.push(
      en
        ? 'Strength is high (TDS > 1.45%): increase total water slightly for more clarity and openness.'
        : '浓度偏高 (TDS > 1.45%)：可适当增加总注水量，让风味更通透舒展。'
    );
  }

  if (bypassPct > 10) {
    feedback.push(
      en
        ? `High filter bypass (${bypassPct.toFixed(1)}%): keep spiral pours inside the inner 75% dashed ring.`
        : `滤纸旁路水偏高 (${bypassPct.toFixed(1)}%)：注水绕圈时尽量保持在粉床内圈 75% 范围内，避免直冲滤纸壁。`
    );
  }

  if (bloomQualityPct < 70) {
    feedback.push(
      en
        ? 'Bloom could be more thorough: wet grounds with 2–3× dose water and pause 30–40s.'
        : '闷蒸阶段可更充分：建议先注入约 2-3 倍粉重的热水，静置 30-40 秒充分排气。'
    );
  }

  if (uniformityPct < 75) {
    feedback.push(
      en
        ? 'Bed uniformity has room to improve: use smooth concentric spirals covering center and mid rings.'
        : '粉床萃取均匀度有提升空间：尝试平稳的同心圆螺旋注水，照顾中心与中圈粉层。'
    );
  }

  if (Math.abs(timeSec - targetTimeSec) > 40 && timeSec > 60) {
    feedback.push(
      timeSec < targetTimeSec
        ? en
          ? 'Total brew time ran fast; try grinding slightly finer.'
          : '总萃取时长偏快，粉床水流阻力较小，可适当调细研磨。'
        : en
          ? 'Total brew time ran slow (possible fines clogging); try grinding coarser or pouring gentler.'
          : '总萃取时长偏慢，可能存在细粉淤堵，可调粗研磨或降低水流冲击。'
    );
  }

  return {
    overallScore,
    grade,
    scaZone: zone,
    scaZoneLabel: label,
    bedFlatnessPct,
    uniformityPct: Math.round(uniformityPct),
    bypassPct: Number(bypassPct.toFixed(1)),
    bloomQualityPct,
    feedback: feedback.slice(0, 4),
  };
}
