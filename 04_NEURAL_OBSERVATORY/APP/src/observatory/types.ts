export type CoordIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type CoordName = '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';

export const COORD_NAMES: readonly CoordName[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'] as const;
export const AXIS_NAMES = ['X', 'Y', 'Z'] as const;

export type ArchitectureType = 'A' | 'B1' | 'B2' | 'B3' | 'C';
export type IntegrationMethod = 'exact' | 'euler' | 'rk4' | 'rk45';
export type BaselinePolicy = 'frozen' | 'gated_slow_ema' | 'bounded_anchor';
export type BoundaryPolicy = 'strict_exact' | 'clamped_baseline' | 'epsilon_regularized';
export type ProvenancePolicy = 'strict_corroborated' | 'binary_trusted_only' | 'unfiltered_control';
export type ModulationLaw = 'original' | 'michaelis_menten' | 'exp_saturating' | 'bounded_hill';
export type SourceType = 'external_observed' | 'subject_reported' | 'model_generated';
export type EvidenceType = 'sensor' | 'tool_log' | 'human_corroborated' | 'self_appraisal' | 'synthetic';

export interface EngineConfig {
  architecture: ArchitectureType;
  integration_method: IntegrationMethod;
  boundary_policy: BoundaryPolicy | null;
  provenance_policy: ProvenancePolicy;
  dt: number;
  seed: number;
  subject_id: string;
  primary: {
    lambda_0: number[];
    kappa_0: number[];
  };
  baseline: {
    policy: BaselinePolicy;
    tau_B: number[];
    tau_anchor: (number | 'inf')[];
    B_anchor: number[];
    min_dwell_time: number;
    min_displacement: number;
    clamp_min: number;
    clamp_max: number;
  };
  escalation: {
    alpha_up: number;
    alpha_down: number;
    alpha_down_mode1: number;
    theta_rel: number[];
    power_p: number;
    shock_eta: number;
    coincidence_gamma: number;
    modulation_law: ModulationLaw;
    use_threshold: boolean;
    use_shock: boolean;
    use_coincidence: boolean;
    use_r_feedback: boolean;
    theta_on: number;
    theta_off: number;
    theta_crit: number;
    dwell_enter: number;
    dwell_exit: number;
  };
}

export interface EngineState {
  E: number[];
  B: number[];
  t: number;
  P: number[];
  mode: number;
  dwell_on_time: number;
  dwell_off_time: number;
  baseline_dwell_time: number;
  epoch: number;
  sequence: number;
}

export interface ProvenanceDecision {
  policy: string;
  permitted_for_primary: boolean;
  permitted_for_escalation: boolean;
  permitted_for_baseline: boolean;
  effective_impulse: number[];
  rejection_reason: string | null;
}

export interface ObservatoryEvent {
  event_id: string;
  t_start: number;
  t_end: number;
  duration: number;
  source_type: SourceType;
  evidence_type: EvidenceType;
  raw_appraisal: number[];
  quality: number;
  confidence: number;
  uncertainty: number;
  corroborated: boolean;
  significance: number;
  provenance_decision?: ProvenanceDecision;
}

export interface EnrichedSnapshot {
  subject_id: string;
  architecture: ArchitectureType;
  t: number;
  epoch: number;
  sequence: number;
  E: number[];
  B: number[];
  D: number[];
  R_pos: number[];
  R_neg: number[];
  axis_conflict: number[];
  non_destructive_net_summary: number[];
  P: number[];
  P_expanded: number[];
  mode: number;
  dwell_on_time: number;
  dwell_off_time: number;
  baseline_dwell_time: number;
  zero_pos_headroom: boolean[];
  zero_neg_headroom: boolean[];
  effective_impulse: number[];
  accepted_evidence_count: number;
  rejected_uncorroborated_count: number;
  lambda_eff: number[];
  kappa_eff: number[];
  dE_dt: number[];
  decay_term: number[];
  dB_dt: number[];
  dP_dt: number[];
  has_beta_coupling: boolean;
  p8_level: number[] | null;
  p8_high_dwell_time: number[] | null;
  spec_version: string;
}

export interface IntegrationDiagnostics {
  clip_events: number;
  non_finite_events: number;
  solver_failures: number;
  notes: string[];
}

export interface EngineCapabilities {
  six_coordinate_unipolar: boolean;
  independent_opposing_activation: boolean;
  adaptive_baselines: boolean;
  provenance_gate: boolean;
  hybrid_mode_c: boolean;
  exact_split_integration: boolean;
  coordinate_local_permissions: boolean;
  p8_persistence: boolean;
  p8_status: string;
  p8_note: string;
}

export interface EngineInfo {
  python_version: string;
  git_commit: string;
  engine_sha256: string;
  spec_version: string;
  engine_src: string;
  dependencies: Record<string, string>;
  coordinates: string[];
  axes: string[];
  axis_pairs: number[][];
  enums: {
    architectures: ArchitectureType[];
    integration_methods: IntegrationMethod[];
    baseline_policies: BaselinePolicy[];
    boundary_policies: BoundaryPolicy[];
    provenance_policies: ProvenancePolicy[];
    modulation_laws: ModulationLaw[];
    source_types: SourceType[];
    evidence_types: EvidenceType[];
  };
  capabilities: EngineCapabilities;
  fuzz_scenarios: string[];
}

export interface SessionPayload {
  config: EngineConfig;
  state: EngineState;
  latest_snapshot: EnrichedSnapshot;
  snapshots: EnrichedSnapshot[];
  events: ObservatoryEvent[];
  diagnostics: IntegrationDiagnostics;
  capabilities: EngineCapabilities;
}

export interface FuzzAnomaly {
  severity: 'info' | 'warning' | 'critical';
  code: string;
  message: string;
  run_index: number;
}

export interface ExperimentSummary {
  id: string;
  kind: 'simulation' | 'fuzz' | 'live_session';
  title: string;
  scenario: string | null;
  seed: number;
  created_at: string | null;
  architecture: ArchitectureType;
  integration_method: IntegrationMethod;
  provenance_policy: ProvenancePolicy;
  duration: number;
  n_steps: number;
  n_events: number;
  anomaly_count: number;
}

export interface ExperimentRecord {
  id: string;
  kind: 'simulation' | 'fuzz' | 'live_session';
  title: string;
  scenario?: string;
  seed?: number;
  created_at?: string;
  duration: number;
  config: EngineConfig;
  initial_state: EngineState;
  events: ObservatoryEvent[];
  snapshots: EnrichedSnapshot[];
  final_state: EngineState;
  diagnostics: IntegrationDiagnostics;
  summary?: Record<string, unknown>;
  runs?: Array<Record<string, unknown>>;
  timestep_comparison?: Array<{
    dt: number;
    max_E_diff_vs_ref: number;
    final_E: number[];
    final_P: number[];
    diagnostics: IntegrationDiagnostics;
    anomaly_count: number;
    wall_time_sec: number;
  }> | null;
  anomalies?: FuzzAnomaly[];
  engine_metadata?: Record<string, unknown>;
  capabilities?: EngineCapabilities;
}

export interface TracerSettings {
  lifetimeSec: number;
  fadeRate: number;
  brightness: number;
  trailLength: number;
}

export interface VisualSettings {
  showIllustrativePathways: boolean;
  showEngineGeometry: boolean;
  showBaselineRings: boolean;
  showAxisLabels: boolean;
  autoRotate: boolean;
  spectrumShiftStrength: number;
  bloomStrength: number;
  /** Optional diagnostic overrides to verify Intensity & Prominence orthogonality. */
  prominenceBias: number;
  intensityBias: number;
}

export interface SelectionInfo {
  kind: 'hub' | 'cortical' | 'pathway';
  coordIndex: CoordIndex;
  nodeId: string;
  label: string;
  isEngineDefined: boolean;
  layer?: string;
}

export type WorkspaceTab = 'brain' | 'control' | 'fuzz' | 'history' | 'diagnostics';
