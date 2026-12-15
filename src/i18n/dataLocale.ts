import type { BeanProfile, BrewRecipe, ScaZone } from '../core/types';
import type { EspressoProfilePreset } from '../core/espresso-engine/espressoEngine';
import type { Locale } from './locale';

const BEAN_EN: Record<
  string,
  {
    name: string;
    shortName: string;
    origin: string;
    process: string;
    roastLabel: string;
    tastingNotes: string[];
    description: string;
  }
> = {
  'ethiopia-yirgacheffe': {
    name: 'Ethiopia · Yirgacheffe',
    shortName: 'Yirgacheffe',
    origin: 'Gedeb, Ethiopia',
    process: 'Washed',
    roastLabel: 'Light',
    tastingNotes: ['Jasmine', 'White Peach', 'Bergamot', 'Citrus Black Tea'],
    description:
      'High-altitude washed light roast with bright floral and citrus clarity. Shines with higher brew temperatures.',
  },
  'colombia-pink-bourbon': {
    name: 'Colombia · Pink Bourbon',
    shortName: 'Pink Bourbon',
    origin: 'Huila, Colombia',
    process: 'Honey',
    roastLabel: 'Medium-Light',
    tastingNotes: ['Blood Orange', 'Honey', 'Raspberry', 'Brown Sugar'],
    description:
      'Exceptionally balanced sweet-acid profile with forgiving dial-in and juicy, layered fruit sweetness.',
  },
  'panama-geisha': {
    name: 'Panama · Boquete Geisha',
    shortName: 'Boquete Geisha',
    origin: 'Boquete, Panama',
    process: 'Washed',
    roastLabel: 'Nordic Light',
    tastingNotes: ['Orange Blossom', 'Lemongrass', 'Lychee', 'Oolong Tea'],
    description:
      'Delicate floral aromatics and tea-like elegance. Benefits from even spiral pours and higher water temp.',
  },
  'kenya-nyeri-aa': {
    name: 'Kenya · Nyeri AA',
    shortName: 'Nyeri AA',
    origin: 'Nyeri, Kenya',
    process: 'Kenyan Double Washed',
    roastLabel: 'Medium-Light',
    tastingNotes: ['Blackcurrant', 'Grapefruit', 'Cherry Tomato', 'Caramel Finish'],
    description:
      'Signature juicy blackcurrant acidity and full body. Avoid over-extraction to keep the finish crisp.',
  },
  'brazil-santos-dark': {
    name: 'Brazil · Cerrado Dark',
    shortName: 'Cerrado Dark',
    origin: 'Minas Gerais, Brazil',
    process: 'Natural',
    roastLabel: 'Medium-Dark',
    tastingNotes: ['Dark Chocolate', 'Roasted Hazelnut', 'Toffee', 'Creamy Body'],
    description:
      'High solubility and lively degassing. Lower water temperature and coarser grind bring out rich chocolate sweetness.',
  },
  'modern-espresso-blend': {
    name: 'Modern Espresso · Cocoa Cream',
    shortName: 'Espresso Blend',
    origin: 'Brazil Cerrado × Ethiopia Natural',
    process: 'Natural Blend',
    roastLabel: 'Medium-Dark Espresso',
    tastingNotes: ['Dark Chocolate', 'Toasted Nuts', 'Caramel Cream', 'Ripe Berry'],
    description:
      'Crafted for rich syrupy espresso and moka with thick hazelnut crema, round sweetness, and heavy body.',
  },
};

export function getBeanDisplay(bean: BeanProfile, locale: Locale) {
  if (locale === 'zh') {
    return {
      name: bean.name,
      shortName: bean.name.split('·')[1]?.trim() || bean.name,
      origin: bean.origin,
      process: bean.process,
      roastLabel: bean.roastLabel,
      tastingNotes: bean.tastingNotes,
      description: bean.description,
    };
  }
  const en = BEAN_EN[bean.id];
  if (!en) {
    return {
      name: bean.englishName,
      shortName: bean.englishName,
      origin: bean.origin,
      process: bean.process,
      roastLabel: bean.roastLabel,
      tastingNotes: bean.tastingNotes,
      description: bean.description,
    };
  }
  return en;
}

const RECIPE_EN: Record<
  string,
  {
    name: string;
    author: string;
    description: string;
    steps: Record<string, { label: string; tip: string }>;
  }
> = {
  'v60-classic': {
    name: 'Classic 3-Stage V60',
    author: 'Hario Balanced Method',
    description: 'Reliable everyday pour-over: bloom degassing plus two smooth concentric pours.',
    steps: {
      bloom: {
        label: 'Bloom',
        tip: 'Gently wet all grounds to 45g in a spiral, then pause until 0:35 for CO₂ degassing.',
      },
      'pour-1': {
        label: 'Main Pour #1',
        tip: 'Pour steadily from center outward in concentric circles up to 150g.',
      },
      'pour-2': {
        label: 'Final Pour #2',
        tip: 'As slurry drops slightly, pour gently near the inner rings up to 240g.',
      },
      drawdown: {
        label: 'Drawdown',
        tip: 'Stop pouring and let the bed drain naturally. Target total time ~2:20–2:35.',
      },
    },
  },
  'hoffmann-1cup': {
    name: 'Hoffmann 5-Pulse 1-Cup',
    author: 'James Hoffmann 1-Cup',
    description: 'High extraction and uniformity using frequent small pulses to maintain slurry heat.',
    steps: {
      bloom: {
        label: 'Hot Bloom',
        tip: 'Pour 50g of hot water to saturate the bed completely and bloom until 0:45.',
      },
      'pulse-1': {
        label: 'Pulse #1 (to 100g)',
        tip: '0:45–1:00: Pour smoothly to 100g, then pause briefly.',
      },
      'pulse-2': {
        label: 'Pulse #2 (to 150g)',
        tip: '1:10–1:20: Spiral pour to 150g to preserve thermal mass.',
      },
      'pulse-3': {
        label: 'Pulse #3 (to 200g)',
        tip: '1:35–1:45: Spiral pour to 200g keeping steady flow.',
      },
      'pulse-4': {
        label: 'Final Pulse (to 250g)',
        tip: 'Top up to 250g and allow full drawdown around 2:45–3:00.',
      },
    },
  },
  'kasuya-46': {
    name: 'Tetsu Kasuya 4:6 Method',
    author: 'Tetsu Kasuya (2016 WBrC)',
    description: 'First 40% tunes sweetness/acidity balance; final 60% dials strength with coarse grind.',
    steps: {
      p1: { label: 'Balance #1 (60g)', tip: 'First 60g pour sets acidity/sweetness baseline; drain to 0:45.' },
      p2: { label: 'Balance #2 (120g)', tip: 'Second pour to 120g (first 40% complete); wait until 1:30.' },
      p3: { label: 'Strength #3 (180g)', tip: 'Third pour to 180g to build body and strength.' },
      p4: { label: 'Strength #4 (240g)', tip: 'Fourth pour to 240g in steady spirals.' },
      p5: { label: 'Strength #5 (300g)', tip: 'Final pour to 300g and allow complete drawdown.' },
    },
  },
  'single-pour-clarity': {
    name: 'Single-Pour High Clarity',
    author: 'Japanese Center Stream',
    description: 'Gentle continuous center pour after bloom minimizes fines migration for tea-like clarity.',
    steps: {
      bloom: { label: 'Gentle Bloom', tip: 'Pour 35g in a tight center circle and bloom for 30s.' },
      single: { label: 'Continuous Pour', tip: 'Maintain a steady 3–4 g/s thin stream near center up to 225g.' },
      drawdown: { label: 'Clean Drawdown', tip: 'Let slurry settle smoothly for maximum cup clarity.' },
    },
  },
};

export function localizeRecipe(recipe: BrewRecipe, locale: Locale): BrewRecipe {
  if (locale === 'zh') return recipe;
  const en = RECIPE_EN[recipe.id];
  if (!en) return recipe;
  return {
    ...recipe,
    name: en.name,
    author: en.author,
    description: en.description,
    steps: recipe.steps.map((s) => ({
      ...s,
      label: en.steps[s.id]?.label ?? s.label,
      tip: en.steps[s.id]?.tip ?? s.tip,
    })),
  };
}

const ESPRESSO_PRESET_EN: Record<
  string,
  { name: string; subtitle: string; description: string; tip: string }
> = {
  'lever-decline': {
    name: 'Classic Lever Decline',
    subtitle: '2.5 Bar Pre-infusion → 9 Bar Peak → Taper to 4.5 Bar',
    description:
      'Signature Flair / La Pavoni manual lever profile: gentle wetting prevents channeling, 9 Bar builds crema, smooth taper avoids harshness.',
    tip: 'Hold 2–3 Bar pre-infusion for 6–8s until saturated, ramp smoothly to 9 Bar, then taper down to ~5 Bar after 20s.',
  },
  'classic-9bar': {
    name: 'Standard 9 Bar Flat',
    subtitle: '2 Bar Short Pre-infusion → Flat 9 Bar → 1:2 Normale',
    description: 'Classic café flat-9-bar profile delivering syrupy body and bold espresso structure.',
    tip: 'Pre-infuse at 2 Bar for 4s, then hold steady 9 Bar until 36g yield (target 25–32s).',
  },
  'turbo-shot': {
    name: 'Modern 6 Bar Turbo Shot',
    subtitle: 'Coarser Grind · Flat 6 Bar · 16–22s High Sweetness',
    description:
      'Popular for light-roast SOE: coarser grind and 6 Bar peak virtually eliminate channeling for sweet, juicy clarity.',
    tip: 'No need for 9 Bar—hold steady around 6 Bar for a fast, sweet 1:2.5 shot (15–23s).',
  },
};

export function localizeEspressoPreset(
  preset: EspressoProfilePreset,
  locale: Locale
): EspressoProfilePreset {
  if (locale === 'zh') return preset;
  const en = ESPRESSO_PRESET_EN[preset.id];
  if (!en) return preset;
  return { ...preset, ...en };
}

export function getScaZoneLabel(zone: ScaZone, locale: Locale): string {
  if (locale === 'zh') {
    const zh: Record<ScaZone, string> = {
      ideal: 'SCA 黄金萃取区 (Ideal)',
      'under-weak': '萃取不足 · 偏淡',
      'under-ideal': '萃取不足 · 浓度适中',
      'under-strong': '萃取不足 · 偏浓',
      'ideal-weak': '萃取理想 · 偏淡茶感',
      'ideal-strong': '萃取理想 · 浓郁醇厚',
      'over-weak': '过度萃取 · 偏淡苦涩',
      'over-ideal': '过度萃取 · 浓度适中',
      'over-strong': '过度萃取 · 浓烈焦苦',
    };
    return zh[zone];
  }
  const en: Record<ScaZone, string> = {
    ideal: 'SCA Golden Cup (Ideal)',
    'under-weak': 'Under-extracted · Weak',
    'under-ideal': 'Under-extracted · Ideal Strength',
    'under-strong': 'Under-extracted · Strong',
    'ideal-weak': 'Ideal Extraction · Tea-like',
    'ideal-strong': 'Ideal Extraction · Rich & Strong',
    'over-weak': 'Over-extracted · Weak & Bitter',
    'over-ideal': 'Over-extracted · Ideal Strength',
    'over-strong': 'Over-extracted · Intense & Bitter',
  };
  return en[zone];
}
