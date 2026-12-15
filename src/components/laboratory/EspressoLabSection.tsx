import React, { useEffect, useState } from 'react';
import { Activity, BarChart3, Flame, GitCompare, Save, Sparkles, Trash2 } from 'lucide-react';
import type { EspressoConfig, EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import { getBeanById } from '../../data/beans/beans';
import { useI18n } from '../../i18n/locale';
import { getBeanDisplay } from '../../i18n/dataLocale';
import type { SavedEspressoRecord } from '../../storage/espressoDb';
import { EspressoControlChart } from './EspressoControlChart';
import { EspressoLabCurves } from './EspressoLabCurves';
import { FlavorRadarChart } from './FlavorRadarChart';
import { PuckHeatmap } from './PuckHeatmap';

interface EspressoLabSectionProps {
  snapshot: EspressoSnapshot;
  config: EspressoConfig;
  savedShots: SavedEspressoRecord[];
  onSaveCurrent: () => void;
  onDeleteShot: (id: string) => void;
}

type MobileTab = 'overview' | 'curves' | 'puck' | 'flavor' | 'compare';

export const EspressoLabSection: React.FC<EspressoLabSectionProps> = ({
  snapshot,
  config,
  savedShots,
  onSaveCurrent,
  onDeleteShot,
}) => {
  const { locale, L } = useI18n();
  const [mobileTab, setMobileTab] = useState<MobileTab>('overview');
  const [compareAId, setCompareAId] = useState<string>('current');

  const findBestMatchB = (beanId: string, records: SavedEspressoRecord[]) => {
    const sameBeanUser = records.find((r) => !r.id.startsWith('ref-esp-') && r.config.beanId === beanId);
    const sameBeanRef = records.find((r) => r.id === `ref-esp-${beanId}`);
    return sameBeanUser?.id ?? sameBeanRef?.id ?? records[0]?.id ?? '';
  };

  const [compareBId, setCompareBId] = useState<string>(() => findBestMatchB(config.beanId, savedShots));

  useEffect(() => {
    setCompareBId(findBestMatchB(config.beanId, savedShots));
  }, [config.beanId, savedShots]);

  const userShots = savedShots.filter((r) => !r.id.startsWith('ref-esp-'));
  const refShots = savedShots.filter((r) => r.id.startsWith('ref-esp-'));
  const currentBean = getBeanDisplay(getBeanById(config.beanId), locale);
  const formatShotLabel = (r: SavedEspressoRecord) => {
    if (locale === 'zh') return r.label;
    const disp = getBeanDisplay(getBeanById(r.config.beanId), 'en');
    if (r.id.startsWith('ref-esp-')) {
      return `Golden Ref · ${disp.shortName} (${r.config.waterTempC}°C/${r.config.grindMicrons}µm)`;
    }
    return `${disp.shortName} · ${r.config.waterTempC}°C/${r.config.grindMicrons}µm`;
  };

  const resolveShot = (id: string) => {
    if (id === 'current') {
      return {
        label: '当前浓缩 (实时)',
        tdsPct: snapshot.tdsPct,
        extractionYieldPct: snapshot.extractionYieldPct,
        timeSec: snapshot.timeSec,
        waterTempC: config.waterTempC,
        grindMicrons: config.grindMicrons,
        yieldG: snapshot.yieldG,
        overallScore: snapshot.score.overallScore,
        grade: snapshot.score.grade,
        cremaMm: snapshot.cremaMm,
        channelingPct: snapshot.score.channelingPct,
        pressureStabilityPct: snapshot.score.pressureStabilityPct,
        flavor: snapshot.flavor,
        history: snapshot.history,
      };
    }
    const found = savedShots.find((r) => r.id === id);
    if (!found) return null;
    return {
      label: found.label,
      tdsPct: found.tdsPct,
      extractionYieldPct: found.extractionYieldPct,
      timeSec: found.timeSec,
      waterTempC: found.config.waterTempC,
      grindMicrons: found.config.grindMicrons,
      yieldG: found.yieldG,
      overallScore: found.overallScore,
      grade: found.grade,
      cremaMm: found.cremaMm,
      channelingPct: found.channelingPct,
      pressureStabilityPct: found.pressureStabilityPct,
      flavor: found.flavor,
      history: found.history,
    };
  };

  const recA = resolveShot(compareAId);
  const recB = resolveShot(compareBId || savedShots[0]?.id || '');

  const tabs: Array<{ id: MobileTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: L('概览', 'Overview'), icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'curves', label: L('压力流速', 'Curves'), icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'puck', label: L('粉饼', 'Puck'), icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'flavor', label: L('风味', 'Flavor'), icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'compare', label: L('A/B 对比', 'A/B'), icon: <GitCompare className="w-3.5 h-3.5" /> },
  ];

  const overviewCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-crema-100">
            {L('意式浓缩萃取控制图 (Espresso Chart)', 'Espresso Extraction Control Chart')}
          </h3>
          <p className="text-[11px] text-crema-400">{snapshot.score.styleLabel}</p>
        </div>
        <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-sm font-bold shrink-0">
          {snapshot.score.grade} · {snapshot.score.overallScore}
          {L('分', 'pt')}
        </span>
      </div>

      <EspressoControlChart
        primary={{
          label: L('本次浓缩', 'Current Shot'),
          ey: snapshot.extractionYieldPct,
          tds: snapshot.tdsPct,
          color: '#fbbf24',
        }}
      />

      <div className="grid grid-cols-4 gap-2 pt-1 text-center">
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">{L('油脂 Crema', 'Crema')}</div>
          <div className="text-sm font-mono font-bold text-yellow-300">{snapshot.cremaMm}mm</div>
        </div>
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">{L('通道率', 'Channeling')}</div>
          <div className="text-sm font-mono font-bold text-orange-300">{snapshot.score.channelingPct}%</div>
        </div>
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">{L('控压稳', 'Stability')}</div>
          <div className="text-sm font-mono font-bold text-sky-300">{snapshot.score.pressureStabilityPct}%</div>
        </div>
        <div className="rounded-xl bg-espresso-950/70 p-2 border border-crema-500/10">
          <div className="text-[10px] text-crema-400">{L('峰值压力', 'Peak Bar')}</div>
          <div className="text-sm font-mono font-bold text-emerald-300">{snapshot.peakPressureBar}b</div>
        </div>
      </div>
    </div>
  );

  const curvesCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4">
      <EspressoLabCurves history={snapshot.history} />
    </div>
  );

  const puckCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4">
      <PuckHeatmap
        cells={snapshot.cells}
        gridRows={snapshot.gridRows}
        gridCols={snapshot.gridCols}
        channelingPct={snapshot.channelingPct}
        puckIntegrityPct={snapshot.puckIntegrityPct}
      />
    </div>
  );

  const flavorCard = (
    <div className="rounded-2xl bg-espresso-900/85 border border-crema-500/15 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-crema-100">{L('浓缩风味感官雷达', 'Espresso Flavor Radar')}</h3>
        <span className="text-xs font-mono text-amber-300">
          {L('平衡度', 'Balance')} {snapshot.flavor.balance}/100
        </span>
      </div>
      <FlavorRadarChart primary={snapshot.flavor} primaryLabel={L('本次浓缩', 'Current Shot')} />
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
          <h3 className="text-sm font-semibold text-crema-100">
            {L('意式 A/B 实验对比 (IndexedDB 本地记录)', 'Espresso A/B Comparison (Local Storage)')}
          </h3>
          <p className="text-[11px] text-crema-400">
            {L('自动匹配同豆种黄金浓缩基准，对比压力曲线、油脂与通道表现', 'Auto-matched same-bean golden baseline for pressure, crema, and channeling')}
          </p>
        </div>
        {snapshot.yieldG > 5 && (
          <button
            type="button"
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-600/90 hover:bg-amber-500 text-espresso-950 transition"
          >
            <Save className="w-3.5 h-3.5" />
            {L('保存本次浓缩', 'Save Current Shot')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-espresso-950/80 p-2.5 border border-amber-500/30">
          <label className="block text-[11px] text-amber-300 font-medium mb-1">
            {L('实验组 A (金色)', 'Experiment A (Gold)')}
          </label>
          <select
            value={compareAId}
            onChange={(e) => setCompareAId(e.target.value)}
            className="w-full rounded-lg bg-espresso-900 border border-crema-500/20 px-2 py-1.5 text-xs text-crema-100"
          >
            <option value="current">
              {L('当前浓缩', 'Current')} · {currentBean.shortName} ({config.waterTempC}°C/{config.grindMicrons}µm)
            </option>
            {userShots.length > 0 && (
              <optgroup label={L('我的浓缩记录', 'My Saved Shots')}>
                {userShots.map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatShotLabel(r)} ({r.grade} · {r.extractionYieldPct}%)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={L('各豆种意式黄金基准', 'Golden Espresso References')}>
              {refShots.map((r) => (
                <option key={r.id} value={r.id}>
                  {formatShotLabel(r)} ({r.grade} · {r.extractionYieldPct}%)
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="rounded-xl bg-espresso-950/80 p-2.5 border border-sky-500/30">
          <label className="block text-[11px] text-sky-300 font-medium mb-1">
            {L('对照组 B (天蓝 · 自动匹配同豆种)', 'Control B (Blue · Auto-matched Bean)')}
          </label>
          <select
            value={compareBId || savedShots[0]?.id || ''}
            onChange={(e) => setCompareBId(e.target.value)}
            className="w-full rounded-lg bg-espresso-900 border border-crema-500/20 px-2 py-1.5 text-xs text-crema-100"
          >
            {userShots.length > 0 && (
              <optgroup label={L('我的浓缩记录', 'My Saved Shots')}>
                {userShots.map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatShotLabel(r)} ({r.grade} · {r.extractionYieldPct}%)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={L('各豆种意式黄金基准', 'Golden Espresso References')}>
              {refShots.map((r) => (
                <option key={r.id} value={r.id}>
                  {formatShotLabel(r)} ({r.grade} · {r.extractionYieldPct}%)
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {recA && recB && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-crema-500/15 text-crema-400">
                  <th className="py-1.5">{L('指标', 'Metric')}</th>
                  <th className="py-1.5 text-amber-300">{L('实验 A', 'Exp A')}</th>
                  <th className="py-1.5 text-sky-300">{L('对照 B', 'Ref B')}</th>
                  <th className="py-1.5 text-right">{L('差值 (A - B)', 'Delta (A - B)')}</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums divide-y divide-crema-500/10">
                {[
                  { name: L('综合评分', 'Score'), a: recA.overallScore, b: recB.overallScore, unit: L('分', '') },
                  { name: L('萃取率 EY', 'EY %'), a: recA.extractionYieldPct, b: recB.extractionYieldPct, unit: '%' },
                  { name: L('意式 TDS', 'TDS %'), a: recA.tdsPct, b: recB.tdsPct, unit: '%' },
                  { name: L('油脂 Crema', 'Crema'), a: recA.cremaMm, b: recB.cremaMm, unit: 'mm' },
                  { name: L('控压稳定度', 'Stability'), a: recA.pressureStabilityPct, b: recB.pressureStabilityPct, unit: '%' },
                  { name: L('通道率', 'Channeling'), a: recA.channelingPct, b: recB.channelingPct, unit: '%' },
                  { name: L('研磨度', 'Grind'), a: recA.grindMicrons, b: recB.grindMicrons, unit: 'µm' },
                  { name: L('总时长', 'Time'), a: recA.timeSec, b: recB.timeSec, unit: 's' },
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
              <EspressoControlChart
                primary={{ label: 'A', ey: recA.extractionYieldPct, tds: recA.tdsPct, color: '#fbbf24' }}
                secondary={{ label: 'B', ey: recB.extractionYieldPct, tds: recB.tdsPct, color: '#38bdf8' }}
              />
            </div>
            <div className="rounded-xl bg-espresso-950/60 p-3 border border-crema-500/10">
              <FlavorRadarChart
                primary={recA.flavor}
                primaryLabel={L('实验 A', 'Exp A')}
                secondary={recB.flavor}
                secondaryLabel={L('对照 B', 'Ref B')}
              />
            </div>
          </div>

          <div className="rounded-xl bg-espresso-950/60 p-3 border border-crema-500/10">
            <EspressoLabCurves history={recA.history} compareHistory={recB.history} />
          </div>
        </>
      )}

      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-medium text-crema-400">
          {L('意式实验记录', 'Saved Espresso Shots')} ({savedShots.length})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {savedShots.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-espresso-950/70 border border-crema-500/10 text-xs"
            >
              <div className="min-w-0">
                <div className="font-medium text-crema-100 truncate">{formatShotLabel(r)}</div>
                <div className="text-[10px] font-mono text-crema-400">
                  {r.grade} ({r.overallScore}) · EY {r.extractionYieldPct}% · TDS {r.tdsPct}% · {r.cremaMm}mm
                </div>
              </div>
              {!r.id.startsWith('ref-esp-') && (
                <button
                  type="button"
                  onClick={() => onDeleteShot(r.id)}
                  className="p-1.5 rounded-lg text-crema-400 hover:text-red-400 hover:bg-red-950/40 transition"
                  title={L('删除记录', 'Delete record')}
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

      <div className="lg:hidden">
        {mobileTab === 'overview' && overviewCard}
        {mobileTab === 'curves' && curvesCard}
        {mobileTab === 'puck' && puckCard}
        {mobileTab === 'flavor' && flavorCard}
        {mobileTab === 'compare' && compareCard}
      </div>

      <div className="hidden lg:block space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {overviewCard}
          {flavorCard}
          {curvesCard}
          {puckCard}
        </div>
        {compareCard}
      </div>
    </div>
  );
};
