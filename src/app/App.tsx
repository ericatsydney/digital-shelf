import { useGLTF } from '@react-three/drei';
import { useCallback, useEffect, useReducer, useState } from 'react';
import { loadCollection } from '../data/collection';
import { loadStages } from '../data/stages';
import type { CollectionRecord, StageRecord } from './types';
import { CommandSheet } from '../components/CommandSheet';
import { StageSwitcher } from '../components/StageSwitcher';
import { initialTacticalState, tacticalReducer } from '../state/tacticalState';
import { HeroCanvas } from '../scene/HeroCanvas';
import { PosterStage } from '../components/PosterStage';

const fallbackStage: StageRecord = {
  id: 'hangar',
  name: 'Hangar',
  background: '#07111f',
  gridColor: '#284c6e',
  accentColor: '#55d6ff',
  ambientIntensity: 0.6,
  directionalIntensity: 1.2,
  backdrop: {
    variant: 'hangar',
    particleCount: 0,
    motion: 0.2,
  },
};

export function App() {
  const [state, dispatch] = useReducer(tacticalReducer, initialTacticalState);
  const [records, setRecords] = useState<CollectionRecord[]>([]);
  const [stages, setStages] = useState<StageRecord[]>([fallbackStage]);
  const [collectionStatus, setCollectionStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [skipped, setSkipped] = useState(0);
  const handleUnitReady = useCallback((requestId: number) => {
    dispatch({ type: 'unit-ready', requestId });
  }, []);
  const handleUnitError = useCallback((requestId: number) => {
    dispatch({ type: 'unit-error', requestId });
  }, []);

  const handleRetry = useCallback(() => {
    const model = records.find((record) => record.id === state.selectedUnitId)?.model;
    if (model) useGLTF.clear(model);
    dispatch({ type: 'retry-unit' });
  }, [records, state.selectedUnitId]);

  useEffect(() => {
    let active = true;

    const loadResources = async () => {
      try {
        const result = await loadCollection('/collection.json');
        if (!active) return;
        setRecords(result.records);
        setSkipped(result.skipped);
        setCollectionStatus(result.records.length === 0 ? 'empty' : 'ready');
        // Start every visit on the first unit, batched with the collection so the empty prompt never flashes.
        if (result.records.length > 0) dispatch({ type: 'select-unit', unitId: result.records[0].id });
      } catch {
        if (active) setCollectionStatus('error');
      }

      try {
        const result = await loadStages('/stages.json');
        if (active) setStages(result);
      } catch {
        // The collection remains usable with the local hangar fallback.
      }
    };

    void loadResources();
    return () => {
      active = false;
    };
  }, []);

  const selectedUnit = records.find((record) => record.id === state.selectedUnitId) ?? null;
  const selectedStage = stages.find((stage) => stage.id === state.stageId) ?? stages[0];

  if (collectionStatus === 'loading') {
    return <main className="app-shell app-shell--status">Loading collection…</main>;
  }

  if (collectionStatus === 'error') {
    return <main className="app-shell app-shell--status">Collection unavailable</main>;
  }

  if (collectionStatus === 'empty') {
    return <main className="app-shell app-shell--status">No units available</main>;
  }

  return (
    <main className="app-shell" style={{ '--stage-background': selectedStage.background } as React.CSSProperties}>
      <section className="hero-display" aria-label="Hero display">
        {selectedStage.posterBackground ? (
          <PosterStage background={selectedStage.posterBackground} poster={selectedUnit?.poster} title={selectedUnit?.title} />
        ) : (
          <HeroCanvas
            unit={selectedUnit}
            stage={selectedStage}
            requestId={state.loadRequestId}
            cameraResetId={state.cameraResetId}
            onReady={handleUnitReady}
            onError={handleUnitError}
          />
        )}
        <StageSwitcher
          stages={stages}
          selectedStageId={state.stageId}
          onSelectStage={(stageId) => dispatch({ type: 'select-stage', stageId })}
        />
        <div className="hero-display__content">
          <span className="eyebrow">TACTICAL SHOWCASE</span>
          <h1>{selectedUnit ? selectedUnit.title : 'Hero display'}</h1>
          {selectedUnit ? (
            state.unitStatus === 'error' && (
              <>
                <p role="alert">Model unavailable</p>
                <button type="button" className="retry-button" aria-label="Retry loading model" onClick={handleRetry}>
                  Retry
                </button>
              </>
            )
          ) : (
            <p>Select a unit from the roster to view it.</p>
          )}
        </div>
      </section>

      <CommandSheet
        records={records}
        skipped={skipped}
        selectedUnit={selectedUnit}
        onSelectUnit={(unitId) => dispatch({ type: 'select-unit', unitId })}
      />

      <footer className="site-footer">
        <strong>Disclaimer:</strong> Personal collection of my own built and customized toys, digitalized for display and sharing with friends.
        Non-commercial. No downloads provided.
      </footer>
    </main>
  );
}
