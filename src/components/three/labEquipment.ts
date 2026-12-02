import * as THREE from 'three';
import { formatAzNumber } from '../../utils/physics';
import { SampleId } from '../../data/curriculum';

/**
 * Generates a soft radial contact shadow texture for grounding lab props on the bench.
 */
export function createContactShadow(radius: number, opacity = 0.34): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(15, 23, 42, ${opacity})`);
  grad.addColorStop(0.6, `rgba(15, 23, 42, ${opacity * 0.42})`);
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.CircleGeometry(radius, 32);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.012;
  return mesh;
}

/**
 * Generates a bright procedural laboratory bench surface with subtle slate-blue grid lines.
 */
export function createLabBench(
  width = 12,
  depth = 7,
  renderer?: THREE.WebGLRenderer
): THREE.Group {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ceramic lab bench grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Fine surface speckle
  ctx.fillStyle = 'rgba(100, 116, 139, 0.05)';
  for (let i = 0; i < 450; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(width / 2.2, depth / 2.2);
  if (renderer) {
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  }

  const topMat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.05,
  });
  const topMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, depth), topMat);
  topMesh.position.y = -0.11;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // Front trim molding for solid bench depth
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
    metalness: 0.15,
  });
  const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.26, 0.12), trimMat);
  trimMesh.position.set(0, -0.13, depth / 2);
  group.add(trimMesh);

  return group;
}

/**
 * Creates a glass-like MeshStandardMaterial compatible with both GPU and software WebGL.
 */
export function createGlassMaterial(opacity = 0.26, tint = 0xe0f2fe): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export interface ElectronicScaleHandle {
  group: THREE.Group;
  panTopY: number;
  setMass: (grams: number, subtitle?: string) => void;
}

/**
 * Composite 3D Electronic Scale (8+ parts) with dynamic CanvasTexture LCD readout.
 */
export function createElectronicScale(renderer?: THREE.WebGLRenderer): ElectronicScaleHandle {
  const group = new THREE.Group();

  // Contact shadow
  group.add(createContactShadow(1.38, 0.32));

  // 4 rubber feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.05 });
  const footGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16);
  const footPositions: [number, number][] = [
    [-0.78, -0.78],
    [0.78, -0.78],
    [-0.78, 0.78],
    [0.78, 0.78],
  ];
  for (const [fx, fz] of footPositions) {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, 0.03, fz);
    group.add(foot);
  }

  // Main chassis body
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.42,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.34, 2.08), bodyMat);
  body.position.set(0, 0.23, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle indigo accent trim band around the base
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    roughness: 0.38,
    metalness: 0.2,
  });
  const accentBand = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 2.12), accentMat);
  accentBand.position.set(0, 0.1, 0);
  group.add(accentBand);

  // Recessed dark collar beneath pan
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.2 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, 0.06, 32), collarMat);
  collar.position.set(0, 0.42, -0.18);
  group.add(collar);

  // Stainless steel weighing pan
  const panMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.88,
  });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.7, 0.07, 36), panMat);
  pan.position.set(0, 0.48, -0.18);
  pan.castShadow = true;
  pan.receiveShadow = true;
  group.add(pan);

  // Angled front LCD console housing
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.22 });
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 0.44), bezelMat);
  consoleBox.position.set(0, 0.24, 1.02);
  consoleBox.rotation.x = -0.36;
  group.add(consoleBox);

  // Dynamic CanvasTexture LCD display
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 160;
  const lcdCtx = lcdCanvas.getContext('2d')!;
  const lcdTexture = new THREE.CanvasTexture(lcdCanvas);
  lcdTexture.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    lcdTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  }

  const drawLcd = (grams: number, subtitle = 'TƏRƏZİ') => {
    // Crisp backlit mint-cyan LCD screen
    lcdCtx.fillStyle = '#d1fae5';
    lcdCtx.fillRect(0, 0, 512, 160);

    // Subtle inner frame
    lcdCtx.strokeStyle = '#059669';
    lcdCtx.lineWidth = 6;
    lcdCtx.strokeRect(5, 5, 502, 150);

    // Top small indicator
    lcdCtx.fillStyle = '#065f46';
    lcdCtx.font = '700 22px "Noto Sans", sans-serif';
    lcdCtx.textAlign = 'left';
    lcdCtx.fillText(subtitle, 22, 36);

    lcdCtx.textAlign = 'right';
    lcdCtx.fillText('TARE • 0,01 q', 490, 36);

    // Large numeric readout
    const formatted = `${formatAzNumber(grams, 2)} q`;
    lcdCtx.fillStyle = '#022c22';
    lcdCtx.font = '700 72px "JetBrains Mono", monospace';
    lcdCtx.textAlign = 'right';
    lcdCtx.fillText(formatted, 488, 126);

    lcdTexture.needsUpdate = true;
  };

  drawLcd(0);

  const lcdMat = new THREE.MeshBasicMaterial({ map: lcdTexture });
  const lcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.34), lcdMat);
  lcdMesh.position.set(-0.18, 0.325, 1.258);
  lcdMesh.rotation.x = -0.36;
  group.add(lcdMesh);

  // Tactile buttons on right of console
  const btnColors = [0x10b981, 0x3b82f6];
  btnColors.forEach((col, i) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.1 })
    );
    btn.position.set(0.56 + i * 0.17, 0.315, 1.25);
    btn.rotation.x = Math.PI / 2 - 0.36;
    group.add(btn);
  });

  return {
    group,
    panTopY: 0.515,
    setMass: drawLcd,
  };
}

export interface GraduatedCylinderHandle {
  group: THREE.Group;
  setLevelMl: (ml: number) => void;
  innerBottomY: number;
  radius: number;
}

/**
 * Composite 3D Graduated Cylinder (10–100 ml scale, transparent water column, red meniscus ring).
 */
export function createGraduatedCylinder(renderer?: THREE.WebGLRenderer): GraduatedCylinderHandle {
  const group = new THREE.Group();
  const radius = 0.46;
  const cylinderHeight = 3.1;
  const baseHeight = 0.14;
  const innerBottomY = baseHeight + 0.04;

  group.add(createContactShadow(0.85, 0.3));

  // Hexagonal flared base
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.32,
    metalness: 0.12,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, baseHeight, 6), baseMat);
  base.position.y = baseHeight / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Glass base disc
  const glassBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.04, 32),
    createGlassMaterial(0.45, 0xcffafe)
  );
  glassBottom.position.y = baseHeight + 0.02;
  group.add(glassBottom);

  // Procedural ml graduation markings texture (10 to 100 ml)
  const scaleCanvas = document.createElement('canvas');
  scaleCanvas.width = 512;
  scaleCanvas.height = 512;
  const sCtx = scaleCanvas.getContext('2d')!;
  sCtx.clearRect(0, 0, 512, 512);

  // Draw markings on front half of cylinder UV
  for (let ml = 10; ml <= 100; ml += 2) {
    const frac = ml / 100;
    // Map 0..100 ml across vertical span y = 480 down to 55
    const y = 480 - frac * 420;
    const isMajor = ml % 10 === 0;
    const isMid = ml % 5 === 0;
    sCtx.strokeStyle = isMajor ? '#0f172a' : 'rgba(15, 23, 42, 0.55)';
    sCtx.lineWidth = isMajor ? 3 : 1.5;

    const lineLen = isMajor ? 62 : isMid ? 40 : 24;
    sCtx.beginPath();
    sCtx.moveTo(220, y);
    sCtx.lineTo(220 + lineLen, y);
    sCtx.stroke();

    if (isMajor) {
      sCtx.fillStyle = '#0f172a';
      sCtx.font = '700 22px "JetBrains Mono", monospace';
      sCtx.textAlign = 'left';
      sCtx.fillText(`${ml}`, 292, y + 7);
    }
  }
  sCtx.fillStyle = '#1e40af';
  sCtx.font = '700 24px "Noto Sans", sans-serif';
  sCtx.fillText('ml', 292, 34);

  const scaleTex = new THREE.CanvasTexture(scaleCanvas);
  scaleTex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    scaleTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  }

  // Outer glass cylinder with markings
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, cylinderHeight, 36, 1, true),
    createGlassMaterial(0.24, 0xdbeafe)
  );
  glassWall.position.y = innerBottomY + cylinderHeight / 2;
  glassWall.renderOrder = 5;
  group.add(glassWall);

  const scaleOverlay = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, cylinderHeight, 36, 1, true),
    new THREE.MeshBasicMaterial({
      map: scaleTex,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );
  scaleOverlay.position.y = innerBottomY + cylinderHeight / 2;
  scaleOverlay.rotation.y = -Math.PI / 2;
  scaleOverlay.renderOrder = 6;
  group.add(scaleOverlay);

  // Top glass pouring rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.025, 12, 36),
    createGlassMaterial(0.55, 0xe0f2fe)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = innerBottomY + cylinderHeight;
  rim.renderOrder = 7;
  group.add(rim);

  // Inner water column (1 unit tall, scaled along Y)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62,
    roughness: 0.1,
    metalness: 0.02,
    depthWrite: false,
  });
  const waterGeo = new THREE.CylinderGeometry(radius - 0.035, radius - 0.035, 1, 32);
  waterGeo.translate(0, 0.5, 0); // pivot at bottom
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = innerBottomY;
  waterMesh.renderOrder = 3;
  group.add(waterMesh);

  // Water top surface cap
  const surfaceCap = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.036, 32),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      roughness: 0.1,
      metalness: 0.08,
    })
  );
  surfaceCap.rotation.x = -Math.PI / 2;
  surfaceCap.renderOrder = 4;
  group.add(surfaceCap);

  // Red meniscus indicator ring
  const meniscusRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.012, 0.018, 12, 36),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    })
  );
  meniscusRing.rotation.x = Math.PI / 2;
  meniscusRing.renderOrder = 8;
  group.add(meniscusRing);

  const usableHeight = cylinderHeight * (420 / 512);
  const bottomOffset = cylinderHeight * ((512 - 480) / 512);

  const setLevelMl = (ml: number) => {
    const clamped = Math.max(0, Math.min(100, ml));
    const h = bottomOffset + (clamped / 100) * usableHeight;
    waterMesh.scale.y = Math.max(0.01, h);
    surfaceCap.position.y = innerBottomY + h + 0.002;
    meniscusRing.position.y = innerBottomY + h + 0.005;
  };

  setLevelMl(50);

  return {
    group,
    setLevelMl,
    innerBottomY,
    radius,
  };
}

export interface LabBeakerOptions {
  radius?: number;
  height?: number;
  liquidColor?: number;
  liquidOpacity?: number;
  liquidRatio?: number; // 0 to 1
  labelText?: string;
  renderer?: THREE.WebGLRenderer;
}

export interface LabBeakerHandle {
  group: THREE.Group;
  setLiquidRatio: (ratio: number) => void;
  getLiquidTopY: () => number;
  radius: number;
  height: number;
}

/**
 * Composite 3D Glass Laboratory Beaker with ml scale markings, rim, liquid volume, and contact shadow.
 */
export function createLabBeaker(options: LabBeakerOptions = {}): LabBeakerHandle {
  const {
    radius = 0.62,
    height = 1.48,
    liquidColor = 0x38bdf8,
    liquidOpacity = 0.72,
    liquidRatio = 0.62,
    labelText,
    renderer,
  } = options;

  const group = new THREE.Group();
  group.add(createContactShadow(radius * 1.32, 0.28));

  // Glass base disc
  const baseThick = 0.05;
  const baseMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, baseThick, 32),
    createGlassMaterial(0.42, 0xdbeafe)
  );
  baseMesh.position.y = baseThick / 2;
  group.add(baseMesh);

  // Outer glass cylinder
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 36, 1, true),
    createGlassMaterial(0.24, 0xe0f2fe)
  );
  wall.position.y = baseThick + height / 2;
  wall.renderOrder = 5;
  group.add(wall);

  // Flared top rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.025, 12, 36),
    createGlassMaterial(0.55, 0xf0f9ff)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = baseThick + height;
  rim.renderOrder = 7;
  group.add(rim);

  // Markings texture (50 ml, 100 ml + optional title)
  const markCanvas = document.createElement('canvas');
  markCanvas.width = 512;
  markCanvas.height = 256;
  const ctx = markCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);

  const lines = [
    { frac: 0.76, label: '100 ml' },
    { frac: 0.42, label: '50 ml' },
  ];
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px "JetBrains Mono", monospace';

  for (const item of lines) {
    const y = 240 - item.frac * 200;
    ctx.beginPath();
    ctx.moveTo(205, y);
    ctx.lineTo(255, y);
    ctx.stroke();
    ctx.fillText(item.label, 265, y + 7);
  }

  if (labelText) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(156, 178, 200, 44);
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(156, 178, 200, 44);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 22px "Noto Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, 256, 208);
  }

  const markTex = new THREE.CanvasTexture(markCanvas);
  markTex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) {
    markTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  }

  const markOverlay = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height, 36, 1, true),
    new THREE.MeshBasicMaterial({
      map: markTex,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );
  markOverlay.position.y = baseThick + height / 2;
  markOverlay.rotation.y = -Math.PI / 2;
  markOverlay.renderOrder = 6;
  group.add(markOverlay);

  // Liquid volume inside
  const liqGeo = new THREE.CylinderGeometry(radius - 0.036, radius - 0.036, 1, 32);
  liqGeo.translate(0, 0.5, 0);
  const liqMat = new THREE.MeshPhysicalMaterial({
    color: liquidColor,
    transparent: true,
    opacity: liquidOpacity,
    roughness: 0.12,
    metalness: 0.04,
    depthWrite: false,
  });
  const liqMesh = new THREE.Mesh(liqGeo, liqMat);
  liqMesh.position.y = baseThick + 0.01;
  liqMesh.renderOrder = 3;
  group.add(liqMesh);

  const liqCap = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.038, 32),
    new THREE.MeshStandardMaterial({
      color: liquidColor,
      transparent: true,
      opacity: Math.min(1, liquidOpacity + 0.14),
      roughness: 0.1,
      metalness: 0.08,
    })
  );
  liqCap.rotation.x = -Math.PI / 2;
  liqCap.renderOrder = 4;
  group.add(liqCap);

  let currentRatio = liquidRatio;

  const setLiquidRatio = (ratio: number) => {
    currentRatio = Math.max(0, Math.min(0.92, ratio));
    const h = currentRatio * (height - 0.08);
    liqMesh.visible = currentRatio > 0.005;
    liqCap.visible = currentRatio > 0.005;
    liqMesh.scale.y = Math.max(0.005, h);
    liqCap.position.y = baseThick + 0.01 + h + 0.002;
  };

  setLiquidRatio(liquidRatio);

  return {
    group,
    setLiquidRatio,
    getLiquidTopY: () => baseThick + 0.01 + currentRatio * (height - 0.08),
    radius,
    height,
  };
}

/**
 * Composite 3D Oil Pitcher / Carafe (LatheGeometry body, spout, curved TubeGeometry handle, golden oil inside).
 */
export function createOilPitcher(): THREE.Group {
  const group = new THREE.Group();

  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.44, 0.58),
    new THREE.Vector2(0.3, 0.92),
    new THREE.Vector2(0.24, 1.15),
    new THREE.Vector2(0.3, 1.24),
  ];
  const bodyGeo = new THREE.LatheGeometry(points, 32);
  const glassBody = new THREE.Mesh(bodyGeo, createGlassMaterial(0.32, 0xfef9c3));
  glassBody.renderOrder = 5;
  group.add(glassBody);

  // Inner golden sunflower oil
  const oilPoints = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.38, 0.04),
    new THREE.Vector2(0.41, 0.2),
    new THREE.Vector2(0.39, 0.56),
    new THREE.Vector2(0.29, 0.78),
    new THREE.Vector2(0.0, 0.78),
  ];
  const oilGeo = new THREE.LatheGeometry(oilPoints, 28);
  const oilMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const oilFill = new THREE.Mesh(oilGeo, oilMat);
  oilFill.renderOrder = 3;
  group.add(oilFill);

  // Neck collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.032, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.25 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.1;
  group.add(collar);

  // Curved TubeGeometry handle on the right side (+X)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.27, 1.05, 0),
    new THREE.Vector3(0.62, 0.92, 0),
    new THREE.Vector3(0.64, 0.45, 0),
    new THREE.Vector3(0.43, 0.28, 0),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, 0.045, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45, metalness: 0.15 })
  );
  group.add(handle);

  // Pouring lip spout on the left (-X)
  const spout = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.22, 16, 1, true),
    createGlassMaterial(0.48, 0xfef3c7)
  );
  spout.position.set(-0.3, 1.24, 0);
  spout.rotation.z = Math.PI * 0.4;
  group.add(spout);

  return group;
}

/**
 * Composite 3D physical specimens for Activity 2 (Copper nail, Aluminum nail, Gold bar, Glass marble).
 */
export function createSampleMesh(sampleId: SampleId): THREE.Group {
  const group = new THREE.Group();

  if (sampleId === 'copper' || sampleId === 'aluminum') {
    const isCopper = sampleId === 'copper';
    const mat = new THREE.MeshStandardMaterial({
      color: isCopper ? 0xc87533 : 0xcbd5e1,
      metalness: isCopper ? 0.88 : 0.85,
      roughness: isCopper ? 0.24 : 0.28,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: isCopper ? 0x9a4d1a : 0x94a3b8,
      metalness: 0.8,
      roughness: 0.42,
    });

    // Nail oriented horizontally on the table (resting height ~ 0.12)
    const nailSub = new THREE.Group();

    // Nail flat head
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.05, 20), darkMat);
    head.position.y = 0.56;
    head.castShadow = true;
    nailSub.add(head);

    // Collar neck
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.08, 16), mat);
    collar.position.y = 0.5;
    nailSub.add(collar);

    // Cylindrical shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.42, 16), mat);
    shaft.position.y = 0.27;
    shaft.castShadow = true;
    nailSub.add(shaft);

    // Tapered tip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 16), darkMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.0;
    nailSub.add(tip);

    // Rest nicely slightly tilted on a small holder pad or lying down
    nailSub.rotation.z = Math.PI / 2;
    nailSub.position.set(0.28, 0.14, 0);
    group.add(nailSub);
    return group;
  }

  if (sampleId === 'gold') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5b82e,
      metalness: 0.94,
      roughness: 0.18,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.9,
      roughness: 0.32,
    });

    // Trapezoidal gold ingot (3-part composite)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.2, 4), goldMat);
    base.rotation.y = Math.PI / 4;
    base.scale.set(1.45, 1, 0.85);
    base.position.y = 0.1;
    base.castShadow = true;
    group.add(base);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.18), trimMat);
    topCap.position.y = 0.21;
    group.add(topCap);

    const stamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.1), goldMat);
    stamp.position.y = 0.235;
    group.add(stamp);
    return group;
  }

  // Glass marble (3-part composite: outer glossy shell + inner cyan swirl core + specular ring)
  const outer = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 28, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.58,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1,
      depthWrite: false,
    })
  );
  outer.position.y = 0.22;
  outer.renderOrder = 4;
  group.add(outer);

  const core = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.09, 0.032, 40, 8, 2, 3),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  core.position.y = 0.22;
  core.renderOrder = 3;
  group.add(core);

  const innerDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.1 })
  );
  innerDot.position.y = 0.22;
  group.add(innerDot);

  return group;
}

export interface BalanceScaleHandle {
  group: THREE.Group;
  setTiltRadians: (rad: number) => void;
  leftPanContainer: THREE.Group;
  rightPanContainer: THREE.Group;
}

/**
 * Composite 3D Twin-Pan Balance Scale for comparing 1 cm³ Copper vs 1 cm³ Aluminum.
 */
export function createBalanceScale(): BalanceScaleHandle {
  const group = new THREE.Group();
  group.add(createContactShadow(1.3, 0.28));

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.85 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.82 });

  // Stepped base
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.9), darkMetal);
  base1.position.y = 0.06;
  base1.castShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.14, 24), brassMat);
  base2.position.y = 0.19;
  group.add(base2);

  // Central pillar
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.85, 20), darkMetal);
  pillar.position.y = 1.12;
  pillar.castShadow = true;
  group.add(pillar);

  // Top finial cap
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), brassMat);
  finial.position.y = 2.1;
  group.add(finial);

  // Pivoting beam
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 1.98, 0);
  group.add(beamGroup);

  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.09, 0.1), brassMat);
  beamBar.castShadow = true;
  beamGroup.add(beamBar);

  // Center pointer needle
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 12), darkMetal);
  needle.position.set(0, 0.2, 0.04);
  beamGroup.add(needle);

  // Helper to build a suspended pan that stays horizontal regardless of beam tilt
  const makePan = (xOffset: number) => {
    const hanger = new THREE.Group();
    hanger.position.set(xOffset, -0.02, 0);
    beamGroup.add(hanger);

    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16), brassMat);
    hanger.add(hook);

    // 3 suspension rods
    const rodLen = 0.98;
    const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, rodLen, 8);
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const rod = new THREE.Mesh(rodGeo, silverMat);
      rod.position.set(Math.cos(angle) * 0.22, -rodLen / 2, Math.sin(angle) * 0.22);
      rod.rotation.z = Math.cos(angle) * 0.22;
      rod.rotation.x = -Math.sin(angle) * 0.22;
      hanger.add(rod);
    }

    // Pan plate
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.06, 28), brassMat);
    plate.position.y = -rodLen;
    plate.castShadow = true;
    plate.receiveShadow = true;
    hanger.add(plate);

    // Container positioned on top of the pan plate
    const itemContainer = new THREE.Group();
    itemContainer.position.y = -rodLen + 0.03;
    hanger.add(itemContainer);

    return { hanger, itemContainer };
  };

  const left = makePan(-1.12);
  const right = makePan(1.12);

  const setTiltRadians = (rad: number) => {
    beamGroup.rotation.z = rad;
    // Counter-rotate hangers so pans remain upright
    left.hanger.rotation.z = -rad;
    right.hanger.rotation.z = -rad;
  };

  return {
    group,
    setTiltRadians,
    leftPanContainer: left.itemContainer,
    rightPanContainer: right.itemContainer,
  };
}

export interface SyringeHandle {
  group: THREE.Group;
  setCompression: (percent: number) => void;
  updateAirParticles?: (dt: number) => void;
}

/**
 * Composite 3D Sealed Syringe (for Air vs Water compressibility experiment).
 */
export function createSyringe(
  type: 'air' | 'water',
  renderer?: THREE.WebGLRenderer
): SyringeHandle {
  const group = new THREE.Group();
  const barrelRadius = 0.34;
  const barrelLen = 2.6;

  // Barrel lies horizontally along X: nozzle at left (-X), plunger pulled right (+X)
  // Nozzle + red sealed cap
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.34, 18),
    createGlassMaterial(0.45, 0xe2e8f0)
  );
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(-barrelLen / 2 - 0.17, 0.42, 0);
  group.add(nozzle);

  const sealCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.24, 18),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.48, metalness: 0.08 })
  );
  sealCap.rotation.z = Math.PI / 2;
  sealCap.position.set(-barrelLen / 2 - 0.34, 0.42, 0);
  group.add(sealCap);

  // Barrel front shoulder
  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius, 0.12, 0.16, 28),
    createGlassMaterial(0.38, 0xe0f2fe)
  );
  shoulder.rotation.z = Math.PI / 2;
  shoulder.position.set(-barrelLen / 2 - 0.04, 0.42, 0);
  group.add(shoulder);

  // Transparent graduated barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius, barrelRadius, barrelLen, 32, 1, true),
    createGlassMaterial(0.24, 0xf0f9ff)
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, 0.42, 0);
  barrel.renderOrder = 5;
  group.add(barrel);

  // Graduation ticks along barrel
  const tickCanvas = document.createElement('canvas');
  tickCanvas.width = 512;
  tickCanvas.height = 128;
  const tCtx = tickCanvas.getContext('2d')!;
  tCtx.clearRect(0, 0, 512, 128);
  tCtx.strokeStyle = '#1e293b';
  tCtx.fillStyle = '#0f172a';
  tCtx.font = '700 22px "JetBrains Mono", monospace';
  for (let i = 1; i <= 9; i++) {
    const x = 40 + (i / 10) * 430;
    const isMajor = i % 2 === 0;
    tCtx.lineWidth = isMajor ? 3 : 2;
    tCtx.beginPath();
    tCtx.moveTo(x, 28);
    tCtx.lineTo(x, isMajor ? 66 : 48);
    tCtx.stroke();
  }
  const tickTex = new THREE.CanvasTexture(tickCanvas);
  tickTex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) tickTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const tickPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(barrelLen - 0.15, 0.42),
    new THREE.MeshBasicMaterial({ map: tickTex, transparent: true, depthWrite: false })
  );
  tickPlane.position.set(0, 0.42, barrelRadius + 0.01);
  tickPlane.renderOrder = 6;
  group.add(tickPlane);

  // Finger flange at +X end of barrel
  const flange = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.96, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.1 })
  );
  flange.position.set(barrelLen / 2, 0.42, 0);
  group.add(flange);

  // Movable Plunger group (gasket at local x = 0, shaft extends +X)
  const plungerGroup = new THREE.Group();
  plungerGroup.position.set(0.95, 0.42, 0);
  group.add(plungerGroup);

  const gasket = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius - 0.025, barrelRadius - 0.025, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.05 })
  );
  gasket.rotation.z = Math.PI / 2;
  gasket.position.x = 0.1;
  plungerGroup.add(gasket);

  const rodMat = new THREE.MeshStandardMaterial({
    color: type === 'air' ? 0x6366f1 : 0x0284c7,
    roughness: 0.35,
    metalness: 0.12,
  });
  const rodH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.24), rodMat);
  rodH.position.x = 1.2;
  plungerGroup.add(rodH);
  const rodV = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.07), rodMat);
  rodV.position.x = 1.2;
  plungerGroup.add(rodV);

  const thumbPad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 24), rodMat);
  thumbPad.rotation.z = Math.PI / 2;
  thumbPad.position.x = 2.26;
  plungerGroup.add(thumbPad);

  // Chamber contents
  const chamberStartX = -barrelLen / 2 + 0.04;
  let currentMaxX = 0.95;

  let waterColumn: THREE.Mesh | null = null;
  let airInstanced: THREE.InstancedMesh | null = null;
  const airData: { x: number; y: number; z: number; vx: number; vy: number; vz: number }[] = [];
  const _dummy = new THREE.Object3D();

  if (type === 'water') {
    const waterGeo = new THREE.CylinderGeometry(barrelRadius - 0.032, barrelRadius - 0.032, 1, 24);
    waterGeo.rotateZ(-Math.PI / 2);
    waterGeo.translate(0.5, 0, 0); // pivot at left end (x=0 -> x=1)
    waterColumn = new THREE.Mesh(
      waterGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        depthWrite: false,
      })
    );
    waterColumn.position.set(chamberStartX, 0.42, 0);
    waterColumn.renderOrder = 3;
    group.add(waterColumn);
  } else {
    const count = 24;
    const sphereGeo = new THREE.SphereGeometry(0.052, 12, 10);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    airInstanced = new THREE.InstancedMesh(sphereGeo, sphereMat, count);
    airInstanced.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const angle = (i * 2.399) % (Math.PI * 2);
      const r = 0.05 + ((i * 19) % 100) / 100 * (barrelRadius - 0.12);
      airData.push({
        x: chamberStartX + 0.1 + ((i + 0.5) / count) * (currentMaxX - chamberStartX - 0.2),
        y: 0.42 + Math.sin(angle) * r,
        z: Math.cos(angle) * r,
        vx: ((i % 2 === 0 ? 1 : -1) * (0.8 + (i % 5) * 0.22)),
        vy: ((i % 3 === 0 ? 1 : -1) * (0.5 + (i % 4) * 0.18)),
        vz: ((i % 2 === 1 ? 1 : -1) * (0.5 + (i % 3) * 0.2)),
      });
    }
    group.add(airInstanced);
  }

  // Support cradles so syringe sits cleanly on lab bench
  const cradleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.3 });
  for (const cx of [-0.9, 0.85]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.52), cradleMat);
    cradle.position.set(cx, 0.12, 0);
    group.add(cradle);
  }

  const setCompression = (percent: number) => {
    const p = Math.max(0, Math.min(100, percent)) / 100;
    // Air compresses up to 74% of stroke; Water barely compresses (~3.5% physical resistance)
    const effectiveStroke = type === 'air' ? p * 1.55 : p * 0.08;
    currentMaxX = 0.95 - effectiveStroke;
    plungerGroup.position.x = currentMaxX;

    if (waterColumn) {
      waterColumn.scale.x = Math.max(0.1, currentMaxX - chamberStartX);
    }
  };

  setCompression(0);

  const updateAirParticles =
    type === 'air' && airInstanced
      ? (dt: number) => {
          const minX = chamberStartX + 0.07;
          const maxX = Math.max(minX + 0.16, currentMaxX - 0.04);
          const maxR = barrelRadius - 0.08;
          // Speed slightly increases when compressed!
          const compressionBoost = 1 + (0.95 - currentMaxX) * 0.6;
          for (let i = 0; i < airData.length; i++) {
            const p = airData[i];
            p.x += p.vx * dt * compressionBoost;
            p.y += p.vy * dt * compressionBoost;
            p.z += p.vz * dt * compressionBoost;

            if (p.x < minX) {
              p.x = minX;
              p.vx = Math.abs(p.vx);
            } else if (p.x > maxX) {
              p.x = maxX;
              p.vx = -Math.abs(p.vx);
            }

            const dy = p.y - 0.42;
            const dz = p.z;
            const dist = Math.hypot(dy, dz);
            if (dist > maxR && dist > 0.0001) {
              const nx = dy / dist;
              const nz = dz / dist;
              p.y = 0.42 + nx * maxR;
              p.z = nz * maxR;
              const dot = p.vy * nx + p.vz * nz;
              p.vy -= 2 * dot * nx;
              p.vz -= 2 * dot * nz;
            }

            _dummy.position.set(p.x, p.y, p.z);
            _dummy.updateMatrix();
            airInstanced!.setMatrixAt(i, _dummy.matrix);
          }
          airInstanced!.instanceMatrix.needsUpdate = true;
        }
      : undefined;

  return {
    group,
    setCompression,
    updateAirParticles,
  };
}
