import { useState } from 'react';
import { Activity, Check, Coffee, Save, Trash2 } from 'lucide-react';
import type { MokaRun } from '../../core/moka';
import { getBeanById } from '../../data/beans/beans';
import { useI18n } from '../../i18n/locale';
import { getBeanDisplay } from '../../i18n/dataLocale';
import { FlavorRadarChart } from '../laboratory/FlavorRadarChart';

interface MokaLabProps {
  current: MokaRun;
  records: MokaRun[];
  onSave: () => void;
  onDelete: (id: string) => void;
  onBrew: () => void;
}

type Metric = 'flow' | 'temp' | 'heat' | 'yieldG';
const ticks = [0, 0.25, 0.5, 0.75, 1];
const panel = 'rounded-2xl border border-espresso-600/60 bg-espresso-900/80 p-4';
const isRef = (r: MokaRun) => r.id.startsWith('ref-');

function Curves({ a, b }: { a: MokaRun; b?: MokaRun }) {
  const { L } = useI18n();
  const [metric, setMetric] = useState<Metric>('flow');
  const [cursor, setCursor] = useState<number | null>(null);

  const metrics: Record<Metric, [string, string, number]> = {
    flow: [L('出液流速', 'Flow Rate'), 'g/s', 2],
    temp: [L('下壶温度', 'Boiler Temp'), '°C', 1],
    heat: [L('火力', 'Heat'), '%', 0],
    yieldG: [L('累计出液', 'Yield'), 'g', 1],
  };

  const [name, unit, digits] = metrics[metric];
  const series = [{ run: a, label: L('实验A', 'Exp A'), color: '#fbbf24' }];
  if (b) series.push({ run: b, label: L('对照B', 'Ref B'), color: '#38bdf8' });
  const duration = Math.max(1, a.time, b?.time ?? 0);
  const peak = series.reduce((max, { run }) => run.history.reduce((top, p) => Math.max(top, p[metric]), max), 0);
  const step = metric === 'flow' ? 0.25 : 5;
  const ceiling = metric === 'heat' ? 100 : Math.max(1, Math.ceil(peak / (4 * step))) * 4 * step;
  const x = (time: number) => (600 * time) / duration;
  const y = (value: number) => 200 * (1 - value / ceiling);
  const time = cursor === null ? null : cursor * duration;
  const sample = (run: MokaRun) => {
    if (time === null || time > run.time || !run.history.length) return null;
    return run.history.reduce((best, p) => (Math.abs(p.time - time) < Math.abs(best.time - time) ? p : best));
  };

  return (
    <section className={`${panel} min-w-0`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Activity size={17} className="text-amber-400" />
          {L('萃取曲线', 'Extraction Curves')}
        </h3>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-espresso-950 p-1 text-xs">
          {(Object.keys(metrics) as Metric[]).map((k) => (
            <button
              key={k}
              aria-pressed={metric === k}
              onClick={() => setMetric(k)}
              className={`rounded-md px-1.5 py-2 ${metric === k ? 'bg-amber-400 text-espresso-950' : 'text-crema-400 hover:text-crema-100'}`}
            >
              {metrics[k][0]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-crema-400">
        <span>{time === null ? `${name} (${unit})` : `${time.toFixed(1)} s`}</span>
        {series.map(({ run, label, color }, idx) => {
          const point = sample(run);
          return (
            <span key={label} style={{ color }} className="flex items-center gap-1.5">
              <span className={`w-5 border-t-2 border-current ${idx === 1 ? 'border-dashed' : ''}`} />
              {label}
              {time !== null && (point ? ` ${point[metric].toFixed(digits)} ${unit}` : ' —')}
            </span>
          );
        })}
      </div>
      <div className="relative mb-9 ml-9 mr-4 mt-6 h-48 text-[11px] tabular-nums text-crema-400 focus-within:outline focus-within:outline-1 focus-within:outline-amber-300/50 sm:h-56">
        {ticks.map((t) => (
          <div key={t}>
            <div className="absolute w-full border-t border-espresso-600/60" style={{ bottom: `${t * 100}%` }}>
              <span className="absolute right-full mr-2 -translate-y-1/2">{t * ceiling}</span>
            </div>
            <span className="absolute top-full mt-2 -translate-x-1/2 whitespace-nowrap" style={{ left: `${t * 100}%` }}>
              {(duration * t).toFixed(duration < 4 ? 1 : 0)}s
            </span>
          </div>
        ))}
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          role="img"
          aria-label={name}
        >
          {series.map(({ run, color, label }, idx) => (
            <g key={label} stroke={color} fill="none">
              {run.first !== null && (
                <line x1={x(run.first)} x2={x(run.first)} y2={200} strokeDasharray="3 4" opacity={0.55} />
              )}
              <polyline
                vectorEffect="non-scaling-stroke"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeDasharray={idx === 1 ? '6 4' : undefined}
                points={run.history.map((p) => `${x(p.time).toFixed(2)},${y(p[metric]).toFixed(2)}`).join(' ')}
              />
            </g>
          ))}
        </svg>
        {cursor !== null && (
          <div className="absolute inset-y-0 border-l border-crema-200/60" style={{ left: `${cursor * 100}%` }} />
        )}
        {series.map(({ run, color, label }) => {
          const p = sample(run);
          return (
            p && (
              <span
                key={label}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-espresso-950"
                style={{
                  background: color,
                  left: `${(100 * p.time) / duration}%`,
                  top: `${100 - (100 * p[metric]) / ceiling}%`,
                }}
              />
            )
          );
        })}
        <input
          type="range"
          aria-label={L('查看曲线时刻', 'Inspect curve timestamp')}
          min={0}
          max={1000}
          value={Math.round((cursor ?? 0) * 1000)}
          aria-valuetext={`${(time ?? 0).toFixed(1)} s`}
          onChange={(e) => setCursor(Number(e.target.value) / 1000)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setCursor(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setCursor(null);
          }}
          onBlur={() => setCursor(null)}
          className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
        />
      </div>
      <p className="text-xs text-crema-400">
        {L('竖虚线标记首次出液。移动或拖动查看各时刻读数。', 'Vertical dashed lines mark first drops. Hover or drag to inspect values.')}
      </p>
    </section>
  );
}

export function MokaLab({ current, records, onSave, onDelete, onBrew }: MokaLabProps) {
  const { locale, L } = useI18n();
  const [primary, setPrimary] = useState('');
  const [secondary, setSecondary] = useState('auto');
  const saved = records.some((r) => r.id === current.id);
  const local = records.filter((r) => !isRef(r));
  const runs = current.phase === 'idle' ? records : [current, ...records.filter((r) => r.id !== current.id)];
  const a = runs.find((r) => r.id === primary) ?? runs[0];
  const others = runs.filter((r) => r.id !== a.id);
  const sameBeanRef = others.find((r) => isRef(r) && r.config.beanId === a.config.beanId);
  const sameBeanUser = others.find((r) => !isRef(r) && r.config.beanId === a.config.beanId);
  const match = !isRef(a) ? (sameBeanRef ?? sameBeanUser) : (sameBeanUser ?? others.find((r) => isRef(r)));
  const explicit = others.find((r) => r.id === secondary);
  const b = secondary === 'none' ? undefined : explicit ?? match;

  const beanName = (r: MokaRun) => getBeanDisplay(getBeanById(r.config.beanId), locale).name;
  const recipeText = ({ config: c }: MokaRun) =>
    L(
      `粉 ${c.dose} g · 水 ${c.water} g · 研磨 ${c.grind} µm · 起始 ${c.startTemp} °C`,
      `Dose ${c.dose}g · Water ${c.water}g · Grind ${c.grind}µm · Start ${c.startTemp}°C`
    );

  const label = (run: MokaRun) => {
    const gradeTag = run.phase === 'done' ? ` · ${run.grade} (${run.score}${L('分', 'pt')})` : '';
    const origin =
      run.id === current.id
        ? L('本次', 'Current')
        : isRef(run)
          ? L('S 级黄金参考', 'S-Grade Ref')
          : `${L('记录', 'Run')} #${local.length - local.indexOf(run)}`;
    return `${origin} · ${beanName(run)}${gradeTag} · ${run.time.toFixed(1)}s`;
  };

  const summary: [string, (r: MokaRun) => string][] = [
    [L('综合评分', 'Score'), (r) => (r.phase === 'done' ? `${r.score} · ${r.grade}` : L('进行中', 'Live'))],
    [L('首次出液', 'First Drop'), (r) => (r.first === null ? '—' : `${r.first.toFixed(1)} s`)],
    [L('总时长', 'Total Time'), (r) => `${r.time.toFixed(1)} s`],
    [L('出液量', 'Yield'), (r) => `${r.yieldG.toFixed(1)} g`],
    [L('浓度 TDS', 'TDS'), (r) => (r.yieldG ? `${r.tds.toFixed(2)}%` : '—')],
    [L('萃取率 EY', 'EY %'), (r) => (r.yieldG ? `${r.ey.toFixed(2)}%` : '—')],
  ];

  const selector = (key: 'A' | 'B', run?: MokaRun) => {
    const first = key === 'A';
    const removable = run && !isRef(run) && records.some((r) => r.id === run.id);
    const pool = first ? runs : others;
    const userPool = pool.filter((r) => !isRef(r));
    const refPool = pool.filter((r) => isRef(r));
    return (
      <div className="min-w-0 space-y-2">
        <div className="flex items-center gap-2">
          <span className={`font-bold text-xs whitespace-nowrap ${first ? 'text-amber-300' : 'text-sky-300'}`}>
            {first ? L('实验 A', 'Exp A') : L('对照 B', 'Ref B')}
          </span>
          <select
            aria-label={`${key} Moka Run`}
            value={first ? a.id : secondary === 'none' ? 'none' : explicit?.id ?? 'auto'}
            onChange={(e) => {
              if (first) {
                setPrimary(e.target.value);
                setSecondary('auto');
              } else {
                setSecondary(e.target.value);
              }
            }}
            className="min-w-0 flex-1 rounded-lg border border-espresso-600 bg-espresso-950 p-2 text-sm"
          >
            {!first && (
              <>
                <option value="auto">
                  {L('自动匹配', 'Auto Match')} · {match ? label(match) : L('暂无对比记录', 'None')}
                </option>
                <option value="none">{L('不对比', 'No comparison')}</option>
              </>
            )}
            {userPool.length > 0 && (
              <optgroup label={L('我的摩卡壶记录', 'My Saved Moka Runs')}>
                {userPool.map((r) => (
                  <option key={r.id} value={r.id}>
                    {label(r)}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={L('各豆种 S 级黄金参考', 'S-Grade Golden References')}>
              {refPool.map((r) => (
                <option key={r.id} value={r.id}>
                  {label(r)}
                </option>
              ))}
            </optgroup>
          </select>
          {removable && (
            <button
              aria-label={L(`删除${label(run)}`, `Delete ${label(run)}`)}
              className="rounded-lg p-2 text-crema-400 hover:bg-red-400/10 hover:text-red-300"
              onClick={() => {
                if (window.confirm(L(`删除「${label(run)}」的本地记录？`, `Delete local run "${label(run)}"?`)))
                  onDelete(run.id);
              }}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
        <p className="pl-5 text-xs leading-5 text-crema-400">
          {run ? recipeText(run) : L('选择另一条记录，即可叠加曲线和风味。', 'Select another run to overlay curves and radar.')}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-4 text-crema-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{L('摩卡壶实验室', 'Moka Pot Laboratory')}</h2>
          <p className="mt-1 text-xs text-crema-400">
            {L('本地记录', 'Saved Runs')} {local.length} · {L('S 级参考', 'S-Grade Refs')} {records.length - local.length}
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <button
            onClick={onBrew}
            className="flex items-center gap-2 rounded-lg border border-espresso-600 px-3 py-2 hover:bg-espresso-700"
          >
            <Coffee size={16} />
            {L('返回冲煮', 'Back to Brew')}
          </button>
          <button
            disabled={saved || current.phase !== 'done' || !current.yieldG}
            onClick={onSave}
            className="flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2 font-medium text-espresso-950 hover:bg-amber-300 disabled:opacity-50"
          >
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saved ? L('本次已保存', 'Saved') : L('保存本次', 'Save Run')}
          </button>
        </div>
      </header>
      {current.phase === 'idle' && !local.length && (
        <div className={`${panel} text-sm leading-6 text-crema-300`}>
          {L(
            '还没有自己的冲煮记录。可先查看模拟参考壶的火力变化和首次出液时间。完成冲煮后，点击「保存本次」留下数据。',
            'No saved Moka runs yet. Explore the S-grade reference heat & flow curves below, then save your own pot after brewing.'
          )}
        </div>
      )}
      {a && (
        <>
          <section className={`${panel} grid gap-4 md:grid-cols-2`}>
            {selector('A', a)}
            {selector('B', b)}
          </section>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {summary.map(([title, value]) => (
              <div key={title} className="rounded-xl border border-espresso-700 bg-espresso-900 p-3 tabular-nums">
                <p className="mb-1 text-xs text-crema-400">{title}</p>
                <p className="font-semibold text-amber-300">
                  <span className="mr-1.5 text-[11px] opacity-80">{L('实验A', 'Exp A')}</span>
                  {value(a)}
                </p>
                {b && (
                  <p className="mt-1 text-sm text-sky-300">
                    <span className="mr-1.5 text-[11px] opacity-80">{L('对照B', 'Ref B')}</span>
                    {value(b)}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
            <div className="min-w-0 space-y-4">
              <Curves a={a} b={b} />
              <section className={panel}>
                <h3 className="mb-2 font-semibold">{L('冲煮建议 · 实验 A', 'Barista Notes · Exp A')}</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-crema-300 marker:text-amber-400">
                  {a.feedback.length ? (
                    a.feedback.map((text, i) => <li key={i}>{text}</li>)
                  ) : (
                    <li>
                      {L(
                        '观察首次出液时刻，出液后调低火力，让流速保持平稳。',
                        'Watch for first drops, then drop heat to maintain a gentle steady trickle.'
                      )}
                    </li>
                  )}
                </ul>
              </section>
            </div>
            <section className={`${panel} overflow-hidden [&_svg]:overflow-visible`}>
              <h3 className="font-semibold">{L('风味雷达', 'Flavor Radar')}</h3>
              <div className="px-2">
                <FlavorRadarChart
                  primary={a.flavor}
                  primaryLabel={L('实验 A', 'Exp A')}
                  secondary={b?.flavor}
                  secondaryLabel={L('对照 B', 'Ref B')}
                />
              </div>
              <p className="mt-4 text-center text-sm leading-6 text-crema-300">{a.flavor.descriptor}</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
