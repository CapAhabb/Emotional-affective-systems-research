import { POLE_COLORS, oklchToLinearRgb, type LinearRgb } from './colorField';
import type { EnrichedSnapshot, VisualSettings } from './types';

export interface MappedCoordVisual {
  index: number;
  name: '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';
  hue: number;
  // Engine values (read-only)
  E: number;
  B: number;
  D: number;
  R_pos: number;
  R_neg: number;
  P: number;
  lambdaEff: number;
  kappaEff: number;
  dE_dt: number;
  decayTerm: number;
  dB_dt: number;
  effectiveImpulse: number;
  // Independent visual channels
  /** Normalized activation intensity [0, 1] -> drives node size AND emitted brightness. */
  intensity: number;
  /** Normalized prominence [0, 1] -> drives OKLCH chroma / saturation richness independently of brightness. */
  prominence: number;
  /** Escalation magnitude [0, 1] from actual engine P (expanded per architecture). */
  escalation: number;
  /** Sustained-activity persistence signal [0, 1] from real engine dwell timers (NOT P8). */
  persistenceSignal: number;
  /** Real mathematical decay strength [0, 1] (from -decayTerm, distinct from tracer fade). */
  decaySignal: number;
  /** Physical node radius in world units (smooth target). */
  nodeRadius: number;
  /** Emitted brightness multiplier (luminance / emissive gain). */
  brightness: number;
  /** OKLCH luminance L in [0.22, 0.90]. */
  oklchL: number;
  /** OKLCH chroma C in [0.05, 0.34] (muted resting = lower C & L on same neon hue). */
  oklchC: number;
  /** Gamut-safe neon core RGB. */
  coreRgb: LinearRgb;
  /** Independent baseline reference ring radius representing B[i]. */
  baselineRingRadius: number;
  /** Whether real input/activity warrants pulse traffic on this coordinate. */
  tracerRateHz: number;
}

const MIN_NODE_RADIUS = 0.28;
const MAX_NODE_RADIUS = 0.92;
const BASE_RING_MIN = 0.42;
const BASE_RING_MAX = 1.08;

/**
 * Pure, read-only transform from authoritative Emo-AI snapshot -> visual channels.
 * Never mutates snapshot or writes back to the engine.
 *
 * Channel independence:
 * - Intensity (E + escalation boost) -> radius & luminance (L)
 * - Prominence (relative excursion max(R_pos, R_neg) + escalation boost) -> chroma (C)
 *   User can bias intensity and prominence separately in the UI to verify:
 *     (high brightness, moderate saturation), (high saturation, moderate brightness),
 *     (both high), and (both low).
 * - Resting state reduces L and C on the EXACT same neon hue (no pastel gray-out).
 * - Decay reflects real engine -lambda_eff*(E - B_target), never tracer lifetime.
 * - Persistence reflects real engine dwell timers (NOT P8, which is absent in 3c8a6a4).
 */
export function mapSnapshotToVisuals(
  snapshot: EnrichedSnapshot,
  localSustainedDwell: number[],
  visualSettings: VisualSettings,
): MappedCoordVisual[] {
  const results: MappedCoordVisual[] = [];

  for (let i = 0; i < 6; i++) {
    const pole = POLE_COLORS[i];
    const E = Math.min(1, Math.max(0, snapshot.E[i] ?? 0));
    const B = Math.min(1, Math.max(0, snapshot.B[i] ?? 0));
    const D = snapshot.D[i] ?? 0;
    const R_pos = Math.min(1, Math.max(0, snapshot.R_pos[i] ?? 0));
    const R_neg = Math.min(1, Math.max(0, snapshot.R_neg[i] ?? 0));
    const P = Math.min(1, Math.max(0, snapshot.P_expanded[i] ?? 0));
    const lambdaEff = snapshot.lambda_eff[i] ?? 0.05;
    const kappaEff = snapshot.kappa_eff[i] ?? 0.2;
    const dE_dt = snapshot.dE_dt[i] ?? 0;
    const decayTerm = snapshot.decay_term[i] ?? 0;
    const dB_dt = snapshot.dB_dt[i] ?? 0;
    const effImp = snapshot.effective_impulse[i] ?? 0;

    // 1. Intensity: primarily driven by activation E[i], reinforced by escalation P
    const rawIntensity = Math.min(1, Math.max(0, E * 0.85 + P * 0.28 + visualSettings.intensityBias));
    // 2. Prominence: independent chroma richness driven by relative excursion & escalation
    const excursion = Math.max(R_pos, R_neg);
    const rawProminence = Math.min(
      1,
      Math.max(0, 0.14 + excursion * 0.68 + P * 0.30 + (effImp > 0 ? 0.14 : 0) + visualSettings.prominenceBias),
    );

    // 3. Persistence: sustained activity duration from actual engine dwell + rolling above-baseline timer
    //    (Explicitly NOT P8 persistence — P8 is unavailable in engine commit 3c8a6a4.)
    const dwellEngine = snapshot.baseline_dwell_time || 0;
    const dwellLocal = localSustainedDwell[i] || 0;
    const persistenceSignal = Math.min(1, Math.max(dwellLocal / 16.0, dwellEngine / 30.0));

    // 4. Mathematical decay strength: actual relaxation pull -lambda_eff*(E-B)
    const decaySignal = Math.min(1, Math.max(0, Math.abs(decayTerm) / 0.06));

    // 5. Physical size & brightness from Intensity (with slight escalation expansion)
    const nodeRadius = MIN_NODE_RADIUS + (MAX_NODE_RADIUS - MIN_NODE_RADIUS) * Math.pow(rawIntensity, 0.88) + P * 0.12;
    const brightness = 0.22 + rawIntensity * 1.48 + P * 0.55 + persistenceSignal * 0.18;

    // 6. OKLCH coordinates: muted resting keeps exact same hue with lower L and lower C
    const oklchL = 0.24 + rawIntensity * (pole.neonL - 0.24) + P * 0.05;
    const oklchC = 0.045 + rawProminence * (pole.neonC * 1.12 - 0.045);
    const coreRgb = oklchToLinearRgb(oklchL, oklchC, pole.hue);

    // 7. Independent baseline reference ring
    const baselineRingRadius = BASE_RING_MIN + (BASE_RING_MAX - BASE_RING_MIN) * B;

    // 8. Activity-driven tracer spawn rate (0 in resting state unless real impulse/excursion/escalation exists!)
    const hasInput = effImp > 1e-4;
    const activeDrive = Math.max(hasInput ? 0.75 + effImp * 1.8 : 0, excursion > 0.08 ? excursion * 0.55 : 0, P > 0.05 ? P * 0.9 : 0);
    const tracerRateHz = activeDrive > 0.03 ? Math.min(5.5, activeDrive * 2.6 + persistenceSignal * 0.5) : 0;

    results.push({
      index: i,
      name: pole.name,
      hue: pole.hue,
      E,
      B,
      D,
      R_pos,
      R_neg,
      P,
      lambdaEff,
      kappaEff,
      dE_dt,
      decayTerm,
      dB_dt,
      effectiveImpulse: effImp,
      intensity: rawIntensity,
      prominence: rawProminence,
      escalation: P,
      persistenceSignal,
      decaySignal,
      nodeRadius,
      brightness,
      oklchL,
      oklchC,
      coreRgb,
      baselineRingRadius,
      tracerRateHz,
    });
  }

  return results;
}

export const MAPPING_DOCUMENTATION = [
  {
    engineVar: 'E[i] ∈ [0, 1]',
    visualChannel: 'Intensity (Node Size & Brightness)',
    transform: 'radius = 0.28 + 0.64·I^0.88 + 0.12·P; L = 0.24 + I·(L_neon - 0.24)',
    status: 'Live (Engine)',
  },
  {
    engineVar: 'max(R_pos[i], R_neg[i])',
    visualChannel: 'Prominence (OKLCH Chroma / Saturation)',
    transform: 'C = 0.045 + Prom·(1.12·C_neon - 0.045) — independent of luminance L',
    status: 'Live (Engine)',
  },
  {
    engineVar: 'B[i] ∈ [0, 1]',
    visualChannel: 'Baseline Reference Ring',
    transform: 'ringRadius = 0.42 + 0.66·B[i] (separate geometry from activation core)',
    status: 'Live (Engine)',
  },
  {
    engineVar: 'P_expanded[i] ∈ [0, 1]',
    visualChannel: 'Escalation (Combined)',
    transform: 'Boosts radius, luminance, chroma, pathway glow, and sustained pulse traffic',
    status: 'Live (Engine)',
  },
  {
    engineVar: '-λ_eff[i]·(E[i] - B_target)',
    visualChannel: 'Mathematical Decay',
    transform: 'Measured directly via primary_derivative; distinct from tracer fade lifetime',
    status: 'Live (Engine)',
  },
  {
    engineVar: 'baseline_dwell_time + dwell>B',
    visualChannel: 'Persistence Aura Ring',
    transform: 'Sustained-duration halo; P8 p8_level is NOT present in engine 3c8a6a4',
    status: 'Dwell Proxy (No P8)',
  },
  {
    engineVar: 'p8_level / p8_high_dwell_time',
    visualChannel: 'P8 Persistence Gate',
    transform: 'Reported as Unavailable — never fabricated inside wrapper',
    status: 'Unavailable (3c8a6a4)',
  },
  {
    engineVar: 'Tracer lifetime / fade',
    visualChannel: 'Visual Ribbon Trail Only',
    transform: 'Strictly rendering-only; zero write-back into E, B, P, or provenance',
    status: 'Render Only',
  },
] as const;
