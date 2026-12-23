import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlWorkspace } from './components/ControlWorkspace';
import { DiagnosticsWorkspace } from './components/DiagnosticsWorkspace';
import { FuzzLabWorkspace } from './components/FuzzLabWorkspace';
import { HistoryWorkspace } from './components/HistoryWorkspace';
import { TimeSeriesChart } from './components/TimeSeriesChart';
import { NeuralObservatoryCanvas, type CameraPreset } from './observatory/NeuralObservatoryCanvas';
import { observatoryApi } from './observatory/api';
import { POLE_COLORS } from './observatory/colorField';
import { mapSnapshotToVisuals } from './observatory/stateMapping';
import type {
  EngineConfig,
  EngineInfo,
  EnrichedSnapshot,
  ExperimentRecord,
  ExperimentSummary,
  IntegrationDiagnostics,
  ObservatoryEvent,
  SelectionInfo,
  TracerSettings,
  VisualSettings,
  WorkspaceTab,
} from './observatory/types';

const DEFAULT_CONFIG: EngineConfig = {
  architecture: 'B2',
  integration_method: 'exact',
  boundary_policy: 'clamped_baseline',
  provenance_policy: 'strict_corroborated',
  dt: 0.25,
  seed: 0,
  subject_id: 'observatory-001',
  primary: {
    lambda_0: [0.08, 0.08, 0.08, 0.08, 0.08, 0.08],
    kappa_0: [0.22, 0.22, 0.22, 0.22, 0.22, 0.22],
  },
  baseline: {
    policy: 'gated_slow_ema',
    tau_B: [60, 60, 60, 60, 60, 60],
    tau_anchor: ['inf', 'inf', 'inf', 'inf', 'inf', 'inf'],
    B_anchor: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2],
    min_dwell_time: 10,
    min_displacement: 0.08,
    clamp_min: 0.05,
    clamp_max: 0.95,
  },
  escalation: {
    alpha_up: 0.08,
    alpha_down: 0.005,
    alpha_down_mode1: 0.003,
    theta_rel: [0.3, 0.3, 0.3, 0.3, 0.3, 0.3],
    power_p: 1.5,
    shock_eta: 0.2,
    coincidence_gamma: 0.25,
    modulation_law: 'bounded_hill',
    use_threshold: true,
    use_shock: true,
    use_coincidence: true,
    use_r_feedback: true,
    theta_on: 0.5,
    theta_off: 0.2,
    theta_crit: 0.85,
    dwell_enter: 5.0,
    dwell_exit: 10.0,
  },
};

const FALLBACK_SNAPSHOT: EnrichedSnapshot = {
  subject_id: 'observatory-001',
  architecture: 'B2',
  t: 0,
  epoch: 0,
  sequence: 0,
  E: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2],
  B: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2],
  D: [0, 0, 0, 0, 0, 0],
  R_pos: [0, 0, 0, 0, 0, 0],
  R_neg: [0, 0, 0, 0, 0, 0],
  axis_conflict: [0, 0, 0],
  non_destructive_net_summary: [0, 0, 0],
  P: [0, 0, 0, 0, 0, 0],
  P_expanded: [0, 0, 0, 0, 0, 0],
  mode: 0,
  dwell_on_time: 0,
  dwell_off_time: 0,
  baseline_dwell_time: 0,
  zero_pos_headroom: [false, false, false, false, false, false],
  zero_neg_headroom: [false, false, false, false, false, false],
  effective_impulse: [0, 0, 0, 0, 0, 0],
  accepted_evidence_count: 0,
  rejected_uncorroborated_count: 0,
  lambda_eff: [0.08, 0.08, 0.08, 0.08, 0.08, 0.08],
  kappa_eff: [0.22, 0.22, 0.22, 0.22, 0.22, 0.22],
  dE_dt: [0, 0, 0, 0, 0, 0],
  decay_term: [0, 0, 0, 0, 0, 0],
  dB_dt: [0, 0, 0, 0, 0, 0],
  dP_dt: [0, 0, 0, 0, 0, 0],
  has_beta_coupling: false,
  p8_level: null,
  p8_high_dwell_time: null,
  spec_version: 'connecting',
};

const EMPTY_DIAGNOSTICS: IntegrationDiagnostics = {
  clip_events: 0,
  non_finite_events: 0,
  solver_failures: 0,
  notes: [],
};

// Multi-event corroborated appraisal sequence executed through the real Python emo_ai engine on load (save: false)
const BOOT_APPRAISAL_EVENTS: Partial<ObservatoryEvent>[] = [
  {
    t_start: 0.5,
    duration: 4.0,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.85, 0.08, 0.22, 0.04, 0.18, 0.05],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.72,
  },
  {
    t_start: 4.2,
    duration: 4.2,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.78, 0.88, 0.12, 0.16, 0.06, 0.22],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.78,
  },
  {
    t_start: 8.5,
    duration: 4.0,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.1, 0.15, 0.92, 0.08, 0.74, 0.06],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.82,
  },
  {
    t_start: 12.8,
    duration: 4.5,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.18, 0.36, 0.12, 0.88, 0.1, 0.84],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.8,
  },
  {
    t_start: 17.5,
    duration: 5.0,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.9, 0.64, 0.82, 0.48, 0.92, 0.68],
    quality: 0.98,
    confidence: 0.95,
    uncertainty: 0.04,
    corroborated: true,
    significance: 0.9,
  },
  {
    t_start: 23.2,
    duration: 4.2,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.12, 0.94, 0.28, 0.24, 0.82, 0.16],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.78,
  },
  {
    t_start: 28.0,
    duration: 3.4,
    source_type: 'external_observed',
    evidence_type: 'sensor',
    raw_appraisal: [0.26, 0.12, 0.78, 0.16, 0.2, 0.85],
    quality: 0.95,
    confidence: 0.95,
    uncertainty: 0.05,
    corroborated: true,
    significance: 0.74,
  },
];

function appendSnapshots(prev: EnrichedSnapshot[], delta: EnrichedSnapshot[]): EnrichedSnapshot[] {
  if (delta.length === 0) return prev;
  const merged = [...prev, ...delta];
  return merged.length > 200 ? merged.slice(merged.length - 200) : merged;
}

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'brain', label: 'Brain' },
  { id: 'control', label: 'Control' },
  { id: 'fuzz', label: 'Fuzz Lab' },
  { id: 'history', label: 'History' },
  { id: 'diagnostics', label: 'Diagnostics' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
  { id: 'x-axis', label: 'X' },
  { id: 'y-axis', label: 'Y' },
  { id: 'z-axis', label: 'Z' },
];

export function App() {
  const [tab, setTab] = useState<WorkspaceTab>('brain');
  const [info, setInfo] = useState<EngineInfo | null>(null);
  const [config, setConfig] = useState<EngineConfig>(DEFAULT_CONFIG);
  const [latestSnapshot, setLatestSnapshot] = useState<EnrichedSnapshot>(FALLBACK_SNAPSHOT);
  const [liveSnapshots, setLiveSnapshots] = useState<EnrichedSnapshot[]>([FALLBACK_SNAPSHOT]);
  const [events, setEvents] = useState<ObservatoryEvent[]>([]);
  const [diagnostics, setDiagnostics] = useState<IntegrationDiagnostics>(EMPTY_DIAGNOSTICS);
  const [experiments, setExperiments] = useState<ExperimentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live auto-advance state
  const [livePlaying, setLivePlaying] = useState(false);
  const [feedAppraisals, setFeedAppraisals] = useState(true);
  const liveTickRef = useRef(0);

  // Replay / auto-boot appraisal stream state
  const [activeReplay, setActiveReplay] = useState<ExperimentRecord | null>(null);
  const [isBootStream, setIsBootStream] = useState(false);
  const [replayIndex, setReplayIndex] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);

  // 3D UI & visualization controls
  const [dockOpen, setDockOpen] = useState(true);
  const [showChart, setShowChart] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset | null>(null);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [pulseToken, setPulseToken] = useState(0);
  const [activeTracers, setActiveTracers] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [tracerSettings, setTracerSettings] = useState<TracerSettings>({
    lifetimeSec: 2.2,
    fadeRate: 1.0,
    brightness: 1.15,
    trailLength: 0.85,
  });

  const [visualSettings, setVisualSettings] = useState<VisualSettings>({
    showIllustrativePathways: true,
    showEngineGeometry: true,
    showBaselineRings: true,
    showAxisLabels: true,
    autoRotate: false,
    spectrumShiftStrength: 0.9,
    bloomStrength: 0.78,
    prominenceBias: 0,
    intensityBias: 0,
  });

  // Client-side rolling sustained above-baseline timer strictly for visual persistence aura
  // (NOT P8 persistence — P8 is unavailable in engine commit 3c8a6a4.)
  const [localSustainedDwell, setLocalSustainedDwell] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const lastSnapTimeRef = useRef<number>(0);

  const accumulateDwell = useCallback((snap: EnrichedSnapshot) => {
    const dt = Math.max(0, snap.t - lastSnapTimeRef.current);
    lastSnapTimeRef.current = snap.t;
    if (dt === 0) return;
    setLocalSustainedDwell((prev) =>
      prev.map((v, i) => {
        const above = snap.E[i] > snap.B[i] + 0.08;
        return above ? Math.min(40, v + dt) : Math.max(0, v - dt * 1.5);
      }),
    );
  }, []);

  const refreshExperiments = useCallback(async () => {
    try {
      const list = await observatoryApi.listExperiments();
      setExperiments(list);
    } catch {
      // Non-fatal on initial load
    }
  }, []);

  // Honor OS reduced-motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Bootstrap real connected Emo-AI engine session + launch real looping appraisal stream
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [engineInfo, session, expList] = await Promise.all([
          observatoryApi.getInfo(),
          observatoryApi.getState(),
          observatoryApi.listExperiments(),
        ]);
        if (cancelled) return;
        setInfo(engineInfo);
        setConfig(session.config);
        setLatestSnapshot(session.latest_snapshot);
        setLiveSnapshots(session.snapshots.length > 0 ? session.snapshots.slice(-200) : [session.latest_snapshot]);
        lastSnapTimeRef.current = session.latest_snapshot.t;
        setEvents(session.events);
        setDiagnostics(session.diagnostics);
        setExperiments(expList);
        setError(null);

        // Execute a real multi-event corroborated appraisal trajectory (save: false keeps History clean)
        try {
          const stream = await observatoryApi.simulate({
            title: 'Live Appraisal Stream',
            config: session.config,
            initial_state: { E: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], B: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], P: 0 },
            events: BOOT_APPRAISAL_EVENTS,
            duration: 36,
            save: false,
          });
          if (!cancelled && stream.snapshots.length > 1) {
            setActiveReplay(stream);
            setIsBootStream(true);
            setReplayIndex(0);
            setReplayPlaying(true);
            lastSnapTimeRef.current = stream.snapshots[0].t;
            setPulseToken((n) => n + 1);
          }
        } catch {
          // Non-fatal: fall back gracefully to idle live session
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to connect to Emo-AI engine wrapper');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeSnapshot = useMemo(() => {
    if (activeReplay && activeReplay.snapshots.length > 0) {
      const idx = Math.min(Math.max(0, replayIndex), activeReplay.snapshots.length - 1);
      return activeReplay.snapshots[idx];
    }
    return latestSnapshot;
  }, [activeReplay, replayIndex, latestSnapshot]);

  const visuals = useMemo(
    () => mapSnapshotToVisuals(activeSnapshot, localSustainedDwell, visualSettings),
    [activeSnapshot, localSustainedDwell, visualSettings],
  );

  const handleStep = useCallback(
    async (duration: number, cfg?: EngineConfig) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        const res = await observatoryApi.step(duration, cfg || config);
        setConfig(res.config);
        setLatestSnapshot(res.latest_snapshot);
        setLiveSnapshots((prev) => appendSnapshots(prev, res.delta_snapshots));
        setEvents(res.events);
        setDiagnostics(res.diagnostics);
        accumulateDwell(res.latest_snapshot);
        setPulseToken((n) => n + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Step execution failed');
        setLivePlaying(false);
      } finally {
        setBusy(false);
      }
    },
    [busy, config, accumulateDwell],
  );

  const handleInjectEvent = useCallback(
    async (event: Partial<ObservatoryEvent>, autoStepDuration?: number) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        const evRes = await observatoryApi.submitEvent(event, config);
        setEvents(evRes.events);
        if (autoStepDuration && autoStepDuration > 0) {
          const stepRes = await observatoryApi.step(autoStepDuration, config);
          setConfig(stepRes.config);
          setLatestSnapshot(stepRes.latest_snapshot);
          setLiveSnapshots((prev) => appendSnapshots(prev, stepRes.delta_snapshots));
          setEvents(stepRes.events);
          setDiagnostics(stepRes.diagnostics);
          accumulateDwell(stepRes.latest_snapshot);
        }
        setPulseToken((n) => n + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Event submission failed');
      } finally {
        setBusy(false);
      }
    },
    [busy, config, accumulateDwell],
  );

  const handleReset = useCallback(async (cfg: EngineConfig, initialE: number[], initialB: number[]) => {
    setLivePlaying(false);
    setReplayPlaying(false);
    setActiveReplay(null);
    setIsBootStream(false);
    setBusy(true);
    setError(null);
    try {
      const res = await observatoryApi.reset({ config: cfg, initial_state: { E: initialE, B: initialB, P: 0 } });
      setConfig(res.config);
      setLatestSnapshot(res.latest_snapshot);
      setLiveSnapshots(res.snapshots.length > 0 ? res.snapshots.slice(-200) : [res.latest_snapshot]);
      lastSnapTimeRef.current = res.latest_snapshot.t;
      liveTickRef.current = 0;
      setLocalSustainedDwell([0, 0, 0, 0, 0, 0]);
      setEvents(res.events);
      setDiagnostics(res.diagnostics);
      setPulseToken((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  }, []);

  const handleSaveSession = useCallback(
    async (title: string) => {
      setBusy(true);
      setError(null);
      try {
        await observatoryApi.saveSession(title || undefined);
        await refreshExperiments();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save session');
      } finally {
        setBusy(false);
      }
    },
    [refreshExperiments],
  );

  const handleRunFuzz = useCallback(
    async (payload: { scenario: string; seed: number; n_runs: number; duration: number; config: EngineConfig }) => {
      setBusy(true);
      setError(null);
      try {
        const rec = await observatoryApi.runFuzz({ ...payload, save: true });
        await refreshExperiments();
        return rec;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Fuzz run failed');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [refreshExperiments],
  );

  const handleOpenReplay = useCallback((record: ExperimentRecord) => {
    setLivePlaying(false);
    setIsBootStream(false);
    setActiveReplay(record);
    setReplayIndex(0);
    setReplayPlaying(false);
    setLocalSustainedDwell([0, 0, 0, 0, 0, 0]);
    lastSnapTimeRef.current = record.snapshots[0]?.t ?? 0;
    setTab('brain');
    setPulseToken((n) => n + 1);
  }, []);

  const handleSelectExperiment = useCallback(async (id: string) => {
    setError(null);
    try {
      const rec = await observatoryApi.getExperiment(id);
      setLivePlaying(false);
      setIsBootStream(false);
      setActiveReplay(rec);
      setReplayIndex(0);
      setReplayPlaying(false);
      setLocalSustainedDwell([0, 0, 0, 0, 0, 0]);
      lastSnapTimeRef.current = rec.snapshots[0]?.t ?? 0;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load experiment');
    }
  }, []);

  const handleDeleteExperiment = useCallback(
    async (id: string) => {
      try {
        await observatoryApi.deleteExperiment(id);
        if (activeReplay?.id === id) {
          setActiveReplay(null);
          setIsBootStream(false);
          setReplayPlaying(false);
          setReplayIndex(0);
        }
        await refreshExperiments();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not delete experiment');
      }
    },
    [activeReplay, refreshExperiments],
  );

  const handleExitReplayToLive = useCallback(() => {
    setReplayPlaying(false);
    setActiveReplay(null);
    setIsBootStream(false);
    lastSnapTimeRef.current = latestSnapshot.t;
  }, [latestSnapshot.t]);

  const handleQuickPulse = useCallback(async () => {
    if (activeReplay && !isBootStream) {
      handleExitReplayToLive();
      return;
    }
    if (isBootStream) {
      setReplayPlaying(false);
      setActiveReplay(null);
      setIsBootStream(false);
      lastSnapTimeRef.current = latestSnapshot.t;
    }
    const vector = [0.85, 0.72, 0.78, 0.65, 0.82, 0.7];
    await handleInjectEvent(
      {
        t_start: latestSnapshot.t,
        duration: 2.5,
        source_type: 'external_observed',
        evidence_type: 'sensor',
        raw_appraisal: vector,
        quality: 0.95,
        confidence: 0.95,
        uncertainty: 0.05,
        corroborated: true,
        significance: 0.75,
      },
      2.5,
    );
  }, [activeReplay, isBootStream, handleExitReplayToLive, handleInjectEvent, latestSnapshot.t]);

  const handleOpposingPreset = useCallback(async () => {
    if (isBootStream) {
      setReplayPlaying(false);
      setActiveReplay(null);
      setIsBootStream(false);
      lastSnapTimeRef.current = latestSnapshot.t;
    }
    await handleInjectEvent(
      {
        t_start: latestSnapshot.t,
        duration: 3.0,
        source_type: 'external_observed',
        evidence_type: 'sensor',
        raw_appraisal: [0.85, 0.75, 0, 0, 0, 0],
        quality: 0.95,
        confidence: 0.95,
        uncertainty: 0.05,
        corroborated: true,
        significance: 0.7,
      },
      3.0,
    );
  }, [isBootStream, handleInjectEvent, latestSnapshot.t]);

  // Live simulation interval (feeds varying real corroborated appraisals when feedAppraisals is on)
  useEffect(() => {
    if (!livePlaying || activeReplay) return;
    const id = window.setInterval(() => {
      if (busy) return;
      if (feedAppraisals) {
        const k = liveTickRef.current++;
        const phase = k * 0.72;
        const vec = [
          Math.max(0, Math.sin(phase) * 0.92),
          Math.max(0, Math.sin(phase + 2.1) * 0.9),
          Math.max(0, Math.sin(phase * 1.18 + 1.05) * 0.88),
          Math.max(0, Math.cos(phase * 0.84 + 0.5) * 0.86),
          Math.max(0, Math.sin(phase * 0.96 + 3.1) * 0.94),
          Math.max(0, Math.cos(phase * 1.24 + 2.2) * 0.84),
        ].map((v) => (v > 0.18 ? Number(v.toFixed(2)) : 0));
        const hasSignal = vec.some((v) => v > 0);
        if (hasSignal) {
          void handleInjectEvent(
            {
              t_start: latestSnapshot.t,
              duration: 1.5,
              source_type: 'external_observed',
              evidence_type: 'sensor',
              raw_appraisal: vec,
              quality: 0.95,
              confidence: 0.95,
              uncertainty: 0.05,
              corroborated: true,
              significance: 0.72,
            },
            1.25,
          );
          return;
        }
      }
      void handleStep(1.25, config);
    }, 950);
    return () => clearInterval(id);
  }, [livePlaying, activeReplay, busy, feedAppraisals, handleInjectEvent, handleStep, config, latestSnapshot.t]);

  // Replay / auto-boot appraisal stream playback interval
  useEffect(() => {
    if (!replayPlaying || !activeReplay) return;
    const maxIdx = Math.max(0, activeReplay.snapshots.length - 1);
    const id = window.setInterval(() => {
      setReplayIndex((prev) => {
        if (prev >= maxIdx) {
          if (isBootStream) {
            setLocalSustainedDwell([0, 0, 0, 0, 0, 0]);
            lastSnapTimeRef.current = activeReplay.snapshots[0]?.t ?? 0;
            return 0;
          }
          setReplayPlaying(false);
          return prev;
        }
        const next = prev + 1;
        const snap = activeReplay.snapshots[next];
        if (snap) accumulateDwell(snap);
        setPulseToken((n) => n + 1);
        return next;
      });
    }, 110);
    return () => clearInterval(id);
  }, [replayPlaying, activeReplay, isBootStream, accumulateDwell]);

  const selectedCoord = selection ? activeSnapshot : null;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#020206] text-slate-100 overflow-hidden">
      {/* Single-row 3-zone Observatory Top Bar */}
      <header className="h-12 shrink-0 px-4 border-b border-[#141a28] bg-[#04050a] flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            Emo-AI Observatory
          </span>
          <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {info ? `${info.git_commit.slice(0, 7)} · ${config.architecture}` : 'connecting'}
          </span>
        </div>

        <nav className="flex items-center gap-1" aria-label="Observatory Workspaces">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#121829] text-cyan-300 border border-cyan-500/35'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
            t={activeSnapshot.t.toFixed(1)}s
          </span>
          <button
            type="button"
            disabled={busy || loading}
            onClick={handleQuickPulse}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
              activeReplay && !isBootStream
                ? 'bg-[#1b2236] text-amber-300 border border-amber-500/40 hover:bg-[#242e48]'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {activeReplay && !isBootStream ? 'Exit Replay' : 'Quick Pulse'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {tab === 'brain' && (
          <div className="w-full h-full relative bg-[#020206]">
            <NeuralObservatoryCanvas
              visuals={visuals}
              tracerSettings={tracerSettings}
              visualSettings={visualSettings}
              pulseToken={pulseToken}
              selectedId={selection?.nodeId ?? null}
              cameraPreset={cameraPreset}
              onCameraPresetSettled={() => setCameraPreset(null)}
              onSelect={setSelection}
              onActiveTracersChange={setActiveTracers}
              reducedMotion={reducedMotion}
            />

            {/* Compact top-left 6-coordinate telemetry strip (no backdrop-filter over WebGL) */}
            <aside
              aria-label="Live Six-Coordinate Telemetry"
              className="absolute top-3 left-3 z-20 bg-[#05070e]/92 border border-[#1a2234] rounded px-3 py-2.5 w-[212px]"
            >
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 pb-1.5 mb-1.5 border-b border-[#141a28]">
                <span>6-COORD STATE</span>
                <span>{isBootStream ? 'STREAM' : activeReplay ? 'REPLAY' : `mode ${activeSnapshot.mode}`}</span>
              </div>
              <div className="space-y-1">
                {POLE_COLORS.map((p) => {
                  const E = activeSnapshot.E[p.index];
                  const B = activeSnapshot.B[p.index];
                  const P = activeSnapshot.P_expanded[p.index];
                  const isSel = selection?.coordIndex === p.index;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setSelection({
                          kind: 'hub',
                          coordIndex: p.index as 0 | 1 | 2 | 3 | 4 | 5,
                          nodeId: `hub-${p.name}`,
                          label: `Coordinate ${p.name} (${p.label})`,
                          isEngineDefined: true,
                        })
                      }
                      className={`w-full flex items-center justify-between text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                        isSel ? 'bg-[#12192b]' : 'hover:bg-[#0c111e]'
                      }`}
                    >
                      <span className="font-semibold w-7 text-left" style={{ color: p.cssHex }}>
                        {p.name}
                      </span>
                      <span className="text-slate-100">E {E.toFixed(2)}</span>
                      <span className="text-slate-400">B {B.toFixed(2)}</span>
                      <span className="text-slate-500">P {P.toFixed(2)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 pt-1.5 border-t border-[#141a28] flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500">
                <span>P8: unavailable</span>
                <span>tracers {activeTracers}</span>
              </div>
            </aside>

            {/* Compact Live Appraisal & State Curves panel embedded directly on Brain view */}
            {showChart && (
              <aside
                aria-label="Live Appraisal and State Curves"
                className="hidden sm:block absolute bottom-[140px] left-3 z-20 bg-[#05070e]/94 border border-[#1a2234] rounded px-3 py-2 w-[312px] space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                  <span>{isBootStream ? 'APPRAISAL STREAM (REAL ENGINE)' : activeReplay ? 'REPLAY CURVES' : 'LIVE CURVES'}</span>
                  <button
                    type="button"
                    onClick={() => setShowChart(false)}
                    className="text-slate-500 hover:text-slate-200 cursor-pointer"
                    aria-label="Hide graph"
                  >
                    ✕
                  </button>
                </div>
                <TimeSeriesChart
                  compact
                  snapshots={activeReplay ? activeReplay.snapshots : liveSnapshots}
                  highlightIndex={activeReplay ? replayIndex : Math.max(0, liveSnapshots.length - 1)}
                />
                <div className="pt-1 border-t border-[#141a28] space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-500">
                    <span>ACTIVE APPRAISAL INPUT</span>
                    <span className="tabular-nums">t={activeSnapshot.t.toFixed(1)}s</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-0.5">
                    {POLE_COLORS.map((p) => {
                      const imp = Math.min(1, Math.max(0, activeSnapshot.effective_impulse[p.index] ?? 0));
                      return (
                        <div key={p.name} className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
                          <span className="w-5 font-semibold" style={{ color: p.cssHex }}>
                            {p.name}
                          </span>
                          <div className="flex-1 h-1.5 bg-[#101624] rounded overflow-hidden">
                            <div
                              className="h-full transition-all duration-100"
                              style={{ width: `${Math.round(imp * 100)}%`, backgroundColor: p.cssHex }}
                            />
                          </div>
                          <span className="w-7 text-right text-slate-400">{imp.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </aside>
            )}

            {/* Replay / Appraisal Stream Scrub Bar */}
            {activeReplay && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#05070e]/95 border border-cyan-500/35 rounded px-3 py-1.5 flex items-center gap-2.5 min-w-[300px] max-w-[560px]">
                <button
                  type="button"
                  onClick={() => setReplayPlaying((p) => !p)}
                  className="px-2.5 py-1 text-xs font-medium bg-[#141e33] text-cyan-300 border border-cyan-500/35 rounded cursor-pointer whitespace-nowrap"
                >
                  {replayPlaying ? 'Pause' : 'Play'}
                </button>
                <span className="hidden md:inline text-[10px] font-mono uppercase tracking-wider text-slate-400 whitespace-nowrap">
                  {isBootStream ? 'Stream' : 'Replay'}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, activeReplay.snapshots.length - 1)}
                  value={replayIndex}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setReplayIndex(idx);
                    const s = activeReplay.snapshots[idx];
                    if (s) accumulateDwell(s);
                    setPulseToken((n) => n + 1);
                  }}
                  className="flex-1 min-w-[100px] accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
                  {replayIndex + 1}/{activeReplay.snapshots.length}
                </span>
                {isBootStream && (
                  <button
                    type="button"
                    onClick={handleExitReplayToLive}
                    className="px-2 py-1 text-[10px] font-mono bg-[#0f1626] hover:bg-[#1a243b] text-slate-300 border border-[#23304d] rounded cursor-pointer whitespace-nowrap"
                  >
                    Live
                  </button>
                )}
              </div>
            )}

            {/* Selected Node / Hub / Axis Telemetry Readout */}
            {selection && selectedCoord && (
              <aside
                aria-label="Selection Telemetry"
                className="absolute top-3 right-3 z-20 bg-[#05070e]/94 border border-[#1d273d] rounded px-3.5 py-3 w-[256px] space-y-2"
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#141a28] pb-2">
                  <div>
                    <div
                      className="text-xs font-semibold"
                      style={{ color: POLE_COLORS[selection.coordIndex].cssHex }}
                    >
                      {selection.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {selection.isEngineDefined ? 'Engine-defined element' : 'Illustrative visual node'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    className="text-xs text-slate-500 hover:text-slate-200 cursor-pointer"
                    aria-label="Close telemetry"
                  >
                    ✕
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-y-1 text-[11px] font-mono tabular-nums">
                  <dt className="text-slate-500">E / B</dt>
                  <dd className="text-right text-slate-100">
                    {selectedCoord.E[selection.coordIndex].toFixed(3)} / {selectedCoord.B[selection.coordIndex].toFixed(3)}
                  </dd>
                  <dt className="text-slate-500">D = E − B</dt>
                  <dd className="text-right text-slate-200">{selectedCoord.D[selection.coordIndex].toFixed(3)}</dd>
                  <dt className="text-slate-500">R_pos / R_neg</dt>
                  <dd className="text-right text-slate-200">
                    {selectedCoord.R_pos[selection.coordIndex].toFixed(2)} / {selectedCoord.R_neg[selection.coordIndex].toFixed(2)}
                  </dd>
                  <dt className="text-slate-500">Escalation P</dt>
                  <dd className="text-right text-slate-100">{selectedCoord.P_expanded[selection.coordIndex].toFixed(3)}</dd>
                  <dt className="text-slate-500">λ_eff / κ_eff</dt>
                  <dd className="text-right text-slate-300">
                    {selectedCoord.lambda_eff[selection.coordIndex].toFixed(3)} / {selectedCoord.kappa_eff[selection.coordIndex].toFixed(3)}
                  </dd>
                  <dt className="text-slate-500">dE/dt</dt>
                  <dd className="text-right text-slate-200">{selectedCoord.dE_dt[selection.coordIndex].toFixed(4)}</dd>
                  <dt className="text-slate-500">Decay term</dt>
                  <dd className="text-right text-slate-300">{selectedCoord.decay_term[selection.coordIndex].toFixed(4)}</dd>
                  <dt className="text-slate-500">dB/dt</dt>
                  <dd className="text-right text-slate-400">{selectedCoord.dB_dt[selection.coordIndex].toFixed(5)}</dd>
                  <dt className="text-slate-500">Dwell proxy</dt>
                  <dd className="text-right text-amber-300">
                    {localSustainedDwell[selection.coordIndex].toFixed(1)}s
                  </dd>
                </dl>
                <div className="text-[10px] text-slate-500 leading-snug pt-1.5 border-t border-[#141a28]">
                  Persistence ring uses dwell proxy; P8 persistence is unavailable on engine 3c8a6a4.
                </div>
              </aside>
            )}

            {/* Inline error toast (only when present) */}
            {error && (
              <div className="absolute bottom-14 left-3 z-20 bg-rose-950/90 border border-rose-700/60 text-rose-200 text-xs px-3 py-2 rounded max-w-md">
                {error}
              </div>
            )}

            {/* Collapsible Bottom Control Dock */}
            <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center pointer-events-none">
              <div className="w-full max-w-6xl pointer-events-auto">
                <div className="flex justify-end mb-1.5">
                  <button
                    type="button"
                    onClick={() => setDockOpen((v) => !v)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-[#05070e]/92 hover:bg-[#0d1322] text-slate-300 border border-[#1d263b] rounded cursor-pointer"
                  >
                    {dockOpen ? 'Hide Controls' : 'Show Controls'}
                  </button>
                </div>

                {dockOpen && (
                  <div className="bg-[#05070e]/94 border border-[#1a2234] rounded px-3.5 py-2.5 space-y-2.5">
                    {/* Row 1: Camera Views + Transport + Layer Toggles */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {CAMERA_PRESETS.map((cp) => (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() => setCameraPreset(cp.id)}
                            className="px-2 py-1 text-[11px] bg-[#0d1220] hover:bg-[#161e34] text-slate-300 border border-[#202a42] rounded cursor-pointer whitespace-nowrap"
                          >
                            {cp.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!activeReplay && (
                          <>
                            <button
                              type="button"
                              onClick={() => setLivePlaying((p) => !p)}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap ${
                                livePlaying
                                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                                  : 'bg-[#0d1220] text-slate-200 border-[#202a42] hover:bg-[#161e34]'
                              }`}
                            >
                              {livePlaying ? 'Pause' : 'Live Run'}
                            </button>
                            <label className="flex items-center gap-1 text-[11px] text-slate-400 cursor-pointer whitespace-nowrap px-1">
                              <input
                                type="checkbox"
                                checked={feedAppraisals}
                                onChange={(e) => setFeedAppraisals(e.target.checked)}
                                className="accent-cyan-400"
                              />
                              <span>Feed</span>
                            </label>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStep(2.0, config)}
                              className="px-2.5 py-1 text-[11px] bg-[#0d1220] hover:bg-[#161e34] text-slate-200 border border-[#202a42] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              Step +2s
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={handleOpposingPreset}
                              className="px-2.5 py-1 text-[11px] bg-[#0d1220] hover:bg-[#161e34] text-slate-200 border border-[#202a42] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              Opposing X
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReset(config, [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], [0.2, 0.2, 0.2, 0.2, 0.2, 0.2])}
                              className="px-2.5 py-1 text-[11px] bg-[#0d1220] hover:bg-[#161e34] text-slate-400 border border-[#202a42] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              Reset
                            </button>
                          </>
                        )}
                        {isBootStream && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleOpposingPreset}
                            className="px-2.5 py-1 text-[11px] bg-[#0d1220] hover:bg-[#161e34] text-slate-200 border border-[#202a42] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            Opposing X
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={showChart}
                            onChange={(e) => setShowChart(e.target.checked)}
                            className="accent-cyan-400"
                          />
                          <span>Graph</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={visualSettings.showEngineGeometry}
                            onChange={(e) => setVisualSettings((s) => ({ ...s, showEngineGeometry: e.target.checked }))}
                            className="accent-cyan-400"
                          />
                          <span>Axes</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={visualSettings.showIllustrativePathways}
                            onChange={(e) => setVisualSettings((s) => ({ ...s, showIllustrativePathways: e.target.checked }))}
                            className="accent-cyan-400"
                          />
                          <span>Brain shell</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={visualSettings.showBaselineRings}
                            onChange={(e) => setVisualSettings((s) => ({ ...s, showBaselineRings: e.target.checked }))}
                            className="accent-cyan-400"
                          />
                          <span>Rings</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={visualSettings.showAxisLabels}
                            onChange={(e) => setVisualSettings((s) => ({ ...s, showAxisLabels: e.target.checked }))}
                            className="accent-cyan-400"
                          />
                          <span>Labels</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={visualSettings.autoRotate}
                            onChange={(e) => setVisualSettings((s) => ({ ...s, autoRotate: e.target.checked }))}
                            className="accent-cyan-400"
                          />
                          <span>Orbit</span>
                        </label>
                      </div>
                    </div>

                    {/* Row 2: Render-Only Tracer & Visual Channel Controls */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2 border-t border-[#141a28]">
                      {[
                        {
                          label: 'Tracer life',
                          val: tracerSettings.lifetimeSec,
                          min: 0.4,
                          max: 6,
                          step: 0.1,
                          fmt: `${tracerSettings.lifetimeSec.toFixed(1)}s`,
                          set: (v: number) => setTracerSettings((s) => ({ ...s, lifetimeSec: v })),
                        },
                        {
                          label: 'Tracer fade',
                          val: tracerSettings.fadeRate,
                          min: 0.3,
                          max: 2.5,
                          step: 0.1,
                          fmt: `${tracerSettings.fadeRate.toFixed(1)}×`,
                          set: (v: number) => setTracerSettings((s) => ({ ...s, fadeRate: v })),
                        },
                        {
                          label: 'Tracer glow',
                          val: tracerSettings.brightness,
                          min: 0.3,
                          max: 2.4,
                          step: 0.05,
                          fmt: tracerSettings.brightness.toFixed(2),
                          set: (v: number) => setTracerSettings((s) => ({ ...s, brightness: v })),
                        },
                        {
                          label: 'Trail length',
                          val: tracerSettings.trailLength,
                          min: 0.15,
                          max: 1.0,
                          step: 0.05,
                          fmt: `${Math.round(tracerSettings.trailLength * 100)}%`,
                          set: (v: number) => setTracerSettings((s) => ({ ...s, trailLength: v })),
                        },
                        {
                          label: 'Intensity bias',
                          val: visualSettings.intensityBias,
                          min: -0.4,
                          max: 0.6,
                          step: 0.05,
                          fmt: visualSettings.intensityBias.toFixed(2),
                          set: (v: number) => setVisualSettings((s) => ({ ...s, intensityBias: v })),
                        },
                        {
                          label: 'Prominence bias',
                          val: visualSettings.prominenceBias,
                          min: -0.4,
                          max: 0.6,
                          step: 0.05,
                          fmt: visualSettings.prominenceBias.toFixed(2),
                          set: (v: number) => setVisualSettings((s) => ({ ...s, prominenceBias: v })),
                        },
                        {
                          label: 'Spectrum shift',
                          val: visualSettings.spectrumShiftStrength,
                          min: 0,
                          max: 1.5,
                          step: 0.05,
                          fmt: visualSettings.spectrumShiftStrength.toFixed(2),
                          set: (v: number) => setVisualSettings((s) => ({ ...s, spectrumShiftStrength: v })),
                        },
                        {
                          label: 'Neon bloom',
                          val: visualSettings.bloomStrength,
                          min: 0,
                          max: 1.6,
                          step: 0.05,
                          fmt: visualSettings.bloomStrength.toFixed(2),
                          set: (v: number) => setVisualSettings((s) => ({ ...s, bloomStrength: v })),
                        },
                      ].map((ctrl) => (
                        <label key={ctrl.label} className="space-y-0.5 text-[10px] text-slate-400">
                          <div className="flex justify-between font-mono tabular-nums">
                            <span className="truncate">{ctrl.label}</span>
                            <span className="text-slate-200">{ctrl.fmt}</span>
                          </div>
                          <input
                            type="range"
                            min={ctrl.min}
                            max={ctrl.max}
                            step={ctrl.step}
                            value={ctrl.val}
                            onChange={(e) => ctrl.set(Number(e.target.value))}
                            className="w-full h-1 accent-cyan-400 cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'control' && (
          <ControlWorkspace
            info={info}
            config={config}
            latestSnapshot={latestSnapshot}
            events={events}
            busy={busy}
            error={error}
            onInjectEvent={handleInjectEvent}
            onStep={handleStep}
            onReset={handleReset}
            onSaveSession={handleSaveSession}
            onConfigChange={setConfig}
          />
        )}

        {tab === 'fuzz' && (
          <FuzzLabWorkspace
            info={info}
            config={config}
            busy={busy}
            error={error}
            onRunFuzz={handleRunFuzz}
            onOpenReplay={handleOpenReplay}
          />
        )}

        {tab === 'history' && (
          <HistoryWorkspace
            experiments={experiments}
            activeReplay={activeReplay}
            replayIndex={replayIndex}
            replayPlaying={replayPlaying}
            onSelectExperiment={handleSelectExperiment}
            onDeleteExperiment={handleDeleteExperiment}
            onReplayToggle={() => setReplayPlaying((p) => !p)}
            onReplaySeek={(idx) => {
              setReplayIndex(idx);
              const s = activeReplay?.snapshots[idx];
              if (s) accumulateDwell(s);
              setPulseToken((n) => n + 1);
            }}
            onExitReplay={() => {
              setReplayPlaying(false);
              setActiveReplay(null);
            }}
            onSwitchToBrain={() => setTab('brain')}
          />
        )}

        {tab === 'diagnostics' && (
          <DiagnosticsWorkspace info={info} snapshot={activeSnapshot} diagnostics={diagnostics} />
        )}
      </main>
    </div>
  );
}

export default App;
