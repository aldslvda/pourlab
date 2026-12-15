import React, { useEffect, useState } from 'react';
import { BarChart3, Coffee, Flame, GitCompare, Sparkles, Activity, Trash2, Save } from 'lucide-react';
import type { EspressoConfig, EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import type { BrewConfig, SavedBrewRecord, SimulationSnapshot } from '../../core/types';
import { getBeanById } from '../../data/beans/beans';
import type { SavedEspressoRecord } from '../../storage/espressoDb';
import { ScaBrewingChart } from './ScaBrewingChart';
import { FlowCurvesChart } from './FlowCurvesChart';
import { CoffeeBedHeatmap } from './CoffeeBedHeatmap';
import { FlavorRadarChart } from './FlavorRadarChart';
import { EspressoLabSection } from './EspressoLabSection';

export type LabEquipmentTab = 'v60' | 'espresso' | 'moka';

interface LabViewProps {
  mokaLab: React.ReactNode;
  labTab: LabEquipmentTab;
  onLabTabChange: (t: LabEquipmentTab) => void;
  snapshot: SimulationSnapshot;
  config: BrewConfig;
  savedRecords: SavedBrewRecord[];
  onSaveCurrent: () => void;
  onDeleteRecord: (id: string) => void;
  espressoSnapshot: EspressoSnapshot | null;
  espressoConfig: EspressoConfig;
  savedEspressoShots: SavedEspressoRecord[];
  onSaveCurrentEspresso: () => void;
  onDeleteEspressoShot: (id: string) => void;
}

type MobileTab = 'overview' | 'curves' | 'bed' | 'flavor' | 'compare';

export const LabView: React.FC<LabViewProps> = ({
  mokaLab,
  labTab,
  onLabTabChange,
  snapshot,
  config,
  savedRecords,
  onSaveCurrent,
  onDeleteRecord,
  espressoSnapshot,
  espressoConfig,
  savedEspressoShots,
  onSaveCurrentEspresso,
  onDeleteEspressoShot,
}) => {
  const [mobileTab, setMobileTab] = useState<MobileTab>('overview');
  const [compareAId, setCompareAId] = useState<string>('current');

  const findBestMatchB = (beanId: string, records: SavedBrewRecord[]) => {
    // Prefer the same bean's built-in golden reference or latest same-bean saved record
    const sameBeanUser = records.find((r) => !r.id.startsWith('ref-') && r.config.beanId === beanId);
    const sameBeanRef = records.find((r) => r.id === `ref-${beanId}`);
    return sameBeanUser?.id ?? sameBeanRef?.id ?? records[0]?.id ?? '';
  };

  const [compareBId, setCompareBId] = useState<string>(() => findBestMatchB(config.beanId, savedRecords));

  // Auto-switch Group B to match current bean whenever user changes bean
  useEffect(() => {
    setCompareBId(findBestMatchB(config.beanId, savedRecords));
  }, [config.beanId, savedRecords]);

  const userRecords = savedRecords.filter((r) => !r.id.startsWith('ref-'));
  const refRecords = savedRecords.filter((r) => r.id.startsWith('ref-'));
  const currentBean = getBeanById(config.beanId);

  const resolveRecord = (id: string) => {
    if (id === 'current') {
      return {
        label: '当前冲煮 (Live)',
        tdsPct: snapshot.tdsPct,
        extractionYieldPct: snapshot.extractionYieldPct,
        timeSec: snapshot.timeSec,
        waterTempC: config.waterTempC,
        grindMicrons: config.grindMicrons,
        doseG: config.doseG,
        waterPouredG: snapshot.waterPouredG,
        overallScore: snapshot.score.overallScore,
        grade: snapshot.score.grade,
        uniformityPct: snapshot.score.uniformityPct,
        bypassPct: snapshot.score.bypassPct,
        flavor: snapshot.flavor,
        history: snapshot.history,
      };
    }
    const found = savedRecords.find((r) => r.id === id);
    if (!found) return null;
    return {
      label: found.label,
      tdsPct: found.tdsPct,
      extractionYieldPct: found.extractionYieldPct,
      timeSec: found.timeSec,
      waterTempC: found.config.waterTempC,
      grindMicrons: found.config.grindMicrons,
      doseG: found.config.doseG,
      waterPouredG: found.waterPouredG,
      overallScore: found.overallScore,
      grade: found.grade,
      uniformityPct: found.uniformityPct,
      bypassPct: found.bypassPct,
      flavor: found.flavor,
      history: found.history,
    };
  };

  const recA = resolveRecord(compareAId);
  const recB = resolveRecord(compareBId || savedRecords[0]?.id || '');

  const tabs: Array<{ id: MobileTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: '概览', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'curves', label: '流速', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'bed', label: '粉床', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'flavor', label: '风味', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'compare', label: 'A/B 对比', icon: <GitCompare className="w-3.5 h-3.5" /> },
  ];

  const overviewCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-crema-100">SCA 萃取控制图 (Brewing Control Chart)</h3>
          <p className="text-[11px] text-crema-400">{snapshot.score.scaZoneLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-sm font-bold">
            {snapshot.score.grade} · {snapshot.score.overallScore}分
          </span>
        </div>
      </div>

      <ScaBrewingChart
        primary={{
          label: '本次冲煮',
          ey: snapshot.extractionYieldPct,
          tds: snapshot.tdsPct,
          color: '#fbbf24',
        }}
      />

      <div className="grid grid-cols-3 gap-2 pt-1 text-center">
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">均匀度</div>
          <div className="text-sm font-mono font-bold text-emerald-300">{snapshot.score.uniformityPct}%</div>
        </div>
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">旁路水比例</div>
          <div className="text-sm font-mono font-bold text-orange-300">{snapshot.score.bypassPct}%</div>
        </div>
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">闷蒸质量</div>
          <div className="text-sm font-mono font-bold text-sky-300">{snapshot.score.bloomQualityPct}%</div>
        </div>
      </div>
    </div>
  );

  const curvesCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4">
      <FlowCurvesChart history={snapshot.history} />
    </div>
  );

  const bedCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4">
      <CoffeeBedHeatmap
        cells={snapshot.cells}
        gridRows={snapshot.gridRows}
        gridCols={snapshot.gridCols}
        uniformityPct={snapshot.score.uniformityPct}
        bedAvgTempC={snapshot.bedAvgTempC}
      />
    </div>
  );

  const flavorCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-crema-100">风味感官雷达</h3>
        <span className="text-xs font-mono text-amber-300">平衡度 {snapshot.flavor.balance}/100</span>
      </div>
      <FlavorRadarChart primary={snapshot.flavor} />
      <p className="text-xs text-crema-200 bg-espresso-950/70 rounded-xl p-2.5 border border-crema-500/10 leading-relaxed">
        {snapshot.flavor.descriptor}
      </p>
      <ul className="space-y-1 text-[11px] text-crema-300">
        {snapshot.score.feedback.map((tip, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <span className="text-amber-400 mt-0.5">•</span>
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const compareCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-crema-100">A/B 实验对比 (IndexedDB 本地记录)</h3>
          <p className="text-[11px] text-crema-400">对比两次冲煮的参数、萃取曲线、SCA 落点与风味差异</p>
        </div>
        {snapshot.waterPouredG > 20 && (
          <button
            type="button"
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-600/90 hover:bg-amber-500 text-espresso-950 transition"
          >
            <Save className="w-3.5 h-3.5" />
            保存本次实验
          </button>
        )}
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-espresso-950/80 p-2.5 border border-amber-500/30">
          <label className="block text-[11px] text-amber-300 font-medium mb-1">实验组 A (金色)</label>
          <select
            value={compareAId}
            onChange={(e) => setCompareAId(e.target.value)}
            className="w-full rounded-lg bg-espresso-900 border border-crema-500/20 px-2 py-1.5 text-xs text-crema-100"
          >
            <option value="current">
              当前冲煮 · {currentBean.name.split('·')[1]?.trim() || currentBean.name} ({config.waterTempC}°C/{config.grindMicrons}µm)
            </option>
            {userRecords.length > 0 && (
              <optgroup label="我的保存记录">
                {userRecords.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.grade} · {r.extractionYieldPct}%)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="各豆种黄金参考基准">
              {refRecords.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.grade} · {r.extractionYieldPct}%)
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="rounded-xl bg-espresso-950/80 p-2.5 border border-sky-500/30">
          <label className="block text-[11px] text-sky-300 font-medium mb-1">对照组 B (天蓝 · 自动匹配同豆种)</label>
          <select
            value={compareBId || savedRecords[0]?.id || ''}
            onChange={(e) => setCompareBId(e.target.value)}
            className="w-full rounded-lg bg-espresso-900 border border-crema-500/20 px-2 py-1.5 text-xs text-crema-100"
          >
            {userRecords.length > 0 && (
              <optgroup label="我的保存记录">
                {userRecords.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.grade} · {r.extractionYieldPct}%)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="各豆种黄金参考基准">
              {refRecords.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.grade} · {r.extractionYieldPct}%)
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {recA && recB && (
        <>
          {/* Metric Diff Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-crema-500/15 text-crema-400">
                  <th className="py-1.5">指标</th>
                  <th className="py-1.5 text-amber-300">实验 A</th>
                  <th className="py-1.5 text-sky-300">对照 B</th>
                  <th className="py-1.5 text-right">差值 (A - B)</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums divide-y divide-crema-500/10">
                {[
                  { name: '综合评分', a: recA.overallScore, b: recB.overallScore, unit: '分' },
                  { name: '萃取率 EY', a: recA.extractionYieldPct, b: recB.extractionYieldPct, unit: '%' },
                  { name: '浓度 TDS', a: recA.tdsPct, b: recB.tdsPct, unit: '%' },
                  { name: '水温', a: recA.waterTempC, b: recB.waterTempC, unit: '°C' },
                  { name: '研磨度', a: recA.grindMicrons, b: recB.grindMicrons, unit: 'µm' },
                  { name: '总时长', a: recA.timeSec, b: recB.timeSec, unit: 's' },
                  { name: '粉床均匀度', a: recA.uniformityPct, b: recB.uniformityPct, unit: '%' },
                ].map((row) => {
                  const diff = Number((row.a - row.b).toFixed(2));
                  return (
                    <tr key={row.name}>
                      <td className="py-1.5 font-sans text-crema-300">{row.name}</td>
                      <td className="py-1.5 text-crema-100">
                        {row.a}
                        {row.unit}
                      </td>
                      <td className="py-1.5 text-crema-100">
                        {row.b}
                        {row.unit}
                      </td>
                      <td
                        className={`py-1.5 text-right ${
                          diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-orange-400' : 'text-crema-400'
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff}
                        {row.unit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-espresso-950/60 p-3 border border-crema-500/10">
              <ScaBrewingChart
                primary={{ label: 'A', ey: recA.extractionYieldPct, tds: recA.tdsPct, color: '#fbbf24' }}
                secondary={{ label: 'B', ey: recB.extractionYieldPct, tds: recB.tdsPct, color: '#38bdf8' }}
              />
            </div>
            <div className="rounded-xl bg-espresso-950/60 p-3 border border-crema-500/10">
              <FlavorRadarChart
                primary={recA.flavor}
                primaryLabel="实验 A"
                secondary={recB.flavor}
                secondaryLabel="对照 B"
              />
            </div>
          </div>

          <div className="rounded-xl bg-espresso-950/60 p-3 border border-crema-500/10">
            <FlowCurvesChart history={recA.history} compareHistory={recB.history} />
          </div>
        </>
      )}

      {/* Saved records list */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-medium text-crema-400">已保存的实验记录 ({savedRecords.length})</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {savedRecords.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-espresso-950/70 border border-crema-500/10 text-xs"
            >
              <div className="min-w-0">
                <div className="font-medium text-crema-100 truncate">{r.label}</div>
                <div className="text-[10px] font-mono text-crema-400">
                  {r.grade} ({r.overallScore}) · EY {r.extractionYieldPct}% · TDS {r.tdsPct}% · {r.config.waterTempC}°C
                </div>
              </div>
              {!r.id.startsWith('ref-') && !r.id.startsWith('seed-') && (
                <button
                  type="button"
                  onClick={() => onDeleteRecord(r.id)}
                  className="p-1.5 rounded-lg text-crema-400 hover:text-red-400 hover:bg-red-950/40 transition"
                  title="删除记录"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Equipment Switcher inside Lab */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-espresso-900/75 border border-crema-500/15 p-2">
        <div className="inline-flex items-center gap-1 rounded-xl bg-espresso-950 p-1 border border-crema-500/15">
          <button
            type="button"
            onClick={() => onLabTabChange('v60')}
            className={`inline-flex items-center gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              labTab === 'v60'
                ? 'bg-amber-500 text-espresso-950 shadow'
                : 'text-crema-300 hover:text-crema-100'
            }`}
          >
            <Coffee className="w-3.5 h-3.5 hidden sm:block" />
            V60 手冲实验
          </button>
          <button
            type="button"
            onClick={() => onLabTabChange('espresso')}
            className={`inline-flex items-center gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              labTab === 'espresso'
                ? 'bg-amber-500 text-espresso-950 shadow'
                : 'text-crema-300 hover:text-crema-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5 hidden sm:block" />
            手压浓缩实验
          </button>
          <button type="button" onClick={() => onLabTabChange('moka')}
            className={`px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              labTab === 'moka' ? 'bg-amber-500 text-espresso-950 shadow' : 'text-crema-300 hover:text-crema-100'
            }`}>摩卡壶实验</button>
        </div>

        <span className="text-[11px] text-crema-400 px-2 hidden sm:inline">
          {labTab === 'moka' ? '炉火与水温 · 首滴时间 · 出液曲线 · A/B 对比' : labTab === 'v60'
            ? 'SCA 手冲控制图 · 流速与温度曲线 · 6×8 锥形粉床 · A/B 对比'
            : '意式控制图 · 压力/流速双曲线 · 58mm 粉饼剖面 · A/B 对比'}
        </span>
      </div>

      {labTab === 'moka' ? mokaLab : labTab === 'espresso' && espressoSnapshot ? (
        <EspressoLabSection
          snapshot={espressoSnapshot}
          config={espressoConfig}
          savedShots={savedEspressoShots}
          onSaveCurrent={onSaveCurrentEspresso}
          onDeleteShot={onDeleteEspressoShot}
        />
      ) : (
        <>
          {/* Mobile Tab Switcher (hidden on lg desktop where multi-panel dashboard is shown) */}
          <div className="flex lg:hidden items-center gap-1 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMobileTab(t.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition ${
                  mobileTab === t.id
                    ? 'bg-amber-600/25 border-amber-500/50 text-amber-200'
                    : 'bg-espresso-900/70 border-crema-500/15 text-crema-400'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* Mobile Single-Tab Content */}
          <div className="lg:hidden">
            {mobileTab === 'overview' && overviewCard}
            {mobileTab === 'curves' && curvesCard}
            {mobileTab === 'bed' && bedCard}
            {mobileTab === 'flavor' && flavorCard}
            {mobileTab === 'compare' && compareCard}
          </div>

          {/* Desktop Multi-Panel Dashboard */}
          <div className="hidden lg:block space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {overviewCard}
              {flavorCard}
              {curvesCard}
              {bedCard}
            </div>
            {compareCard}
          </div>
        </>
      )}
    </div>
  );
};
