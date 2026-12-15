import { EspressoEngine, type EspressoConfig } from '../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../core/types';
import type { Locale } from '../i18n/locale';

export type EspressoWorkerCommand =
  | { type: 'init'; config: EspressoConfig; quality: QualityLevel; locale?: Locale }
  | { type: 'updateConfig'; partial: Partial<EspressoConfig> }
  | { type: 'setPressure'; bar: number }
  | { type: 'finishNow' }
  | { type: 'reset'; config?: EspressoConfig }
  | { type: 'setQuality'; quality: QualityLevel }
  | { type: 'setLocale'; locale: Locale };

let engine: EspressoEngine | null = null;
let quality: QualityLevel = 'high';
let tickCount = 0;

const FIXED_DT = 0.05;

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

  const emitEvery = quality === 'high' ? 1 : quality === 'medium' ? 2 : 3;
  if (tickCount % emitEvery === 0) {
    emitSnapshot();
  }
}, FIXED_DT * 1000);

self.onmessage = (e: MessageEvent<EspressoWorkerCommand>) => {
  const msg = e.data;
  switch (msg.type) {
    case 'init':
      quality = msg.quality;
      engine = new EspressoEngine(msg.config);
      if (msg.locale) engine.setLocale(msg.locale);
      emitSnapshot();
      break;
    case 'updateConfig':
      engine?.updateConfig(msg.partial);
      emitSnapshot();
      break;
    case 'setPressure':
      engine?.setTargetPressure(msg.bar);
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
