import React from 'react';
import { Coffee, FlaskConical, Volume2, VolumeX, Gauge, HelpCircle, Flame } from 'lucide-react';
import type { QualityLevel } from '../../core/types';

export type AppMode = 'brewing' | 'espresso' | 'moka' | 'lab';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (m: AppMode) => void;
  quality: QualityLevel;
  onQualityChange: (q: QualityLevel) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenGuide: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  onModeChange,
  quality,
  onQualityChange,
  soundEnabled,
  onToggleSound,
  onOpenGuide,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-crema-500/15 bg-espresso-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-2 sm:px-5 h-14 flex items-center justify-between gap-1 sm:gap-2">
        {/* Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden min-[360px]:flex w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 items-center justify-center shadow-lg shadow-amber-900/40 shrink-0">
            <Coffee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-espresso-950" />
          </div>
          <div className="leading-tight hidden md:block">
            <div className="text-xs sm:text-sm font-bold tracking-tight text-crema-100 whitespace-nowrap">PourLab</div>
            <div className="text-[10px] text-crema-400 hidden sm:block whitespace-nowrap">咖啡萃取与风味实验室</div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex items-center rounded-xl bg-espresso-900 p-0.5 sm:p-1 border border-crema-500/20 shrink-0">
          <button
            type="button"
            onClick={() => onModeChange('brewing')}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'brewing'
                ? 'bg-amber-500 text-espresso-950 shadow'
                : 'text-crema-300 hover:text-crema-100'
            }`}
          >
            <Coffee className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
            <span className="sm:hidden">手冲</span>
            <span className="hidden sm:inline">手冲 V60</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('espresso')}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'espresso'
                ? 'bg-amber-500 text-espresso-950 shadow'
                : 'text-crema-300 hover:text-crema-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
            <span className="sm:hidden">意式</span>
            <span className="hidden sm:inline">手压浓缩</span>
          </button>
          <button type="button" onClick={() => onModeChange('moka')}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'moka' ? 'bg-amber-500 text-espresso-950 shadow' : 'text-crema-300 hover:text-crema-100'
            }`}>
            <svg className="hidden sm:inline" width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinejoin="round"><path d="M3 5h14l-3 9 2 7H4l2-7zM6 14h8M4 5l6-3 6 3M17 6h4l-2 7"/></svg>
            摩卡壶
          </button>
          <button
            type="button"
            onClick={() => onModeChange('lab')}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition ${
              mode === 'lab'
                ? 'bg-amber-500 text-espresso-950 shadow'
                : 'text-crema-300 hover:text-crema-100'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
            <span className="sm:hidden">实验</span>
            <span className="hidden sm:inline">实验室</span>
          </button>
        </div>

        {/* Right Controls: Help Guide, Quality & Sound */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-[11px] font-medium whitespace-nowrap transition shrink-0"
            title="新手操作说明"
            aria-label="新手操作说明"
          >
            <HelpCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden md:inline">新手说明</span>
          </button>

          <div
            className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-xl bg-espresso-900 border border-crema-500/15 text-[11px] text-crema-300 whitespace-nowrap"
            title="画质等级（不影响物理模拟精度）"
          >
            <Gauge className="w-3.5 h-3.5 text-amber-400 hidden sm:block shrink-0" />
            <select
              value={quality}
              onChange={(e) => onQualityChange(e.target.value as QualityLevel)}
              className="bg-transparent text-crema-200 focus:outline-none cursor-pointer text-[11px] whitespace-nowrap"
              aria-label="画质等级"
            >
              <option value="high" className="bg-espresso-900">
                高画质
              </option>
              <option value="medium" className="bg-espresso-900">
                中画质
              </option>
              <option value="low" className="bg-espresso-900">
                低画质
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className={`p-1.5 sm:p-2 rounded-xl border transition shrink-0 ${
              soundEnabled
                ? 'bg-amber-600/20 border-amber-500/40 text-amber-300'
                : 'bg-espresso-900 border-crema-500/15 text-crema-400 hover:text-crema-200'
            }`}
            title={soundEnabled ? '关闭水流音效' : '开启水流音效'}
            aria-label="切换音效"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
