import type {
  EspressoConfig,
  EspressoPoint,
  EspressoScore,
  PuckCell,
} from '../core/espresso-engine/espressoEngine';
import type { FlavorProfile } from '../core/types';
import { BEAN_PROFILES } from '../data/beans/beans';

export interface SavedEspressoRecord {
  id: string;
  createdAt: number;
  label: string;
  config: EspressoConfig;
  beanName: string;
  presetName: string;
  timeSec: number;
  yieldG: number;
  tdsPct: number;
  extractionYieldPct: number;
  overallScore: number;
  grade: EspressoScore['grade'];
  styleLabel: string;
  cremaMm: number;
  channelingPct: number;
  pressureStabilityPct: number;
  preinfusionQualityPct: number;
  peakPressureBar: number;
  flavor: FlavorProfile;
  history: EspressoPoint[];
  finalCells: PuckCell[];
  gridRows: number;
  gridCols: number;
}

const DB_NAME = 'pourlab-espresso-db';
const DB_VERSION = 1;
const STORE_NAME = 'shots';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function makeBaselinePuckCells(avgEx: number): PuckCell[] {
  const cells: PuckCell[] = [];
  for (let d = 0; d < 4; d++) {
    for (let r = 0; r < 8; r++) {
      const edgeDelta = r >= 6 ? -0.008 : 0.004;
      const depthDelta = (1.5 - d) * 0.004;
      cells.push({
        r,
        d,
        saturation: 1,
        extraction: Math.max(0.08, Math.min(0.28, avgEx + edgeDelta + depthDelta)),
        channeling: r >= 7 ? 0.06 : 0.02,
      });
    }
  }
  return cells;
}

function makeBaselineHistory(totalSec: number, targetYield: number, finalEy: number, finalTds: number): EspressoPoint[] {
  const pts: EspressoPoint[] = [];
  for (let t = 0; t <= totalSec; t += 1) {
    let bar = 2.5;
    if (t > 7 && t <= 10) bar = 2.5 + ((t - 7) / 3) * 6.5;
    else if (t > 10 && t <= 18) bar = 9.0 - ((t - 10) / 8) * 0.5;
    else if (t > 18) bar = Math.max(4.5, 8.5 - ((t - 18) / Math.max(1, totalSec - 18)) * 4.0);

    const activeProg = t <= 6 ? 0 : Math.min(1, (t - 6) / Math.max(1, totalSec - 6));
    const yieldG = targetYield * Math.pow(activeProg, 1.08);
    const flowGs = t <= 5 ? 0 : t <= 8 ? 0.35 : 1.45 + 0.3 * Math.sin(activeProg * Math.PI);
    pts.push({
      timeSec: t,
      pressureBar: Number(bar.toFixed(2)),
      flowGs: Number(flowGs.toFixed(2)),
      yieldG: Number(yieldG.toFixed(1)),
      eyPct: Number((finalEy * Math.pow(activeProg, 0.8)).toFixed(1)),
      tdsPct: Number((finalTds * (1.3 - 0.3 * activeProg)).toFixed(2)),
    });
  }
  return pts;
}

export const ESPRESSO_REFERENCE_RECORDS: SavedEspressoRecord[] = BEAN_PROFILES.map((bean, idx) => {
  const shortName = bean.name.split('·')[1]?.trim() || bean.name;
  const isLight = bean.roast === 'light';
  const grind = isLight ? 220 : bean.roast === 'dark' ? 245 : 230;
  const temp = isLight ? 94 : bean.roast === 'dark' ? 90 : 93;
  const targetYield = isLight ? 40 : 36;
  const totalSec = isLight ? 31 : 29;
  const ey = isLight ? 20.5 : 19.9;
  const tds = isLight ? 9.2 : 10.0;
  const crema = bean.roast === 'dark' || bean.id === 'modern-espresso-blend' ? 5.2 : 3.8;

  return {
    id: `ref-esp-${bean.id}`,
    createdAt: Date.now() - 86400_000 * (idx + 2),
    label: `意式黄金基准 · ${shortName} (${temp}°C/${grind}µm)`,
    config: {
      beanId: bean.id,
      presetId: 'lever-decline',
      doseG: 18,
      targetYieldG: targetYield,
      grindMicrons: grind,
      waterTempC: temp,
      tamp: 'standard',
    },
    beanName: bean.name,
    presetName: '经典拉杆衰减曲线 (Lever)',
    timeSec: totalSec,
    yieldG: targetYield,
    tdsPct: tds,
    extractionYieldPct: ey,
    overallScore: 94,
    grade: 'S',
    styleLabel: isLight ? '现代 SOE (1:2.2)' : '标准浓缩 Normale (1:2)',
    cremaMm: crema,
    channelingPct: 4,
    pressureStabilityPct: 96,
    preinfusionQualityPct: 98,
    peakPressureBar: 9.0,
    flavor: {
      acidity: bean.baseFlavor.acidity,
      sweetness: Math.min(96, bean.baseFlavor.sweetness + 6),
      bitterness: bean.baseFlavor.bitterness,
      body: Math.min(96, bean.baseFlavor.body + 10),
      clarity: Math.max(50, bean.baseFlavor.clarity - 6),
      balance: 93,
      notes: ['绵密黄金油脂', ...bean.tastingNotes.slice(0, 3)],
      descriptor: '教科书级拉杆浓缩！糖浆般醇厚顺滑，甜感饱满且油脂细腻',
    },
    history: makeBaselineHistory(totalSec, targetYield, ey, tds),
    finalCells: makeBaselinePuckCells(ey / 100),
    gridRows: 4,
    gridCols: 8,
  };
});

export async function loadAllEspressoShots(): Promise<SavedEspressoRecord[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const userList = (req.result as SavedEspressoRecord[]).sort((a, b) => b.createdAt - a.createdAt);
        resolve([...userList, ...ESPRESSO_REFERENCE_RECORDS]);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return ESPRESSO_REFERENCE_RECORDS;
  }
}

export async function saveEspressoShot(record: SavedEspressoRecord): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors in private mode
  }
}

export async function deleteEspressoShot(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
