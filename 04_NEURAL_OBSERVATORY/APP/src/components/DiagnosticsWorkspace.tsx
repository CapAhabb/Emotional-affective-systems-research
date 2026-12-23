import { useState } from 'react';
import { POLE_COLORS } from '../observatory/colorField';
import { MAPPING_DOCUMENTATION } from '../observatory/stateMapping';
import type { EngineInfo, EnrichedSnapshot, IntegrationDiagnostics } from '../observatory/types';

interface Props {
  info: EngineInfo | null;
  snapshot: EnrichedSnapshot;
  diagnostics: IntegrationDiagnostics;
}

const DOC_LINKS = [
  { label: 'Wrapper Architecture', url: '/outputs/WRAPPER_ARCHITECTURE.md' },
  { label: 'Wrapper API', url: '/outputs/WRAPPER_API.md' },
  { label: 'Wrapper Status & P8 Boundary', url: '/outputs/WRAPPER_STATUS.md' },
  { label: 'Neural Visualization Spec', url: '/outputs/NEURAL_VISUALIZATION_SPEC.md' },
  { label: 'Visual State Mapping', url: '/outputs/VISUAL_STATE_MAPPING.md' },
  { label: 'P8 Audit Report (d31a5866)', url: '/outputs/EMO_AI_P8_D31A5866_AUDIT_REPORT.md' },
];

export function DiagnosticsWorkspace({ info, snapshot, diagnostics }: Props) {
  const [docContent, setDocContent] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState<string>('');

  const openDoc = async (label: string, url: string) => {
    setDocTitle(label);
    try {
      const res = await fetch(url);
      setDocContent(res.ok ? await res.text() : `Could not load ${url}`);
    } catch {
      setDocContent(`Failed to fetch ${url}`);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-6 bg-[#020206]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Engine Identity & P8 Boundary */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">Authoritative Connected Engine</h2>
            <dl className="grid grid-cols-2 gap-y-2 text-xs font-mono tabular-nums">
              <dt className="text-slate-500">Git Commit</dt>
              <dd className="text-slate-200 truncate">{info?.git_commit || '—'}</dd>
              <dt className="text-slate-500">Engine SHA-256</dt>
              <dd className="text-cyan-300">{info?.engine_sha256 || '—'}</dd>
              <dt className="text-slate-500">Python</dt>
              <dd className="text-slate-200">{info?.python_version || '—'}</dd>
              <dt className="text-slate-500">NumPy / SciPy</dt>
              <dd className="text-slate-200">
                {info?.dependencies.numpy || '—'} / {info?.dependencies.scipy || '—'}
              </dd>
              <dt className="text-slate-500">Spec Version</dt>
              <dd className="text-slate-200">{info?.spec_version || '—'}</dd>
              <dt className="text-slate-500">Active Mode / Epoch</dt>
              <dd className="text-slate-200">m={snapshot.mode} · epoch={snapshot.epoch} · seq={snapshot.sequence}</dd>
            </dl>
          </div>

          <div className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">P8 Persistence Boundary</h2>
            <div className="text-xs font-mono text-amber-300">
              Status: {info?.capabilities.p8_persistence ? 'Available in connected engine' : 'Unavailable in connected local engine (3c8a6a4)'}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {info?.capabilities.p8_note || 'Checking connected engine capabilities…'}
            </p>
            <div className="text-xs font-mono tabular-nums text-slate-400 pt-2 border-t border-[#141a28]">
              Accepted={snapshot.accepted_evidence_count} · Rejected={snapshot.rejected_uncorroborated_count} ·
              Clips={diagnostics.clip_events} · Non-finite={diagnostics.non_finite_events} · Solver fails={diagnostics.solver_failures}
            </div>
            {diagnostics.notes.length > 0 && (
              <div className="text-xs font-mono text-amber-300 space-y-1">
                {diagnostics.notes.map((n, i) => (
                  <div key={i}>{n}</div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6-Coordinate Live Mathematical State Table */}
        <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#141a28] pb-3">
            <h2 className="text-sm font-semibold text-slate-100">Six-Coordinate Mathematical Telemetry (t = {snapshot.t.toFixed(2)}s)</h2>
            <div className="text-xs font-mono tabular-nums text-slate-400">
              Axis conflict C = [{snapshot.axis_conflict.map((v) => v.toFixed(3)).join(', ')}] · Net summary S = [{snapshot.non_destructive_net_summary.map((v) => v.toFixed(3)).join(', ')}]
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono tabular-nums">
              <thead>
                <tr className="text-left text-slate-500 border-b border-[#141a28]">
                  <th className="py-2 pr-3 font-medium">Coord</th>
                  <th className="py-2 pr-3 font-medium">E</th>
                  <th className="py-2 pr-3 font-medium">B</th>
                  <th className="py-2 pr-3 font-medium">D = E−B</th>
                  <th className="py-2 pr-3 font-medium">R_pos</th>
                  <th className="py-2 pr-3 font-medium">R_neg</th>
                  <th className="py-2 pr-3 font-medium">P_exp</th>
                  <th className="py-2 pr-3 font-medium">λ_eff</th>
                  <th className="py-2 pr-3 font-medium">κ_eff</th>
                  <th className="py-2 pr-3 font-medium">dE/dt</th>
                  <th className="py-2 pr-3 font-medium">Decay term</th>
                  <th className="py-2 font-medium">dB/dt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111624] text-slate-200">
                {POLE_COLORS.map((p) => (
                  <tr key={p.name}>
                    <td className="py-2 pr-3 font-semibold" style={{ color: p.cssHex }}>{p.name}</td>
                    <td className="py-2 pr-3">{snapshot.E[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.B[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.D[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.R_pos[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.R_neg[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.P_expanded[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.lambda_eff[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.kappa_eff[p.index].toFixed(4)}</td>
                    <td className="py-2 pr-3">{snapshot.dE_dt[p.index].toFixed(5)}</td>
                    <td className="py-2 pr-3 text-slate-300">{snapshot.decay_term[p.index].toFixed(5)}</td>
                    <td className="py-2 text-slate-400">{snapshot.dB_dt[p.index].toFixed(5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Visual State Mapping Reference */}
        <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">Engine-to-Visual Mapping Reference</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b border-[#141a28]">
                  <th className="py-2 pr-3 font-medium">Engine Variable</th>
                  <th className="py-2 pr-3 font-medium">Visual Channel</th>
                  <th className="py-2 pr-3 font-medium">Transform Formula</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111624] text-slate-300">
                {MAPPING_DOCUMENTATION.map((row) => (
                  <tr key={row.engineVar}>
                    <td className="py-2 pr-3 font-mono text-slate-200">{row.engineVar}</td>
                    <td className="py-2 pr-3">{row.visualChannel}</td>
                    <td className="py-2 pr-3 font-mono text-slate-400">{row.transform}</td>
                    <td className="py-2 font-mono text-slate-400">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Documentation Viewer */}
        <section className="bg-[#070910] border border-[#1a2030] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">Observatory &amp; Audit Documents</h2>
          <div className="flex flex-wrap gap-2">
            {DOC_LINKS.map((doc) => (
              <button
                key={doc.url}
                type="button"
                onClick={() => openDoc(doc.label, doc.url)}
                className="px-3 py-1.5 text-xs bg-[#101624] hover:bg-[#172036] text-slate-200 border border-[#242e47] rounded cursor-pointer whitespace-nowrap"
              >
                {doc.label}
              </button>
            ))}
          </div>
          {docContent && (
            <div className="mt-3 border border-[#1d2538] rounded bg-[#04060b] overflow-hidden">
              <div className="px-3 py-2 bg-[#0b0f1a] border-b border-[#1d2538] flex items-center justify-between text-xs text-slate-300">
                <span>{docTitle}</span>
                <button type="button" onClick={() => setDocContent(null)} className="text-slate-500 hover:text-slate-200 cursor-pointer">
                  Close
                </button>
              </div>
              <pre className="p-4 text-xs font-mono text-slate-300 whitespace-pre-wrap max-h-[360px] overflow-y-auto">
                {docContent}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
