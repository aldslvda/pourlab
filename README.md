<div align="center">

# ☕ PourLab · V60 手冲咖啡物理萃取与风味实验室

**An Interactive V60 Pour-Over Coffee Physics Simulator & Flavor Laboratory**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-d97706?style=for-the-badge&logo=github)](https://aldslvda.github.io/pourlab/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![PWA](https://img.shields.io/badge/PWA-Ready-10b981?style=for-the-badge&logo=pwa&logoColor=white)](#pwa-安装到手机桌面)

👉 **在线试玩（PC & 手机浏览器直开）**：https://aldslvda.github.io/pourlab/

</div>

---

## ✨ 项目简介

**PourLab** 是一款面向咖啡爱好者与手冲入门者的 **Web / PWA 手冲咖啡物理模拟游戏与萃取实验室**。  
它把**真实手冲注水手感**、**蜂窝网格级萃取物理模型**与 **SCA 实验室数据分析**结合在一起——无需真实器材与折光仪，在电脑或手机上即可零成本练习绕圈、闷蒸、调参数，并直观观察粉床内部的温度、水分与萃取均匀度变化。

---

## 🎯 核心特性

### 1. 交互式 V60 手冲台（PC + 手机双端原生适配）
- **统一 Pointer Events 交互**：
  - **PC 端**：按住鼠标左键在滤杯上移动绕圈注水，滚轮实时微调水流速度（2–11 g/s）。
  - **手机竖屏**：专为单手握持设计，支持**手指上方偏移落水准星**（防手指遮挡水流）、顶部悬浮当前步骤提示条，以及底部**单手长按注水**按钮。
- **实时 Canvas 2D 物理动画**：手冲鹅颈壶水流抛物线、CO₂ 闷蒸气泡、热蒸汽、咖啡液滴落、电子秤读数与可切换的**「粉床实时萃取透视」**。
- **Web Audio 合成环境音**：根据水流速度动态变化音调的注水声与滴滤水滴声（支持一键静音）。
- **内置精品豆与经典配方**：
  - 5 款风味迥异的精品咖啡豆：埃塞俄比亚耶加雪菲、哥伦比亚粉红波旁、巴拿马翡翠庄园瑰夏、肯尼亚涅里 AA、巴西喜拉多深烘。
  - 4 套经典手冲方案：Hario 经典三段式、James Hoffmann 脉冲五段法、粕谷哲 4:6 冲煮法、日式一刀流。

### 2. 独立 Web Worker 物理萃取引擎
- **6×8 锥形粉床蜂窝网格**：将 V60 60° 锥形粉床划分为深度 × 径向共 48 个计算单元，独立追踪每个单元的含水量、温度、CO₂ 残留与局部萃取率。
- **核心物理与化学模型**：
  - 达西下渗流速模型（受水柱液位、研磨度、水温黏度、CO₂ 排气阻力与细粉淤堵影响）
  - 滤纸贴壁旁路水（Bypass）检测与实时告警
  - Noyes-Whitney 风格萃取动力学与热量传导/散热模拟
- **确定性固定步长 (`dt = 0.05s`)**：运行在独立 Web Worker 线程，切换 **高 / 中 / 低画质** 仅影响渲染分辨率与粒子数量，**绝不改变最终萃取结果**。

### 3. 实验室深度分析 & A/B 对比
- **SCA 萃取控制图（Brewing Control Chart）**：实时标绘萃取率（EY%）与浓度（TDS%），直观判断是否落入 18–22% / 1.15–1.45% 黄金杯区。
- **实时动态曲线**：支持切换查看「注水/滴滤流速曲线」与「萃取率/粉床温度变化曲线」。
- **V60 粉床剖面热力图**：在「萃取度 / 温度分布 / 含水量」三种视图间自由切换，定位欠萃或过萃区域。
- **5 维风味感官雷达**：动态推演酸质、甜感、苦感、醇厚度、干净度及风味描述词与咖啡师改进建议。
- **IndexedDB 本地存档 & A/B 实验对比**：自动匹配同豆种黄金参考基准，支持将任意两次冲煮的参数、SCA 落点、风味雷达与曲线叠加对比。

---

## 🏗️ 架构设计

核心遵循**「模拟引擎、游戏逻辑、交互界面、渲染层完全解耦」**原则，方便未来扩展多器具或使用 Capacitor 封装为 iOS / Android 原生 App：

```text
src/
├── core/
│   ├── brewing-engine/    # 冲煮状态机（idle → bloom → pouring → drawdown → completed）
│   ├── physics-engine/    # 6×8 锥形粉床物理、达西流速、热传导与萃取动力学
│   ├── flavor-engine/     # 5 维风味感官推演与风味标签生成
│   └── scoring-engine/    # SCA 黄金杯分区、均匀度计算与 S/A/B/C/D 评分反馈
├── equipment/
│   └── v60/               # Hario V60-02 几何与容积反演模型
├── workers/
│   └── simulation.worker.ts # 独立线程固定步长物理循环
├── rendering/
│   ├── canvas/            # Canvas 2D 滤杯、水流、蒸汽与粉床透视渲染器
│   └── audio/             # Web Audio 程序化水流与滴滤音效合成
├── components/
│   ├── brewing/           # 手冲台交互画布、参数控制与步骤引导
│   ├── laboratory/        # SCA 图、流速曲线、粉床热力图、风味雷达、A/B 对比
│   └── common/            # 顶部导航、画质/音效控制、杯测评分弹窗
├── data/
│   ├── beans/             # 精品咖啡豆物理与风味配置
│   └── recipes/           # 经典手冲配方步骤配置
└── storage/
    └── db.ts              # IndexedDB 本地实验持久化与各豆种黄金参考基准
```

---

## 🚀 本地开发与构建

需要 Node.js 18+：

```bash
# 安装依赖
npm install

# 启动本地开发服务器（支持局域网手机同 Wi-Fi 访问）
npm run dev

# 类型检查并构建生产版本
npm run build

# 预览生产构建
npm run preview
```

---

## 📱 PWA 安装到手机桌面

打开 https://aldslvda.github.io/pourlab/ 后：
- **iOS (Safari)**：点击底部 **分享** → **添加到主屏幕**
- **Android (Chrome)**：点击右上角菜单 → **添加到主屏幕 / 安装应用**

安装后即可以全屏独立 App 形态运行并支持离线访问。

---

## 🗺️ 开发路线图

- [x] **V1**：V60 交互式手冲游戏、PC + 手机双端适配、基础杯测评分
- [x] **V2**：Web Worker 萃取物理模拟、实时 TDS / EY%、SCA 控制图、流速与温度曲线
- [x] **V3**：实验室模式、粉床剖面热力图、5 维风味雷达、IndexedDB 本地存档与 A/B 对比
- [ ] **V4**：Three.js 3D 粉床剖面视图、更多器具（摩卡壶 / 法压壶 / AeroPress）、咖啡馆成长与挑战模式

---

<div align="center">
Made with ☕ & TypeScript
</div>
