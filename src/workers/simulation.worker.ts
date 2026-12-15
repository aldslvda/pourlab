import { BrewingEngine } from '../core/brewing-engine/brewingEngine';
import type { BrewConfig, PourInput, QualityLevel } from '../core/types';
import type { Locale } from '../i18n/locale';

export type WorkerCommand =
  | { type: 'init'; config: BrewConfig; quality: QualityLevel; locale?: Locale }
  | { type: 'updateConfig'; partial: Partial<BrewConfig> }
  | { type: 'setPourInput'; input: Partial<PourInput> }
  | { type: 'swirl' }
  | { type: 'finishNow' }
  | { type: 'reset'; config?: BrewConfig }
  | { type: 'setQuality'; quality: QualityLevel }
  | { type: 'setLocale'; locale: Locale };

let engine: BrewingEngine | null = null;
let quality: QualityLevel = 'high';
let tickCount = 0;

const FIXED_DT = 0.05; // 20 Hz deterministic simulation physics

function emitSnapshot() {
  if (!engine) return;
  self.postMessage({
    type: 'snapshot',
    snapshot: engine.getSnapshot(),
  });
}

setInterval(() => {
  if (!engine) return;
  engine.tick(FIXED_DT);
  tickCount++;

  // Lower quality reduces UI postMessage frequency without altering physics dt!
  const emitEvery = quality === 'high' ? 1 : quality === 'medium' ? 2 : 3;
  if (tickCount % emitEvery === 0) {
    emitSnapshot();
  }
}, FIXED_DT * 1000);

self.onmessage = (e: MessageEvent<WorkerCommand>) => {
  const msg = e.data;
  switch (msg.type) {
    case 'init':
      quality = msg.quality;
      engine = new BrewingEngine(msg.config);
      if (msg.locale) engine.setLocale(msg.locale);
      emitSnapshot();
      break;
    case 'updateConfig':
      engine?.updateConfig(msg.partial);
      emitSnapshot();
      break;
    case 'setPourInput':
      engine?.setPourInput(msg.input);
      break;
    case 'swirl':
      engine?.swirl();
      emitSnapshot();
      break;
    case 'finishNow':
      engine?.finishNow();
      emitSnapshot();
      break;
    case 'reset':
      engine?.reset(msg.config);
      emitSnapshot();
      break;
    case 'setQuality':
      quality = msg.quality;
      break;
    case 'setLocale':
      engine?.setLocale(msg.locale);
      emitSnapshot();
      break;
  }
};
