import React, { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowUp, CheckCircle2, ShieldAlert, Ship } from 'lucide-react';
import { LabAppState } from '../../data/curriculum';
import {
  checkInequalityAnswer,
  checkLayerOrder,
  LayerId,
  moveLayer,
} from '../../utils/physics';
import { ThreeSceneContext, ThreeViewport } from '../three/ThreeViewport';
import {
  createContactShadow,
  createGlassMaterial,
  createLabBench,
} from '../three/labEquipment';

interface LiquidLayersSectionProps {
  state: LabAppState;
  onChange: (updater: (prev: LabAppState) => LabAppState) => void;
}

const LAYER_META: Record<LayerId, { label: string; hex: string; threeHex: number }> = {
  A: { label: 'Maye A', hex: '#ef4444', threeHex: 0xef4444 },
  B: { label: 'Maye B', hex: '#0284c7', threeHex: 0x0284c7 },
  C: { label: 'Maye C', hex: '#10b981', threeHex: 0x10b981 },
};

const INEQUALITY_OPTIONS = [
  { id: 'B>A>C', label: 'ρB > ρA > ρC' },
  { id: 'C>A>B', label: 'ρC > ρA > ρB' },
  { id: 'A>B>C', label: 'ρA > ρB > ρC' },
  { id: 'B>C>A', label: 'ρB > ρC > ρA' },
];

const OIL_SPILL_OPTIONS = [
  {
    id: 'sink',
    text: 'Neft dənizin dibinə çökər və qumu örtər',
    correct: false,
    feedback:
      'Dənizdə neftin səthdə necə yayıldığına bax! Neftin sıxlığı sudan kiçik olduğu üçün dibə çökmür.',
  },
  {
    id: 'surface',
    text: 'Neft suyun səthində təbəqə yaradar, günəş işığının və oksigenin suya keçməsinə mane olar',
    correct: true,
    feedback:
      'Tamamilə doğrudur! Neft suda həll olmur və sıxlığı sudan az olduğu üçün səthdə nazik pərdə yaradır. Bu isə su bitkilərində fotosintezi zəiflədir, oksigen çatışmazlığı yaradır və qida zəncirini pozur.',
  },
  {
    id: 'dissolve',
    text: 'Neft suda tam həll olar və zərərsiz hala gələr',
    correct: false,
    feedback:
      'Neft suda həll olmur — elə buna görə də tanker qəzaları zamanı dəniz səthində geniş qara ləkə əmələ gəlir.',
  },
];

export const LiquidLayersSection: React.FC<LiquidLayersSectionProps> = ({ state, onChange }) => {
  const layerOrderRef = useRef<LayerId[]>(state.layerOrder);
  layerOrderRef.current = state.layerOrder;

  const oilSpillRef = useRef(state.oilSpillPercent);
  oilSpillRef.current = state.oilSpillPercent;

  // --- Scene 1: 3D Clue Beakers (A/B, C/A) + Combined 3-Layer Beaker ---
  const setupLiquidLayersScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(11, 5.5, renderer);
    scene.add(bench);

    const makeBeakerShell = (radius: number, height: number, title: string) => {
      const grp = new THREE.Group();
      grp.add(createContactShadow(radius * 1.32, 0.28));

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.05, 32),
        createGlassMaterial(0.45, 0xdbeafe)
      );
      base.position.y = 0.025;
      grp.add(base);

      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 36, 1, true),
        createGlassMaterial(0.22, 0xe0f2fe)
      );
      wall.position.y = 0.05 + height / 2;
      wall.renderOrder = 6;
      grp.add(wall);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.024, 12, 36),
        createGlassMaterial(0.55, 0xf0f9ff)
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.05 + height;
      rim.renderOrder = 7;
      grp.add(rim);

      // Front bench plaque label
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 68;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 68);
      g.strokeStyle = '#cbd5e1';
      g.lineWidth = 5;
      g.strokeRect(3, 3, 250, 62);
      g.fillStyle = '#0f172a';
      g.font = '700 28px "Noto Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText(title, 128, 45);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 0.34),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      plaque.rotation.x = -Math.PI / 2;
      plaque.position.set(0, 0.015, radius + 0.38);
      grp.add(plaque);

      return grp;
    };

    const addStaticLayer = (
      parent: THREE.Group,
      radius: number,
      yBottom: number,
      h: number,
      layerId: LayerId
    ) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: LAYER_META[layerId].threeHex,
        transparent: true,
        opacity: 0.85,
        roughness: 0.14,
      });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.036, radius - 0.036, h, 32), mat);
      mesh.position.y = yBottom + h / 2;
      mesh.renderOrder = 3;
      parent.add(mesh);

      // Letter badge on front of layer
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d')!;
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.beginPath();
      g.arc(64, 64, 46, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0f172a';
      g.font = '800 58px "Plus Jakarta Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText(layerId, 64, 84);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.32),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true })
      );
      badge.position.set(0, yBottom + h / 2, radius + 0.02);
      badge.renderOrder = 8;
      parent.add(badge);
    };

    // Clue Beaker 1: A on top, B on bottom
    const clue1 = makeBeakerShell(0.62, 1.62, 'İpucu 1 (A + B)');
    clue1.position.set(-2.55, 0, 0);
    addStaticLayer(clue1, 0.62, 0.06, 0.58, 'B');
    addStaticLayer(clue1, 0.62, 0.65, 0.58, 'A');
    scene.add(clue1);

    // Clue Beaker 2: C on top, A on bottom
    const clue2 = makeBeakerShell(0.62, 1.62, 'İpucu 2 (C + A)');
    clue2.position.set(-0.65, 0, 0);
    addStaticLayer(clue2, 0.62, 0.06, 0.58, 'A');
    addStaticLayer(clue2, 0.62, 0.65, 0.58, 'C');
    scene.add(clue2);

    // Combined Beaker 3 (larger, right side): dynamic layers controlled by student
    const combinedRadius = 0.78;
    const combined = makeBeakerShell(combinedRadius, 2.05, 'Qarışıq (A + B + C)');
    combined.position.set(1.95, 0, 0);
    scene.add(combined);

    // Three animated layer meshes inside combined beaker (indexed by LayerId)
    const layerHeight = 0.54;
    const dynamicLayers: Record<LayerId, THREE.Group> = {} as Record<LayerId, THREE.Group>;
    const allIds: LayerId[] = ['A', 'B', 'C'];

    for (const id of allIds) {
      const lGrp = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(combinedRadius - 0.038, combinedRadius - 0.038, layerHeight, 36),
        new THREE.MeshPhysicalMaterial({
          color: LAYER_META[id].threeHex,
          transparent: true,
          opacity: 0.86,
          roughness: 0.14,
        })
      );
      cyl.renderOrder = 3;
      lGrp.add(cyl);

      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d')!;
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath();
      g.arc(64, 64, 48, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0f172a';
      g.font = '800 60px "Plus Jakarta Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText(id, 64, 84);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.36),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true })
      );
      badge.position.set(0, 0, combinedRadius + 0.02);
      badge.renderOrder = 8;
      lGrp.add(badge);

      combined.add(lGrp);
      dynamicLayers[id] = lGrp;
    }

    // Slot Y positions from top (index 0) to bottom (index 2)
    const slotYs = [
      0.06 + layerHeight * 2.5 + 0.03, // Top (0)
      0.06 + layerHeight * 1.5 + 0.015, // Middle (1)
      0.06 + layerHeight * 0.5, // Bottom (2)
    ];

    // Initialize positions
    layerOrderRef.current.forEach((id, idx) => {
      dynamicLayers[id].position.y = slotYs[idx];
    });

    return {
      onUpdate: (dt: number) => {
        const order = layerOrderRef.current;
        for (let idx = 0; idx < order.length; idx++) {
          const id = order[idx];
          const grp = dynamicLayers[id];
          grp.position.y = THREE.MathUtils.damp(grp.position.y, slotYs[idx], 10, dt);
        }
      },
    };
  }, []);

  // --- Scene 2: 3D Sea Cross-Section with Tanker, Fish, and Spreading Oil Slick ---
  const setupOceanOilScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene } = ctx;

    const tankW = 6.2;
    const tankH = 2.5;
    const tankD = 3.4;

    // Sandy seabed
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xd6b889,
      roughness: 0.9,
      metalness: 0.02,
    });
    const seabed = new THREE.Mesh(new THREE.BoxGeometry(tankW, 0.28, tankD), sandMat);
    seabed.position.y = 0.14;
    seabed.receiveShadow = true;
    scene.add(seabed);

    // Underwater seagrass & rocks for rich cross-section ecology
    const weedMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const weeds: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const h = 0.45 + (i % 3) * 0.22;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.07, h, 6), weedMat);
      blade.position.set(-2.3 + i * 0.52, 0.28 + h / 2, ((i % 3) - 1) * 0.95);
      scene.add(blade);
      weeds.push(blade);
    }

    // Translucent sea water block
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.04,
      depthWrite: false,
    });
    const waterBox = new THREE.Mesh(new THREE.BoxGeometry(tankW, tankH, tankD), waterMat);
    waterBox.position.y = 0.28 + tankH / 2;
    waterBox.renderOrder = 4;
    scene.add(waterBox);

    const surfaceY = 0.28 + tankH;

    // Water surface wave cap
    const waterTopMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      roughness: 0.18,
    });
    const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(tankW, tankD), waterTopMat);
    waterSurface.rotation.x = -Math.PI / 2;
    waterSurface.position.y = surfaceY + 0.005;
    waterSurface.renderOrder = 5;
    scene.add(waterSurface);

    // Underwater sunlight shafts (dim as oil slick coverage grows!)
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const lightRays: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.45, tankH - 0.15), rayMat);
      ray.position.set(-1.6 + i * 1.15, 0.28 + tankH / 2, -0.2 + (i % 2) * 0.4);
      ray.rotation.z = -0.18;
      ray.renderOrder = 2;
      scene.add(ray);
      lightRays.push(ray);
    }

    // Expanding dark iridescent crude oil slick on surface (above water surface)
    const oilCanvas = document.createElement('canvas');
    oilCanvas.width = 256;
    oilCanvas.height = 256;
    const oCtx = oilCanvas.getContext('2d')!;
    const grad = oCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.96)');
    grad.addColorStop(0.55, 'rgba(30, 27, 46, 0.92)');
    grad.addColorStop(0.82, 'rgba(67, 56, 202, 0.55)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    oCtx.fillStyle = grad;
    oCtx.fillRect(0, 0, 256, 256);
    const oilTex = new THREE.CanvasTexture(oilCanvas);
    oilTex.colorSpace = THREE.SRGBColorSpace;

    const oilSlick = new THREE.Mesh(
      new THREE.PlaneGeometry(tankW * 0.96, tankD * 0.94),
      new THREE.MeshStandardMaterial({
        map: oilTex,
        transparent: true,
        roughness: 0.12,
        metalness: 0.45,
        depthWrite: false,
      })
    );
    oilSlick.rotation.x = -Math.PI / 2;
    oilSlick.position.set(0.15, surfaceY + 0.025, 0);
    oilSlick.renderOrder = 6;
    scene.add(oilSlick);

    // Composite 3D Oil Tanker Ship (7 parts) rocking on the surface
    const tanker = new THREE.Group();
    const hullLower = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.24, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 })
    );
    hullLower.position.y = 0.05;
    tanker.add(hullLower);

    const hullUpper = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.22, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.25 })
    );
    hullUpper.position.y = 0.26;
    tanker.add(hullUpper);

    // Pointed bow wedge
    const bow = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.25 })
    );
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.scale.set(0.7, 1, 1.15);
    bow.position.set(1.36, 0.22, 0);
    tanker.add(bow);

    // Deck oil cargo tanks (3 cylindrical domes)
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.55 });
    for (let i = 0; i < 3; i++) {
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 16), pipeMat);
      dome.position.set(-0.15 + i * 0.46, 0.42, 0);
      tanker.add(dome);
    }

    // White bridge superstructure at stern
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.46, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    bridge.position.set(-0.72, 0.58, 0);
    tanker.add(bridge);

    // Dark glass cabin strip
    const windows = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.11, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.6 })
    );
    windows.position.set(-0.72, 0.68, 0);
    tanker.add(windows);

    // Funnel stack
    const funnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.26, 14),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 })
    );
    funnel.position.set(-0.85, 0.92, 0);
    tanker.add(funnel);

    tanker.position.set(-0.35, surfaceY - 0.04, 0);
    scene.add(tanker);

    // Composite 3D Swimming Underwater Fish (5 fish, each 3 parts)
    const fishColors = [0xf97316, 0xfacc15, 0x34d399, 0xf43f5e, 0x38bdf8];
    const fishList: { group: THREE.Group; speed: number; radiusX: number; baseY: number; baseZ: number; phase: number }[] = [];

    for (let i = 0; i < 5; i++) {
      const fGrp = new THREE.Group();
      const fMat = new THREE.MeshStandardMaterial({ color: fishColors[i], roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), fMat);
      body.scale.set(1.65, 0.85, 0.65);
      fGrp.add(body);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), fMat);
      tail.rotation.z = -Math.PI / 2;
      tail.position.x = -0.26;
      fGrp.add(tail);

      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 5), fMat);
      dorsal.position.set(0.02, 0.13, 0);
      fGrp.add(dorsal);

      const fishItem = {
        group: fGrp,
        speed: 0.55 + i * 0.12,
        radiusX: 1.7 + (i % 3) * 0.45,
        baseY: 0.65 + (i % 4) * 0.42,
        baseZ: -0.95 + i * 0.48,
        phase: i * 1.4,
      };
      scene.add(fGrp);
      fishList.push(fishItem);
    }

    return {
      onUpdate: (dt: number, elapsed: number) => {
        const spillFrac = oilSpillRef.current / 100;

        // Smooth tanker rocking on waves
        tanker.position.y = surfaceY - 0.04 + Math.sin(elapsed * 1.9) * 0.045;
        tanker.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
        tanker.rotation.x = Math.cos(elapsed * 1.2) * 0.03;

        // Expand oil slick smoothly with slider
        const targetScale = 0.22 + spillFrac * 0.84;
        const nextScale = THREE.MathUtils.damp(oilSlick.scale.x, targetScale, 8, dt);
        oilSlick.scale.set(nextScale, nextScale, 1);

        // Dim underwater sunlight & shift water hue darker as oil blocks light/oxygen
        const lightFactor = THREE.MathUtils.clamp(1 - (spillFrac - 0.15) * 1.05, 0.08, 1);
        rayMat.opacity = 0.32 * lightFactor;
        waterMat.color.setRGB(
          THREE.MathUtils.lerp(0.03, 0.01, 1 - lightFactor),
          THREE.MathUtils.lerp(0.52, 0.24, 1 - lightFactor),
          THREE.MathUtils.lerp(0.78, 0.36, 1 - lightFactor)
        );

        // Animate seagrass gentle sway
        weeds.forEach((w, idx) => {
          w.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.12;
        });

        // Animate fish swimming back & forth (slow down slightly under heavy oil cover)
        const vitality = 0.45 + 0.55 * lightFactor;
        for (const f of fishList) {
          const t = elapsed * f.speed * vitality + f.phase;
          const x = Math.sin(t) * f.radiusX;
          const dir = Math.cos(t) >= 0 ? 1 : -1;
          f.group.position.set(
            x,
            f.baseY + Math.sin(elapsed * 2.2 + f.phase) * 0.08,
            f.baseZ
          );
          f.group.rotation.y = dir > 0 ? 0 : Math.PI;
        }
      },
    };
  }, []);

  const orderIsCorrect = checkLayerOrder(state.layerOrder);
  const inequalityIsCorrect = checkInequalityAnswer(state.selectedInequality);
  const bothCorrect = orderIsCorrect && inequalityIsCorrect;

  const selectedOilOption =
    OIL_SPILL_OPTIONS.find((o) => o.id === state.oilSpillAnswer) || null;

  return (
    <div className="space-y-8">
      {/* 1. 3D Liquid Layers Puzzle (A, B, C) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-indigo-600">
              Tapşırıq 1 · Bir-birində həll olmayan mayelər
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              3D Mayelərin Layları (A, B, C)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            İpucu stəkanlara bax · Qarışıqda layları düz və sıxlıqları müqayisə et
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupLiquidLayersScene}
              cameraPosition={[0.2, 2.35, 6.7]}
              cameraTarget={[0, 1.0, 0]}
              heightClass="h-[310px] sm:h-[380px]"
              ariaLabel="A, B və C mayelərinin iki ipucu stəkanı və birləşdirilmiş 3D stəkanı"
              testId="viewport-liquid-layers"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              {/* Layer reordering controls */}
              <div>
                <p className="mb-2 text-xs font-bold text-slate-700">
                  1) 3D qarışıq stəkanda layların sırasını düz (üstdən alta):
                </p>
                <div className="space-y-2" data-testid="layer-order-list">
                  {state.layerOrder.map((layerId, idx) => {
                    const meta = LAYER_META[layerId];
                    const posName = idx === 0 ? 'Üst lay' : idx === 1 ? 'Orta lay' : 'Alt lay';
                    return (
                      <div
                        key={layerId}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-5 w-5 rounded-md shadow-xs"
                            style={{ backgroundColor: meta.hex }}
                            aria-hidden="true"
                          />
                          <div>
                            <span className="text-sm font-bold text-slate-900">{meta.label}</span>
                            <span className="ml-2 text-xs text-slate-500">({posName})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={`${meta.label} yuxarı qaldır`}
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                layerOrder: moveLayer(prev.layerOrder, idx, -1),
                                layerChecked: false,
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === state.layerOrder.length - 1}
                            aria-label={`${meta.label} aşağı endir`}
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                layerOrder: moveLayer(prev.layerOrder, idx, 1),
                                layerChecked: false,
                              }))
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inequality choice */}
              <div>
                <p className="mb-2 text-xs font-bold text-slate-700">
                  2) Uyğun sıxlıq bərabərsizliyini seç:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {INEQUALITY_OPTIONS.map((opt) => {
                    const selected = state.selectedInequality === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            selectedInequality: opt.id,
                            layerChecked: false,
                          }))
                        }
                        className={`font-mono-num rounded-xl border px-3 py-2.5 text-sm font-bold transition-colors ${
                          selected
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Validation feedback */}
              {state.layerChecked && (
                <div
                  className={`rounded-xl border p-3.5 text-sm ${
                    bothCorrect
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                  data-testid="layer-check-result"
                >
                  {bothCorrect ? (
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-emerald-900">Əla! Tam doğru tapdın!</p>
                        <p className="mt-1 leading-relaxed">
                          1-ci ipucuda A üstdə, B altdadır (deməli ρB &gt; ρA). 2-ci ipucuda C üstdə,
                          A altdadır (deməli ρA &gt; ρC). Nəticədə üstdən alta <strong>C → A → B</strong>{' '}
                          düzülür və <strong>ρB &gt; ρA &gt; ρC</strong> olur.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="font-bold">Yenidən yoxla:</p>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                        {!orderIsCorrect && (
                          <li>
                            Layların sırası hələ dəqiq deyil: sıxlığı ən az olan maye ən üstdə, ən
                            çox olan isə ən altda qalmalıdır.
                          </li>
                        )}
                        {!inequalityIsCorrect && (
                          <li>
                            Bərabərsizliyi yoxla: ən altdakı mayenin sıxlığı ən böyük olmalıdır.
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, layerChecked: true }))}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Cavabı yoxla
            </button>
          </div>
        </div>
      </section>

      {/* 2. 3D Sea Oil Spill */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-sky-700">
              Bilirsinizmi? · Ekologiya və Sıxlıq
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              3D Dənizdə Neft Ləkəsi
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Neft ləkəsinin yayılmasını sürgü ilə dəyiş və sualtı mühiti izlə
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupOceanOilScene}
              cameraPosition={[0.4, 3.1, 6.8]}
              cameraTarget={[0, 1.55, 0]}
              backgroundColor={0xe0f2fe}
              heightClass="h-[310px] sm:h-[380px]"
              ariaLabel="Səthdə yırğalanan 3D tanker gəmisi, neft ləkəsi və sualtı balıqlar"
              testId="viewport-oil-spill"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              {/* Oil coverage slider */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="oil-spill-slider"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900"
                  >
                    <Ship className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>Neft ləkəsinin yayılması</span>
                  </label>
                  <span className="font-mono-num text-sm font-bold text-indigo-700" data-testid="oil-spill-percent">
                    {state.oilSpillPercent}%
                  </span>
                </div>
                <input
                  id="oil-spill-slider"
                  type="range"
                  min={15}
                  max={95}
                  step={5}
                  value={state.oilSpillPercent}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      oilSpillPercent: Number(e.target.value),
                    }))
                  }
                  className="lab-slider w-full"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                  <span>Sualtı işıq: {Math.max(10, 105 - state.oilSpillPercent)}%</span>
                  <span>
                    {state.oilSpillPercent >= 70
                      ? 'Təhlükə yüksəkdir: işıq və oksigen azalır'
                      : 'Ləkə səthdə nazik təbəqə yaradır'}
                  </span>
                </div>
              </div>

              {/* Ecology Question */}
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-slate-900">
                  Sual: Tanker qəzası zamanı dənizə tökülən neft hansı ekoloji problemə səbəb olur?
                </p>
                {OIL_SPILL_OPTIONS.map((opt) => {
                  const selected = state.oilSpillAnswer === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          oilSpillAnswer: opt.id,
                        }))
                      }
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium leading-relaxed transition-colors sm:text-sm ${
                        selected
                          ? opt.correct
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>

              {selectedOilOption && (
                <div
                  className={`rounded-xl border p-3.5 text-xs leading-relaxed sm:text-sm ${
                    selectedOilOption.correct
                      ? 'border-emerald-200 bg-emerald-50/90 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/90 text-amber-950'
                  }`}
                  data-testid="oil-spill-feedback"
                >
                  <div className="flex items-start gap-2">
                    {selectedOilOption.correct ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    )}
                    <p>{selectedOilOption.feedback}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
