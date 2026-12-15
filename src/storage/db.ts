import type { SavedBrewRecord } from '../core/types';
import { BEAN_PROFILES } from '../data/beans/beans';
import { V60_GEOMETRY, heightMmForVolume } from '../equipment/v60/v60';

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
      const distance = Math.abs(2*(r+0.5)/V60_GEOMETRY.gridCols-1);
      const radialBias = (1-distance)*spread;
      const depthBias = (1 - d / V60_GEOMETRY.gridRows) * spread * 0.5;
      cells.push({
        r,
        d,
        moisture: 0.92 - distance * 0.14,
        tempC: Number((avgTemp - distance * 5.6 - d * 0.5).toFixed(1)),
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

/**
 * Built-in Golden Cup reference baseline for every bean so A/B comparison
 * always has a same-bean benchmark ready.
 */
export const BEAN_REFERENCE_RECORDS: SavedBrewRecord[] = BEAN_PROFILES.map((bean, idx) => {
  const shortName = bean.name.split('·')[1]?.trim() || bean.name;
  const targetTime = bean.roast === 'dark' ? 128 : bean.roast === 'light' ? 152 : 142;
  const ey = bean.roast === 'dark' ? 19.6 : 20.2;
  const tds = bean.roast === 'dark' ? 1.38 : 1.32;
  return {
    id: `ref-${bean.id}`,
    createdAt: Date.now() - 86400_000 * (idx + 2),
    label: `黄金基准 · ${shortName} (${bean.recommendedTempC}°C/${bean.recommendedGrindMicrons}µm)`,
    config: {
      beanId: bean.id,
      recipeId: 'v60-classic',
      doseG: 15,
      targetWaterG: 240,
      waterTempC: bean.recommendedTempC,
      grindMicrons: bean.recommendedGrindMicrons,
    },
    beanName: bean.name,
    recipeName: '经典三段式 V60',
    timeSec: targetTime,
    waterPouredG: 240,
    beverageWeightG: 210,
    tdsPct: tds,
    extractionYieldPct: ey,
    overallScore: 93,
    grade: 'S',
    scaZone: 'ideal',
    scaZoneLabel: 'SCA 黄金萃取区 (Ideal)',
    bedProfileMm: Array(V60_GEOMETRY.gridCols).fill(heightMmForVolume(15*2.1)),
    bedFlatnessPct: 96,
    uniformityPct: 90,
    bypassPct: 3.2,
    bloomQualityPct: 95,
    flavor: {
      acidity: bean.baseFlavor.acidity,
      sweetness: Math.min(96, bean.baseFlavor.sweetness + 6),
      bitterness: bean.baseFlavor.bitterness,
      body: bean.baseFlavor.body,
      clarity: bean.baseFlavor.clarity,
      balance: 92,
      notes: [...bean.tastingNotes.slice(0, 3), '蜂蜜回甘'],
      descriptor: '黄金杯标准！产地风味与甜感均衡绽放，余韵干净悠长',
    },
    history: makeSampleHistory(targetTime, 240, tds, ey, bean.recommendedTempC - 1.5),
    finalCells: makeSampleCells(ey / 100, bean.recommendedTempC - 5.5, 0.022),
    gridRows: V60_GEOMETRY.gridRows,
    gridCols: V60_GEOMETRY.gridCols,
  };
});

export async function loadAllBrews(): Promise<SavedBrewRecord[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const userList = (req.result as SavedBrewRecord[]).sort((a, b) => b.createdAt - a.createdAt);
        resolve([...userList, ...BEAN_REFERENCE_RECORDS]);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return BEAN_REFERENCE_RECORDS;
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
