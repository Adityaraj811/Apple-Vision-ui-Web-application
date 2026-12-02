import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VisionTheme, HARDWARE_CALLOUTS } from '../types/theme';
import { haptics } from '../utils/haptics';
import {
  Rotate3d,
  Layers,
  Eye,
  Cpu,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Compass,
} from 'lucide-react';

interface VisionPro3DSceneProps {
  theme: VisionTheme;
  isDark: boolean;
  externalExplode?: number;
  externalCalloutId?: string;
  compactMode?: boolean;
}

// Pre-allocated math helpers at module scope (Zero GC in render loop)
const _targetCamPos = new THREE.Vector3(0, 0.35, 4.4);
const _targetLookAt = new THREE.Vector3(0, 0, 0);
const _accentColor = new THREE.Color('#ff823d');

// Camera presets for each of the 6 hardware callouts
const CALLOUT_CAMERA_PRESETS: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number]; explode: number }
> = {
  overview: { pos: [2.2, 0.8, 3.8], look: [0, 0, 0], explode: 0.0 },
  enclosure: { pos: [0.0, 0.25, 3.6], look: [0, 0, 0.6], explode: 0.12 },
  'light-seal': { pos: [2.9, 0.3, 2.2], look: [0, 0, 0.1], explode: 0.35 },
  'head-band': { pos: [-3.1, 0.4, -2.5], look: [0, 0, -0.6], explode: 0.2 },
  power: { pos: [-3.4, -0.3, 1.4], look: [-1.1, -0.2, 0], explode: 0.15 },
  sound: { pos: [3.4, 0.2, 0.5], look: [1.1, 0.05, -0.2], explode: 0.15 },
  eyesight: { pos: [0.6, 0.15, 3.3], look: [0, 0, 0.8], explode: 0.0 },
  exploded: { pos: [3.2, 1.15, 3.6], look: [0, 0, 0], explode: 0.88 },
};

function createProceduralMicroOLEDTexture(maxAnisotropy: number, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  grad.addColorStop(0, accentHex);
  grad.addColorStop(0.55, '#3b82f6');
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine micro-OLED pixel matrix
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Concentric optical calibration rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  [70, 140, 200].forEach((r) => {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createKnitBandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(0, 0, 256, 256);

  // 3D-knitted rib pattern
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#a1a1aa' : '#e4e4e7';
    ctx.fillRect(0, y, 256, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export const VisionPro3DScene: React.FC<VisionPro3DSceneProps> = ({
  theme,
  isDark,
  externalExplode,
  externalCalloutId,
  compactMode = false,
}) => {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const [explodeAmount, setExplodeAmount] = useState<number>(0.15);
  const [activePreset, setActivePreset] = useState<string>('overview');
  const [xraySensors, setXraySensors] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  // Mutable state ref for the WebGL loop so React state updates never recreate the scene
  const stateRef = useRef({
    explode: 0.15,
    currentExplode: 0.15,
    xray: false,
    autoSpin: true,
    isDark: isDark,
    accentHex: theme.accent,
    cameraTransitioning: false,
    lastHapticTick: 0,
  });

  useEffect(() => {
    stateRef.current.isDark = isDark;
    stateRef.current.accentHex = theme.accent;
  }, [isDark, theme.accent]);

  useEffect(() => {
    if (typeof externalExplode === 'number') {
      setExplodeAmount(externalExplode);
      stateRef.current.explode = externalExplode;
    }
  }, [externalExplode]);

  useEffect(() => {
    if (externalCalloutId && CALLOUT_CAMERA_PRESETS[externalCalloutId]) {
      const preset = CALLOUT_CAMERA_PRESETS[externalCalloutId];
      setActivePreset(externalCalloutId);
      setExplodeAmount(preset.explode);
      stateRef.current.explode = preset.explode;
      _targetCamPos.set(...preset.pos);
      _targetLookAt.set(...preset.look);
      stateRef.current.cameraTransitioning = true;
    }
  }, [externalCalloutId]);

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.isContentEditable || target?.tagName === 'TEXTAREA') return;
      if (
        (e.key === 'h' || e.key === 'H') &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        setDockCollapsed((prev) => !prev);
        haptics.trigger('light', 'Toggled 3D HUD Dock');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software WebGL Detection
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 600;

    // WebGL can be disabled or unavailable (blocklisted GPU, privacy browsers,
    // old devices). Without this guard the renderer throws and blanks the whole page.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.warn('VisionPro3DScene: WebGL unavailable, showing static fallback.', err);
      setWebglUnavailable(true);
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = stateRef.current.isDark ? 0x09090b : 0xf4f4f6;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.065);

    // 2. Mandatory Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(2.2, 0.8, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.addEventListener('start', () => {
      stateRef.current.cameraTransitioning = false;
      stateRef.current.autoSpin = false;
      setAutoSpin(false);
    });

    // 3. Balanced 3-Point Studio Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(4.5, 6.0, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    const d = 3.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x27272a, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xff823d, 1.6);
    rimLight.position.set(-4.0, 2.5, -4.5);
    scene.add(rimLight);

    // Contact Shadow Grounding Plane
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 4.0),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = -1.25;
    scene.add(contactShadowPlane);

    // Subtle Studio Pedestal Ring (offset on Y to avoid Z-fighting)
    const pedestalRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.53, 64),
      new THREE.MeshBasicMaterial({
        color: 0xff823d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    pedestalRing.rotation.x = -Math.PI / 2;
    pedestalRing.position.y = -1.23;
    scene.add(pedestalRing);

    // 4. Composite 10-Part Procedural Apple Vision Pro Model (THREE.Group)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const microOledTex = createProceduralMicroOLEDTexture(maxAniso, stateRef.current.accentHex);
    const knitTex = createKnitBandTexture(maxAniso);

    const headsetRoot = new THREE.Group();
    scene.add(headsetRoot);

    // Materials with distinct roughness/metalness deltas (>= 0.25 difference)
    const aluminumMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4d4d8,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.4,
    });

    const frontGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x111116,
      metalness: 0.15,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.82 : 0.96,
      ior: 1.52,
      thickness: 0.4,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    });

    const lightSealFabricMat = new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      metalness: 0.05,
      roughness: 0.85,
    });

    const soloKnitMat = new THREE.MeshStandardMaterial({
      map: knitTex,
      color: 0xe4e4e7,
      metalness: 0.08,
      roughness: 0.72,
    });

    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.1,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.65 : 0.92,
      ior: 1.6,
      clearcoat: 1.0,
    });

    const microOledMat = new THREE.MeshStandardMaterial({
      map: microOledTex,
      emissive: new THREE.Color(stateRef.current.accentHex),
      emissiveMap: microOledTex,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.5,
    });

    const siliconBoardMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.8,
      roughness: 0.3,
    });

    const sensorGlowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(stateRef.current.accentHex),
      emissive: new THREE.Color(stateRef.current.accentHex),
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.6,
    });

    // Layer Groups for Exploded-View Separation along Z-axis
    const layerVisorGlass = new THREE.Group(); // +Z front
    const layerSensorArray = new THREE.Group();
    const layerAluminumFrame = new THREE.Group();
    const layerSiliconEngine = new THREE.Group();
    const layerMicroOLED = new THREE.Group();
    const layerCatadioptricLenses = new THREE.Group();
    const layerLightSeal = new THREE.Group();
    const layerSoloKnitBand = new THREE.Group(); // -Z back

    headsetRoot.add(
      layerVisorGlass,
      layerSensorArray,
      layerAluminumFrame,
      layerSiliconEngine,
      layerMicroOLED,
      layerCatadioptricLenses,
      layerLightSeal,
      layerSoloKnitBand
    );

    // Part 1: Laminated 3D Formed Front Glass Visor (Ski-goggle curved dome)
    const visorGeo = new THREE.SphereGeometry(1.18, 48, 32, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.32, Math.PI * 0.36);
    visorGeo.scale(1.25, 0.72, 0.55);
    const visorMesh = new THREE.Mesh(visorGeo, frontGlassMat);
    visorMesh.renderOrder = 10;
    visorMesh.position.z = 0.22;
    layerVisorGlass.add(visorMesh);

    // EyeSight subtle lenticular glow panel behind front glass
    const eyeSightGeo = new THREE.PlaneGeometry(1.35, 0.38, 16, 8);
    const eyeSightMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(stateRef.current.accentHex),
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const eyeSightMesh = new THREE.Mesh(eyeSightGeo, eyeSightMat);
    eyeSightMesh.position.set(0, 0.02, 0.78);
    layerVisorGlass.add(eyeSightMesh);

    // Part 2: 12-Camera & 5-Sensor LiDAR Array Ring
    const sensorPositions: Array<[number, number, number]> = [
      [-0.45, -0.18, 0.74],
      [0.45, -0.18, 0.74],
      [-0.78, 0.05, 0.62],
      [0.78, 0.05, 0.62],
      [-0.62, 0.25, 0.66],
      [0.62, 0.25, 0.66],
      [0.0, 0.14, 0.77], // LiDAR scanner center
      [0.0, 0.26, 0.75], // TrueDepth camera
    ];
    const sensorRigMeshes: THREE.Mesh[] = [];
    sensorPositions.forEach(([sx, sy, sz], idx) => {
      const sMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(idx >= 6 ? 0.055 : 0.038, idx >= 6 ? 0.055 : 0.038, 0.06, 20),
        sensorGlowMat
      );
      sMesh.rotation.x = Math.PI / 2;
      sMesh.position.set(sx, sy, sz);
      layerSensorArray.add(sMesh);
      sensorRigMeshes.push(sMesh);
    });

    // Part 3: Custom 7000-Series Aluminum Alloy Frame + Digital Crown + Top Button
    const frameTorus = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.11, 24, 64), aluminumMat);
    frameTorus.scale.set(1.22, 0.58, 0.85);
    frameTorus.position.z = 0.45;
    frameTorus.castShadow = !isSoftwareGl;
    layerAluminumFrame.add(frameTorus);

    // Digital Crown (Right Top Edge)
    const digitalCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 28), aluminumMat);
    digitalCrown.position.set(0.76, 0.54, 0.42);
    digitalCrown.rotation.z = -0.25;
    layerAluminumFrame.add(digitalCrown);

    const crownAccentRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.012, 12, 24), sensorGlowMat);
    crownAccentRing.rotation.x = Math.PI / 2;
    crownAccentRing.position.set(0.77, 0.56, 0.42);
    crownAccentRing.rotation.z = -0.25;
    layerAluminumFrame.add(crownAccentRing);

    // Top Capture Button (Left Top Edge)
    const topButton = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 12, 16), aluminumMat);
    topButton.rotation.z = Math.PI / 2 + 0.25;
    topButton.position.set(-0.74, 0.53, 0.42);
    layerAluminumFrame.add(topButton);

    // Part 4: Dual-Chip M2 + R1 Silicon Logic Board & Copper Thermal Bus
    const boardPlate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.48, 0.04), siliconBoardMat);
    boardPlate.position.set(0, 0.04, 0.34);
    layerSiliconEngine.add(boardPlate);

    const m2Chip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.06), sensorGlowMat);
    m2Chip.position.set(-0.28, 0.04, 0.36);
    layerSiliconEngine.add(m2Chip);

    const r1Chip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.06), sensorGlowMat);
    r1Chip.position.set(0.28, 0.04, 0.36);
    layerSiliconEngine.add(r1Chip);

    // Part 5: Dual 23M-Pixel Micro-OLED Postage-Stamp Displays
    [-0.42, 0.42].forEach((eyeX) => {
      const displayMesh = new THREE.Mesh(new THREE.CircleGeometry(0.32, 36), microOledMat);
      displayMesh.position.set(eyeX, 0, 0.22);
      layerMicroOLED.add(displayMesh);

      const displayBezel = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 16, 36), aluminumMat);
      displayBezel.position.set(eyeX, 0, 0.22);
      layerMicroOLED.add(displayBezel);
    });

    // Part 6: Three-Element Catadioptric Optical Lenses
    [-0.42, 0.42].forEach((eyeX) => {
      const lensMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.31, 0.12, 36), lensGlassMat);
      lensMesh.rotation.x = Math.PI / 2;
      lensMesh.position.set(eyeX, 0, 0.06);
      layerCatadioptricLenses.add(lensMesh);

      // IR Eye-Tracking LED Ring around each ocular lens
      const irRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 12, 32), sensorGlowMat);
      irRing.position.set(eyeX, 0, 0.01);
      layerCatadioptricLenses.add(irRing);
    });

    // Part 7: Modular Light Seal & Face Cushion
    const lightSealTube = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.16, 24, 56), lightSealFabricMat);
    lightSealTube.scale.set(1.18, 0.56, 1.35);
    lightSealTube.position.z = 0.08;
    layerLightSeal.add(lightSealTube);

    // Part 8 & 9: Audio Straps with Dual-Driver Spatial Audio Pods & Battery Connector
    [-1, 1].forEach((side) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.95), soloKnitMat);
      strap.position.set(side * 1.12, 0.02, -0.35);
      strap.rotation.y = side * -0.12;
      layerLightSeal.add(strap);

      // Spatial Audio Pod
      const audioPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 12, 20), aluminumMat);
      audioPod.rotation.x = Math.PI / 2;
      audioPod.position.set(side * 1.13, 0.02, -0.25);
      layerLightSeal.add(audioPod);
    });

    // Twist-Lock Woven Power Connector on Left Audio Strap
    const powerPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 20), aluminumMat);
    powerPlug.rotation.z = Math.PI / 2;
    powerPlug.position.set(-1.22, 0.02, -0.58);
    layerLightSeal.add(powerPlug);

    // Part 10: 3D-Knitted Solo Knit Band & Fit Dial
    const rearBandArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.18, 20, 48, Math.PI * 1.05),
      soloKnitMat
    );
    rearBandArc.rotation.x = Math.PI / 2;
    rearBandArc.rotation.z = -Math.PI * 0.025;
    rearBandArc.scale.set(1.02, 0.95, 1.45);
    rearBandArc.position.set(0, 0.02, -0.62);
    layerSoloKnitBand.add(rearBandArc);

    const fitDial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 28), aluminumMat);
    fitDial.rotation.z = Math.PI / 2;
    fitDial.position.set(1.08, 0.02, -0.82);
    layerSoloKnitBand.add(fitDial);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Render Loop with Software WebGL Fence Pacing & Smooth Damping
    const clock = new THREE.Clock();
    let frameId = 0;
    let isDisposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Sync theme background & accent dynamically
      const targetBg = stateRef.current.isDark ? 0x09090b : 0xf4f4f6;
      (scene.background as THREE.Color).lerp(_accentColor.setHex(targetBg), 0.12);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }

      _accentColor.set(stateRef.current.accentHex);
      rimLight.color.lerp(_accentColor, 0.1);
      pedestalRing.material.color.lerp(_accentColor, 0.1);
      sensorGlowMat.color.lerp(_accentColor, 0.1);
      sensorGlowMat.emissive.lerp(_accentColor, 0.1);
      eyeSightMat.color.lerp(_accentColor, 0.1);

      // X-Ray mode makes front glass ultra-transmissive so internal sensors & M2+R1 chips shine through
      frontGlassMat.opacity = THREE.MathUtils.damp(
        frontGlassMat.opacity,
        stateRef.current.xray ? 0.25 : isSoftwareGl ? 0.85 : 0.96,
        6,
        delta
      );
      sensorGlowMat.emissiveIntensity = THREE.MathUtils.damp(
        sensorGlowMat.emissiveIntensity,
        stateRef.current.xray ? 2.6 : 0.9,
        6,
        delta
      );

      // Smooth Exploded-View Layer Separation using THREE.MathUtils.damp
      stateRef.current.currentExplode = THREE.MathUtils.damp(
        stateRef.current.currentExplode,
        stateRef.current.explode,
        5.5,
        delta
      );
      const ex = stateRef.current.currentExplode;

      layerVisorGlass.position.z = ex * 1.35;
      layerSensorArray.position.z = ex * 0.92;
      layerAluminumFrame.position.z = ex * 0.45;
      layerSiliconEngine.position.z = ex * 0.05;
      layerMicroOLED.position.z = -ex * 0.38;
      layerCatadioptricLenses.position.z = -ex * 0.78;
      layerLightSeal.position.z = -ex * 1.15;
      layerSoloKnitBand.position.z = -ex * 1.65;

      // Subtle floating levitation motion
      headsetRoot.position.y = Math.sin(elapsed * 1.4) * 0.04;
      if (stateRef.current.autoSpin) {
        headsetRoot.rotation.y += delta * 0.28;
      }

      // Smooth Camera Preset Transition
      if (stateRef.current.cameraTransitioning) {
        camera.position.lerp(_targetCamPos, 1 - Math.exp(-5 * delta));
        controls.target.lerp(_targetLookAt, 1 - Math.exp(-5 * delta));
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          stateRef.current.cameraTransitioning = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      microOledTex.dispose();
      knitTex.dispose();
      shadowTex.dispose();
      // Free GPU buffers so remounts / HMR don't exhaust the browser's WebGL context limit
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry?.dispose();
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m?.dispose());
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  const selectCalloutPreset = (presetId: string) => {
    const preset = CALLOUT_CAMERA_PRESETS[presetId] || CALLOUT_CAMERA_PRESETS.overview;
    setActivePreset(presetId);
    setExplodeAmount(preset.explode);
    stateRef.current.explode = preset.explode;
    stateRef.current.autoSpin = presetId === 'overview';
    setAutoSpin(presetId === 'overview');
    _targetCamPos.set(...preset.pos);
    _targetLookAt.set(...preset.look);
    stateRef.current.cameraTransitioning = true;
    haptics.trigger('selection', `3D Camera: ${presetId.toUpperCase()}`);
  };

  const activeCalloutData =
    HARDWARE_CALLOUTS.find((c) => c.id === activePreset) || HARDWARE_CALLOUTS[0];

  return (
    <div className="relative w-full h-[88vh] min-h-[600px] overflow-hidden select-none bg-[#f4f4f6] dark:bg-[#09090b]">
      {/* Dedicated Empty WebGL Mount Container */}
      <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {webglUnavailable && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-2 text-zinc-600 dark:text-zinc-400">
            <Rotate3d className="w-8 h-8 mx-auto" style={{ color: theme.accent }} />
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
              3D viewer unavailable
            </p>
            <p className="text-xs leading-relaxed">
              Your browser or device has WebGL turned off, so the interactive Vision Pro model
              can’t be shown. Enable hardware acceleration or try another browser to explore it in 3D.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Spec Bar (Zero Viewport Occlusion) */}
      <div className="pointer-events-none absolute top-5 left-6 right-6 z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto px-4 py-2.5 rounded-xl border border-zinc-300/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-900 dark:text-zinc-100 shadow-sm max-w-md">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
            <Rotate3d className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            <span className="font-semibold text-zinc-900 dark:text-white">
              Real-Time 3D WebGL Spatial Studio
            </span>
            <span aria-hidden="true">·</span>
            <span>Explode {Math.round(explodeAmount * 100)}%</span>
          </div>
          {!compactMode && (
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-snug">
              <span className="font-semibold text-zinc-900 dark:text-white">
                {activeCalloutData.title}
              </span>{' '}
              {activeCalloutData.description}
            </p>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !xraySensors;
              setXraySensors(next);
              stateRef.current.xray = next;
              haptics.trigger('medium', next ? 'Enabled 3D X-Ray Sensors' : 'Disabled 3D X-Ray');
            }}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              xraySensors
                ? 'text-white border-transparent'
                : 'bg-white/95 dark:bg-zinc-900/95 border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
            }`}
            style={xraySensors ? { backgroundColor: theme.accent } : undefined}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>X-Ray Sensor View: {xraySensors ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !autoSpin;
              setAutoSpin(next);
              stateRef.current.autoSpin = next;
              haptics.trigger('light', next ? '3D Auto-Orbit Resumed' : '3D Auto-Orbit Paused');
            }}
            className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-800 dark:text-zinc-200 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {autoSpin ? 'Auto-Orbit: ON' : 'Auto-Orbit: OFF'}
          </button>
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (No backdrop-filter over WebGL for software GL performance) */}
      <div
        className="absolute bottom-5 left-1/2 z-10 w-[min(920px,94vw)] transition-transform duration-300"
        style={{
          transform: dockCollapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
        }}
      >
        {/* Collapse / Expand Toggle Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => {
              setDockCollapsed(!dockCollapsed);
              haptics.trigger('light', dockCollapsed ? 'Expanded 3D Controls' : 'Collapsed 3D Controls');
            }}
            className="px-3.5 py-1 rounded-full border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show 3D Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Bottom Dock Surface */}
        <div className="p-4 rounded-2xl border border-zinc-300 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-xl space-y-3">
          {/* Exploded View Slider */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <Layers className="w-4 h-4" style={{ color: theme.accent }} />
              <span>3D Exploded Optical & Silicon Stack</span>
            </div>
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <span className="text-[11px] font-mono-tabular text-zinc-500">Assembled</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeAmount * 100)}
                aria-label="3D Exploded View Separation"
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) / 100;
                  setExplodeAmount(val);
                  stateRef.current.explode = val;
                  if (Math.abs(val - stateRef.current.lastHapticTick) >= 0.05) {
                    stateRef.current.lastHapticTick = val;
                    haptics.trigger('crown', `3D Explode ${Math.round(val * 100)}%`);
                  }
                }}
                className="w-full cursor-pointer h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
                style={{ accentColor: theme.accent }}
              />
              <span className="text-[11px] font-mono-tabular text-zinc-500">Exploded</span>
            </div>
          </div>

          {/* 3D Camera Preset Buttons */}
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto pt-1 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => selectCalloutPreset('overview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'overview'
                  ? 'text-white'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              style={activePreset === 'overview' ? { backgroundColor: theme.accent } : undefined}
            >
              360° Orbit
            </button>
            {HARDWARE_CALLOUTS.map((callout) => {
              const isAct = activePreset === callout.id;
              return (
                <button
                  key={callout.id}
                  type="button"
                  onClick={() => selectCalloutPreset(callout.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isAct
                      ? 'text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                  style={isAct ? { backgroundColor: theme.accent } : undefined}
                >
                  {callout.number}. {callout.title.replace('.', '')}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => selectCalloutPreset('exploded')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'exploded'
                  ? 'text-white'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              style={activePreset === 'exploded' ? { backgroundColor: theme.accent } : undefined}
            >
              Full Explode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
