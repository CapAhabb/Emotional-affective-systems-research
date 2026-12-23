import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { buildBrainGraph, createGlowTexture } from './brainGeometry';
import { POLE_COLORS, oklchToLinearRgb } from './colorField';
import { TracerSystem } from './tracerSystem';
import type { MappedCoordVisual } from './stateMapping';
import type { CoordIndex, SelectionInfo, TracerSettings, VisualSettings } from './types';

export type CameraPreset = 'overview' | 'front' | 'side' | 'top' | 'x-axis' | 'y-axis' | 'z-axis';

interface Props {
  visuals: MappedCoordVisual[];
  tracerSettings: TracerSettings;
  visualSettings: VisualSettings;
  pulseToken: number;
  selectedId: string | null;
  cameraPreset: CameraPreset | null;
  onCameraPresetSettled: () => void;
  onSelect: (sel: SelectionInfo | null) => void;
  onActiveTracersChange?: (count: number) => void;
  reducedMotion?: boolean;
}

const CAMERA_TARGETS: Record<CameraPreset, THREE.Vector3> = {
  overview: new THREE.Vector3(8.6, 3.2, 8.2),
  front: new THREE.Vector3(0.0, 0.2, 12.2),
  side: new THREE.Vector3(11.8, 0.2, 0.0),
  top: new THREE.Vector3(0.0, 12.0, 1.0),
  'x-axis': new THREE.Vector3(0.0, 1.5, 11.0),
  'y-axis': new THREE.Vector3(7.6, 0.1, 7.6),
  'z-axis': new THREE.Vector3(11.2, 0.8, 0.0),
};

const _upAxis = new THREE.Vector3(0, 1, 0);
const _dummyQuat = new THREE.Quaternion();
const _rgb = { r: 0, g: 0, b: 0 };

interface HubAssembly {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  haloSprite: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  baselineRing: THREE.Mesh;
  baselineMat: THREE.MeshBasicMaterial;
  persistenceRing: THREE.Mesh;
  persistenceMat: THREE.MeshBasicMaterial;
  escShell: THREE.Mesh;
  escShellMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  anchorLabel: THREE.Sprite;
  driftPhase: number;
  currentRadius: number;
  currentRingRadius: number;
  currentBrightness: number;
}

function createTextSprite(text: string, hexColor: string, scaleW = 1.25, scaleH = 0.5): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '700 38px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = hexColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = hexColor;
    ctx.fillText(text, 96, 38);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function alignToDirection(obj: THREE.Object3D, dir: THREE.Vector3, defaultAxis: THREE.Vector3): void {
  _dummyQuat.setFromUnitVectors(defaultAxis, dir);
  obj.quaternion.copy(_dummyQuat);
}

/**
 * Custom translucent Fresnel hologram shader so the sculpted anatomical 3D brain
 * stays clear in the interior while every cortical fold, lobe, cerebellum, and
 * brainstem edge glows gently.
 */
function createBrainGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEnergy: { value: 0.15 },
      uColorA: { value: new THREE.Color('#22d3ee') },
      uColorB: { value: new THREE.Color('#7c3aed') },
      uColorC: { value: new THREE.Color('#ec4899') },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uEnergy;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndotv = abs(dot(normalize(vNormalWorld), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndotv, 2.35);

        float zMix = smoothstep(-2.4, 2.4, vLocalPos.z);
        float yMix = smoothstep(-1.8, 1.8, vLocalPos.y);
        vec3 rimColor = mix(uColorB, uColorA, zMix);
        rimColor = mix(rimColor, uColorC, yMix * 0.36);

        float alpha = (0.028 + fresnel * (0.26 + uEnergy * 0.12));
        vec3 finalCol = rimColor * (0.52 + fresnel * (1.05 + uEnergy * 0.4));
        gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.52));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
  });
}

export function NeuralObservatoryCanvas({
  visuals,
  tracerSettings,
  visualSettings,
  pulseToken,
  selectedId,
  cameraPreset,
  onCameraPresetSettled,
  onSelect,
  onActiveTracersChange,
  reducedMotion = false,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const visualsRef = useRef(visuals);
  const tracerCfgRef = useRef(tracerSettings);
  const visualCfgRef = useRef(visualSettings);
  const selectedIdRef = useRef(selectedId);
  const presetRef = useRef<CameraPreset | null>(cameraPreset);
  const onSelectRef = useRef(onSelect);
  const onSettledRef = useRef(onCameraPresetSettled);
  const onTracersRef = useRef(onActiveTracersChange);
  const reducedMotionRef = useRef(reducedMotion);
  const tracerSystemRef = useRef<TracerSystem | null>(null);

  visualsRef.current = visuals;
  tracerCfgRef.current = tracerSettings;
  visualCfgRef.current = visualSettings;
  selectedIdRef.current = selectedId;
  onSelectRef.current = onSelect;
  onSettledRef.current = onCameraPresetSettled;
  onTracersRef.current = onActiveTracersChange;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    presetRef.current = cameraPreset;
  }, [cameraPreset]);

  // Burst tracers strictly along active anchors' curved interior pathways
  useEffect(() => {
    const sys = tracerSystemRef.current;
    if (!sys || pulseToken <= 0) return;
    const vs = visualsRef.current;
    for (let i = 0; i < 6; i++) {
      const v = vs[i];
      if (!v) continue;
      if (v.effectiveImpulse > 1e-4 || Math.max(v.R_pos, v.R_neg) > 0.14 || v.escalation > 0.12) {
        const bursts = v.effectiveImpulse > 0.4 ? 2 : 1;
        for (let b = 0; b < bursts; b++) {
          sys.spawnFromCoord(i, v.brightness, v.prominence, tracerCfgRef.current, visualCfgRef.current.spectrumShiftStrength);
        }
      }
    }
  }, [pulseToken]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setClearColor(0x020206, 1);

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020206);
    scene.fog = new THREE.FogExp2(0x020206, 0.018);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.copy(CAMERA_TARGETS.overview);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.35;
    controls.target.set(0, 0, 0);

    const onUserControlStart = () => {
      if (presetRef.current) {
        presetRef.current = null;
        onSettledRef.current();
      }
    };
    controls.addEventListener('start', onUserControlStart);

    const hemi = new THREE.HemisphereLight(0xa5c8ff, 0x160a2c, 0.72);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(10, 12, 11);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.55);
    rimLight.position.set(-10, -5, -10);
    scene.add(rimLight);

    const graph = buildBrainGraph();
    const glowTex = createGlowTexture(1.0);
    const brainRoot = new THREE.Group();
    scene.add(brainRoot);

    // =========================================================================
    // 1. TRANSLUCENT ANATOMICAL 3D BRAIN VOLUME (environment)
    // =========================================================================
    const brainShellGroup = new THREE.Group();
    brainShellGroup.name = 'AnatomicalBrainShell';
    const brainGlassMat = createBrainGlassMaterial();
    const brainWireMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const addAnatomyPart = (geo: THREE.BufferGeometry, name: string) => {
      const solid = new THREE.Mesh(geo, brainGlassMat);
      solid.name = name;
      solid.renderOrder = 2;
      const wire = new THREE.Mesh(geo, brainWireMat);
      wire.renderOrder = 1;
      brainShellGroup.add(solid, wire);
    };
    addAnatomyPart(graph.hemisphereGeos[0], 'LeftHemisphere');
    addAnatomyPart(graph.hemisphereGeos[1], 'RightHemisphere');
    addAnatomyPart(graph.cerebellumGeos[0], 'LeftCerebellum');
    addAnatomyPart(graph.cerebellumGeos[1], 'RightCerebellum');
    addAnatomyPart(graph.brainstemGeo, 'Brainstem');
    brainRoot.add(brainShellGroup);

    // =========================================================================
    // 2. MATHEMATICAL COORDINATE REFERENCE AXES (reference system ONLY)
    //    No anchors are attached to or placed on these lines or arrowheads.
    // =========================================================================
    const engineGroup = new THREE.Group();
    engineGroup.name = 'CoordinateReferenceAxes';
    const disposableAxisGeos: THREE.BufferGeometry[] = [];
    const disposableAxisMats: THREE.Material[] = [];

    // Subtle central reference point (0, 0, 0)
    const originGeo = new THREE.OctahedronGeometry(0.09, 0);
    const originMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const originCore = new THREE.Mesh(originGeo, originMat);
    engineGroup.add(originCore);
    disposableAxisGeos.push(originGeo);
    disposableAxisMats.push(originMat);

    const endCapGeo = new THREE.ConeGeometry(0.09, 0.24, 14);
    const shaftGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
    disposableAxisGeos.push(endCapGeo, shaftGeo);

    const axisLabelGroup = new THREE.Group();
    axisLabelGroup.name = 'AxisReferenceLabels';

    for (const hub of graph.hubs) {
      const pole = POLE_COLORS[hub.coordIndex];
      const poleCol = new THREE.Color(pole.cssHex);

      // Subtle thin reference shaft extending cleanly past the brain
      const sMat = new THREE.MeshBasicMaterial({
        color: poleCol,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposableAxisMats.push(sMat);
      const shaft = new THREE.Mesh(shaftGeo, sMat);
      shaft.scale.set(1, hub.axisLength, 1);
      shaft.position.copy(hub.axisDirection).multiplyScalar(hub.axisLength * 0.5);
      alignToDirection(shaft, hub.axisDirection, _upAxis);
      engineGroup.add(shaft);

      // Crisp directional arrowhead at outer reference endpoint
      const capMat = new THREE.MeshBasicMaterial({
        color: poleCol,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposableAxisMats.push(capMat);
      const cap = new THREE.Mesh(endCapGeo, capMat);
      cap.position.copy(hub.axisDirection).multiplyScalar(hub.axisLength + 0.12);
      alignToDirection(cap, hub.axisDirection, _upAxis);
      engineGroup.add(cap);

      // Reference axis label outside the brain
      const lbl = createTextSprite(pole.name, pole.cssHex, 1.15, 0.46);
      lbl.position.copy(hub.axisDirection).multiplyScalar(hub.axisLength + 0.72);
      axisLabelGroup.add(lbl);
    }

    const engineGuideMats: THREE.LineBasicMaterial[] = [];
    for (const guide of graph.engineAxisGuides) {
      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      engineGuideMats.push(mat);
      engineGroup.add(new THREE.Line(guide.geometry, mat));
    }
    brainRoot.add(engineGroup);
    brainRoot.add(axisLabelGroup);

    // =========================================================================
    // 3. CURATED INTERIOR NEURAL NETWORK (illustrative visualization geometry)
    // =========================================================================
    const pathwayMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pathwayLines = new THREE.LineSegments(graph.pathwayEdgeGeo, pathwayMat);
    pathwayLines.name = 'IllustrativeInternalPathways';
    pathwayLines.renderOrder = 6;
    brainRoot.add(pathwayLines);

    // 18 calm secondary interior neural nodes
    const secGeo = new THREE.SphereGeometry(1, 16, 12);
    const secMats: THREE.MeshBasicMaterial[] = [];
    const secMeshes: THREE.Mesh[] = [];
    const secPickTargets: THREE.Object3D[] = [];
    const secGroup = new THREE.Group();
    secGroup.name = 'IllustrativeSecondaryNodes';

    for (const sn of graph.secondaryNodes) {
      oklchToLinearRgb(0.54, 0.24, sn.hue, _rgb);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(_rgb.r, _rgb.g, _rgb.b),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(secGeo, mat);
      mesh.position.copy(sn.position);
      mesh.scale.setScalar(sn.baseSize);
      mesh.layers.enable(1);
      mesh.renderOrder = 8;
      mesh.userData = {
        kind: 'cortical',
        coordIndex: sn.coordIndex,
        nodeId: `sec-${sn.id}`,
        label: `Illustrative interior node #${sn.id + 1} (${POLE_COLORS[sn.coordIndex].name} region)`,
        isEngineDefined: false,
        layer: 'interior',
      };
      secMats.push(mat);
      secMeshes.push(mesh);
      secPickTargets.push(mesh);
      secGroup.add(mesh);
    }
    brainRoot.add(secGroup);

    // =========================================================================
    // 4. SIX INTERIOR NEURAL ANCHORS (embedded inside brain volume, OFF-AXIS)
    //    Association with +X/-X/+Y/-Y/+Z/-Z is purely through data mapping.
    // =========================================================================
    const hubGeos = {
      core: new THREE.SphereGeometry(1, 28, 20),
      baselineRing: new THREE.TorusGeometry(1, 0.022, 12, 56),
      persistenceRing: new THREE.TorusGeometry(1, 0.026, 12, 48),
      escShell: new THREE.IcosahedronGeometry(1, 1),
    };
    const hubsGroup = new THREE.Group();
    hubsGroup.name = 'InteriorNeuralAnchors';
    const anchorLabelGroup = new THREE.Group();
    anchorLabelGroup.name = 'InteriorAnchorLabels';
    const hubPickTargets: THREE.Object3D[] = [];
    const hubAssemblies: HubAssembly[] = [];

    for (let i = 0; i < 6; i++) {
      const pole = POLE_COLORS[i];
      const hub = graph.hubs[i];
      const g = new THREE.Group();
      // Fixed interior 3D position strictly inside the brain volume and separated from all axes
      g.position.copy(hub.position);

      const coreMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(pole.cssHex),
        emissive: new THREE.Color(pole.cssHex),
        emissiveIntensity: 0.72,
        roughness: 0.14,
        metalness: 0.12,
      });
      const coreMesh = new THREE.Mesh(hubGeos.core, coreMat);
      coreMesh.scale.setScalar(0.13);
      coreMesh.layers.enable(1);
      coreMesh.renderOrder = 14;
      coreMesh.userData = {
        kind: 'hub',
        coordIndex: i as CoordIndex,
        nodeId: `hub-${pole.name}`,
        label: `Neural Anchor ${pole.name} (${pole.label})`,
        isEngineDefined: true,
      };
      g.add(coreMesh);
      hubPickTargets.push(coreMesh);

      const haloMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(pole.cssHex),
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.scale.setScalar(0.45);
      haloSprite.renderOrder = 12;
      g.add(haloSprite);

      // Independent concentric Baseline Reference Ring (radius encodes B[i] separately from E[i])
      const baselineMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const baselineRing = new THREE.Mesh(hubGeos.baselineRing, baselineMat);
      baselineRing.scale.setScalar(0.22);
      baselineRing.renderOrder = 13;
      g.add(baselineRing);

      // Persistence Aura Ring (sustained dwell proxy — explicitly NOT P8 on 3c8a6a4)
      const persistenceMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(pole.cssHex),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const persistenceRing = new THREE.Mesh(hubGeos.persistenceRing, persistenceMat);
      persistenceRing.rotation.x = Math.PI / 2;
      persistenceRing.scale.setScalar(0.3);
      g.add(persistenceRing);

      // Subtle wireframe escalation lattice (visible when P > 0 or selected)
      const escShellMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(pole.cssHex),
        wireframe: true,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const escShell = new THREE.Mesh(hubGeos.escShell, escShellMat);
      escShell.scale.setScalar(0.24);
      g.add(escShell);

      // Small compact interior coordinate tag near each anchor
      const anchorLbl = createTextSprite(pole.name, pole.cssHex, 0.54, 0.21);
      anchorLbl.position.set(hub.position.x, hub.position.y + 0.27, hub.position.z);
      anchorLabelGroup.add(anchorLbl);

      hubsGroup.add(g);
      hubAssemblies.push({
        group: g,
        coreMesh,
        coreMat,
        haloSprite,
        haloMat,
        baselineRing,
        baselineMat,
        persistenceRing,
        persistenceMat,
        escShell,
        escShellMat,
        basePos: hub.position.clone(),
        anchorLabel: anchorLbl,
        driftPhase: 0,
        currentRadius: 0.13,
        currentRingRadius: 0.22,
        currentBrightness: 0.55,
      });
    }
    brainRoot.add(hubsGroup);
    brainRoot.add(anchorLabelGroup);

    // Calm curved pathway tracer subsystem (follows interior illustrative curves only)
    const tracerSystem = new TracerSystem(graph, glowTex);
    tracerSystemRef.current = tracerSystem;
    brainRoot.add(tracerSystem.group);

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.72, 0.48, 0.24);
      composer.addPass(bloomPass);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTs = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 65) return;
      lastHoverTs = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([...hubPickTargets, ...secPickTargets], false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moved > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointerNdc, camera);

      const hubHits = raycaster.intersectObjects(hubPickTargets, false);
      if (hubHits.length > 0) {
        onSelectRef.current(hubHits[0].object.userData as SelectionInfo);
        return;
      }
      const secHits = raycaster.intersectObjects(secPickTargets, false);
      if (secHits.length > 0) {
        onSelectRef.current(secHits[0].object.userData as SelectionInfo);
        return;
      }
      onSelectRef.current(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let tracerReportAccum = 0;
    const spawnAccum = [0, 0, 0, 0, 0, 0];

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const pathColorAttr = graph.pathwayEdgeGeo.attributes.color as THREE.BufferAttribute;
    const pathColors = pathColorAttr.array as Float32Array;
    const pathBase = graph.pathwayVertexBaseColor;
    const pathCoord = graph.pathwayVertexCoord;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const vs = visualsRef.current;
      const vCfg = visualCfgRef.current;
      const tCfg = tracerCfgRef.current;
      const selId = selectedIdRef.current;

      brainShellGroup.visible = vCfg.showIllustrativePathways;
      engineGroup.visible = vCfg.showEngineGeometry;
      axisLabelGroup.visible = vCfg.showAxisLabels;
      anchorLabelGroup.visible = vCfg.showAxisLabels;
      controls.autoRotate = !isSoftwareGl && !reducedMotionRef.current && vCfg.autoRotate;
      if (bloomPass) {
        bloomPass.strength = vCfg.bloomStrength;
      }

      const preset = presetRef.current;
      if (preset) {
        const dest = CAMERA_TARGETS[preset];
        camera.position.x = THREE.MathUtils.damp(camera.position.x, dest.x, 6.0, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, dest.y, 6.0, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, dest.z, 6.0, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 6.0, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0, 6.0, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 6.0, dt);
        if (camera.position.distanceTo(dest) < 0.05) {
          presetRef.current = null;
          onSettledRef.current();
        }
      }
      controls.update();

      let totalEnergy = 0;
      for (let i = 0; i < 6; i++) totalEnergy += vs[i]?.intensity ?? 0;
      brainGlassMat.uniforms.uEnergy.value = totalEnergy / 6;

      // Update the 6 interior neural anchors (sleek size + bounded local pocket reaction, NEVER on axes!)
      for (let i = 0; i < 6; i++) {
        const v = vs[i];
        const hub = hubAssemblies[i];
        if (!v) continue;

        const targetRadius = 0.095 + v.intensity * 0.135 + v.escalation * 0.04;
        const targetRingRadius = 0.175 + v.B * 0.2;
        hub.currentRadius = THREE.MathUtils.damp(hub.currentRadius, targetRadius, 7.8, dt);
        hub.currentRingRadius = THREE.MathUtils.damp(hub.currentRingRadius, targetRingRadius, 6.5, dt);
        hub.currentBrightness = THREE.MathUtils.damp(hub.currentBrightness, v.brightness, 7.8, dt);

        // Subtle bounded local reaction drift strictly inside each anchor's interior brain pocket (<= 0.10 units)
        if (!reducedMotionRef.current) {
          const speed = 0.85 + v.intensity * 2.1 + v.escalation * 1.4 + v.effectiveImpulse * 1.5;
          hub.driftPhase += dt * speed;
          const amp = Math.min(
            0.1,
            0.014 + v.intensity * 0.044 + Math.abs(v.D) * 0.052 + v.escalation * 0.03,
          );
          const ox = Math.sin(hub.driftPhase * 1.13 + i * 1.7);
          const oy = Math.cos(hub.driftPhase * 0.91 + i * 2.3) * 0.82;
          const oz = Math.sin(hub.driftPhase * 1.37 + i * 0.9);
          const mag = Math.max(1, Math.hypot(ox, oy, oz));
          hub.group.position.set(
            hub.basePos.x + (ox / mag) * amp,
            hub.basePos.y + (oy / mag) * amp,
            hub.basePos.z + (oz / mag) * amp,
          );
        } else {
          hub.group.position.copy(hub.basePos);
        }
        hub.anchorLabel.position.set(
          hub.group.position.x,
          hub.group.position.y + hub.currentRadius + 0.19,
          hub.group.position.z,
        );

        hub.coreMesh.scale.setScalar(hub.currentRadius);
        hub.coreMat.color.setRGB(v.coreRgb.r, v.coreRgb.g, v.coreRgb.b);
        hub.coreMat.emissive.setRGB(v.coreRgb.r, v.coreRgb.g, v.coreRgb.b);
        hub.coreMat.emissiveIntensity = 0.45 + hub.currentBrightness * 1.25;

        const isSel = selId === `hub-${v.name}`;
        hub.haloSprite.scale.setScalar(
          hub.currentRadius * (2.55 + v.intensity * 1.2 + v.escalation * 0.72 + (isSel ? 0.55 : 0)),
        );
        hub.haloMat.color.setRGB(v.coreRgb.r, v.coreRgb.g, v.coreRgb.b);
        hub.haloMat.opacity = Math.min(0.95, 0.24 + v.intensity * 0.58 + v.escalation * 0.22 + (isSel ? 0.2 : 0));

        // Independent concentric Baseline Reference Ring (strictly encodes B[i])
        hub.baselineRing.visible = vCfg.showBaselineRings;
        hub.baselineRing.scale.setScalar(hub.currentRingRadius);
        hub.baselineRing.rotation.y = elapsed * (0.3 + v.intensity * 0.45) + i * 0.6;
        hub.baselineRing.rotation.x = Math.sin(elapsed * 0.28 + i) * 0.36;
        hub.baselineMat.opacity = isSel ? 0.94 : 0.36 + 0.38 * v.B;

        // Persistence Aura Ring (sustained dwell timer, NOT P8)
        hub.persistenceRing.visible = v.persistenceSignal > 0.04;
        hub.persistenceRing.scale.setScalar(hub.currentRadius * 1.44 + v.persistenceSignal * 0.18);
        hub.persistenceRing.rotation.z = -elapsed * (0.45 + v.persistenceSignal * 0.95);
        hub.persistenceMat.color.setRGB(v.coreRgb.r, v.coreRgb.g, v.coreRgb.b);
        hub.persistenceMat.opacity = v.persistenceSignal * 0.74;

        // Escalation wireframe shell
        const escVis = isSel ? 0.7 : v.escalation > 0.04 ? Math.min(0.58, v.escalation * 0.72) : 0;
        hub.escShell.visible = escVis > 0.01;
        hub.escShell.scale.setScalar(hub.currentRadius * (1.36 + v.escalation * 0.44));
        hub.escShell.rotation.y = -elapsed * (0.35 + v.escalation * 1.35);
        hub.escShell.rotation.x = elapsed * (0.2 + v.escalation * 0.68);
        hub.escShellMat.color.setRGB(v.coreRgb.r, v.coreRgb.g, v.coreRgb.b);
        hub.escShellMat.opacity = escVis;

        // Activity-driven tracers along the anchor's own curved interior pathways
        if (v.tracerRateHz > 0 && !reducedMotionRef.current) {
          spawnAccum[i] += Math.min(2.2, v.tracerRateHz * 0.68) * dt;
          if (spawnAccum[i] >= 1.0) {
            spawnAccum[i] -= 1.0;
            tracerSystem.spawnFromCoord(i, v.brightness, v.prominence, tCfg, vCfg.spectrumShiftStrength);
          }
        } else {
          spawnAccum[i] = 0;
        }
      }

      // Gently illuminate curved illustrative internal pathways with region energy
      for (let v = 0; v < pathCoord.length; v++) {
        const mv = vs[pathCoord[v]];
        if (!mv) continue;
        const gain = 0.20 + mv.intensity * 0.62 + mv.prominence * 0.34 + mv.escalation * 0.44;
        const idx = v * 3;
        pathColors[idx] = pathBase[idx] * gain;
        pathColors[idx + 1] = pathBase[idx + 1] * gain;
        pathColors[idx + 2] = pathBase[idx + 2] * gain;
      }
      pathColorAttr.needsUpdate = true;

      // Gently modulate the 18 secondary interior nodes
      for (let i = 0; i < graph.secondaryNodes.length; i++) {
        const sn = graph.secondaryNodes[i];
        const mv = vs[sn.coordIndex];
        if (!mv) continue;
        const shimmer = reducedMotionRef.current ? 1.0 : 0.92 + 0.08 * Math.sin(elapsed * 2.0 + sn.phase);
        secMeshes[i].scale.setScalar(sn.baseSize * (1.0 + mv.intensity * 0.65 + mv.escalation * 0.3) * shimmer);
        secMats[i].opacity = Math.min(0.95, 0.28 + mv.intensity * 0.48 + mv.escalation * 0.2);
      }

      tracerSystem.update(dt, tCfg, vCfg.spectrumShiftStrength);
      tracerReportAccum += dt;
      if (tracerReportAccum > 0.35 && onTracersRef.current) {
        tracerReportAccum = 0;
        onTracersRef.current(tracerSystem.getActiveCount());
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onUserControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      tracerSystem.dispose();
      graph.pathwayEdgeGeo.dispose();
      pathwayMat.dispose();
      secGeo.dispose();
      for (const m of secMats) m.dispose();
      for (const g of graph.hemisphereGeos) g.dispose();
      for (const g of graph.cerebellumGeos) g.dispose();
      graph.brainstemGeo.dispose();
      brainGlassMat.dispose();
      brainWireMat.dispose();
      for (const g of graph.engineAxisGuides) g.geometry.dispose();
      for (const g of disposableAxisGeos) g.dispose();
      for (const m of disposableAxisMats) m.dispose();
      for (const m of engineGuideMats) m.dispose();
      hubGeos.core.dispose();
      hubGeos.baselineRing.dispose();
      hubGeos.persistenceRing.dispose();
      hubGeos.escShell.dispose();
      for (const h of hubAssemblies) {
        h.coreMat.dispose();
        h.haloMat.dispose();
        h.baselineMat.dispose();
        h.persistenceMat.dispose();
        h.escShellMat.dispose();
      }
      axisLabelGroup.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      anchorLabelGroup.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      glowTex.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#020206]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#020206]/90 text-slate-200 text-sm">
          WebGL rendering context lost — waiting to restore…
        </div>
      )}
    </div>
  );
}
