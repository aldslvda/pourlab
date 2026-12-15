import React, { useEffect, useRef, useState } from 'react';
import type { BrewConfig, QualityLevel, SavedBrewRecord } from './core/types';
import { getBeanById } from './data/beans/beans';
import { getRecipeById } from './data/recipes/recipes';
import { useSimulationWorker } from './hooks/useSimulationWorker';
import { BrewAudioEngine } from './rendering/audio/brewAudio';
import { deleteBrewRecord, loadAllBrews, saveBrewRecord } from './storage/db';
import { Header, type AppMode } from './components/common/Header';
import { PourCanvas } from './components/brewing/PourCanvas';
import { BrewControls } from './components/brewing/BrewControls';
import { PhaseGuide } from './components/brewing/PhaseGuide';
import { LabView } from './components/laboratory/LabView';
import { EspressoView } from './components/espresso/EspressoView';
import { ResultModal } from './components/common/ResultModal';
import { BeginnerGuideModal } from './components/common/BeginnerGuideModal';

const GUIDE_SEEN_KEY = 'pourlab_seen_guide_v1';

const DEFAULT_CONFIG: BrewConfig = {
  beanId: 'ethiopia-yirgacheffe',
  recipeId: 'v60-classic',
  doseG: 15,
  targetWaterG: 240,
  waterTempC: 93,
  grindMicrons: 650,
};

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('brewing');
  const [quality, setQualityState] = useState<QualityLevel>('high');
  const [config, setConfig] = useState<BrewConfig>(DEFAULT_CONFIG);
  const [flowRateGs, setFlowRateGs] = useState<number>(5.5);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [savedRecords, setSavedRecords] = useState<SavedBrewRecord[]>([]);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [savedCurrentRun, setSavedCurrentRun] = useState<boolean>(false);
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

  const { snapshot, updateConfig, setPourInput, finishNow, reset, setQuality } =
    useSimulationWorker(DEFAULT_CONFIG, quality);

  // Load saved records from IndexedDB
  useEffect(() => {
    loadAllBrews().then(setSavedRecords);
  }, []);

  // Update Web Audio soundscape based on live snapshot
  useEffect(() => {
    if (!snapshot) return;
    audioRef.current.update(snapshot.isPouring, snapshot.pourRateGs, snapshot.drawdownRateGs, 0.05);

    if (prevPhaseRef.current !== 'completed' && snapshot.phase === 'completed') {
      setShowResultModal(true);
    }
    prevPhaseRef.current = snapshot.phase;
  }, [snapshot]);

  const handleQualityChange = (q: QualityLevel) => {
    setQualityState(q);
    setQuality(q);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    audioRef.current.setEnabled(next);
  };

  const handleConfigChange = (partial: Partial<BrewConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      updateConfig(partial);
      return next;
    });
  };

  const handleSelectRecipe = (recipeId: string) => {
    const recipe = getRecipeById(recipeId);
    const partial: Partial<BrewConfig> = {
      recipeId,
      doseG: recipe.doseG,
      targetWaterG: recipe.targetWaterG,
      waterTempC: recipe.waterTempC,
      grindMicrons: recipe.grindMicrons,
    };
    handleConfigChange(partial);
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
      gridRows: snapshot.gridRows,
      gridCols: snapshot.gridCols,
    };

    await saveBrewRecord(record);
    setSavedCurrentRun(true);
    const all = await loadAllBrews();
    setSavedRecords(all);
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteBrewRecord(id);
    const all = await loadAllBrews();
    setSavedRecords(all);
  };

  const handleFlowRateWheel = (delta: number) => {
    setFlowRateGs((prev) => {
      const next = Math.max(2, Math.min(11, Number((prev + delta).toFixed(1))));
      setPourInput({ flowRateGs: next });
      return next;
    });
  };

  if (!snapshot) {
    return (
      <div className="min-h-screen bg-espresso-950 flex items-center justify-center text-crema-300 text-sm">
        正在初始化物理萃取引擎…
      </div>
    );
  }

  const recipe = getRecipeById(config.recipeId);
  const bean = getBeanById(config.beanId);

  return (
    <div className="min-h-screen bg-espresso-950 text-crema-100 flex flex-col">
      <Header
        mode={mode}
        onModeChange={setMode}
        quality={quality}
        onQualityChange={handleQualityChange}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenGuide={() => setShowGuideModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 py-3 sm:py-5">
        {mode === 'brewing' ? (
          /* PC: 2-column workbench | Mobile Portrait: Upper canvas + Lower one-handed controls */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 xl:col-span-8">
              <PourCanvas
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

            <div className="lg:col-span-5 xl:col-span-4 space-y-3">
              <BrewControls
                config={config}
                snapshot={snapshot}
                flowRateGs={flowRateGs}
                onFlowRateChange={setFlowRateGs}
                onConfigChange={handleConfigChange}
                onSelectRecipe={handleSelectRecipe}
                onPourChange={setPourInput}
                onReset={handleReset}
                onFinishNow={finishNow}
              />
              <PhaseGuide recipe={recipe} snapshot={snapshot} />
            </div>
          </div>
        ) : mode === 'espresso' ? (
          <EspressoView quality={quality} onOpenGuide={() => setShowGuideModal(true)} />
        ) : (
          <LabView
            snapshot={snapshot}
            config={config}
            savedRecords={savedRecords}
            onSaveCurrent={handleSaveCurrent}
            onDeleteRecord={handleDeleteRecord}
          />
        )}
      </main>

      {showGuideModal && (
        <BeginnerGuideModal
          initialTab={mode === 'espresso' ? 'espresso' : 'v60'}
          onClose={handleCloseGuide}
        />
      )}

      {showResultModal && (
        <ResultModal
          snapshot={snapshot}
          beanName={bean.name}
          saved={savedCurrentRun}
          onSave={handleSaveCurrent}
          onGoLab={() => {
            setShowResultModal(false);
            setMode('lab');
          }}
          onBrewAgain={handleReset}
          onClose={() => setShowResultModal(false)}
        />
      )}
    </div>
  );
};

export default App;
