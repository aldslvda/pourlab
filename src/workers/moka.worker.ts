import { MokaEngine, type MokaConfig } from '../core/moka';
export type MokaCommand =
  | { type: 'start'; config: MokaConfig; heat: number }
  | { type: 'heat'; heat: number }
  | { type: 'finish' }
  | { type: 'reset' };
let engine: MokaEngine | undefined;
let timer: number | undefined;
function publish() {
  if (!engine) return;
  self.postMessage(engine.run);
  if (engine.run.phase === 'done') clearInterval(timer);
}
self.onmessage = ({ data }: MessageEvent<MokaCommand>) => {
  if (data.type === 'reset' || data.type === 'start') {
    clearInterval(timer);
    engine = undefined;
    if (data.type === 'reset') {
      self.postMessage(null);
      return;
    }
    engine = new MokaEngine(data.config, `moka-${Date.now()}`, data.heat);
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
