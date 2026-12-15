import { MokaEngine, type MokaConfig } from '../core/moka';
import type { Locale } from '../i18n/locale';
export type MokaCommand =
  | { type: 'start'; config: MokaConfig; heat: number; locale?: Locale }
  | { type: 'heat'; heat: number }
  | { type: 'locale'; locale: Locale }
  | { type: 'finish' }
  | { type: 'reset' };
let engine: MokaEngine | undefined;
let timer: number | undefined;
let currentLocale: Locale = 'zh';
function publish() {
  if (!engine) return;
  self.postMessage(engine.run);
  if (engine.run.phase === 'done') clearInterval(timer);
}
self.onmessage = ({ data }: MessageEvent<MokaCommand>) => {
  if (data.type === 'locale') {
    currentLocale = data.locale;
    engine?.setLocale(data.locale);
    publish();
    return;
  }
  if (data.type === 'reset' || data.type === 'start') {
    clearInterval(timer);
    engine = undefined;
    if (data.type === 'reset') {
      self.postMessage(null);
      return;
    }
    if (data.locale) currentLocale = data.locale;
    engine = new MokaEngine(data.config, `moka-${Date.now()}`, data.heat, currentLocale);
    timer = self.setInterval(() => {
      engine?.step();
      publish();
    }, 50);
  } else if (engine && engine.run.phase !== 'done') {
    if (data.type === 'heat') engine.run.heat = data.heat;
    else engine.finish();
  }
  publish();
};
