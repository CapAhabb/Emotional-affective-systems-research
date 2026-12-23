import * as THREE from 'three';
import { POLE_COLORS, oklchToLinearRgb, sampleSpatialHue } from './colorField';
import type { CoordIndex } from './types';

export interface BrainHubSpec {
  coordIndex: CoordIndex;
  name: '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';
  axis: 'X' | 'Y' | 'Z';
  /** Normalized position [-1, 1] inside the brain bounding volume (strictly interior & off-axis). */
  normalizedPos: [number, number, number];
  /** Actual embedded 3D interior position inside the brain volume. */
  position: THREE.Vector3;
  hue: number;
  /** Semantic axis reference direction (used ONLY for the separate mathematical axis lines). */
  axisDirection: THREE.Vector3;
  /** Half-length of the separate mathematical coordinate reference axis. */
  axisLength: number;
}

export interface SecondaryNodeSpec {
  id: number;
  coordIndex: CoordIndex;
  position: THREE.Vector3;
  hue: number;
  baseSize: number;
  phase: number;
}

export interface PathwaySpec {
  id: number;
  coordIndex: CoordIndex;
  isAnchorLocal: boolean;
  curve: THREE.CatmullRomCurve3;
  samples: THREE.Vector3[];
}

export interface BrainGraph {
  brainBounds: THREE.Box3;
  hubs: BrainHubSpec[];
  secondaryNodes: SecondaryNodeSpec[];
  pathways: PathwaySpec[];
  anchorPathways: PathwaySpec[][];
  pathwayEdgeGeo: THREE.BufferGeometry;
  pathwayVertexCoord: Uint8Array;
  pathwayVertexBaseColor: Float32Array;
  hemisphereGeos: THREE.BufferGeometry[];
  cerebellumGeos: THREE.BufferGeometry[];
  brainstemGeo: THREE.BufferGeometry;
  engineAxisGuides: Array<{
    axis: 'X' | 'Y' | 'Z';
    posIdx: CoordIndex;
    negIdx: CoordIndex;
    direction: THREE.Vector3;
    posLength: number;
    negLength: number;
    geometry: THREE.BufferGeometry;
  }>;
}

/**
 * Normalized interior anchor placements relative to the cerebral hemispheres' Box3.
 * Every anchor has strictly non-zero (x, y, z) components so NONE sits on the X, Y, or Z
 * axis lines, at the origin (0,0,0), or at any axis arrowhead.
 */
const ANCHOR_NORMALIZED_OFFSETS: ReadonlyArray<[number, number, number]> = [
  [0.58, 0.30, 0.10],    // +X (Cyan): right lateral-superior interior
  [-0.58, -0.32, -0.22], // -X (Red): left lateral-inferior interior
  [-0.34, 0.56, 0.26],   // +Y (Magenta): left dorsal superior interior
  [0.36, -0.46, -0.28],  // -Y (Green): right ventral basal interior
  [0.30, -0.28, 0.60],   // +Z (Amber): right anterior frontal interior
  [-0.30, 0.28, -0.58],  // -Z (Blue): left posterior occipital interior
];

/** Curated secondary interior visualization nodes (3 per anchor region, strictly off-axis & inside brain). */
const SECONDARY_OFFSETS: ReadonlyArray<ReadonlyArray<[number, number, number]>> = [
  // Around +X (right anterior/lateral)
  [[0.46, 0.42, 0.08], [0.64, -0.08, 0.16], [0.36, 0.14, 0.48]],
  // Around -X (left posterior/lateral)
  [[-0.48, -0.40, -0.08], [-0.66, 0.08, -0.20], [-0.36, -0.10, -0.46]],
  // Around +Y (left superior)
  [[-0.18, 0.62, -0.06], [-0.48, 0.42, 0.36], [-0.22, 0.44, 0.48]],
  // Around -Y (right ventral/basal)
  [[0.18, -0.46, -0.06], [0.54, -0.26, -0.10], [0.24, -0.24, -0.48]],
  // Around +Z (right frontal)
  [[0.18, 0.10, 0.66], [0.46, -0.10, 0.44], [0.20, -0.34, 0.38]],
  // Around -Z (left occipital)
  [[-0.18, -0.08, -0.64], [-0.46, 0.18, -0.42], [-0.20, 0.44, -0.32]],
];

/**
 * Evaluate a sculpted anatomical human cerebral hemisphere surface point.
 * Front is +Z, back is -Z, top is +Y, bottom is -Y, left/right are -X/+X.
 * Centered cleanly around (0, 0, 0) so the reference X, Y, Z axes pass through the middle.
 */
function buildHemisphereGeometry(hemi: -1 | 1): THREE.BufferGeometry {
  const segU = 56;
  const segV = 36;
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const phi = 0.02 + v * (Math.PI - 0.04);
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2;

      const nx = sinP * Math.cos(theta);
      const ny = cosP;
      const nz = sinP * Math.sin(theta);

      // Flatten medial wall cleanly against the longitudinal fissure
      let lx = nx > 0 ? Math.pow(nx, 0.88) : -Math.pow(-nx, 0.88);
      if (lx < 0) lx *= 0.14;

      let x = lx * 1.62 + 0.08;
      let y = ny * 1.56;
      let z = nz * 2.42;

      // Frontal lobe (+Z)
      const frontFactor = Math.max(0, nz);
      x *= 1.0 - 0.16 * Math.pow(frontFactor, 2.2);
      y *= 1.0 - 0.08 * frontFactor;
      if (z > 0.6 && y < 0) y *= 0.72;

      // Occipital lobe (-Z)
      const backFactor = Math.max(0, -nz);
      x *= 1.0 - 0.24 * Math.pow(backFactor, 2.0);
      if (z < -0.35 && y < -0.15) {
        y += 0.42 * Math.pow(backFactor, 1.35) * Math.min(1, (-y - 0.15) / 1.1);
      }

      // Parietal crown arch
      const crownBoost = Math.exp(-Math.pow((z + 0.45) / 1.15, 2)) * Math.max(0, ny);
      y += crownBoost * 0.22;

      // Temporal lobe lateral-inferior bulge
      const tempMask =
        Math.exp(-Math.pow((z - 0.05) / 1.05, 2)) *
        Math.exp(-Math.pow((y + 0.68) / 0.52, 2)) *
        Math.max(0, lx);
      x += tempMask * 0.34;
      y -= tempMask * 0.22;
      z += tempMask * 0.22;

      // Sylvian fissure & central sulcus subtle creases
      const sylvianY = -0.22 + 0.18 * (z / 2.42);
      const sylvianGroove =
        Math.exp(-Math.pow((y - sylvianY) / 0.14, 2)) *
        Math.exp(-Math.pow((z - 0.18) / 0.95, 2)) *
        Math.max(0, lx);
      const centralZ = -0.12 + 0.28 * (y / 1.56);
      const centralGroove =
        Math.exp(-Math.pow((z - centralZ) / 0.13, 2)) *
        Math.max(0, ny * 0.7 + 0.3) *
        Math.max(0, lx);

      // Smooth folded cortical gyri & sulci waves
      const lateralWeight = Math.min(1, Math.max(0, lx * 1.4));
      const gyriWave =
        Math.sin(z * 5.2 + y * 3.1 + hemi * 0.6) * 0.036 +
        Math.cos(x * 6.0 - z * 4.4 + y * 2.3) * 0.028 +
        Math.sin((z + y) * 7.2) * 0.014;
      const radialDisp = 1.0 + lateralWeight * (gyriWave - sylvianGroove * 0.085 - centralGroove * 0.045);

      verts.push(hemi * x * radialDisp, (y + 0.16) * radialDisp, z * radialDisp);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      if (hemi === 1) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build one rounded cerebellum lobe with horizontal folia ridges. */
function buildCerebellumLobeGeometry(hemi: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.68, 28, 20);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.08;
    let y = pos.getY(i) * 0.68;
    let z = pos.getZ(i) * 0.92;
    const folia = Math.sin(y * 22.0) * 0.022;
    const scale = 1.0 + folia;
    x = hemi * (Math.abs(x) * 0.88 + 0.44) * scale;
    y = y * scale - 1.02;
    z = z * scale - 1.48;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build subtle tapered brainstem (pons + medulla). */
function buildBrainstemGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.52, -0.35),
    new THREE.Vector3(0, -1.05, -0.56),
    new THREE.Vector3(0, -1.62, -0.78),
    new THREE.Vector3(0, -2.28, -0.96),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.34, 16, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 17);
    const t = Math.min(1, ringIdx / 24);
    curve.getPointAt(t, center);
    const dx = pos.getX(i) - center.x;
    const dy = pos.getY(i) - center.y;
    const dz = pos.getZ(i) - center.z;
    const taper = 1.05 - t * 0.45 + 0.16 * Math.exp(-Math.pow((t - 0.25) / 0.22, 2));
    pos.setXYZ(i, center.x + dx * taper, center.y + dy * taper, center.z + dz * taper * 1.15);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Map a normalized point [-1, 1]^3 relative to the cerebral Box3 center & half-extents. */
function normalizedToBrainWorld(
  norm: readonly [number, number, number],
  center: THREE.Vector3,
  halfSize: THREE.Vector3,
): THREE.Vector3 {
  return new THREE.Vector3(
    center.x + norm[0] * halfSize.x,
    center.y + norm[1] * halfSize.y,
    center.z + norm[2] * halfSize.z,
  );
}

/** Generate a crisp procedural radial glow sprite texture (zero external assets). */
export function createGlowTexture(innerAlpha = 1.0): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, `rgba(255,255,255,${innerAlpha})`);
    grad.addColorStop(0.22, `rgba(255,255,255,${innerAlpha * 0.72})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${innerAlpha * 0.2})`);
    grad.addColorStop(0.8, `rgba(255,255,255,${innerAlpha * 0.04})`);
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Build the anatomical 3D brain volume with TWO visually distinct systems:
 * 1. Separate mathematical coordinate reference axes (X, Y, Z through (0,0,0)).
 * 2. Six neural anchor nodes embedded at distinct interior 3D positions INSIDE the
 *    brain bounding volume (never on the axis lines, origin, or arrowheads), linked
 *    by restrained curved illustrative internal pathways.
 */
export function buildBrainGraph(): BrainGraph {
  const hemisphereGeos = [buildHemisphereGeometry(-1), buildHemisphereGeometry(1)];
  const cerebellumGeos = [buildCerebellumLobeGeometry(-1), buildCerebellumLobeGeometry(1)];
  const brainstemGeo = buildBrainstemGeometry();

  // Compute exact 3D bounding volume of the cerebral hemispheres
  hemisphereGeos[0].computeBoundingBox();
  hemisphereGeos[1].computeBoundingBox();
  const brainBounds = new THREE.Box3();
  if (hemisphereGeos[0].boundingBox) brainBounds.union(hemisphereGeos[0].boundingBox);
  if (hemisphereGeos[1].boundingBox) brainBounds.union(hemisphereGeos[1].boundingBox);

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  brainBounds.getCenter(center);
  brainBounds.getSize(size);
  const halfSize = size.clone().multiplyScalar(0.5);

  // Separate mathematical axis specs (reference frame only — NOT anchor positions)
  const axisMeta: ReadonlyArray<{ axis: 'X' | 'Y' | 'Z'; dir: [number, number, number]; len: number }> = [
    { axis: 'X', dir: [1, 0, 0], len: 4.3 },
    { axis: 'X', dir: [-1, 0, 0], len: 4.3 },
    { axis: 'Y', dir: [0, 1, 0], len: 3.75 },
    { axis: 'Y', dir: [0, -1, 0], len: 3.75 },
    { axis: 'Z', dir: [0, 0, 1], len: 4.55 },
    { axis: 'Z', dir: [0, 0, -1], len: 4.55 },
  ];

  // Six interior neural anchors embedded strictly inside the brain bounding volume
  const hubs: BrainHubSpec[] = POLE_COLORS.map((pole, i) => {
    const norm = ANCHOR_NORMALIZED_OFFSETS[i];
    const am = axisMeta[i];
    return {
      coordIndex: i as CoordIndex,
      name: pole.name,
      axis: am.axis,
      normalizedPos: [norm[0], norm[1], norm[2]],
      position: normalizedToBrainWorld(norm, center, halfSize),
      hue: pole.hue,
      axisDirection: new THREE.Vector3(am.dir[0], am.dir[1], am.dir[2]),
      axisLength: am.len,
    };
  });

  // Curated secondary interior nodes (3 per anchor region = 18 calm interior nodes)
  const secondaryNodes: SecondaryNodeSpec[] = [];
  let sid = 0;
  for (let h = 0; h < 6; h++) {
    const region = SECONDARY_OFFSETS[h];
    for (let k = 0; k < region.length; k++) {
      const pos = normalizedToBrainWorld(region[k], center, halfSize);
      secondaryNodes.push({
        id: sid++,
        coordIndex: h as CoordIndex,
        position: pos,
        hue: sampleSpatialHue(pos.x, pos.y, pos.z),
        baseSize: 0.052,
        phase: h * 1.1 + k * 2.0,
      });
    }
  }

  // Build restrained, gracefully curved illustrative internal pathways
  // (NEVER straight spokes from (0,0,0), NEVER implying mathematical cross-coupling)
  const pathways: PathwaySpec[] = [];
  const anchorPathways: PathwaySpec[][] = [[], [], [], [], [], []];
  let pid = 0;
  const SEGMENTS = 18;

  const makeCurvedPathway = (
    coordIndex: CoordIndex,
    a: THREE.Vector3,
    b: THREE.Vector3,
    bowAmount: number,
    bowDir: THREE.Vector3,
    isAnchorLocal: boolean,
  ): PathwaySpec => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    // Curve gently outward/laterally away from (0,0,0) so pathways sweep around the interior tissue
    mid.addScaledVector(bowDir, bowAmount);
    const q1 = a.clone().lerp(mid, 0.52).addScaledVector(bowDir, bowAmount * 0.28);
    const q2 = b.clone().lerp(mid, 0.52).addScaledVector(bowDir, bowAmount * 0.28);
    const curve = new THREE.CatmullRomCurve3([a.clone(), q1, mid, q2, b.clone()]);
    const samples = curve.getPoints(SEGMENTS);
    const spec: PathwaySpec = { id: pid++, coordIndex, isAnchorLocal, curve, samples };
    pathways.push(spec);
    if (isAnchorLocal) anchorPathways[coordIndex].push(spec);
    return spec;
  };

  // 1. Anchor-local curved pathways connecting each primary anchor to its 3 regional secondary nodes
  for (let h = 0; h < 6; h++) {
    const hubPos = hubs[h].position;
    const regionNodes = secondaryNodes.filter((n) => n.coordIndex === h);
    for (let k = 0; k < regionNodes.length; k++) {
      const target = regionNodes[k].position;
      const bow = hubPos.clone().add(target).multiplyScalar(0.5).normalize();
      makeCurvedPathway(h as CoordIndex, hubPos, target, 0.26 + (k % 2) * 0.1, bow, true);
    }
  }

  // 2. Gentle arched illustrative bridge arcs between nearby secondary nodes (adds organic neural depth)
  const bridgePairs: ReadonlyArray<[number, number, number]> = [
    [0, 6, 0.24],   // +X upper -> +Y back
    [2, 12, 0.26],  // +X front -> +Z top
    [1, 10, 0.24],  // +X lower -> -Y lateral
    [3, 15, 0.26],  // -X lower -> -Z lower
    [4, 7, 0.24],   // -X lateral -> +Y front
    [5, 16, 0.25],  // -X back -> -Z lateral
    [8, 13, 0.28],  // +Y front -> +Z lateral
    [11, 17, 0.26], // -Y back -> -Z upper
    [14, 9, 0.24],  // +Z lower -> -Y medial
    [6, 17, 0.22],  // +Y back -> -Z upper (dorsal arc)
    [0, 9, 0.22],   // right internal arc
    [4, 15, 0.22],  // left internal arc
  ];
  for (const [idxA, idxB, bowAmt] of bridgePairs) {
    const a = secondaryNodes[idxA];
    const b = secondaryNodes[idxB];
    if (!a || !b) continue;
    const bow = a.position.clone().add(b.position).multiplyScalar(0.5).normalize();
    makeCurvedPathway(a.coordIndex, a.position, b.position, bowAmt, bow, false);
  }

  // Batch all curved pathways into a single LineSegments BufferGeometry
  let totalSegs = 0;
  for (const p of pathways) totalSegs += p.samples.length - 1;
  const positions = new Float32Array(totalSegs * 2 * 3);
  const colors = new Float32Array(totalSegs * 2 * 3);
  const baseColors = new Float32Array(totalSegs * 2 * 3);
  const vertexCoord = new Uint8Array(totalSegs * 2);

  let ptr = 0;
  for (const p of pathways) {
    const nSeg = p.samples.length - 1;
    const poleHue = POLE_COLORS[p.coordIndex].hue;
    for (let s = 0; s < nSeg; s++) {
      const a = p.samples[s];
      const b = p.samples[s + 1];
      const hA = p.isAnchorLocal ? poleHue : sampleSpatialHue(a.x, a.y, a.z);
      const hB = p.isAnchorLocal ? sampleSpatialHue(b.x, b.y, b.z) : sampleSpatialHue(b.x, b.y, b.z);
      const rgbA = oklchToLinearRgb(0.62, 0.28, hA);
      const rgbB = oklchToLinearRgb(0.62, 0.28, hB);

      const vIdx = ptr * 3;
      positions[vIdx] = a.x;
      positions[vIdx + 1] = a.y;
      positions[vIdx + 2] = a.z;
      positions[vIdx + 3] = b.x;
      positions[vIdx + 4] = b.y;
      positions[vIdx + 5] = b.z;

      baseColors[vIdx] = rgbA.r;
      baseColors[vIdx + 1] = rgbA.g;
      baseColors[vIdx + 2] = rgbA.b;
      baseColors[vIdx + 3] = rgbB.r;
      baseColors[vIdx + 4] = rgbB.g;
      baseColors[vIdx + 5] = rgbB.b;

      colors[vIdx] = rgbA.r * 0.22;
      colors[vIdx + 1] = rgbA.g * 0.22;
      colors[vIdx + 2] = rgbA.b * 0.22;
      colors[vIdx + 3] = rgbB.r * 0.22;
      colors[vIdx + 4] = rgbB.g * 0.22;
      colors[vIdx + 5] = rgbB.b * 0.22;

      vertexCoord[ptr] = p.coordIndex;
      vertexCoord[ptr + 1] = p.coordIndex;
      ptr += 2;
    }
  }

  const pathwayEdgeGeo = new THREE.BufferGeometry();
  pathwayEdgeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pathwayEdgeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pathwayEdgeGeo.computeBoundingSphere();

  // Separate orthogonal mathematical coordinate reference lines through (0, 0, 0)
  const axisPairs: Array<{ axis: 'X' | 'Y' | 'Z'; posIdx: CoordIndex; negIdx: CoordIndex }> = [
    { axis: 'X', posIdx: 0, negIdx: 1 },
    { axis: 'Y', posIdx: 2, negIdx: 3 },
    { axis: 'Z', posIdx: 4, negIdx: 5 },
  ];
  const engineAxisGuides = axisPairs.map(({ axis, posIdx, negIdx }) => {
    const posH = hubs[posIdx];
    const negH = hubs[negIdx];
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(25 * 3);
    const cols = new Float32Array(25 * 3);
    const cPos = oklchToLinearRgb(POLE_COLORS[posIdx].neonL, POLE_COLORS[posIdx].neonC, POLE_COLORS[posIdx].hue);
    const cNeg = oklchToLinearRgb(POLE_COLORS[negIdx].neonL, POLE_COLORS[negIdx].neonC, POLE_COLORS[negIdx].hue);
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const scalar = THREE.MathUtils.lerp(-negH.axisLength, posH.axisLength, t);
      pts[k * 3] = posH.axisDirection.x * scalar;
      pts[k * 3 + 1] = posH.axisDirection.y * scalar;
      pts[k * 3 + 2] = posH.axisDirection.z * scalar;
      if (t < 0.5) {
        const w = t * 2;
        cols[k * 3] = THREE.MathUtils.lerp(cNeg.r, 0.85, w * 0.45);
        cols[k * 3 + 1] = THREE.MathUtils.lerp(cNeg.g, 0.85, w * 0.45);
        cols[k * 3 + 2] = THREE.MathUtils.lerp(cNeg.b, 0.92, w * 0.45);
      } else {
        const w = (t - 0.5) * 2;
        cols[k * 3] = THREE.MathUtils.lerp(0.85, cPos.r, 0.55 + w * 0.45);
        cols[k * 3 + 1] = THREE.MathUtils.lerp(0.85, cPos.g, 0.55 + w * 0.45);
        cols[k * 3 + 2] = THREE.MathUtils.lerp(0.92, cPos.b, 0.55 + w * 0.45);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeBoundingSphere();
    return {
      axis,
      posIdx,
      negIdx,
      direction: posH.axisDirection.clone(),
      posLength: posH.axisLength,
      negLength: negH.axisLength,
      geometry: geo,
    };
  });

  return {
    brainBounds,
    hubs,
    secondaryNodes,
    pathways,
    anchorPathways,
    pathwayEdgeGeo,
    pathwayVertexCoord: vertexCoord,
    pathwayVertexBaseColor: baseColors,
    hemisphereGeos,
    cerebellumGeos,
    brainstemGeo,
    engineAxisGuides,
  };
}
