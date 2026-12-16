import { useMoka } from './hooks/useMoka';
import { MokaView } from './components/moka/MokaView';
import { MokaLab } from './components/moka/MokaLab';
import { useI18n } from './i18n/locale';
import { getBeanDisplay, localizeRecipe } from './i18n/dataLocale';
import React, { useEffect, useRef, useState } from 'react';
import {
  getEspressoPresetById,
  type EspressoConfig,
} from './core/espresso-engine/espressoEngine';
import type { BrewConfig, DifficultyLevel, QualityLevel, SavedBrewRecord } from './core/types';
import { getBeanById } from './data/beans/beans';
import { getRecipeById } from './data/recipes/recipes';
import { useSimulationWorker } from './hooks/useSimulationWorker';
import { useEspressoWorker } from './hooks/useEspressoWorker';
import { BrewAudioEngine } from './rendering/audio/brewAudio';
import { deleteBrewRecord, loadAllBrews, saveBrewRecord } from './storage/db';
import {
  deleteEspressoShot,
  loadAllEspressoShots,
  saveEspressoShot,
  type SavedEspressoRecord,
} from './storage/espressoDb';
import { DifficultyBar } from './components/common/DifficultyBar';
import { Header, type AppMode } from './components/common/Header';
import { PourCanvas } from './components/brewing/PourCanvas';
import { BrewControls } from './components/brewing/BrewControls';
import { PhaseGuide } from './components/brewing/PhaseGuide';
import { LabView, type LabEquipmentTab } from './components/laboratory/LabView';
import { EspressoView } from './components/espresso/EspressoView';
import { EspressoResultModal } from './components/espresso/EspressoResultModal';
import { ResultModal } from './components/common/ResultModal';
import { BeginnerGuideModal } from './components/common/BeginnerGuideModal';

const DIFFICULTY_KEY = 'pourlab_difficulty_v1';
const GUIDE_SEEN_KEY = 'pourlab_seen_guide_v1';

const DEFAULT_CONFIG: BrewConfig = {
  beanId: 'ethiopia-yirgacheffe',
  recipeId: 'v60-classic',
  doseG: 15,
  targetWaterG: 240,
  waterTempC: 93,
  grindMicrons: 650,
};

const DEFAULT_ESPRESSO_CONFIG: EspressoConfig = {
  beanId: 'modern-espresso-blend',
  presetId: 'lever-decline',
  doseG: 18,
  targetYieldG: 36,
  grindMicrons: 230,
  waterTempC: 93,
  tamp: 'standard',
};

export const App: React.FC = () => {
  const { locale, L } = useI18n();
  const [mode, setMode] = useState<AppMode>('brewing');
  const [labTab, setLabTab] = useState<LabEquipmentTab>('v60');
  const [quality, setQualityState] = useState<QualityLevel>('high');

  const [difficulty, setDifficulty] = useState<DifficultyLevel>(() => {
    try {
      const saved = localStorage.getItem(DIFFICULTY_KEY);
      return saved === 'medium' || saved === 'high' ? saved : 'low';
    } catch {
      return 'low';
    }
  });
  const handleDifficultyChange = (level: DifficultyLevel) => {
    setDifficulty(level);
    try {
      localStorage.setItem(DIFFICULTY_KEY, level);
    } catch {
      // The selection still works when browser storage is unavailable.
    }
  };

  const moka = useMoka(locale);

  // V60 state
  const [config, setConfig] = useState<BrewConfig>(DEFAULT_CONFIG);
  const [flowRateGs, setFlowRateGs] = useState<number>(5.5);
  const [savedRecords, setSavedRecords] = useState<SavedBrewRecord[]>([]);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [savedCurrentRun, setSavedCurrentRun] = useState<boolean>(false);

  // Espresso state (lifted here so live shot persists across tabs & feeds LabView!)
  const [espressoConfig, setEspressoConfig] = useState<EspressoConfig>(DEFAULT_ESPRESSO_CONFIG);
  const [espressoSliderBar, setEspressoSliderBar] = useState<number>(0);
  const [savedEspressoShots, setSavedEspressoShots] = useState<SavedEspressoRecord[]>([]);
  const [showEspressoResult, setShowEspressoResult] = useState<boolean>(false);
  const [savedCurrentEspresso, setSavedCurrentEspresso] = useState<boolean>(false);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(GUIDE_SEEN_KEY);
    } catch {
      return false;
    }
  });

  const handleCloseGuide = () => {
    setShowGuideModal(false);
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // ignore storage errors in private mode
    }
  };

  const audioRef = useRef<BrewAudioEngine>(new BrewAudioEngine());
  const prevPhaseRef = useRef<string>('idle');
  const prevEspressoPhaseRef = useRef<string>('idle');

  const { snapshot, updateConfig, setPourInput, swirl, finishNow, reset, setQuality } =
    useSimulationWorker(DEFAULT_CONFIG, quality, locale);

  const {
    snapshot: espressoSnapshot,
    updateConfig: updateEspressoConfig,
    setPressure: setEspressoPressure,
    finishNow: finishEspressoNow,
    reset: resetEspresso,
    setQuality: setEspressoQuality,
  } = useEspressoWorker(DEFAULT_ESPRESSO_CONFIG, quality, locale);

  // Load saved records from IndexedDB for both V60 and Espresso
  useEffect(() => {
    loadAllBrews().then(setSavedRecords);
    loadAllEspressoShots().then(setSavedEspressoShots);
  }, []);

  // V60 audio & completion modal
  useEffect(() => {
    if (!snapshot) return;
    if (mode === 'brewing') {
      audioRef.current.update(snapshot.isPouring, snapshot.pourRateGs, snapshot.drawdownRateGs, 0.05);
    }
    if (prevPhaseRef.current !== 'completed' && snapshot.phase === 'completed') {
      setShowResultModal(true);
    }
    prevPhaseRef.current = snapshot.phase;
  }, [snapshot, mode]);

  // Moka audio feedback when brewing/sputtering
  useEffect(() => {
    if (mode !== 'moka') return;
    const activeFlow = moka.current.phase === 'brewing' || moka.current.phase === 'sputtering';
    const hiss = moka.current.phase === 'sputtering' ? 8.5 : moka.current.flow * 2.2;
    audioRef.current.update(activeFlow, hiss, moka.current.flow, 0.05);
  }, [mode, moka.current]);

  // Espresso completion modal
  useEffect(() => {
    if (!espressoSnapshot) return;
    if (prevEspressoPhaseRef.current !== 'completed' && espressoSnapshot.phase === 'completed') {
      setEspressoSliderBar(0);
      setShowEspressoResult(true);
    }
    prevEspressoPhaseRef.current = espressoSnapshot.phase;
  }, [espressoSnapshot]);

  const handleModeChange = (next: AppMode) => {
    // Remember which brewing mode the user came from when opening Lab
    if (next === 'lab') {
      if (mode === 'espresso' || mode === 'moka') setLabTab(mode);
      else if (mode === 'brewing') setLabTab('v60');
    }
    setMode(next);
  };

  const handleQualityChange = (q: QualityLevel) => {
    setQualityState(q);
    setQuality(q);
    setEspressoQuality(q);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    audioRef.current.setEnabled(next);
  };

  // --- V60 handlers ---
  const handleConfigChange = (partial: Partial<BrewConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      updateConfig(partial);
      return next;
    });
  };

  const handleSelectRecipe = (recipeId: string) => {
    const recipe = getRecipeById(recipeId);
    handleConfigChange({
      recipeId,
      doseG: recipe.doseG,
      targetWaterG: recipe.targetWaterG,
      waterTempC: recipe.waterTempC,
      grindMicrons: recipe.grindMicrons,
    });
  };

  const handleReset = () => {
    setShowResultModal(false);
    setSavedCurrentRun(false);
    reset(config);
  };

  const handleSaveCurrent = async () => {
    if (!snapshot || snapshot.waterPouredG < 10) return;
    const bean = getBeanById(config.beanId);
    const recipe = getRecipeById(config.recipeId);
    const now = new Date();
    const timeTag = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const record: SavedBrewRecord = {
      id: `brew-${Date.now()}`,
      createdAt: Date.now(),
      label: `${bean.name.split('·')[1]?.trim() || bean.name} · ${config.waterTempC}°C/${config.grindMicrons}µm (${timeTag})`,
      config: { ...config },
      beanName: bean.name,
      recipeName: recipe.name,
      timeSec: snapshot.timeSec,
      waterPouredG: snapshot.waterPouredG,
      beverageWeightG: snapshot.beverageWeightG,
      tdsPct: snapshot.tdsPct,
      extractionYieldPct: snapshot.extractionYieldPct,
      overallScore: snapshot.score.overallScore,
      grade: snapshot.score.grade,
      scaZone: snapshot.score.scaZone,
      scaZoneLabel: snapshot.score.scaZoneLabel,
      uniformityPct: snapshot.score.uniformityPct,
      bypassPct: snapshot.score.bypassPct,
      bloomQualityPct: snapshot.score.bloomQualityPct,
      flavor: snapshot.flavor,
      history: snapshot.history,
      finalCells: snapshot.cells,
      bedProfileMm: [...snapshot.bedProfileMm],
      bedFlatnessPct: snapshot.score.bedFlatnessPct,
      gridRows: snapshot.gridRows,
      gridCols: snapshot.gridCols,
    };

    await saveBrewRecord(record);
    setSavedCurrentRun(true);
    setSavedRecords(await loadAllBrews());
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteBrewRecord(id);
    setSavedRecords(await loadAllBrews());
  };

  const handleFlowRateWheel = (delta: number) => {
    setFlowRateGs((prev) => {
      const next = Math.max(2, Math.min(11, Number((prev + delta).toFixed(1))));
      setPourInput({ flowRateGs: next });
      return next;
    });
  };

  // --- Espresso handlers ---
  const handleEspressoPressure = (bar: number) => {
    setEspressoSliderBar(bar);
    setEspressoPressure(bar);
  };

  const handleEspressoConfigChange = (partial: Partial<EspressoConfig>) => {
    setEspressoConfig((prev) => {
      const next = { ...prev, ...partial };
      updateEspressoConfig(partial);
      return next;
    });
  };

  const handleSelectEspressoPreset = (presetId: string) => {
    const preset = getEspressoPresetById(presetId);
    handleEspressoConfigChange({
      presetId,
      doseG: preset.doseG,
      targetYieldG: preset.targetYieldG,
      grindMicrons: preset.grindMicrons,
      waterTempC: preset.waterTempC,
      tamp: preset.tamp,
    });
  };

  const handleResetEspresso = () => {
    setShowEspressoResult(false);
    setSavedCurrentEspresso(false);
    setEspressoSliderBar(0);
    resetEspresso(espressoConfig);
  };

  const handleSaveCurrentEspresso = async () => {
    if (!espressoSnapshot || espressoSnapshot.yieldG < 5) return;
    const bean = getBeanById(espressoConfig.beanId);
    const preset = getEspressoPresetById(espressoConfig.presetId);
    const now = new Date();
    const timeTag = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const record: SavedEspressoRecord = {
      id: `esp-${Date.now()}`,
      createdAt: Date.now(),
      label: `${bean.name.split('·')[1]?.trim() || bean.name} · ${espressoConfig.waterTempC}°C/${espressoConfig.grindMicrons}µm (${timeTag})`,
      config: { ...espressoConfig },
      beanName: bean.name,
      presetName: preset.name,
      timeSec: espressoSnapshot.timeSec,
      yieldG: espressoSnapshot.yieldG,
      tdsPct: espressoSnapshot.tdsPct,
      extractionYieldPct: espressoSnapshot.extractionYieldPct,
      overallScore: espressoSnapshot.score.overallScore,
      grade: espressoSnapshot.score.grade,
      styleLabel: espressoSnapshot.score.styleLabel,
      cremaMm: espressoSnapshot.cremaMm,
      channelingPct: espressoSnapshot.score.channelingPct,
      pressureStabilityPct: espressoSnapshot.score.pressureStabilityPct,
      preinfusionQualityPct: espressoSnapshot.score.preinfusionQualityPct,
      peakPressureBar: espressoSnapshot.peakPressureBar,
      flavor: espressoSnapshot.flavor,
      history: espressoSnapshot.history,
      finalCells: espressoSnapshot.cells,
      gridRows: espressoSnapshot.gridRows,
      gridCols: espressoSnapshot.gridCols,
    };

    await saveEspressoShot(record);
    setSavedCurrentEspresso(true);
    setSavedEspressoShots(await loadAllEspressoShots());
  };

  const handleDeleteEspressoShot = async (id: string) => {
    await deleteEspressoShot(id);
    setSavedEspressoShots(await loadAllEspressoShots());
  };

  if (!snapshot) {
    return (
      <div className="min-h-screen bg-espresso-950 flex items-center justify-center text-crema-300 text-sm">
        {L('正在初始化物理萃取引擎…', 'Initializing extraction physics engine…')}
      </div>
    );
  }

  const recipe = localizeRecipe(getRecipeById(config.recipeId), locale);
  const bean = getBeanDisplay(getBeanById(config.beanId), locale);
  const espressoBean = getBeanDisplay(getBeanById(espressoConfig.beanId), locale);

  return (
    <div className="min-h-screen bg-espresso-950 text-crema-100 flex flex-col overflow-x-clip">
      <Header
        mode={mode}
        onModeChange={handleModeChange}
        quality={quality}
        onQualityChange={handleQualityChange}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenGuide={() => setShowGuideModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 py-3 sm:py-5">
        {mode !== 'lab' && <DifficultyBar difficulty={difficulty} onChange={handleDifficultyChange} />}
        {mode === 'brewing' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 xl:col-span-8 min-w-0">
              <PourCanvas
                difficulty={difficulty}
                snapshot={snapshot}
                recipe={recipe}
                quality={quality}
                flowRateGs={flowRateGs}
                targetWaterG={config.targetWaterG}
                onPourChange={setPourInput}
                onFlowRateWheel={handleFlowRateWheel}
                onOpenGuide={() => setShowGuideModal(true)}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4 min-w-0 space-y-3">
              <BrewControls
                difficulty={difficulty}
                config={config}
                snapshot={snapshot}
                flowRateGs={flowRateGs}
                onFlowRateChange={setFlowRateGs}
                onConfigChange={handleConfigChange}
                onSelectRecipe={handleSelectRecipe}
                onPourChange={setPourInput}
                onReset={handleReset}
                onSwirl={swirl}
                onFinishNow={finishNow}
              />
              <PhaseGuide difficulty={difficulty} recipe={recipe} snapshot={snapshot} />
            </div>
          </div>
        ) : mode === 'moka' ? (
          <MokaView
            difficulty={difficulty}
            moka={moka}
            quality={quality}
            openLab={() => handleModeChange('lab')}
            guide={() => setShowGuideModal(true)}
          />
        ) : mode === 'espresso' && espressoSnapshot ? (
          <EspressoView
            difficulty={difficulty}
            quality={quality}
            config={espressoConfig}
            snapshot={espressoSnapshot}
            sliderBar={espressoSliderBar}
            onPressureChange={handleEspressoPressure}
            onConfigChange={handleEspressoConfigChange}
            onSelectPreset={handleSelectEspressoPreset}
            onFinishNow={finishEspressoNow}
            onReset={handleResetEspresso}
            onOpenGuide={() => setShowGuideModal(true)}
          />
        ) : (
          <LabView
            mokaLab={<>
              {moka.error && <p role="alert" className="text-red-300 text-xs">{moka.error}</p>}
              <MokaLab current={moka.current} records={moka.records} onSave={moka.save}
                onDelete={moka.remove} onBrew={() => setMode('moka')} />
            </>}
            labTab={labTab}
            onLabTabChange={setLabTab}
            snapshot={snapshot}
            config={config}
            savedRecords={savedRecords}
            onSaveCurrent={handleSaveCurrent}
            onDeleteRecord={handleDeleteRecord}
            espressoSnapshot={espressoSnapshot}
            espressoConfig={espressoConfig}
            savedEspressoShots={savedEspressoShots}
            onSaveCurrentEspresso={handleSaveCurrentEspresso}
            onDeleteEspressoShot={handleDeleteEspressoShot}
          />
        )}
      </main>

      {showGuideModal && (
        <BeginnerGuideModal
          initialTab={mode === 'lab' ? labTab : mode === 'brewing' ? 'v60' : mode}
          onClose={handleCloseGuide}
        />
      )}

      {showResultModal && (
        <ResultModal
          difficulty={difficulty}
          snapshot={snapshot}
          beanName={bean.name}
          saved={savedCurrentRun}
          onSave={handleSaveCurrent}
          onGoLab={() => {
            setShowResultModal(false);
            setLabTab('v60');
            setMode('lab');
          }}
          onBrewAgain={handleReset}
          onClose={() => setShowResultModal(false)}
        />
      )}

      {showEspressoResult && espressoSnapshot && (
        <EspressoResultModal
          difficulty={difficulty}
          snapshot={espressoSnapshot}
          beanName={espressoBean.name}
          saved={savedCurrentEspresso}
          onSave={handleSaveCurrentEspresso}
          onGoLab={() => {
            setShowEspressoResult(false);
            setLabTab('espresso');
            setMode('lab');
          }}
          onPullAgain={handleResetEspresso}
          onClose={() => setShowEspressoResult(false)}
        />
      )}
    </div>
  );
};

export default App;
