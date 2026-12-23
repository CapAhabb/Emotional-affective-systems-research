# Emo-AI Neural Visualization Specification

## Aesthetic & Color Engine

- Background: deep pure black (`#020206`) with matching exponential fog.
- High-saturation full-spectrum neon OKLCH color system (`src/observatory/colorField.ts`):
  - `+X`: Neon Cyan (`H = 197°`, `#00f5ff`)
  - `-X`: Laser Red (`H = 22°`, `#ff0d3a`)
  - `+Y`: Hot Magenta (`H = 330°`, `#ff00d4`)
  - `-Y`: Vivid Green (`H = 146°`, `#00ff5e`)
  - `+Z`: Electric Amber (`H = 76°`, `#ffb700`)
  - `-Z`: Electric Blue (`H = 264°`, `#1f5cff`)
- Continuous 3D spatial hue field (`sampleSpatialHue`) sweeps smoothly through red, orange, amber, green, cyan, electric blue, ultraviolet, and hot magenta.
- Color identifiers are visual coordinate markers only — never emotion labels.
- Gamut-safe binary-search OKLCH-to-linear-sRGB conversion prevents washed-out clipping while keeping hues vivid.
- Muted resting states reduce luminance `L` and chroma `C` on the exact same neon hue (no pastel or gray-out).

## 3D Anatomical Brain Silhouette & Spatial Separation

The visualization strictly separates two distinct systems:

1. **Mathematical Coordinate Reference Axes (reference system only):**
   - Three orthogonal axes (`X: ±4.30`, `Y: ±3.75`, `Z: ±4.55`) pass through `(0, 0, 0)` at the center of the brain with arrowheads and floating labels (`+X`, `-X`, `+Y`, `-Y`, `+Z`, `-Z`).
   - Axis lines serve purely as mathematical reference geometry; no neural anchor is placed on an axis line, at the origin, or at an arrowhead.
2. **Interior Neural Anchors & Curated Network (inside the translucent brain volume):**
   - Dual-hemisphere anatomical brain centered on `(0, 0, 0)` with cortical folds, Sylvian fissure, projecting temporal lobes, paired cerebellum lobes, and tapered brainstem, rendered as a translucent Fresnel glass shell with a subtle contour wireframe.
   - Six sleek neural anchors (`radius = 0.095 + 0.135·I + 0.04·P`) are embedded at normalized interior 3D positions derived from the cerebral hemispheres' `Box3` bounding volume — strictly inside the mesh, off all three axes (`>= 0.61` at base, `>= 0.512` at max `0.10` drift), away from `(0, 0, 0)` (`>= 1.10`), away from arrowheads (`>= 2.733`), and separated from each other (`>= 1.432`).
   - Subtle bounded local reaction motion (`<= 0.10` world units around each anchor's base pocket, driven by real `I`, `|D|`, `P`, and appraisal impulse; disabled under `prefers-reduced-motion`) keeps anchors visibly active without approaching axes or leaving the brain volume.
   - Coordinate association (`+X` Cyan, `-X` Red, `+Y` Magenta, `-Y` Green, `+Z` Amber, `-Z` Blue) is strictly by data mapping, never by physical attachment to the axis lines.
   - 18 small secondary interior nodes (`baseSize = 0.052`, 3 per region) and 30 curved Catmull-Rom illustrative internal pathways provide organic neural structure without straight origin spokes or clutter. These are labeled explicitly as visualization geometry (no implied mathematical cross-coupling).

## Render-Only Curved Pathway Tracer Subsystem

- Calm pool of 24 tracers (`TRAIL_POINTS = 16`) traveling strictly along each active anchor's own curved illustrative interior pathways (never along the mathematical axes or straight spokes from `(0, 0, 0)`).
- Smooth OKLCH chromatic progression along tails while each anchor's core color remains fixed.
- Zero write-back into Emo-AI state; tracer lifetime, fade, brightness, and trail length are strictly rendering-only.

## Rendering Performance & Safety

- Software WebGL detection caps DPR at `1`, skips `EffectComposer`/`UnrealBloomPass`, and paces frames via GPU fence sync (`afterDraw`).
- Hardware GPUs render with `ACESFilmicToneMapping`, `EffectComposer`, and `UnrealBloomPass` controllable from the dock.
- Handles `webglcontextlost`/`webglcontextrestored`, `ResizeObserver`, and full resource disposal on unmount.
- Honors `prefers-reduced-motion`.
