import React from 'react';
import {
  BookOpen,
  Droplets,
  Eye,
  FlaskConical,
  Hand,
  Sliders,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';

interface BeginnerGuideModalProps {
  onClose: () => void;
}

export const BeginnerGuideModal: React.FC<BeginnerGuideModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl bg-espresso-900 border border-crema-500/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-crema-500/15 bg-espresso-950/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-crema-100">30 秒新手手冲指南</h2>
              <p className="text-[11px] text-crema-400">零基础也能冲出 SCA 黄金杯（S 级）</p>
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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-crema-200 leading-relaxed">
          {/* 1. How to pour */}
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

          {/* 2. 3-step golden rhythm */}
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

          {/* 3. Plain-language glossary & tuning tips */}
          <section className="rounded-2xl bg-espresso-950/70 border border-crema-500/15 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-sky-300 text-xs">
              <Sliders className="w-4 h-4 shrink-0" />
              <span>第三步：小白也能秒懂的调味道口诀</span>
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
                  <strong className="text-crema-200">TDS（浓度）</strong>：喝起来浓不浓，黄金区间{' '}
                  <span className="font-mono text-emerald-300">1.15% – 1.45%</span>
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span>
                  <strong className="text-crema-200">萃取率 EY</strong>：咖啡粉泡出的风味比例，黄金区间{' '}
                  <span className="font-mono text-amber-300">18% – 22%</span>
                </span>
              </p>
            </div>
          </section>

          {/* 4. Fun extras */}
          <div className="flex items-start gap-2 rounded-2xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-[11px] text-amber-100 space-y-1">
            <div className="flex items-center gap-1 shrink-0 mt-0.5 text-amber-300">
              <Eye className="w-3.5 h-3.5" />
              <FlaskConical className="w-3.5 h-3.5" />
            </div>
            <div className="space-y-1">
              <div>
                <strong>进阶彩蛋：</strong>冲煮时点画布右上角 <strong>👁️ 粉床/粉饼透视</strong> 可实时看内部热力；冲完去 <strong>「实验室」</strong> 看粉床剖面、风味雷达与 A/B 对比。
              </div>
              <div>
                <strong>🔥 手压浓缩玩法：</strong>切到顶部 <strong>「手压浓缩 / 意式」</strong>，先按 <strong>2.5 Bar 预浸泡</strong> 6–8 秒润透粉饼，再拉到 <strong>9 Bar</strong> 压出黄金油脂，后段缓降至 <strong>6 Bar</strong> 收尾即可冲出 S 级意式！
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-crema-500/15 bg-espresso-950/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-espresso-950 shadow-lg shadow-amber-900/30 active:scale-[0.99] transition"
          >
            懂了，开始冲第一杯！
          </button>
        </div>
      </div>
    </div>
  );
};
