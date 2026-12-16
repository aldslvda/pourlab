import { getDifficultyBadge } from '../common/DifficultyBar';
import type { DifficultyLevel } from '../../core/types';
import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Flame, RotateCcw, Eye, FlaskConical } from 'lucide-react';
import { target } from '../../core/moka';
import type { QualityLevel } from '../../core/types';
import { BEAN_PROFILES, getBeanById } from '../../data/beans/beans';
import type { useMoka } from '../../hooks/useMoka';
import { useI18n } from '../../i18n/locale';
import { getBeanDisplay } from '../../i18n/dataLocale';
import { MokaPot } from './MokaPot';

const panel = 'rounded-2xl border border-crema-500/20 bg-espresso-900/85 p-4';
const button =
  'rounded-xl border border-crema-500/20 px-3 py-2.5 text-xs font-semibold hover:brightness-125 disabled:opacity-50';

export function MokaView({
  difficulty,
  moka,
  quality,
  openLab,
  guide,
}: {
  difficulty: DifficultyLevel;
  moka: ReturnType<typeof useMoka>;
  quality: QualityLevel;
  openLab: () => void;
  guide: () => void;
}) {
  const { locale, L } = useI18n();
  const badge = getDifficultyBadge(difficulty, L);
  const [cut, setCut] = useState(true);
  const s = moka.current,
    c = s.config,
    goal = target(c),
    fraction = s.yieldG / goal;
  const idle = s.phase === 'idle',
    done = s.phase === 'done',
    late = s.phase === 'sputtering';
  const [paramsExpanded, setParamsExpanded] = useState(idle);
  useEffect(() => {
    setParamsExpanded(idle);
  }, [idle]);

  const full = done || difficulty === 'low';
  const saved = moka.records.some((r) => r.id === s.id);
  const beanDisp = getBeanDisplay(getBeanById(c.beanId), locale);

  const phases = {
    idle: L('准备就绪', 'Ready'),
    heating: L('下壶升温', 'Heating Boiler'),
    brewing: L('上壶出液', 'Brewing'),
    sputtering: L('尾段喷溅', 'Sputtering!'),
    done: L('本壶杯测', 'Cupping Report'),
  };

  const ranges = [
    ['dose', L('粉量', 'Dose'), 'g', 14, 18, 1],
    ['water', L('下壶水量', 'Boiler Water'), 'g', 120, 160, 5],
    ['grind', L('研磨度', 'Grind'), 'µm', 320, 560, 10],
    ['startTemp', L('起始水温', 'Start Temp'), '°C', 25, 80, 5],
  ] as const;

  const tip = idle
    ? L('中火加热，看到第一滴咖啡后转小火。', 'Start on medium heat, then drop to low once coffee flows.')
    : done
      ? s.flavor.descriptor
      : late
        ? L('咖啡开始喷溅，立即离火！', 'Sputtering started — pull off heat now!')
        : fraction >= 0.93
          ? L('接近目标液重，现在可以离火收杯。', 'Near target yield — pull off heat to finish cleanly.')
          : s.first === null
            ? L('观察下壶温度，等咖啡从中柱流出。', 'Watch boiler temp until first drops appear.')
            : s.heat > 45
              ? L('已经出液，转小火让液柱保持平稳。', 'Flow started — drop to low heat for a gentle stream.')
              : s.flow < 0.4
                ? L('出液偏慢，可稍微提高火力。', 'Flow is slow — nudge heat slightly higher.')
                : L('保持细流，接近目标液重时离火。', 'Keep a steady trickle and pull off heat near target.');

  return (
    <div className="grid lg:grid-cols-[1.45fr_1fr] items-start gap-3 sm:gap-4">
      <section
        className="rounded-2xl border border-crema-500/20 overflow-hidden"
        style={{ background: 'radial-gradient(ellipse at 50% 52%, #45291b, #1a110d 65%, #120d0a)' }}
      >
        <div className="flex items-center justify-between px-4 pt-3 text-xs">
          <div>
            <div className="font-mono text-[10px] tracking-[.22em] text-crema-400">MOKA · 03 CUP</div>
            <h2 className="font-semibold text-base mt-1">
              {phases[s.phase]} <span className="font-mono text-amber-300 ml-1">{s.time.toFixed(1)} s</span>
            </h2>
          </div>
          {difficulty === 'low' && (
            <button
              aria-pressed={cut}
              onClick={() => setCut(!cut)}
              className={`${button} inline-flex items-center gap-1 ${cut ? 'bg-amber-500/15 text-amber-200' : ''}`}
            >
              <Eye size={14} />
              {L('壶身透视', 'Cutaway')}
            </button>
          )}
        </div>
        <div className="h-[30svh] min-h-[190px] lg:h-[min(55vh,510px)]">
          <MokaPot
            heat={idle ? 0 : s.heat}
            temp={s.temp}
            flow={s.flow}
            fill={Math.min(1, fraction)}
            sputtering={late}
            cutaway={difficulty === 'low' && cut}
            upperOnly={difficulty === 'medium'}
            quality={quality}
          />
        </div>
        <div className="px-4 pb-4 space-y-2">
          {(difficulty !== 'high' || done) && (<>
            <div className="flex justify-between items-center text-xs text-crema-300">
              <span>{L('上壶液重', 'Upper Yield')}</span>
              <span className="font-mono">
                <strong className="text-lg text-amber-300">{s.yieldG.toFixed(1)}</strong> / {goal} g
              </span>
            </div>
            <div className="h-1.5 bg-espresso-700 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.min(100, fraction * 100)}%` }}
                className={`h-full ${late ? 'bg-red-400' : 'bg-amber-400'}`}
              />
            </div>
          </>)}
          {(done || difficulty === 'low') && <p className={`text-xs ${late ? 'text-red-300' : 'text-crema-200'}`}>{tip}</p>}
          {!done && difficulty === 'high' && (
            <p className="text-xs text-crema-200">{L('盲冲模式 · 观察壶嘴蒸汽变化与计时，及时离火收杯', 'Blind Pro · Watch spout steam and time to decide when to stop')}</p>
          )}
        </div>
      </section>
      <div className="space-y-3 min-w-0">
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[
            [L('下壶温度', 'Boiler'), full ? s.temp.toFixed(1) + '°C' : '--'],
            [L('出液速度', 'Flow'), full || difficulty === 'medium' ? s.flow.toFixed(1) + 'g/s' : '--'],
            [L('浓度 TDS', 'TDS'), full ? s.tds.toFixed(2) + '%' : '--'],
            [L('萃取率 EY', 'EY %'), full ? s.ey.toFixed(1) + '%' : '--'],
          ].map(([label, value]) => (
            <div key={label} className="bg-espresso-900 border border-crema-500/15 rounded-xl py-2">
              <p className="text-[10px] text-crema-400">{label}</p>
              <strong className="font-mono text-xs sm:text-sm">{value}</strong>
            </div>
          ))}
        </div>
        {done ? (
          <section className={`${panel} space-y-3 text-sm`}>
            <div className="flex items-center justify-between gap-2">
              <h3>{beanDisp.name} {difficulty !== 'low' && <span className={badge.className}>{badge.label}</span>}</h3>
              <strong className="text-amber-300 text-lg whitespace-nowrap">
                {s.grade} · {s.score} {L('分', 'pt')}
              </strong>
            </div>
            <p className="text-amber-200">{s.flavor.notes.join(' · ')}</p>
            {s.feedback.map((t) => (
              <p key={t} className="text-crema-300 text-xs">
                {t}
              </p>
            ))}
            <div className="grid grid-cols-2 gap-2">
              <button disabled={saved || !s.yieldG} onClick={moka.save} className={button}>
                {saved ? L('已保存到实验室', 'Saved to Lab') : L('保存本壶', 'Save Pot')}
              </button>
              <button
                onClick={openLab}
                className={`${button} flex justify-center gap-1 bg-amber-500 text-espresso-950`}
              >
                <FlaskConical size={15} />
                {L('摩卡壶实验', 'Moka Lab')}
              </button>
            </div>
            <button onClick={moka.reset} className={`${button} w-full`}>
              {L('再煮一壶', 'Brew Another Pot')}
            </button>
          </section>
        ) : (
          <section className={`${panel} space-y-3`}>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                <Flame size={16} />
                {difficulty === 'high' ? L('炉火调节', 'Stove Heat') : `${L('炉火', 'Heat')} ${s.heat}%`}
              </span>
              <span className="text-crema-400">{L('4× 模拟时间', '4× Sim Speed')}</span>
              <button className="flex gap-1 items-center text-amber-200" onClick={guide}>
                <BookOpen size={14} />
                {L('操作说明', 'Guide')}
              </button>
            </div>
            <input
              className="block w-full"
              aria-label={L('摩卡壶火力', 'Moka stove heat')}
              type="range"
              min={0}
              max={100}
              step={5}
              value={s.heat}
              onChange={(e) => moka.changeHeat(+e.target.value)}
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 35, 60, 90].map((h, i) => (
                <button
                  key={h}
                  onClick={() => moka.changeHeat(h)}
                  aria-pressed={s.heat === h}
                  className={`${button} px-1 ${s.heat === h ? 'bg-amber-500/20 text-amber-200 border-amber-400/60' : 'text-crema-300'}`}
                >
                  {[L('关火', 'Off'), L('小火', 'Low'), L('中火', 'Med'), L('大火', 'High')][i]}{difficulty !== 'high' && ` ${h}%`}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={idle ? moka.start : s.yieldG > 0 ? moka.finish : moka.reset}
                className={`${button} flex-1 bg-amber-500 text-espresso-950`}
              >
                {idle
                  ? L('点火加热', 'Ignite Burner')
                  : s.yieldG > 0
                    ? L('离火收杯', 'Pull Off Heat')
                    : L('停止加热', 'Stop Heating')}
              </button>
              {!idle && (
                <button onClick={moka.reset} className={`${button} inline-flex items-center gap-1`}>
                  <RotateCcw size={14} />
                  {L('重置', 'Reset')}
                </button>
              )}
            </div>
          </section>
        )}
        {moka.error && (
          <p role="alert" className="text-red-300 text-xs">
            {moka.error}
          </p>
        )}
        <div className={`${panel} space-y-3 text-xs`}>
          <button
            type="button"
            onClick={() => setParamsExpanded((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <strong className="truncate text-crema-200">
              {paramsExpanded
                ? L('摩卡壶配方', 'Moka Recipe')
                : `${beanDisp.shortName} · ${c.dose}g / ${c.water}g · ${c.grind}µm · ${c.startTemp}°C`}
            </strong>
            <span className="inline-flex items-center gap-1.5 text-crema-400 shrink-0">
              <span>{idle ? L('三杯份 · 点火后锁定', '3-Cup · Locks on start') : L('已锁定', 'Locked')}</span>
              {paramsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </button>
          {paramsExpanded && (
            <fieldset disabled={!idle} className="space-y-3">
              <select
                aria-label={L('摩卡壶咖啡豆', 'Moka Coffee Bean')}
                className="w-full rounded-lg bg-espresso-950 border border-crema-500/20 p-2 disabled:opacity-60"
                value={c.beanId}
                onChange={(e) => moka.setConfig({ ...c, beanId: e.target.value })}
              >
                {BEAN_PROFILES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {getBeanDisplay(b, locale).name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-4">
                {ranges.map(([key, label, unit, min, max, step]) => (
                  <label key={key} className="min-w-0 text-crema-300">
                    {label}
                    <span className="float-right font-mono text-crema-100">
                      {c[key]} {unit}
                    </span>
                    <input
                      className="w-full mt-2 disabled:opacity-50"
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={c[key]}
                      onChange={(e) => moka.setConfig({ ...c, [key]: +e.target.value })}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      </div>
    </div>
  );
}
