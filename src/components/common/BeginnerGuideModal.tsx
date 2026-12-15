import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Coffee,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  Gauge,
  Hand,
  Sliders,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/locale';

export type GuideTab = 'v60' | 'espresso' | 'moka';

interface BeginnerGuideModalProps {
  initialTab?: GuideTab;
  onClose: () => void;
}

export const BeginnerGuideModal: React.FC<BeginnerGuideModalProps> = ({
  initialTab = 'v60',
  onClose,
}) => {
  const { L } = useI18n();
  const [tab, setTab] = useState<GuideTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl bg-espresso-900 border border-crema-500/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Tab Switcher */}
        <div className="px-5 pt-4 pb-3 border-b border-crema-500/15 bg-espresso-950/60 shrink-0 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-crema-100">
                  {L('30 秒新手操作指南', '30-Second Quick Start Guide')}
                </h2>
                <p className="text-[11px] text-crema-400">
                  {L('零基础也能轻松冲出 S 级黄金杯', 'Brew an S-grade Golden Cup on your first try')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-crema-400 hover:bg-espresso-800 hover:text-crema-100 transition"
              aria-label={L('关闭说明', 'Close guide')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-espresso-900 p-1 border border-crema-500/20">
            <button
              type="button"
              onClick={() => setTab('v60')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === 'v60'
                  ? 'bg-amber-500 text-espresso-950 shadow'
                  : 'text-crema-300 hover:text-crema-100'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" />
              {L('手冲 V60', 'V60 Pour')}
            </button>
            <button
              type="button"
              onClick={() => setTab('espresso')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === 'espresso'
                  ? 'bg-amber-500 text-espresso-950 shadow'
                  : 'text-crema-300 hover:text-crema-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              {L('手压意式', 'Espresso')}
            </button>
            <button
              type="button"
              onClick={() => setTab('moka')}
              className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === 'moka'
                  ? 'bg-amber-500 text-espresso-950 shadow'
                  : 'text-crema-300 hover:text-crema-100'
              }`}
            >
              {L('摩卡壶', 'Moka Pot')}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          key={tab}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-crema-200 leading-relaxed"
        >
          {tab === 'moka' ? (
            <section className="space-y-3.5 text-xs sm:text-sm leading-relaxed">
              <h3 className="font-bold text-amber-300">
                {L(
                  '第一壶：看出液，调火力，选好离火时机',
                  'First Pot: Watch the flow, dial down heat, pull off before sputtering'
                )}
              </h3>
              <p>
                <strong>{L('① 中火起步。', '1. Start on Medium Heat. ')}</strong>
                {L(
                  '先保留默认配方，点「点火加热」。游戏时间按 4 倍速运行，壶身透视可以看到上下壶液面。',
                  'Keep the default recipe and press "Ignite". Simulation runs at 4× speed; toggle Cutaway to watch water and coffee move between chambers.'
                )}
              </p>
              <p>
                <strong>{L('② 出液后转小火。', '2. Drop to Low Heat on First Drops. ')}</strong>
                {L(
                  '看到咖啡从中柱流出，点「小火 35%」。温度不会立刻下降，等几秒再微调，尽量保持细流；尾段甚至可以直接点「关火 0%」靠余温压完。',
                  'As soon as coffee emerges from the chimney, switch to "Low 35%". Thermal inertia takes a few seconds—you can even hit "Off 0%" near the end to coast on residual heat.'
                )}
              </p>
              <p>
                <strong>{L('③ 接近目标就收杯。', '3. Pull Off Heat Near Target. ')}</strong>
                {L(
                  '看上壶液重，接近目标时点「离火收杯」。没等到出液就停火，或持续大火煮到喷溅，都会影响得分。',
                  'Watch the upper chamber weight and press "Pull Off Heat" near target. Cutting too early or letting it sputter violently will hurt your cup score.'
                )}
              </p>
              <p className="text-crema-400 text-xs">
                {L(
                  '在「摩卡壶实验」里查看首滴时间、温度和流速。试着只改变起始水温，看看下一壶快了多少。数值为游戏模拟，并非实测。',
                  'Open Lab → Moka Pot to inspect first-drop timing, boiler temp, and flow curves against S-grade references. Try changing only starting water temp!'
                )}
              </p>
            </section>
          ) : tab === 'v60' ? (
            <>
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300 text-xs">
                  <Hand className="w-4 h-4 shrink-0" />
                  <span>{L('第一步：怎么控制注水？', 'Step 1: How to Pour')}</span>
                </div>
                <ul className="space-y-1.5 text-crema-200/90">
                  <li>
                    <span className="text-amber-200 font-medium">{L('📱 手机玩家：', '📱 Mobile: ')}</span>
                    {L(
                      '直接按住滤杯画布拖动即可绕圈注水（落水点会显示在手指上方，不会遮挡视线）；也可以按住下方橙色的「按住单手注水」按钮轻松注水。',
                      'Touch and drag on the dripper to pour in circles (the reticle offsets above your finger), or press & hold the orange "Hold to Pour" button.'
                    )}
                  </li>
                  <li>
                    <span className="text-amber-200 font-medium">{L('💻 电脑玩家：', '💻 Desktop: ')}</span>
                    {L(
                      '在滤杯上按住鼠标左键慢慢画同心圆；滚动鼠标滚轮或拖动流速滑块可实时调节水流快慢。',
                      'Hold left-click and spiral gently over the coffee bed. Scroll the mouse wheel or use the slider to adjust pour rate (g/s).'
                    )}
                  </li>
                </ul>
              </section>

              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300 text-xs">
                  <Timer className="w-4 h-4 shrink-0" />
                  <span>{L('第二步：跟着三段黄金节奏冲', 'Step 2: The 3-Stage Golden Rhythm')}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('闷蒸排气（0:00 – 0:35 · 约 45g）', 'Bloom & Degas (0:00 – 0:35 · ~45g)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '先轻柔绕圈注入约 45g 热水把干粉全部打湿，然后松手等待约 30 秒让咖啡冒气泡排出 CO₂，这一步能让后面萃取更均匀。',
                          'Wet all grounds with ~45g water and pause ~30s for CO₂ bubbles to escape—this unlocks even extraction.'
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('画圈注水（0:35 – 1:50 · 至目标水量 240g）', 'Spiral Pour (0:35 – 1:50 · to 240g)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '按顶部提示分段注水，尽量在滤杯内侧虚线圆圈内平稳画圈。不要冲到最外圈滤纸壁，否则会产生红色告警的「旁路水」，把咖啡稀释变淡。',
                          'Pour in smooth spirals inside the dashed ring. Avoid hitting the outer paper wall, which causes red bypass warnings and weakens the cup.'
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('自然滤干（约 2:20 – 2:35 自动出杯）', 'Drawdown (~2:20 – 2:35 auto-finish)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '注满目标水量后松手，静待咖啡液滴完就会自动弹出杯测评分；也可以随时点击绿色「完成」提前结束。',
                          'Release once you hit target weight and wait for drawdown to finish—or tap "Finish" anytime.'
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300 text-xs">
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span>{L('第三步：手冲调味道口诀', 'Step 3: Quick Dial-In Cheat Sheet')}</span>
                </div>
                <p>{L('定点大水流会冲出凹坑。积水超过 8g 时点「🌀 轻摇整平」洗回挂壁粉；频繁摇动会让滤干变慢。','A strong stationary pour digs a crater. With over 8g of free water, tap 🌀 Swirl to level the bed and rinse the walls. Repeated swirls slow drainage.')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-amber-300 mb-0.5">
                      {L('🍋 觉得太酸 / 偏淡（欠萃）', '🍋 Too Sour / Weak (Under)')}
                    </div>
                    <div className="text-crema-300">
                      {L(
                        '把研磨度调细（数值变小），或把水温调高 1–2°C，放慢水流延长萃取。',
                        'Grind finer (lower µm), raise water temp 1–2°C, or pour slower.'
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-orange-300 mb-0.5">
                      {L('🍫 觉得太苦 / 发涩（过萃）', '🍫 Too Bitter / Dry (Over)')}
                    </div>
                    <div className="text-crema-300">
                      {L(
                        '把研磨度调粗（数值变大），或把水温调低 1–2°C，水流更轻柔些。',
                        'Grind coarser (higher µm), lower water temp 1–2°C, and pour gentler.'
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-crema-400 pt-0.5 space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Droplets className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">{L('手冲 TDS（浓度）', 'Filter TDS (Strength)')}</strong>:{' '}
                      <span className="font-mono text-emerald-300">1.15% – 1.45%</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">{L('萃取率 EY', 'Extraction Yield (EY)')}</strong>:{' '}
                      <span className="font-mono text-amber-300">18% – 22%</span>
                    </span>
                  </p>
                </div>
              </section>

              <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-[11px] text-amber-100">
                <div className="flex items-center gap-1 shrink-0 mt-0.5 text-amber-300">
                  <Eye className="w-3.5 h-3.5" />
                  <FlaskConical className="w-3.5 h-3.5" />
                </div>
                <div>
                  {L(
                    '进阶彩蛋：点击画布右上角 👁️ 粉床透视 可实时看滤杯内部萃取热力；冲完去「实验室」还能点击粉床格子查温度/萃取率，并与同豆种黄金基准做 A/B 对比。',
                    'Pro Tip: Toggle 👁️ Bed X-Ray on the canvas to watch live extraction, then open Lab to inspect individual bed cells and run A/B comparisons.'
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300 text-xs">
                  <Gauge className="w-4 h-4 shrink-0" />
                  <span>{L('第一步：怎么控制手压拉杆（0–11 Bar）？', 'Step 1: How to Control the Lever (0–11 Bar)')}</span>
                </div>
                <ul className="space-y-1.5 text-crema-200/90">
                  <li>
                    <span className="text-amber-200 font-medium">
                      {L('🎯 推荐新手方式（快捷档位 + 推杆）：', '🎯 Easy Control (Presets + Slider): ')}
                    </span>
                    {L(
                      '直接点击下方「2.5 预浸」→「9 Bar」→「6 尾段」→「0 泄压」按钮，或平滑拖动压力滑块，单手就能拉出漂亮的拉杆曲线。',
                      'Tap "2.5 Pre-inf" → "9 Bar" → "6 Taper" → "0 Vent", or slide the pressure bar smoothly with one hand.'
                    )}
                  </li>
                  <li>
                    <span className="text-amber-200 font-medium">
                      {L('💪 进阶拟真手感（直接拉画布压杆）：', '💪 Direct Lever Feel (Canvas Drag): ')}
                    </span>
                    {L(
                      '在画布上按住并向下拖动胡桃木拉杆施压，拉得越低压力越大（松手会自动泄压归零，还原 Flair 58 真实机械手感）。',
                      'Drag downward directly on the canvas to pull the walnut lever arm (releasing vents back to 0 Bar, just like a Flair 58).'
                    )}
                  </li>
                </ul>
              </section>

              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300 text-xs">
                  <Timer className="w-4 h-4 shrink-0" />
                  <span>{L('第二步：3 步拉出丰厚黄金油脂（推荐 18g → 36g）', 'Step 2: 3-Step Lever Profile (18g → 36g)')}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('低压预浸泡（0 – 7 秒 · 2–3 Bar 黄区）', 'Pre-Infusion (0–7s · 2–3 Bar Amber Zone)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '先稳在 2.5 Bar 约 6–8 秒，等上方粉饼浸润度达到 90%+ 甚至见底液再加压。这一步能大幅降低通道效应！',
                          'Hold 2.5 Bar for 6–8s until puck saturation reaches 90%+ before ramping. This prevents channeling.'
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('平稳拉升峰值（8 – 20 秒 · 8–9 Bar 绿区）', 'Peak Extraction (8–20s · 8–9 Bar Green Zone)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '平滑加压至 9 Bar，观察无底手柄下方汇成蜂蜜般的「老鼠尾」液柱，杯中开始积累厚实的黄金油脂（Crema）。',
                          'Ramp smoothly to 9 Bar and watch the bottomless portafilter coalesce into a syrupy mouse-tail stream with thick crema.'
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">
                        {L('尾段顺势降压收杯（20 – 32 秒 · 5–6 Bar）', 'Declining Taper (20–32s · 5–6 Bar)')}
                      </div>
                      <div className="text-crema-300 text-[11px]">
                        {L(
                          '后半段粉饼阻力变小，缓慢减压到 6 Bar → 4.5 Bar 防止尾段过萃发苦；到达目标液重（36g）后点「0 泄压」或绿色「收杯」出分！',
                          'As the puck erodes, ease pressure down to 6 → 4.5 Bar to keep the finish sweet. Stop at 36g via "0 Vent" or "Finish".'
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300 text-xs">
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span>{L('第三步：意式调磨口诀 & 避坑提醒', 'Step 3: Espresso Dial-In & Pitfalls')}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-amber-300 mb-0.5">
                      {L('⚡ 流速太快 / 尖酸（<22秒满杯）', '⚡ Gusher / Sour (<22s)')}
                    </div>
                    <div className="text-crema-300">
                      {L(
                        '说明粉太粗：调细研磨 15–20µm（数值变小），或把压粉力度调成「标准/重」。',
                        'Grind 15–20µm finer or increase tamp firmness.'
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-orange-300 mb-0.5">
                      {L('🧱 堵粉滴不动 / 发苦（>38秒）', '🧱 Choking / Bitter (>38s)')}
                    </div>
                    <div className="text-crema-300">
                      {L(
                        '说明粉太细：调粗研磨 15–25µm（数值变大），或尝试 6 Bar Turbo 曲线。',
                        'Grind 15–25µm coarser or try the 6 Bar Turbo profile.'
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-red-950/50 border border-red-500/30 p-2.5 text-[11px] text-red-200">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    {L(
                      '拉杆大忌（防通道效应）：萃取中途切勿泄压归零后再次猛压，也不要高频来回抖杆或超过 10 Bar 红区，否则粉饼移位开裂会导致无底手柄乱喷且控压稳定度大幅扣分！',
                      'Avoid Puck Unseating: Never drop pressure to 0 Bar and re-pressurize mid-shot, jerk the lever violently, or spike past 10 Bar—doing so fractures the puck and triggers sprays & heavy penalties!'
                    )}
                  </div>
                </div>

                <div className="text-[11px] text-crema-400 space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Droplets className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">{L('意式 TDS（浓度）', 'Espresso TDS')}</strong>:{' '}
                      <span className="font-mono text-emerald-300">8.0% – 11.5%</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">{L('萃取率 EY', 'Extraction Yield')}</strong>:{' '}
                      <span className="font-mono text-amber-300">18% – 22%</span> (1:2)
                    </span>
                  </p>
                </div>
              </section>

              <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-[11px] text-amber-100">
                <Eye className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                <div>
                  {L(
                    '进阶彩蛋：点画布右上角 👁️ 粉饼透视 可实时观察 58mm 粉饼内部的浸润推进与红色通道裂纹；跟着右侧曲线里的金色虚线压杆就能轻松冲出 S 级浓缩！',
                    'Pro Tip: Toggle 👁️ Puck X-Ray to inspect 58mm saturation and red channeling cracks live—trace the dashed gold guide curve for an S-grade shot!'
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-crema-500/15 bg-espresso-950/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-espresso-950 shadow-lg shadow-amber-900/30 active:scale-[0.99] transition"
          >
            {L('懂了，返回游戏', 'Got it, let’s brew!')}
          </button>
        </div>
      </div>
    </div>
  );
};
