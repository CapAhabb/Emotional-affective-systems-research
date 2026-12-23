import * as THREE from 'three';
import { POLE_COLORS, oklchToLinearRgb, sampleTracerHue } from './colorField';
import type { BrainGraph, PathwaySpec } from './brainGeometry';
import type { TracerSettings } from './types';

/**
 * Calm, strictly rendering-only curved pathway tracer subsystem.
 *
 * - Each tracer glides along its active anchor's OWN curved interior pathways
 *   (never straight spokes along the mathematical axes or from (0,0,0)).
 * - Smooth OKLCH chromatic transitions along the tail while anchor identity stays fixed.
 * - Zero write-back to engine state.
 */

const MAX_TRACERS = 24;
const TRAIL_POINTS = 16;
const TRAIL_SEGS = TRAIL_POINTS - 1;

interface ActiveTracer {
  active: boolean;
  coordIndex: number;
  originHue: number;
  pathway: PathwaySpec;
  age: number;
  lifetime: number;
  progress: number;
  headBrightness: number;
  prominence: number;
  histX: Float32Array;
  histY: Float32Array;
  histZ: Float32Array;
  histR: Float32Array;
  histG: Float32Array;
  histB: Float32Array;
}

const _tmpPos = new THREE.Vector3();
const _tmpRgb = { r: 0, g: 0, b: 0 };

export class TracerSystem {
  public readonly group = new THREE.Group();
  private readonly tracers: ActiveTracer[] = [];
  private readonly lineGeo: THREE.BufferGeometry;
  private readonly lineMat: THREE.LineBasicMaterial;
  private readonly linePositions: Float32Array;
  private readonly lineColors: Float32Array;
  private readonly headGeo: THREE.BufferGeometry;
  private readonly headMat: THREE.PointsMaterial;
  private readonly headPositions: Float32Array;
  private readonly headColors: Float32Array;
  private readonly graph: BrainGraph;
  private spawnCounter = 0;

  constructor(graph: BrainGraph, glowTexture: THREE.Texture) {
    this.graph = graph;
    this.group.name = 'TracerSubsystem';

    for (let i = 0; i < MAX_TRACERS; i++) {
      this.tracers.push({
        active: false,
        coordIndex: 0,
        originHue: 0,
        pathway: graph.pathways[0],
        age: 0,
        lifetime: 1.8,
        progress: 0,
        headBrightness: 1,
        prominence: 1,
        histX: new Float32Array(TRAIL_POINTS),
        histY: new Float32Array(TRAIL_POINTS),
        histZ: new Float32Array(TRAIL_POINTS),
        histR: new Float32Array(TRAIL_POINTS),
        histG: new Float32Array(TRAIL_POINTS),
        histB: new Float32Array(TRAIL_POINTS),
      });
    }

    this.linePositions = new Float32Array(MAX_TRACERS * TRAIL_SEGS * 2 * 3);
    this.lineColors = new Float32Array(MAX_TRACERS * TRAIL_SEGS * 2 * 3);
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.lineGeo.setAttribute('color', new THREE.BufferAttribute(this.lineColors, 3));
    this.lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLines = new THREE.LineSegments(this.lineGeo, this.lineMat);
    trailLines.frustumCulled = false;
    this.group.add(trailLines);

    this.headPositions = new Float32Array(MAX_TRACERS * 3);
    this.headColors = new Float32Array(MAX_TRACERS * 3);
    this.headGeo = new THREE.BufferGeometry();
    this.headGeo.setAttribute('position', new THREE.BufferAttribute(this.headPositions, 3));
    this.headGeo.setAttribute('color', new THREE.BufferAttribute(this.headColors, 3));
    this.headMat = new THREE.PointsMaterial({
      size: 0.34,
      map: glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const headPoints = new THREE.Points(this.headGeo, this.headMat);
    headPoints.frustumCulled = false;
    this.group.add(headPoints);
  }

  public spawnFromCoord(
    coordIndex: number,
    brightness: number,
    prominence: number,
    settings: TracerSettings,
    spectrumShiftStrength: number,
  ): void {
    const slot = this.tracers.find((t) => !t.active);
    if (!slot) return;
    const candidates = this.graph.anchorPathways[coordIndex];
    if (!candidates || candidates.length === 0) return;
    const pathway = candidates[this.spawnCounter % candidates.length];
    this.spawnCounter++;

    const pole = POLE_COLORS[coordIndex];
    slot.active = true;
    slot.coordIndex = coordIndex;
    slot.originHue = pole.hue;
    slot.pathway = pathway;
    slot.age = 0;
    slot.lifetime = Math.max(0.45, settings.lifetimeSec);
    slot.progress = 0;
    slot.headBrightness = Math.max(0.25, brightness * settings.brightness);
    slot.prominence = Math.min(1, Math.max(0.2, prominence));

    pathway.curve.getPointAt(0, _tmpPos);
    const startHue = sampleTracerHue(pole.hue, 0, _tmpPos.x, _tmpPos.y, _tmpPos.z, spectrumShiftStrength);
    oklchToLinearRgb(pole.neonL, Math.max(0.16, pole.neonC * (0.55 + 0.55 * slot.prominence)), startHue, _tmpRgb);

    for (let k = 0; k < TRAIL_POINTS; k++) {
      slot.histX[k] = _tmpPos.x;
      slot.histY[k] = _tmpPos.y;
      slot.histZ[k] = _tmpPos.z;
      slot.histR[k] = _tmpRgb.r;
      slot.histG[k] = _tmpRgb.g;
      slot.histB[k] = _tmpRgb.b;
    }
  }

  public clear(): void {
    for (const t of this.tracers) t.active = false;
    this.linePositions.fill(0);
    this.lineColors.fill(0);
    this.headPositions.fill(0);
    this.headColors.fill(0);
    this.lineGeo.attributes.position.needsUpdate = true;
    this.lineGeo.attributes.color.needsUpdate = true;
    this.headGeo.attributes.position.needsUpdate = true;
    this.headGeo.attributes.color.needsUpdate = true;
  }

  public getActiveCount(): number {
    let n = 0;
    for (const t of this.tracers) if (t.active) n++;
    return n;
  }

  public update(dt: number, settings: TracerSettings, spectrumShiftStrength: number): void {
    const trailFraction = Math.min(1, Math.max(0.15, settings.trailLength));
    const fadePower = Math.max(0.5, settings.fadeRate);
    this.headMat.size = 0.17 + 0.14 * settings.brightness;

    for (let i = 0; i < MAX_TRACERS; i++) {
      const tr = this.tracers[i];
      const baseSegOffset = i * TRAIL_SEGS * 2 * 3;
      const headOffset = i * 3;

      if (!tr.active) {
        this.headPositions[headOffset] = 0;
        this.headPositions[headOffset + 1] = -9999;
        this.headPositions[headOffset + 2] = 0;
        this.headColors[headOffset] = 0;
        this.headColors[headOffset + 1] = 0;
        this.headColors[headOffset + 2] = 0;
        for (let s = 0; s < TRAIL_SEGS * 6; s++) {
          this.lineColors[baseSegOffset + s] = 0;
        }
        continue;
      }

      tr.age += dt;
      tr.progress = Math.min(1, tr.age / tr.lifetime);
      if (tr.age >= tr.lifetime) {
        tr.active = false;
        continue;
      }

      const pole = POLE_COLORS[tr.coordIndex];
      const envAlpha = Math.pow(Math.max(0, 1 - tr.progress), fadePower * 0.68);
      const span = 0.44 * trailFraction;

      for (let k = 0; k < TRAIL_POINTS; k++) {
        const tailU = k / (TRAIL_POINTS - 1);
        const pT = Math.max(0, tr.progress - tailU * span);
        tr.pathway.curve.getPointAt(pT, _tmpPos);
        const h = sampleTracerHue(tr.originHue, pT, _tmpPos.x, _tmpPos.y, _tmpPos.z, spectrumShiftStrength);
        const c = Math.max(0.16, pole.neonC * 1.05 * (0.48 + 0.6 * tr.prominence));
        const L = Math.min(0.92, 0.56 + 0.3 * (1 - tailU));
        oklchToLinearRgb(L, c, h, _tmpRgb);

        tr.histX[k] = _tmpPos.x;
        tr.histY[k] = _tmpPos.y;
        tr.histZ[k] = _tmpPos.z;
        tr.histR[k] = _tmpRgb.r;
        tr.histG[k] = _tmpRgb.g;
        tr.histB[k] = _tmpRgb.b;
      }

      this.headPositions[headOffset] = tr.histX[0];
      this.headPositions[headOffset + 1] = tr.histY[0];
      this.headPositions[headOffset + 2] = tr.histZ[0];
      const headGain = tr.headBrightness * envAlpha * 1.45;
      this.headColors[headOffset] = tr.histR[0] * headGain;
      this.headColors[headOffset + 1] = tr.histG[0] * headGain;
      this.headColors[headOffset + 2] = tr.histB[0] * headGain;

      for (let s = 0; s < TRAIL_SEGS; s++) {
        const o = baseSegOffset + s * 6;
        const wA = Math.pow(1 - s / TRAIL_SEGS, fadePower * 1.32) * envAlpha * tr.headBrightness * 1.15;
        const wB = Math.pow(1 - (s + 1) / TRAIL_SEGS, fadePower * 1.32) * envAlpha * tr.headBrightness * 1.15;

        this.linePositions[o] = tr.histX[s];
        this.linePositions[o + 1] = tr.histY[s];
        this.linePositions[o + 2] = tr.histZ[s];
        this.linePositions[o + 3] = tr.histX[s + 1];
        this.linePositions[o + 4] = tr.histY[s + 1];
        this.linePositions[o + 5] = tr.histZ[s + 1];

        this.lineColors[o] = tr.histR[s] * wA;
        this.lineColors[o + 1] = tr.histG[s] * wA;
        this.lineColors[o + 2] = tr.histB[s] * wA;
        this.lineColors[o + 3] = tr.histR[s + 1] * wB;
        this.lineColors[o + 4] = tr.histG[s + 1] * wB;
        this.lineColors[o + 5] = tr.histB[s + 1] * wB;
      }
    }

    this.lineGeo.attributes.position.needsUpdate = true;
    this.lineGeo.attributes.color.needsUpdate = true;
    this.headGeo.attributes.position.needsUpdate = true;
    this.headGeo.attributes.color.needsUpdate = true;
  }

  public dispose(): void {
    this.lineGeo.dispose();
    this.lineMat.dispose();
    this.headGeo.dispose();
    this.headMat.dispose();
  }
}
