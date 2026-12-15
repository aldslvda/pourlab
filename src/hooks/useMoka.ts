import { useEffect, useMemo, useRef, useState } from 'react';
import { defaults, fresh, reference, type MokaRun } from '../core/moka';
import type { Locale } from '../i18n/locale';
import type { MokaCommand } from '../workers/moka.worker';
import { BEAN_PROFILES } from '../data/beans/beans';

async function store(change?: MokaRun | string) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pourlab-moka', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('pots', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<MokaRun[]>((resolve, reject) => {
      const tx = db.transaction('pots', change ? 'readwrite' : 'readonly');
      const pots = tx.objectStore('pots');
      if (typeof change === 'string') pots.delete(change);
      else if (change) pots.put(change);
      const list = pots.getAll();
      tx.oncomplete = () => resolve([...list.result.reverse()]);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export function useMoka(locale: Locale = 'zh') {
  const [config, setConfig] = useState(defaults);
  const [heat, setHeat] = useState(60);
  const [run, setRun] = useState<MokaRun | null>(null);
  const [userRecords, setUserRecords] = useState<MokaRun[]>([]);
  const [error, setError] = useState('');
  const worker = useRef<Worker | null>(null);

  const references = useMemo(() => BEAN_PROFILES.map((bean) => reference(bean.id, locale)), [locale]);
  const records = useMemo(() => [...userRecords, ...references], [userRecords, references]);

  async function sync(change?: MokaRun | string) {
    try {
      setUserRecords(await store(change));
      setError('');
    } catch {
      setError(
        locale === 'en'
          ? 'Failed to read/write local storage. Check browser permissions.'
          : '本地记录读写失败，请检查浏览器存储权限。'
      );
    }
  }
  useEffect(() => {
    const w = new Worker(new URL('../workers/moka.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (e) => setRun(e.data);
    w.onerror = () =>
      setError(
        locale === 'en' ? 'Failed to load Moka engine. Please reload.' : '摩卡壶引擎加载失败，请刷新页面。'
      );
    void sync();
    return () => w.terminate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    worker.current?.postMessage({ type: 'locale', locale } satisfies MokaCommand);
  }, [locale]);

  function send(command: MokaCommand) {
    worker.current?.postMessage(command);
  }
  return {
    current: run ?? { ...fresh(config, locale), heat },
    records,
    error,
    setConfig,
    changeHeat: (heat: number) => {
      setHeat(heat);
      if (run) send({ type: 'heat', heat });
    },
    start: () => send({ type: 'start', config, heat, locale }),
    finish: () => send({ type: 'finish' }),
    reset: () => {
      setHeat(60);
      send({ type: 'reset' });
    },
    save: () => {
      if (run?.phase === 'done' && run.yieldG > 0) void sync(run);
    },
    remove: (id: string) => {
      if (id.startsWith('moka-')) void sync(id);
    },
  };
}
