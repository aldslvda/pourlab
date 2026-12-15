import type { SavedBrewRecord } from '../core/types';
import { V60_GEOMETRY } from '../equipment/v60/v60';

const DB_NAME = 'pourlab-coffee-db';
const DB_VERSION = 1;
const STORE_NAME = 'brews';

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

function makeSampleCells(avgEx: number, avgTemp: number, spread: number) {
  const cells = [];
  for (let d = 0; d < V60_GEOMETRY.gridRows; d++) {
    for (let r = 0; r < V60_GEOMETRY.gridCols; r++) {
      const radialBias = (1 - r / V60_GEOMETRY.gridCols) * spread;
      const depthBias = (1 - d / V60_GEOMETRY.gridRows) * spread * 0.5;
      cells.push({
        r,
        d,
        moisture: 0.92 - r * 0.02,
        tempC: Number((avgTemp - r * 0.8 - d * 0.5).toFixed(1)),
        extraction: Math.max(0.05, Math.min(0.28, avgEx + radialBias - depthBias)),
        co2: 0.05,
        flow: 0.1,
      });
    }
  }
  return cells;
}

function makeSampleHistory(totalSec: number, targetWater: number, finalTds: number, finalEy: number, baseTemp: number) {
  const pts = [];
  for (let t = 0; t <= totalSec; t += 5) {
    const prog = t / totalSec;
    const waterPouredG =
      t <= 15
        ? (t / 15) * 45
        : t <= 35
          ? 45
          : t <= totalSec * 0.72
            ? 45 + ((t - 35) / (totalSec * 0.72 - 35)) * (targetWater - 45)
            : targetWater;
    const beverageWeightG = Math.max(0, (waterPouredG - 28) * Math.min(1, prog * 1.12));
    pts.push({
      timeSec: t,
      waterPouredG: Number(waterPouredG.toFixed(1)),
      beverageWeightG: Number(beverageWeightG.toFixed(1)),
      pourRateGs: t <= 15 ? 3 : t <= 35 ? 0 : t <= totalSec * 0.72 ? 4.2 : 0,
      drawdownRateGs: t < 10 ? 0.4 : t > totalSec - 10 ? 0.5 : 2.1,
      slurryHeightMm: t <= 35 ? 24 : t <= totalSec * 0.72 ? 56 : Math.max(18, 56 * (1 - (t - totalSec * 0.72) / (totalSec * 0.28))),
      bedAvgTempC: Number((baseTemp - prog * 5.2).toFixed(1)),
      tdsPct: Number((finalTds * (1.28 - 0.28 * prog)).toFixed(2)),
      extractionYieldPct: Number((finalEy * Math.pow(prog, 0.75)).toFixed(1)),
    });
  }
  return pts;
}

export const SEED_RECORDS: SavedBrewRecord[] = [
  {
    id: 'seed-golden-yirga',
    createdAt: Date.now() - 86400_000 * 2,
    label: '参考基准 · 耶加雪菲黄金萃取',
    config: {
      beanId: 'ethiopia-yirgacheffe',
      recipeId: 'v60-classic',
      doseG: 15,
      targetWaterG: 240,
      waterTempC: 93,
      grindMicrons: 650,
    },
    beanName: '埃塞俄比亚 · 耶加雪菲',
    recipeName: '经典三段式 V60',
    timeSec: 148,
    waterPouredG: 240,
    beverageWeightG: 210,
    tdsPct: 1.34,
    extractionYieldPct: 20.2,
    overallScore: 93,
    grade: 'S',
    scaZone: 'ideal',
    scaZoneLabel: 'SCA 黄金萃取区 (Ideal)',
    uniformityPct: 89,
    bypassPct: 3.4,
    bloomQualityPct: 95,
    flavor: {
      acidity: 84,
      sweetness: 86,
      bitterness: 24,
      body: 58,
      clarity: 91,
      balance: 92,
      notes: ['茉莉花香', '白桃', '佛手柑', '蜂蜜回甘'],
      descriptor: '黄金杯标准！花果香气绽放，酸甜平衡且余韵悠长',
    },
    history: makeSampleHistory(148, 240, 1.34, 20.2, 91.5),
    finalCells: makeSampleCells(0.202, 87.2, 0.025),
    gridRows: V60_GEOMETRY.gridRows,
    gridCols: V60_GEOMETRY.gridCols,
  },
  {
    id: 'seed-fast-coarse',
    createdAt: Date.now() - 86400_000,
    label: '对照实验 · 粗研磨快流偏酸',
    config: {
      beanId: 'ethiopia-yirgacheffe',
      recipeId: 'single-pour-clarity',
      doseG: 15,
      targetWaterG: 240,
      waterTempC: 88,
      grindMicrons: 920,
    },
    beanName: '埃塞俄比亚 · 耶加雪菲',
    recipeName: '一刀流高干净度法',
    timeSec: 102,
    waterPouredG: 240,
    beverageWeightG: 212,
    tdsPct: 1.08,
    extractionYieldPct: 16.4,
    overallScore: 67,
    grade: 'C',
    scaZone: 'under-weak',
    scaZoneLabel: '萃取不足 · 偏淡',
    uniformityPct: 76,
    bypassPct: 7.8,
    bloomQualityPct: 72,
    flavor: {
      acidity: 91,
      sweetness: 58,
      bitterness: 18,
      body: 42,
      clarity: 82,
      balance: 66,
      notes: ['青柠锐酸', '草本微涩', '茉莉花香'],
      descriptor: '萃取不足且偏淡，酸质尖锐、甜感单薄',
    },
    history: makeSampleHistory(102, 240, 1.08, 16.4, 86.4),
    finalCells: makeSampleCells(0.164, 82.1, 0.045),
    gridRows: V60_GEOMETRY.gridRows,
    gridCols: V60_GEOMETRY.gridCols,
  },
];

export async function loadAllBrews(): Promise<SavedBrewRecord[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as SavedBrewRecord[]).sort((a, b) => b.createdAt - a.createdAt);
        resolve(list.length > 0 ? list : SEED_RECORDS);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return SEED_RECORDS;
  }
}

export async function saveBrewRecord(record: SavedBrewRecord): Promise<void> {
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
    // Graceful fallback if IndexedDB unavailable in private mode
  }
}

export async function deleteBrewRecord(id: string): Promise<void> {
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
