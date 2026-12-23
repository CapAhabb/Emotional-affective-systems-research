/**
 * High-saturation neon OKLCH color engine & continuous 3D spatial spectrum.
 *
 * Palette invariants:
 * - Six unipolar starting colors (visual identifiers only — NOT emotion labels):
 *     +X: Neon Cyan       (H = 197°)
 *     -X: Laser Red       (H = 22°)
 *     +Y: Hot Magenta     (H = 330°)
 *     -Y: Vivid Green     (H = 146°)
 *     +Z: Electric Amber  (H = 76°)
 *     -Z: Electric Blue   (H = 264°)
 * - Continuous full-spectrum OKLCH interpolation sweeping red, orange, amber,
 *   green, cyan, electric blue, ultraviolet, and hot magenta.
 * - Independent luminance (L -> brightness) and chroma (C -> prominence/saturation).
 * - Muted resting states reduce L and C on the exact same neon hue — never pastel.
 */

export interface OklchPole {
  index: number;
  name: '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';
  axis: 'X' | 'Y' | 'Z';
  label: string;
  hue: number;
  neonL: number;
  neonC: number;
  cssHex: string;
}

export const POLE_COLORS: readonly OklchPole[] = [
  { index: 0, name: '+X', axis: 'X', label: 'Neon Cyan', hue: 197, neonL: 0.84, neonC: 0.19, cssHex: '#00f5ff' },
  { index: 1, name: '-X', axis: 'X', label: 'Laser Red', hue: 22, neonL: 0.63, neonC: 0.28, cssHex: '#ff0d3a' },
  { index: 2, name: '+Y', axis: 'Y', label: 'Hot Magenta', hue: 330, neonL: 0.66, neonC: 0.32, cssHex: '#ff00d4' },
  { index: 3, name: '-Y', axis: 'Y', label: 'Vivid Green', hue: 146, neonL: 0.84, neonC: 0.29, cssHex: '#00ff5e' },
  { index: 4, name: '+Z', axis: 'Z', label: 'Electric Amber', hue: 76, neonL: 0.81, neonC: 0.20, cssHex: '#ffb700' },
  { index: 5, name: '-Z', axis: 'Z', label: 'Electric Blue', hue: 264, neonL: 0.56, neonC: 0.28, cssHex: '#1f5cff' },
] as const;

export interface LinearRgb {
  r: number;
  g: number;
  b: number;
}

function oklabToLinearSrgb(L: number, a: number, b: number): LinearRgb {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function inGamut(rgb: LinearRgb): boolean {
  return (
    rgb.r >= 0 && rgb.r <= 1 &&
    rgb.g >= 0 && rgb.g <= 1 &&
    rgb.b >= 0 && rgb.b <= 1
  );
}

/**
 * Convert OKLCH (L in [0,1], C >= 0, H in degrees) to gamut-safe linear sRGB
 * while preserving the requested hue and maximizing vivid neon purity.
 */
export function oklchToLinearRgb(L: number, C: number, H: number, out?: LinearRgb): LinearRgb {
  const lClamped = Math.min(0.99, Math.max(0.01, L));
  const cTarget = Math.max(0, C);
  const rad = (((H % 360) + 360) % 360) * (Math.PI / 180);
  const cosH = Math.cos(rad);
  const sinH = Math.sin(rad);

  const direct = oklabToLinearSrgb(lClamped, cTarget * cosH, cTarget * sinH);
  let res = direct;

  if (!inGamut(direct)) {
    // Binary search largest in-gamut chroma along the exact hue & luminance ray
    let lo = 0;
    let hi = cTarget;
    for (let i = 0; i < 12; i++) {
      const mid = 0.5 * (lo + hi);
      const test = oklabToLinearSrgb(lClamped, mid * cosH, mid * sinH);
      if (inGamut(test)) {
        lo = mid;
        res = test;
      } else {
        hi = mid;
      }
    }
  }

  const r = Math.min(1, Math.max(0, res.r));
  const g = Math.min(1, Math.max(0, res.g));
  const b = Math.min(1, Math.max(0, res.b));
  if (out) {
    out.r = r;
    out.g = g;
    out.b = b;
    return out;
  }
  return { r, g, b };
}

/** Wrap hue into [0, 360). */
export function wrapHue(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/** Shortest signed angle difference from a to b in degrees (-180..180). */
export function shortestHueDelta(a: number, b: number): number {
  let d = ((b - a + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

/** Smooth circular hue interpolation. */
export function lerpHue(a: number, b: number, t: number): number {
  return wrapHue(a + shortestHueDelta(a, b) * t);
}

/**
 * Continuous 3D spatial neon hue field across the brain structure.
 * Sweeps smoothly through red, orange, electric amber, vivid green,
 * neon cyan, electric blue, ultraviolet, and hot magenta with no gaps.
 */
export function sampleSpatialHue(x: number, y: number, z: number): number {
  const azimuth = Math.atan2(z, x); // -PI..PI
  const baseDeg = wrapHue((azimuth * 180) / Math.PI + 210);
  const verticalWarp = y * 48; // sweeps through ultraviolet / amber along vertical lobes
  const radialWave = Math.sin(Math.sqrt(x * x + z * z) * 0.65) * 18;
  return wrapHue(baseDeg + verticalWarp + radialWave);
}

/**
 * Tracer color at a 3D point along its pathway, smoothly transitioning from the
 * originating pole's exact neon hue into the full-spectrum spatial color field.
 * Color transitions are strictly visual — underlying engine coordinate ID never changes.
 */
export function sampleTracerHue(
  originHue: number,
  progress01: number,
  x: number,
  y: number,
  z: number,
  spectrumShiftStrength = 1.0,
): number {
  const spatialHue = sampleSpatialHue(x, y, z);
  const blend = Math.min(1, Math.max(0, Math.pow(progress01, 0.78) * spectrumShiftStrength));
  // Subtle full-spectrum prism sweep ensures distant brain views shimmer vividly across all hues
  const prismSweep = wrapHue(originHue + progress01 * 135 * spectrumShiftStrength);
  const mixedTarget = lerpHue(spatialHue, prismSweep, 0.32);
  return lerpHue(originHue, mixedTarget, blend);
}

/**
 * Peak in-gamut neon chroma envelope across the OKLCH hue wheel so reds,
 * greens, cyans, blues, ultraviolet, magenta, and amber stay vividly neon.
 */
export function peakNeonChromaForHue(hue: number): number {
  const h = wrapHue(hue);
  // Modulate max perceptual chroma near sRGB primaries (keeps every hue maximally neon, zero pastel)
  const rad = (h * Math.PI) / 180;
  return 0.25 + 0.06 * Math.sin(rad * 3 + 0.4);
}
