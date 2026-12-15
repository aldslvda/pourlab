import { useCallback, useEffect, useRef, useState } from 'react';
import type { BrewConfig, PourInput, QualityLevel, SimulationSnapshot } from '../core/types';
import type { Locale } from '../i18n/locale';
import type { WorkerCommand } from '../workers/simulation.worker';

export function useSimulationWorker(
  initialConfig: BrewConfig,
  initialQuality: QualityLevel,
  locale: Locale
) {
  const workerRef = useRef<Worker | null>(null);
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/simulation.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<{ type: string; snapshot: SimulationSnapshot }>) => {
      if (e.data.type === 'snapshot') {
        setSnapshot(e.data.snapshot);
      }
    };

    const initCmd: WorkerCommand = {
      type: 'init',
      config: initialConfig,
      quality: initialQuality,
      locale,
    };
    worker.postMessage(initCmd);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    workerRef.current?.postMessage({ type: 'setLocale', locale } satisfies WorkerCommand);
  }, [locale]);

  const post = useCallback((cmd: WorkerCommand) => {
    workerRef.current?.postMessage(cmd);
  }, []);

  const updateConfig = useCallback(
    (partial: Partial<BrewConfig>) => post({ type: 'updateConfig', partial }),
    [post]
  );

  const setPourInput = useCallback(
    (input: Partial<PourInput>) => post({ type: 'setPourInput', input }),
    [post]
  );

  const swirl = useCallback(() => post({ type: 'swirl' }), [post]);
  const finishNow = useCallback(() => post({ type: 'finishNow' }), [post]);

  const reset = useCallback(
    (config?: BrewConfig) => post({ type: 'reset', config }),
    [post]
  );

  const setQuality = useCallback(
    (quality: QualityLevel) => post({ type: 'setQuality', quality }),
    [post]
  );

  return {
    snapshot,
    updateConfig,
    setPourInput,
    swirl,
    finishNow,
    reset,
    setQuality,
  };
}
