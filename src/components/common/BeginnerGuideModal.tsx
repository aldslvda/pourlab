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

export type GuideTab = 'v60' | 'espresso' | 'moka';

interface BeginnerGuideModalProps {
  initialTab?: GuideTab;
  onClose: () => void;
}

export const BeginnerGuideModal: React.FC<BeginnerGuideModalProps> = ({
  initialTab = 'v60',
  onClose,
}) => {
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
                <h2 className="text-sm sm:text-base font-bold text-crema-100">30 秒新手操作指南</h2>
                <p className="text-[11px] text-crema-400">零基础也能轻松冲出 S 级黄金杯</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-crema-400 hover:bg-espresso-800 hover:text-crema-100 transition"
              aria-label="关闭说明"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* V60 / Espresso Guide Tabs */}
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
              手冲 V60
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
              手压意式
            </button>
            <button type="button" onClick={() => setTab('moka')}
              className={`rounded-lg text-xs font-semibold ${tab === 'moka' ? 'bg-amber-500 text-espresso-950' : 'text-crema-300'}`}>摩卡壶</button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div key={tab} className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-crema-200 leading-relaxed">
          {tab === 'moka' ? (
            <section className="space-y-4 text-sm leading-relaxed">
              <h3 className="font-bold text-amber-300">第一壶：看出液，调火力，选好离火时机</h3>
              <p><strong>① 中火起步。</strong>先保留默认配方，点「点火加热」。游戏时间按 4 倍速运行，壶身透视可以看到上下壶液面。</p>
              <p><strong>② 出液后转小火。</strong>看到咖啡从中柱流出，点「小火 35%」。温度不会立刻下降，等几秒再微调，尽量保持细流。</p>
              <p><strong>③ 接近目标就收杯。</strong>看上壶液重，接近目标时点「离火收杯」。没等到出液就停火，或持续大火煮到喷溅，都会影响得分。</p>
              <p className="text-crema-400">在「摩卡壶实验」里查看首滴时间、温度和流速。试着只改变起始水温，看看下一壶快了多少。数值是游戏模拟，并非实测。</p>
            </section>
          ) : tab === 'v60' ? (
            <>
              {/* V60 Step 1 */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300 text-xs">
                  <Hand className="w-4 h-4 shrink-0" />
                  <span>第一步：怎么控制注水？</span>
                </div>
                <ul className="space-y-1.5 text-crema-200/90">
                  <li>
                    <span className="text-amber-200 font-medium">📱 手机玩家：</span>
                    直接<strong>按住滤杯画布拖动</strong>即可绕圈注水（落水点会显示在手指上方，不会遮挡视线）；也可以按住下方橙色的<strong>「按住单手注水」</strong>按钮轻松注水。
                  </li>
                  <li>
                    <span className="text-amber-200 font-medium">💻 电脑玩家：</span>
                    在滤杯上<strong>按住鼠标左键</strong>慢慢画同心圆；<strong>滚动鼠标滚轮</strong>或拖动流速滑块可实时调节水流快慢。
                  </li>
                </ul>
              </section>

              {/* V60 Step 2 */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300 text-xs">
                  <Timer className="w-4 h-4 shrink-0" />
                  <span>第二步：跟着三段黄金节奏冲</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">闷蒸排气（0:00 – 0:35 · 约 45g）</div>
                      <div className="text-crema-300 text-[11px]">
                        先轻柔绕圈注入约 45g 热水把干粉全部打湿，然后<strong>松手等待约 30 秒</strong>让咖啡冒气泡排出 CO₂，这一步能让后面萃取更均匀。
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">画圈注水（0:35 – 1:50 · 至目标水量 240g）</div>
                      <div className="text-crema-300 text-[11px]">
                        按顶部提示分段注水，尽量在<strong>滤杯内侧虚线圆圈内</strong>平稳画圈。<strong>不要冲到最外圈滤纸壁</strong>，否则会产生红色告警的「旁路水」，把咖啡稀释变淡。
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">自然滤干（约 2:20 – 2:35 自动出杯）</div>
                      <div className="text-crema-300 text-[11px]">
                        注满目标水量后松手，静待咖啡液滴完就会自动弹出杯测评分；也可以随时点击绿色<strong>「完成」</strong>提前结束。
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* V60 Step 3 */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300 text-xs">
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span>第三步：手冲调味道口诀</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-amber-300 mb-0.5">🍋 觉得太酸 / 偏淡（欠萃）</div>
                    <div className="text-crema-300">
                      把<strong>研磨度调细</strong>（数值变小），或把<strong>水温调高 1–2°C</strong>，放慢水流延长萃取。
                    </div>
                  </div>
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-orange-300 mb-0.5">🍫 觉得太苦 / 发涩（过萃）</div>
                    <div className="text-crema-300">
                      把<strong>研磨度调粗</strong>（数值变大），或把<strong>水温调低 1–2°C</strong>，水流更轻柔些。
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-crema-400 pt-0.5 space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Droplets className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">手冲 TDS（浓度）</strong>：黄金区间{' '}
                      <span className="font-mono text-emerald-300">1.15% – 1.45%</span>
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">萃取率 EY</strong>：黄金区间{' '}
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
                  <strong>进阶彩蛋：</strong>点击画布右上角 <strong>👁️ 粉床透视</strong> 可实时看滤杯内部萃取热力；冲完去 <strong>「实验室」</strong> 还能点击粉床格子查温度/萃取率，并与同豆种黄金基准做 A/B 对比。
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Espresso Step 1 */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300 text-xs">
                  <Gauge className="w-4 h-4 shrink-0" />
                  <span>第一步：怎么控制手压拉杆（0–11 Bar）？</span>
                </div>
                <ul className="space-y-1.5 text-crema-200/90">
                  <li>
                    <span className="text-amber-200 font-medium">🎯 推荐新手方式（快捷档位 + 推杆）：</span>
                    直接点击下方 <strong>「2.5 预浸」→「9 Bar」→「6 尾段」→「0 泄压」</strong> 按钮，或平滑拖动压力滑块，单手就能拉出漂亮的拉杆曲线。
                  </li>
                  <li>
                    <span className="text-amber-200 font-medium">💪 进阶拟真手感（直接拉画布压杆）：</span>
                    在画布上<strong>按住并向下拖动</strong>胡桃木拉杆施压，拉得越低压力越大（松手会自动泄压归零，还原 Flair 58 真实机械手感）。
                  </li>
                </ul>
              </section>

              {/* Espresso Step 2 */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300 text-xs">
                  <Timer className="w-4 h-4 shrink-0" />
                  <span>第二步：3 步拉出丰厚黄金油脂（推荐 18g → 36g）</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">低压预浸泡（0 – 7 秒 · 2–3 Bar 黄区）</div>
                      <div className="text-crema-300 text-[11px]">
                        先稳在 <strong>2.5 Bar</strong> 约 6–8 秒，等上方<strong>粉饼浸润度达到 90%+</strong> 甚至见底液再加压。这一步能大幅降低通道效应！
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">平稳拉升峰值（8 – 20 秒 · 8–9 Bar 绿区）</div>
                      <div className="text-crema-300 text-[11px]">
                        平滑加压至 <strong>9 Bar</strong>，观察无底手柄下方汇成蜂蜜般的「老鼠尾」液柱，杯中开始积累厚实的黄金油脂（Crema）。
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <div className="font-semibold text-crema-100">尾段顺势降压收杯（20 – 32 秒 · 5–6 Bar）</div>
                      <div className="text-crema-300 text-[11px]">
                        后半段粉饼阻力变小，缓慢减压到 <strong>6 Bar → 4.5 Bar</strong> 防止尾段过萃发苦；到达目标液重（36g）后点 <strong>「0 泄压」</strong> 或点绿色<strong>「收杯」</strong>出分！
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Espresso Step 3: Dial-in & Pitfalls */}
              <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-sky-300 text-xs">
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span>第三步：意式调磨口诀 & 避坑提醒</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-amber-300 mb-0.5">⚡ 流速太快 / 尖酸（&lt;22秒满杯）</div>
                    <div className="text-crema-300">
                      说明粉太粗：<strong>调细研磨 15–20µm</strong>（数值变小），或把压粉力度调成「标准/重」。
                    </div>
                  </div>
                  <div className="rounded-xl bg-espresso-900/90 p-2.5 border border-crema-500/10">
                    <div className="font-semibold text-orange-300 mb-0.5">🧱 堵粉滴不动 / 发苦（&gt;38秒）</div>
                    <div className="text-crema-300">
                      说明粉太细：<strong>调粗研磨 15–25µm</strong>（数值变大），或尝试 6 Bar Turbo 曲线。
                    </div>
                  </div>
                </div>

                {/* Crucial physics warning */}
                <div className="flex items-start gap-2 rounded-xl bg-red-950/50 border border-red-500/30 p-2.5 text-[11px] text-red-200">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>拉杆大忌（防通道效应）：</strong>萃取中途<strong>切勿泄压归零后再次猛压</strong>，也不要高频来回抖杆或超过 <strong>10 Bar</strong> 红区，否则粉饼移位开裂会导致无底手柄乱喷且控压稳定度大幅扣分！
                  </div>
                </div>

                <div className="text-[11px] text-crema-400 space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Droplets className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">意式 TDS（浓度）</strong>：黄金区间{' '}
                      <span className="font-mono text-emerald-300">8.0% – 11.5%</span>（约为手冲浓度的 7–8 倍）
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>
                      <strong className="text-crema-200">萃取率 EY</strong>：黄金区间{' '}
                      <span className="font-mono text-amber-300">18% – 22%</span>，粉液比经典为 <span className="font-mono text-crema-200">1:2</span>
                    </span>
                  </p>
                </div>
              </section>

              <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-[11px] text-amber-100">
                <Eye className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                <div>
                  <strong>进阶彩蛋：</strong>点画布右上角 <strong>👁️ 粉饼透视</strong> 可实时观察 58mm 粉饼内部的浸润推进、萃取均匀度与红色通道裂纹；跟着右侧曲线里的<strong>金色虚线</strong>压杆就能轻松冲出 S 级浓缩！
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
            懂了，返回游戏
          </button>
        </div>
      </div>
    </div>
  );
};
