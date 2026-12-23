import { TimeSeriesChart } from './TimeSeriesChart';
import { POLE_COLORS } from '../observatory/colorField';
import type { ExperimentRecord, ExperimentSummary } from '../observatory/types';

interface Props {
  experiments: ExperimentSummary[];
  activeReplay: ExperimentRecord | null;
  replayIndex: number;
  replayPlaying: boolean;
  onSelectExperiment: (id: string) => Promise<void>;
  onDeleteExperiment: (id: string) => Promise<void>;
  onReplayToggle: () => void;
  onReplaySeek: (index: number) => void;
  onExitReplay: () => void;
  onSwitchToBrain: () => void;
}

export function HistoryWorkspace({
  experiments,
  activeReplay,
  replayIndex,
  replayPlaying,
  onSelectExperiment,
  onDeleteExperiment,
  onReplayToggle,
  onReplaySeek,
  onExitReplay,
  onSwitchToBrain,
}: Props) {
  const snap = activeReplay?.snapshots[Math.min(replayIndex, (activeReplay?.snapshots.length || 1) - 1)];

  return (
    <div className="h-full overflow-y-auto px-6 py-6 bg-[#020206]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 bg-[#070910] border border-[#1a2030] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#141a28] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Recorded Experiments</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">{experiments.length}</span>
          </div>
          {experiments.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">
              No saved experiments yet. Save a live session in Control or run a scenario in Fuzz Lab.
            </div>
          ) : (
            <div className="divide-y divide-[#111624] max-h-[70vh] overflow-y-auto">
              {experiments.map((exp) => {
                const isActive = activeReplay?.id === exp.id;
                return (
                  <div
                    key={exp.id}
                    className={`p-3.5 transition-colors ${isActive ? 'bg-[#101627]' : 'hover:bg-[#0b0f1a]'}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectExperiment(exp.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="text-xs font-medium text-slate-100 truncate">{exp.title}</div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
                        {exp.kind} · {exp.architecture} · {exp.integration_method} · {exp.n_steps} steps
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                        seed={exp.seed} · events={exp.n_events}
                        {exp.anomaly_count > 0 ? ` · ${exp.anomaly_count} alerts` : ''}
                      </div>
                    </button>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onDeleteExperiment(exp.id)}
                        className="text-[11px] text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        <section className="lg:col-span-8 space-y-5">
          {!activeReplay ? (
            <div className="bg-[#070910] border border-[#1a2030] rounded-lg p-10 text-center text-xs text-slate-400">
              Select a recorded experiment on the left to inspect its trajectory and drive the 3D Neural Replay.
            </div>
          ) : (
            <>
              <div className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141a28] pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">{activeReplay.title}</h2>
                    <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                      {activeReplay.config.architecture} · {activeReplay.config.integration_method} · dt={activeReplay.config.dt}s · {activeReplay.config.baseline.policy} · {activeReplay.config.provenance_policy}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onSwitchToBrain}
                      className="px-3 py-1.5 text-xs font-medium bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded cursor-pointer whitespace-nowrap"
                    >
                      View in 3D Brain
                    </button>
                    <button
                      type="button"
                      onClick={onExitReplay}
                      className="px-3 py-1.5 text-xs text-slate-300 border border-[#252e45] rounded hover:bg-[#131929] cursor-pointer whitespace-nowrap"
                    >
                      Exit Replay
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onReplaySeek(Math.max(0, replayIndex - 1))}
                    className="px-2.5 py-1.5 text-xs bg-[#111726] border border-[#242e47] rounded text-slate-200 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={onReplayToggle}
                    className="px-3.5 py-1.5 text-xs font-medium bg-[#182238] border border-cyan-500/40 rounded text-cyan-300 cursor-pointer"
                  >
                    {replayPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReplaySeek(Math.min(activeReplay.snapshots.length - 1, replayIndex + 1))}
                    className="px-2.5 py-1.5 text-xs bg-[#111726] border border-[#242e47] rounded text-slate-200 cursor-pointer"
                  >
                    Next
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, activeReplay.snapshots.length - 1)}
                    value={replayIndex}
                    onChange={(e) => onReplaySeek(Number(e.target.value))}
                    className="flex-1 min-w-[140px] accent-cyan-400 cursor-pointer"
                  />
                  <span className="text-xs font-mono tabular-nums text-slate-300">
                    step {replayIndex + 1}/{activeReplay.snapshots.length} · t={snap?.t.toFixed(2)}s
                  </span>
                </div>

                <TimeSeriesChart snapshots={activeReplay.snapshots} highlightIndex={replayIndex} height={240} />

                {snap && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-[#141a28]">
                    {POLE_COLORS.map((p) => (
                      <div key={p.name} className="bg-[#0a0e17] border border-[#1a2235] rounded p-2.5 text-[11px] font-mono tabular-nums">
                        <div className="font-semibold" style={{ color: p.cssHex }}>{p.name}</div>
                        <div className="text-slate-200 mt-1">E {snap.E[p.index].toFixed(3)}</div>
                        <div className="text-slate-400">B {snap.B[p.index].toFixed(3)}</div>
                        <div className="text-slate-500">P {snap.P_expanded[p.index].toFixed(3)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-2">
                <h3 className="text-sm font-semibold text-slate-100">Diagnostics &amp; Events</h3>
                <div className="text-xs font-mono tabular-nums text-slate-400">
                  clips={activeReplay.diagnostics.clip_events} · non_finite={activeReplay.diagnostics.non_finite_events} · solver_failures={activeReplay.diagnostics.solver_failures} · events={activeReplay.events.length}
                </div>
                {activeReplay.diagnostics.notes.length > 0 && (
                  <ul className="text-xs font-mono text-amber-300 list-disc pl-5 space-y-1">
                    {activeReplay.diagnostics.notes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
