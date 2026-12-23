import { useState } from 'react';
import { POLE_COLORS } from '../observatory/colorField';
import type {
  ArchitectureType,
  BaselinePolicy,
  BoundaryPolicy,
  EngineConfig,
  EngineInfo,
  EnrichedSnapshot,
  EvidenceType,
  IntegrationMethod,
  ModulationLaw,
  ObservatoryEvent,
  ProvenancePolicy,
  SourceType,
} from '../observatory/types';

interface Props {
  info: EngineInfo | null;
  config: EngineConfig;
  latestSnapshot: EnrichedSnapshot;
  events: ObservatoryEvent[];
  busy: boolean;
  error: string | null;
  onInjectEvent: (event: Partial<ObservatoryEvent>, autoStepDuration?: number) => Promise<void>;
  onStep: (duration: number, cfg?: EngineConfig) => Promise<void>;
  onReset: (cfg: EngineConfig, initialE: number[], initialB: number[]) => Promise<void>;
  onSaveSession: (title: string) => Promise<void>;
  onConfigChange: (cfg: EngineConfig) => void;
}

export function ControlWorkspace({
  info,
  config,
  latestSnapshot,
  events,
  busy,
  error,
  onInjectEvent,
  onStep,
  onReset,
  onSaveSession,
  onConfigChange,
}: Props) {
  const [impulse, setImpulse] = useState<number[]>([0.85, 0.0, 0.0, 0.0, 0.0, 0.0]);
  const [sourceType, setSourceType] = useState<SourceType>('external_observed');
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('sensor');
  const [corroborated, setCorroborated] = useState(true);
  const [quality, setQuality] = useState(0.95);
  const [confidence, setConfidence] = useState(0.95);
  const [uncertainty, setUncertainty] = useState(0.05);
  const [significance, setSignificance] = useState(0.6);
  const [eventDuration, setEventDuration] = useState(3.0);
  const [stepDuration, setStepDuration] = useState(2.0);
  const [initE, setInitE] = useState<number[]>([0.2, 0.2, 0.2, 0.2, 0.2, 0.2]);
  const [initB, setInitB] = useState<number[]>([0.2, 0.2, 0.2, 0.2, 0.2, 0.2]);
  const [sessionTitle, setSessionTitle] = useState('');

  const updateImpulse = (idx: number, val: number) => {
    setImpulse((prev) => prev.map((x, i) => (i === idx ? val : x)));
  };

  const applyPreset = (vec: number[], corr = true, src: SourceType = 'external_observed', ev: EvidenceType = 'sensor') => {
    setImpulse(vec);
    setCorroborated(corr);
    setSourceType(src);
    setEvidenceType(ev);
  };

  const submit = async (autoStep: boolean) => {
    await onInjectEvent(
      {
        t_start: latestSnapshot.t,
        duration: eventDuration,
        source_type: sourceType,
        evidence_type: evidenceType,
        raw_appraisal: impulse,
        quality,
        confidence,
        uncertainty,
        corroborated,
        significance,
      },
      autoStep ? eventDuration : undefined,
    );
  };

  const setCfgField = <K extends keyof EngineConfig>(k: K, v: EngineConfig[K]) => {
    onConfigChange({ ...config, [k]: v });
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-6 bg-[#020206]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Event Injection */}
        <section className="xl:col-span-7 space-y-5 bg-[#070910] border border-[#1a2030] rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141a28] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Structured Event Injection</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Six independent unipolar coordinates — opposing poles never cancel.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              t = {latestSnapshot.t.toFixed(2)}s
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset([0.85, 0.75, 0, 0, 0, 0])}
              className="px-2.5 py-1.5 text-xs bg-[#101420] hover:bg-[#171d2e] text-slate-200 border border-[#242c42] rounded cursor-pointer whitespace-nowrap"
            >
              Opposing X (+X 0.85, -X 0.75)
            </button>
            <button
              type="button"
              onClick={() => applyPreset([0.9, 0.4, 0.85, 0.65, 0.9, 0.7])}
              className="px-2.5 py-1.5 text-xs bg-[#101420] hover:bg-[#171d2e] text-slate-200 border border-[#242c42] rounded cursor-pointer whitespace-nowrap"
            >
              Full-spectrum pulse
            </button>
            <button
              type="button"
              onClick={() => applyPreset([0.9, 0, 0.85, 0, 0, 0], false, 'model_generated', 'synthetic')}
              className="px-2.5 py-1.5 text-xs bg-[#101420] hover:bg-[#171d2e] text-amber-300 border border-[#242c42] rounded cursor-pointer whitespace-nowrap"
            >
              Uncorroborated model event
            </button>
            <button
              type="button"
              onClick={() => applyPreset([0, 0, 0, 0, 0, 0])}
              className="px-2.5 py-1.5 text-xs bg-[#101420] hover:bg-[#171d2e] text-slate-400 border border-[#242c42] rounded cursor-pointer whitespace-nowrap"
            >
              Zero vector
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {POLE_COLORS.map((pole) => (
              <div key={pole.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold" style={{ color: pole.cssHex }}>
                    {pole.name} · {pole.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {impulse[pole.index].toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={impulse[pole.index]}
                  onChange={(e) => updateImpulse(pole.index, Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                  style={{ accentColor: pole.cssHex }}
                />
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
                  <span>E={latestSnapshot.E[pole.index].toFixed(3)}</span>
                  <span>B={latestSnapshot.B[pole.index].toFixed(3)}</span>
                  <span>P={latestSnapshot.P_expanded[pole.index].toFixed(3)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#141a28]">
            <label className="text-xs text-slate-400 space-y-1">
              <span>Source</span>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.source_types || ['external_observed', 'subject_reported', 'model_generated']).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Evidence</span>
              <select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.evidence_types || ['sensor', 'tool_log', 'human_corroborated', 'self_appraisal', 'synthetic']).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Event duration (s)</span>
              <input
                type="number"
                min={0.1}
                max={120}
                step={0.5}
                value={eventDuration}
                onChange={(e) => setEventDuration(Number(e.target.value))}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
            </label>
            <label className="flex items-end pb-1.5 gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={corroborated}
                onChange={(e) => setCorroborated(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>Corroborated</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Quality', val: quality, set: setQuality },
              { label: 'Confidence', val: confidence, set: setConfidence },
              { label: 'Uncertainty', val: uncertainty, set: setUncertainty },
              { label: 'Significance', val: significance, set: setSignificance },
            ].map((item) => (
              <label key={item.label} className="text-xs text-slate-400 space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>{item.label}</span>
                  <span className="text-slate-200">{item.val.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>
            ))}
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-800/50 rounded px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => submit(true)}
              className="px-4 py-2 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Inject &amp; advance {eventDuration}s
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => submit(false)}
              className="px-3.5 py-2 text-xs font-medium bg-[#121726] hover:bg-[#1a2236] text-slate-100 border border-[#26304a] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Queue event only
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <input
                type="number"
                min={0.1}
                max={60}
                step={0.5}
                value={stepDuration}
                onChange={(e) => setStepDuration(Number(e.target.value))}
                className="w-16 bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => onStep(stepDuration, config)}
                className="px-3.5 py-2 text-xs font-medium bg-[#121726] hover:bg-[#1a2236] text-slate-100 border border-[#26304a] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Advance (s)
              </button>
            </div>
          </div>
        </section>

        {/* Right: Engine Config & Reset */}
        <section className="xl:col-span-5 space-y-5 bg-[#070910] border border-[#1a2030] rounded-lg p-5">
          <div className="border-b border-[#141a28] pb-3">
            <h2 className="text-sm font-semibold text-slate-100">Engine Configuration</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Passed directly to emo_ai.simulation.SimulationConfig.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-400 space-y-1">
              <span>Architecture</span>
              <select
                value={config.architecture}
                onChange={(e) => setCfgField('architecture', e.target.value as ArchitectureType)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.architectures || ['A', 'B1', 'B2', 'B3', 'C']).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Integration method</span>
              <select
                value={config.integration_method}
                onChange={(e) => setCfgField('integration_method', e.target.value as IntegrationMethod)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.integration_methods || ['exact', 'euler', 'rk4', 'rk45']).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Baseline policy</span>
              <select
                value={config.baseline.policy}
                onChange={(e) => onConfigChange({ ...config, baseline: { ...config.baseline, policy: e.target.value as BaselinePolicy } })}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.baseline_policies || ['frozen', 'gated_slow_ema', 'bounded_anchor']).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Boundary policy</span>
              <select
                value={config.boundary_policy || 'clamped_baseline'}
                onChange={(e) => setCfgField('boundary_policy', e.target.value as BoundaryPolicy)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.boundary_policies || ['strict_exact', 'clamped_baseline', 'epsilon_regularized']).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Provenance policy</span>
              <select
                value={config.provenance_policy}
                onChange={(e) => setCfgField('provenance_policy', e.target.value as ProvenancePolicy)}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.provenance_policies || ['strict_corroborated', 'binary_trusted_only', 'unfiltered_control']).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Modulation law</span>
              <select
                value={config.escalation.modulation_law}
                onChange={(e) => onConfigChange({ ...config, escalation: { ...config.escalation, modulation_law: e.target.value as ModulationLaw } })}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs text-slate-100"
              >
                {(info?.enums.modulation_laws || ['original', 'michaelis_menten', 'exp_saturating', 'bounded_hill']).map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Step dt (s)</span>
              <input
                type="number"
                min={0.05}
                max={10}
                step={0.05}
                value={config.dt}
                onChange={(e) => setCfgField('dt', Number(e.target.value))}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400 space-y-1">
              <span>Baseline tau_B (s)</span>
              <input
                type="number"
                min={5}
                max={3600}
                step={5}
                value={config.baseline.tau_B[0]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  onConfigChange({ ...config, baseline: { ...config.baseline, tau_B: [v, v, v, v, v, v] } });
                }}
                className="w-full bg-[#0d111b] border border-[#232b40] rounded px-2 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-[#141a28] space-y-2.5">
            <div className="text-xs font-medium text-slate-300">Initial E / B on reset</div>
            <div className="grid grid-cols-6 gap-2">
              {POLE_COLORS.map((p) => (
                <div key={p.name} className="space-y-1">
                  <div className="text-[11px] font-mono text-center" style={{ color: p.cssHex }}>{p.name}</div>
                  <input
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={initE[p.index]}
                    onChange={(e) => setInitE((prev) => prev.map((x, i) => (i === p.index ? Number(e.target.value) : x)))}
                    className="w-full bg-[#0d111b] border border-[#232b40] rounded px-1 py-1 text-[11px] font-mono tabular-nums text-center text-slate-100"
                    title={`${p.name} initial E`}
                  />
                  <input
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={initB[p.index]}
                    onChange={(e) => setInitB((prev) => prev.map((x, i) => (i === p.index ? Number(e.target.value) : x)))}
                    className="w-full bg-[#0a0e16] border border-[#1d2436] rounded px-1 py-1 text-[11px] font-mono tabular-nums text-center text-slate-400"
                    title={`${p.name} initial B`}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => onReset(config, initE, initB)}
                className="px-3.5 py-2 text-xs font-medium bg-[#141a29] hover:bg-[#1c243a] text-slate-100 border border-[#2a3552] rounded disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Reset engine state
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const e = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2];
                  const b = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2];
                  setInitE(e);
                  setInitB(b);
                  onReset(config, e, b);
                }}
                className="px-3 py-2 text-xs text-slate-400 hover:text-slate-200 border border-[#1e2638] rounded cursor-pointer whitespace-nowrap"
              >
                Dormant resting (0.2)
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#141a28] flex items-center gap-2">
            <input
              type="text"
              placeholder="Optional title to save live session"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              className="flex-1 bg-[#0d111b] border border-[#232b40] rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600"
            />
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onSaveSession(sessionTitle);
                setSessionTitle('');
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#121726] hover:bg-[#1a2236] text-slate-100 border border-[#26304a] rounded cursor-pointer whitespace-nowrap"
            >
              Save to History
            </button>
          </div>
        </section>

        {/* Bottom: Event Provenance Log */}
        <section className="xl:col-span-12 bg-[#070910] border border-[#1a2030] rounded-lg p-5">
          <div className="flex items-center justify-between border-b border-[#141a28] pb-3 mb-3">
            <h2 className="text-sm font-semibold text-slate-100">Submitted Events &amp; Provenance Gate Decisions</h2>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {events.length} event{events.length === 1 ? '' : 's'}
            </span>
          </div>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500">No events injected yet. Engine remains in its resting state.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-[#141a28]">
                    <th className="py-2 pr-3 font-medium">Event ID</th>
                    <th className="py-2 pr-3 font-medium">Window</th>
                    <th className="py-2 pr-3 font-medium">Source / Evidence</th>
                    <th className="py-2 pr-3 font-medium">Corrob.</th>
                    <th className="py-2 pr-3 font-medium">Raw Appraisal</th>
                    <th className="py-2 pr-3 font-medium">Primary</th>
                    <th className="py-2 pr-3 font-medium">Escalation</th>
                    <th className="py-2 pr-3 font-medium">Baseline</th>
                    <th className="py-2 font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111624]">
                  {events.slice().reverse().slice(0, 20).map((ev) => {
                    const dec = ev.provenance_decision;
                    return (
                      <tr key={ev.event_id} className="text-slate-300">
                        <td className="py-2 pr-3 text-slate-400">{ev.event_id}</td>
                        <td className="py-2 pr-3">{ev.t_start.toFixed(1)}–{ev.t_end.toFixed(1)}s</td>
                        <td className="py-2 pr-3">{ev.source_type} · {ev.evidence_type}</td>
                        <td className="py-2 pr-3">{ev.corroborated ? 'Yes' : 'No'}</td>
                        <td className="py-2 pr-3">[{ev.raw_appraisal.map((v) => v.toFixed(2)).join(', ')}]</td>
                        <td className={`py-2 pr-3 ${dec?.permitted_for_primary ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {dec ? (dec.permitted_for_primary ? 'Allow' : 'Block') : '—'}
                        </td>
                        <td className={`py-2 pr-3 ${dec?.permitted_for_escalation ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {dec ? (dec.permitted_for_escalation ? 'Allow' : 'Block') : '—'}
                        </td>
                        <td className={`py-2 pr-3 ${dec?.permitted_for_baseline ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {dec ? (dec.permitted_for_baseline ? 'Allow' : 'Block') : '—'}
                        </td>
                        <td className="py-2 text-slate-400">{dec?.rejection_reason || 'accepted'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
