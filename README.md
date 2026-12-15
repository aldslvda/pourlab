<div align="center">

# ☕ PourLab · 手冲、手压浓缩与摩卡壶实验室

**An Interactive V60 Pour-Over & Manual Lever Espresso & Moka Pot Simulator**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-d97706?style=for-the-badge&logo=github)](https://aldslvda.github.io/pourlab/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![PWA](https://img.shields.io/badge/PWA-Ready-10b981?style=for-the-badge&logo=pwa&logoColor=white)](#pwa-安装到手机桌面)

👉 **在线试玩（PC & 手机浏览器直开）**：https://aldslvda.github.io/pourlab/

</div>

---

## ✨ 项目简介

**PourLab** 是一款面向咖啡爱好者与新手的 **Web / PWA 咖啡物理萃取模拟游戏与风味实验室**。  
它把**真实手冲注水手感**、**Flair / 拉杆风格手压意式控压体验**、**蜂窝网格级萃取物理模型**与 **SCA 实验室数据分析**结合在一起——无需真实器材与折光仪，在电脑或手机上即可零成本练习绕圈、闷蒸、拉杆变压与调磨，并实时透视粉床与粉饼内部的萃取变化。

---

## 🎯 核心特性

### 1. 交互式 V60 手冲台（PC + 手机双端原生适配）
- **统一 Pointer Events 交互**：
  - **PC 端**：按住鼠标左键在滤杯上移动绕圈注水，滚轮实时微调水流速度（2–11 g/s）。
  - **手机竖屏**：支持**手指上方偏移落水准星**（防手指遮挡水流）、画布顶部实时步骤提示条、冲煮时自动折叠锁定参数面板，以及底部**单手长按注水**按钮。
- **小白友好新手指南**：首次进入自动弹出「30 秒新手手冲指南」，随时可点击顶栏 `?` 或画布按钮回看手势、三段节奏与调味道口诀。
- **实时 Canvas 2D 物理动画 & 音效**：手冲鹅颈壶水流抛物线、CO₂ 闷蒸气泡、热蒸汽、咖啡液滴落、电子秤读数、**👁️ 粉床实时萃取透视**，以及基于 Web Audio 的程序化水流与滴滤环境音。
- **内置 6 款精品豆与 4 套经典手冲配方**：
  - 豆种：埃塞俄比亚耶加雪菲、哥伦比亚粉红波旁、巴拿马翡翠庄园瑰夏、肯尼亚涅里 AA、巴西喜拉多深烘、意式拼配（经典奶油可可）。
  - 配方：Hario 经典三段式、James Hoffmann 脉冲五段法、粕谷哲 4:6 冲煮法、日式一刀流。

### 2. 手压意式浓缩台（Flair 58 / 拉杆机风格 · V4 已先行上线）
- **真实直压拉杆控压（0–11 Bar）**：
  - 支持在画布上**直接按住上下拖动胡桃木压杆**（松手自然泄压），也提供**压力推杆 + 4 档快捷按钮**（`0 泄压` / `2.5 预浸` / `6 尾段` / `9 Bar`）单手轻松拉出经典曲线。
- **硬核意式物理模型**：
  - 模拟 **58mm 粉饼预浸泡浸润（Pre-Infusion）**、**达西高压渗透**、**粉饼侵蚀（Puck Erosion）**、**通道效应（Channeling）**、**过细堵粉（Choking）** 与 **黄金油脂（Crema mm）** 生成。
  - **无底手柄（Bottomless Portafilter）可视化**：均衡萃取呈现蜂蜜般虎斑老鼠尾液柱，发生通道效应时实时喷溅飞溅；支持开启 **👁️ 58mm 粉饼透视**。
- **3 套压力曲线参考 & 实时双曲线**：内置「经典拉杆衰减曲线 (Lever)」、「标准 9 Bar 平压」、「现代 6 Bar Turbo Shot」，实时叠加目标参考虚线、实测压力（Bar）与流速（g/s），收杯后生成意式专属杯测评分与调磨建议。

### 摩卡壶 · 炉火与出液实验

选择咖啡豆，调整粉量、水量、研磨度和起始水温。用中火加热，第一滴咖啡出现后转小火，接近目标液重时离火收杯。模拟时间为 4 倍速，壶身透视展示水与咖啡的流动。

进入 **实验室 → 摩卡壶实验**，可以把同一款豆子的两壶咖啡叠加对比，查看火力、下壶温度、出液速度和累计出液量。参考壶由同一游戏模型生成，评分与风味仅用于模拟练习，不代表实测结果。

### 3. 独立 Web Worker 物理萃取引擎
- **多器具 Worker 架构**：V60 粉床（`6×8` 锥形单元）与意式粉饼（`4×8` 圆柱单元）均在独立 Web Worker 线程以确定性固定步长 `dt = 0.05s` 运行。
- **画质与物理完全解耦**：切换 **高 / 中 / 低画质** 仅调整渲染分辨率与粒子预算，**绝不改变最终萃取结果**。

### 4. 实验室深度分析 & 同豆种 A/B 对比
- **SCA 萃取控制图（Brewing Control Chart）**：实时标绘萃取率（EY%）与浓度（TDS%），直观定位 18–22% / 1.15–1.45% 黄金杯区。
- **实时动态曲线**：支持切换查看「注水/滴滤流速曲线」与「萃取率/粉床温度变化曲线」。
- **可交互 V60 粉床剖面热力图**：支持「萃取度（完整 5 档色阶）/ 温度分布 / 含水量」切换，**悬停或点击任意粉床格子**可查看该层/圈的精确局部萃取率、温度与含水量。
- **5 维风味感官雷达 & IndexedDB A/B 对比**：内置全部 6 款豆种的官方黄金参考基准，对照组自动匹配当前冲煮的同款豆种，支持任意两次实验的参数、SCA 落点、风味雷达与曲线叠加对比。

---

## 🏗️ 架构设计

核心遵循**「模拟引擎、游戏逻辑、交互界面、渲染层完全解耦」**原则，方便持续扩展多器具或通过 Capacitor 封装为 iOS / Android 原生 App：

```text
src/
├── core/
│   ├── brewing-engine/    # V60 冲煮状态机（idle → bloom → pouring → drawdown → completed）
│   ├── physics-engine/    # V60 6×8 锥形粉床物理、达西流速、热传导与萃取动力学
│   ├── espresso-engine/   # 手压意式 0–11 Bar 压力、预浸泡、通道效应、油脂与杯测引擎
│   ├── flavor-engine/     # 5 维风味感官推演与风味标签生成
│   └── scoring-engine/    # SCA 黄金杯分区、均匀度计算与 S/A/B/C/D 评分反馈
├── equipment/
│   └── v60/               # Hario V60-02 几何与容积反演模型
├── workers/
│   ├── simulation.worker.ts # V60 固定步长独立物理线程
│   └── espresso.worker.ts   # 手压意式固定步长独立物理线程
├── rendering/
│   ├── canvas/            # Canvas 2D V60 手冲渲染器 & Flair 风格拉杆意式机渲染器
│   └── audio/             # Web Audio 程序化水流与滴滤音效合成
├── components/
│   ├── brewing/           # V60 手冲台交互画布、参数控制与步骤引导
│   ├── espresso/          # 手压浓缩画布、压力/流速双曲线、控压面板与意式杯测弹窗
│   ├── laboratory/        # SCA 图、流速曲线、可点选粉床热力图、风味雷达、A/B 对比
│   └── common/            # 顶部三 Tab 导航、画质/音效控制、30 秒新手指南、杯测弹窗
├── data/
│   ├── beans/             # 6 款精品豆（单品浅/中/深烘 + 现代意式拼配）物理与风味配置
│   └── recipes/           # 经典手冲配方步骤配置
└── storage/
    └── db.ts              # IndexedDB 本地实验持久化与全豆种黄金参考基准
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

- [x] **V1**：V60 交互式手冲游戏、PC + 手机双端适配、30 秒新手指南、基础杯测评分
- [x] **V2**：Web Worker 萃取物理模拟、实时 TDS / EY%、SCA 控制图、流速与温度曲线
- [x] **V3**：实验室模式、可交互 5 档粉床剖面热力图、5 维风味雷达、IndexedDB 本地存档与同豆种 A/B 对比
- [ ] **V4（进行中）**：多器具扩展与进阶玩法
  - [x] **手压意式浓缩机（Flair / 拉杆机风格）**：直压控压、预浸泡、粉饼移位与通道物理、实时压力/流速曲线
  - [x] **意式浓缩实验室与 A/B 对比**：意式萃取控制图（8–11.5% TDS）、58mm 粉饼剖面热力图、IndexedDB 独立存档与全豆种意式黄金基准
  - [x] 摩卡壶控火与透视、杯测、独立存档和摩卡壶 A/B 实验
  - [ ] 更多器具：法压壶 / AeroPress
  - [ ] Three.js 3D 粉床/粉饼剖面实验室视图
  - [ ] 咖啡馆挑战与成长系统

---

<div align="center">
Made with ☕ & TypeScript
</div>
