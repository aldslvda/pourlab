import { useCallback, useEffect, useRef, useState } from 'react';
import type { EspressoConfig, EspressoSnapshot } from '../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../core/types';
import type { Locale } from '../i18n/locale';
import type { EspressoWorkerCommand } from '../workers/espresso.worker';

export function useEspressoWorker(
  initialConfig: EspressoConfig,
  initialQuality: QualityLevel,
  locale: Locale
) {
  const workerRef = useRef<Worker | null>(null);
  const [snapshot, setSnapshot] = useState<EspressoSnapshot | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/espresso.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<{ type: string; snapshot: EspressoSnapshot }>) => {
      if (e.data.type === 'snapshot') {
        setSnapshot(e.data.snapshot);
      }
    };

    const initCmd: EspressoWorkerCommand = {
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
    workerRef.current?.postMessage({ type: 'setLocale', locale } satisfies EspressoWorkerCommand);
  }, [locale]);

  const post = useCallback((cmd: EspressoWorkerCommand) => {
    workerRef.current?.postMessage(cmd);
  }, []);

  const updateConfig = useCallback(
    (partial: Partial<EspressoConfig>) => post({ type: 'updateConfig', partial }),
    [post]
  );

  const setPressure = useCallback(
    (bar: number) => post({ type: 'setPressure', bar }),
    [post]
  );

  const finishNow = useCallback(() => post({ type: 'finishNow' }), [post]);

  const reset = useCallback(
    (config?: EspressoConfig) => post({ type: 'reset', config }),
    [post]
  );

  const setQuality = useCallback(
    (quality: QualityLevel) => post({ type: 'setQuality', quality }),
    [post]
  );

  return {
    snapshot,
    updateConfig,
    setPressure,
    finishNow,
    reset,
    setQuality,
  };
}
