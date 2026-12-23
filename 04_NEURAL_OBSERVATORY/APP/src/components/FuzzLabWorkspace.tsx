import { useState } from 'react';
import { TimeSeriesChart } from './TimeSeriesChart';
import type { EngineConfig, EngineInfo, ExperimentRecord } from '../observatory/types';

interface Props {
  info: EngineInfo | null;
  config: EngineConfig;
  busy: boolean;
  error: string | null;
  onRunFuzz: (payload: { scenario: string; seed: number; n_runs: number; duration: number; config: EngineConfig }) => Promise<ExperimentRecord | null>;
  onOpenReplay: (record: ExperimentRecord) => void;
}

const SCENARIO_LABELS: Record<string, string> = {
  random_impulses: 'Randomized coordinate impulses',
  opposing_activation: 'Opposing-pole activation (non-canceling)',
  multi_coord_simultaneous: 'Simultaneous multi-coordinate activation',
  repeated_reinforcement: 'Repeated reinforcement pulses',
  long_duration: 'Long-duration stimulation',
  sudden_changes: 'Sudden input shifts',
  baseline_migration: 'Adaptive baseline migration',
  decay_recovery: 'Pure decay & recovery',
  provenance_mix: 'Corroborated vs uncorroborated mix',
  timestep_comparison: 'Timestep sensitivity comparison (dt)',
  boundary_conditions: 'Boundary conditions (B in {0, 1})',
};

export function FuzzLabWorkspace({ info, config, busy, error, onRunFuzz, onOpenReplay }: Props) {
  const scenarios = info?.fuzz_scenarios || Object.keys(SCENARIO_LABELS);
  const [scenario, setScenario] = useState('opposing_activation');
  const [seed, setSeed] = useState(42);
  const [nRuns, setNRuns] = useState(4);
  const [duration, setDuration] = useState(24);
  const [result, setResult] = useState<ExperimentRecord | null>(null);

  const run = async () => {
    const rec = await onRunFuzz({ scenario, seed, n_runs: nRuns, duration, config });
    if (rec) setResult(rec);
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-6 bg-[#020206]">
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141a28] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Neural Fuzzing Laboratory</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Executes deterministic randomized scenarios directly against emo_ai.simulation.run_simulation and saves every run to History.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={run}
              className="px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {busy ? 'Running engine…' : 'Run Fuzz Experiment'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="text-xs text-slate-400 space-y-1">
              <span>Scenario</span>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {scenarios.map((s) => (
                  <option key={s} value={s}>{SCENARIO_LABELS[s] || s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Random seed</span>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Runs (1–12)</span>
              <input
                type="number"
                min={1}
                max={12}
                disabled={scenario === 'timestep_comparison'}
                value={scenario === 'timestep_comparison' ? 4 : nRuns}
                onChange={(e) => setNRuns(Math.min(12, Math.max(1, Number(e.target.value))))}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100 disabled:opacity-50"
              />
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Duration (s)</span>
              <input
                type="number"
                min={1}
                max={500}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
            </label>
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            Active config: arch={config.architecture} · solver={config.integration_method} · dt={config.dt}s · baseline={config.baseline.policy} · provenance={config.provenance_policy}
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded px-3 py-2">{error}</div>
          )}
        </section>

        {result && (
          <div className="space-y-6">
            <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{result.title}</h3>
                  <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                    id={result.id} · seed={result.seed} · snapshots={result.snapshots.length} · events={result.events.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReplay(result)}
                  className="px-3.5 py-2 text-xs font-medium bg-[#141b2d] hover:bg-[#1c2640] text-cyan-300 border border-cyan-500/40 rounded cursor-pointer whitespace-nowrap"
                >
                  Open in 3D Replay
                </button>
              </div>
              <TimeSeriesChart snapshots={result.snapshots} height={220} />
            </section>

            {result.timestep_comparison && (
              <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-100">Timestep Convergence Comparison</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono tabular-nums">
                    <thead>
                      <tr className="text-left text-slate-500 border-b border-[#141a28]">
                        <th className="py-2 pr-4 font-medium">dt (s)</th>
                        <th className="py-2 pr-4 font-medium">Max |E − E_ref|</th>
                        <th className="py-2 pr-4 font-medium">Clips</th>
                        <th className="py-2 pr-4 font-medium">Solver Fails</th>
                        <th className="py-2 pr-4 font-medium">Wall (ms)</th>
                        <th className="py-2 font-medium">Final E</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#111624] text-slate-300">
                      {result.timestep_comparison.map((row) => (
                        <tr key={row.dt}>
                          <td className="py-2 pr-4">{row.dt}</td>
                          <td className="py-2 pr-4">{row.max_E_diff_vs_ref.toExponential(3)}</td>
                          <td className="py-2 pr-4">{row.diagnostics.clip_events}</td>
                          <td className="py-2 pr-4">{row.diagnostics.solver_failures}</td>
                          <td className="py-2 pr-4">{(row.wall_time_sec * 1000).toFixed(2)}</td>
                          <td className="py-2">[{row.final_E.map((v) => v.toFixed(3)).join(', ')}]</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-100">Detected Anomalies &amp; Invariant Checks</h3>
              {(!result.anomalies || result.anomalies.length === 0) ? (
                <p className="text-xs text-emerald-400">All numerical bounds, finiteness, and provenance invariants held with zero anomalies.</p>
              ) : (
                <div className="divide-y divide-[#111624]">
                  {result.anomalies.map((a, idx) => (
                    <div key={`${a.code}-${idx}`} className="py-2 flex flex-wrap items-center gap-3 text-xs">
                      <span
                        className={`font-mono uppercase font-semibold w-16 ${
                          a.severity === 'critical'
                            ? 'text-rose-400'
                            : a.severity === 'warning'
                            ? 'text-amber-300'
                            : 'text-cyan-300'
                        }`}
                      >
                        {a.severity}
                      </span>
                      <span className="font-mono text-slate-300">{a.code}</span>
                      <span className="text-slate-500">run #{a.run_index}</span>
                      <span className="text-slate-200">{a.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
