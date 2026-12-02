import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Atom, Info, Layers, RotateCcw, Wind } from 'lucide-react';
import { LabAppState, ParticleState } from '../../data/curriculum';
import { ThreeSceneContext, ThreeViewport } from '../three/ThreeViewport';
import {
  createGlassMaterial,
  createLabBeaker,
  createLabBench,
  createSyringe,
} from '../three/labEquipment';

interface ParticlesSectionProps {
  state: LabAppState;
  onChange: (updater: (prev: LabAppState) => LabAppState) => void;
}

const PARTICLE_MODES: { id: ParticleState; label: string; summary: string; countText: string }[] = [
  {
    id: 'solid',
    label: 'Bərk',
    countText: '27 zərrəcik · Sıx 3×3×3 qəfəs',
    summary:
      'Bərk halda zərrəciklər bir-birinə çox yaxın və nizamlı yerləşir, yalnız öz yerlərində rəqs edir. Vahid həcmdə zərrəcik sayı çox olduğundan sıxlıq adətən yüksək olur.',
  },
  {
    id: 'liquid',
    label: 'Maye',
    countText: '27 zərrəcik · Aşağıda sıx, axıcı',
    summary:
      'Maye halda zərrəciklər yenə də bir-birinə yaxındır, lakin bir-birinin üzərindən sürüşərək sərbəst yerini dəyişir. Aralarındakı məsafə bərk hala nisbətən bir qədər artır.',
  },
  {
    id: 'gas',
    label: 'Qaz',
    countText: '12 zərrəcik · Bütün həcmdə sürətli',
    summary:
      'Qaz halda zərrəciklər arasındakı məsafə çox böyükdür. Zərrəciklər bütün qab boyunca sürətlə uçur və divarlardan əks olunur; buna görə qazların sıxlığı çox kiçikdir.',
  },
];

export const ParticlesSection: React.FC<ParticlesSectionProps> = ({ state, onChange }) => {
  const particleModeRef = useRef<ParticleState>(state.particleMode);
  particleModeRef.current = state.particleMode;

  const airCompRef = useRef(state.airCompression);
  airCompRef.current = state.airCompression;

  const waterCompRef = useRef(state.waterCompression);
  waterCompRef.current = state.waterCompression;

  const sandWoodMixedRef = useRef(state.sandWoodMixed);
  sandWoodMixedRef.current = state.sandWoodMixed;

  const mixAnimRef = useRef(state.sandWoodMixed ? 1 : 0);
  useEffect(() => {
    if (!state.sandWoodMixed) {
      mixAnimRef.current = 0;
    }
  }, [state.sandWoodMixed]);

  // --- Scene 1: 3D Particle Model (Solid / Liquid / Gas) ---
  const setupParticleCubeScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(8, 5, renderer);
    scene.add(bench);

    const cubeSize = 2.4;
    const half = cubeSize / 2;
    const centerY = 1.38;

    // Pedestal tray under glass cube
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(cubeSize + 0.24, 0.16, cubeSize + 0.24),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.3 })
    );
    base.position.y = 0.08;
    base.receiveShadow = true;
    scene.add(base);

    // Metallic frame edges around the transparent glass cube
    const glassBoxGeo = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);
    const glassCube = new THREE.Mesh(glassBoxGeo, createGlassMaterial(0.16, 0xe0f2fe));
    glassCube.position.y = centerY;
    glassCube.renderOrder = 6;
    scene.add(glassCube);

    const edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(glassBoxGeo),
      new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.6 })
    );
    edgeLines.position.y = centerY;
    scene.add(edgeLines);

    // 27 spheres (all 27 active in solid & liquid; 12 active in gas)
    const maxCount = 27;
    const sphereRadius = 0.17;
    const sphereGeo = new THREE.SphereGeometry(sphereRadius, 20, 16);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      roughness: 0.22,
      metalness: 0.18,
    });
    const instanced = new THREE.InstancedMesh(sphereGeo, sphereMat, maxCount);
    instanced.frustumCulled = false;
    instanced.renderOrder = 3;
    scene.add(instanced);

    // Lattice targets (3x3x3 centered in lower-middle of cube)
    const latticePos: THREE.Vector3[] = [];
    const spacing = 0.44;
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          latticePos.push(
            new THREE.Vector3(ix * spacing, centerY - 0.1 + iy * spacing, iz * spacing)
          );
        }
      }
    }

    // Dynamic simulation state for liquid & gas particles
    const simPos = latticePos.map((p) => p.clone());
    const gasPos = Array.from({ length: maxCount }, (_, i) => {
      const a = i * 2.1;
      return new THREE.Vector3(
        Math.cos(a) * 0.65,
        centerY + ((i % 4) - 1.5) * 0.42,
        Math.sin(a) * 0.65
      );
    });
    const gasVel = Array.from({ length: maxCount }, (_, i) => {
      return new THREE.Vector3(
        (i % 2 === 0 ? 1 : -1) * (1.85 + (i % 3) * 0.55),
        (i % 3 === 0 ? 1 : -1) * (1.6 + (i % 4) * 0.45),
        (i % 2 === 1 ? 1 : -1) * (1.75 + (i % 5) * 0.35)
      );
    });

    const _dummy = new THREE.Object3D();
    const _color = new THREE.Color();
    const _targetColor = new THREE.Color();
    const bound = half - sphereRadius - 0.08;

    return {
      onUpdate: (dt: number, elapsed: number) => {
        const mode = particleModeRef.current;

        if (mode === 'solid') _targetColor.setHex(0x4f46e5);
        else if (mode === 'liquid') _targetColor.setHex(0x0284c7);
        else _targetColor.setHex(0x10b981);

        _color.copy(sphereMat.color).lerp(_targetColor, 1 - Math.exp(-7 * dt));
        sphereMat.color.copy(_color);

        const activeCount = mode === 'gas' ? 12 : 27;

        for (let i = 0; i < maxCount; i++) {
          if (i >= activeCount) {
            _dummy.position.set(0, -10, 0);
            _dummy.scale.setScalar(0.001);
            _dummy.updateMatrix();
            instanced.setMatrixAt(i, _dummy.matrix);
            continue;
          }

          if (mode === 'solid') {
            const baseP = latticePos[i];
            // Tight vibration in place
            const vx = Math.sin(elapsed * 14 + i * 1.7) * 0.025;
            const vy = Math.cos(elapsed * 16 + i * 2.3) * 0.025;
            const vz = Math.sin(elapsed * 13 + i * 3.1) * 0.025;
            simPos[i].lerp(
              _dummy.position.set(baseP.x + vx, baseP.y + vy, baseP.z + vz),
              1 - Math.exp(-10 * dt)
            );
            _dummy.position.copy(simPos[i]);
            _dummy.scale.setScalar(1);
          } else if (mode === 'liquid') {
            // 27 particles densely sliding in lower 55% of the glass cube
            const layer = Math.floor(i / 9); // 0, 1, 2
            const idxInLayer = i % 9;
            const angle = elapsed * (0.85 + layer * 0.25) + idxInLayer * ((Math.PI * 2) / 9);
            const ringR = idxInLayer === 0 ? 0.14 : 0.42 + (idxInLayer % 2) * 0.34;
            const tx = Math.cos(angle) * ringR + Math.sin(elapsed * 2.2 + i) * 0.14;
            const tz = Math.sin(angle) * ringR + Math.cos(elapsed * 2.0 + i) * 0.14;
            const ty =
              centerY -
              half +
              sphereRadius +
              0.08 +
              layer * 0.34 +
              Math.sin(elapsed * 3.1 + i * 1.3) * 0.09;

            simPos[i].x = THREE.MathUtils.damp(
              simPos[i].x,
              THREE.MathUtils.clamp(tx, -bound, bound),
              6,
              dt
            );
            simPos[i].y = THREE.MathUtils.damp(
              simPos[i].y,
              THREE.MathUtils.clamp(ty, centerY - bound, centerY + 0.1),
              6,
              dt
            );
            simPos[i].z = THREE.MathUtils.damp(
              simPos[i].z,
              THREE.MathUtils.clamp(tz, -bound, bound),
              6,
              dt
            );

            _dummy.position.copy(simPos[i]);
            _dummy.scale.setScalar(0.96);
          } else {
            // Gas: 12 spheres flying rapidly and bouncing elastically off all 6 walls
            const gp = gasPos[i];
            const gv = gasVel[i];
            gp.x += gv.x * dt;
            gp.y += gv.y * dt;
            gp.z += gv.z * dt;

            if (gp.x > bound) {
              gp.x = bound;
              gv.x = -Math.abs(gv.x);
            } else if (gp.x < -bound) {
              gp.x = -bound;
              gv.x = Math.abs(gv.x);
            }

            if (gp.y > centerY + bound) {
              gp.y = centerY + bound;
              gv.y = -Math.abs(gv.y);
            } else if (gp.y < centerY - bound) {
              gp.y = centerY - bound;
              gv.y = Math.abs(gv.y);
            }

            if (gp.z > bound) {
              gp.z = bound;
              gv.z = -Math.abs(gv.z);
            } else if (gp.z < -bound) {
              gp.z = -bound;
              gv.z = Math.abs(gv.z);
            }

            simPos[i].lerp(gp, 1 - Math.exp(-18 * dt));
            _dummy.position.copy(simPos[i]);
            _dummy.scale.setScalar(0.84);
          }

          _dummy.updateMatrix();
          instanced.setMatrixAt(i, _dummy.matrix);
        }

        instanced.instanceMatrix.needsUpdate = true;
      },
    };
  }, []);

  // --- Scene 2: Dual 3D Sealed Syringes (Rear: Air, Front: Water) ---
  const setupSyringeScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(10, 6, renderer);
    scene.add(bench);

    // Rear syringe: Air (easily compressed)
    const airSyringe = createSyringe('air', renderer);
    airSyringe.group.position.set(-0.35, 0, -0.95);
    scene.add(airSyringe.group);

    // Front syringe: Water (barely compresses)
    const waterSyringe = createSyringe('water', renderer);
    waterSyringe.group.position.set(-0.35, 0, 0.95);
    scene.add(waterSyringe.group);

    // Crisp front label plaques beside each syringe
    const makeTag = (text: string, colorHex: string, zPos: number) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 72;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 256, 72);
      g.strokeStyle = colorHex;
      g.lineWidth = 6;
      g.strokeRect(3, 3, 250, 66);
      g.fillStyle = '#0f172a';
      g.font = '700 32px "Noto Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText(text, 128, 48);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.31),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(-2.5, 0.015, zPos);
      scene.add(m);
    };

    makeTag('HAVA (Qaz)', '#4f46e5', -0.95);
    makeTag('SU (Maye)', '#0284c7', 0.95);

    let smoothAir = airCompRef.current;
    let smoothWater = waterCompRef.current;

    return {
      onUpdate: (dt: number) => {
        smoothAir = THREE.MathUtils.damp(smoothAir, airCompRef.current, 10, dt);
        smoothWater = THREE.MathUtils.damp(smoothWater, waterCompRef.current, 12, dt);

        airSyringe.setCompression(smoothAir);
        waterSyringe.setCompression(smoothWater);
        airSyringe.updateAirParticles?.(dt);
      },
    };
  }, []);

  // --- Scene 3: 3D Sand & Wood Shavings in Water Beaker ---
  const setupSandWoodScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(8, 5, renderer);
    scene.add(bench);

    const beaker = createLabBeaker({
      radius: 0.9,
      height: 1.98,
      liquidColor: 0x38bdf8,
      liquidOpacity: 0.56,
      liquidRatio: 0.72,
      renderer,
    });
    scene.add(beaker.group);

    const waterTopY = beaker.getLiquidTopY();
    const bottomY = 0.08;

    // 1) Sand grains: dense dark-ochre/amber angular mineral dodecahedrons (sink to bottom)
    const sandCount = 65;
    const sandGeo = new THREE.DodecahedronGeometry(0.055, 0);
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xa16207, // deep earthy ochre-gold
      roughness: 0.88,
      metalness: 0.05,
    });
    const sandMesh = new THREE.InstancedMesh(sandGeo, sandMat, sandCount);
    sandMesh.frustumCulled = false;
    sandMesh.renderOrder = 3;

    const sandColor = new THREE.Color();
    const sandSeeds = Array.from({ length: sandCount }, (_, i) => {
      const a = i * 2.39996;
      const r = Math.sqrt((i + 0.5) / sandCount) * (beaker.radius - 0.14);
      const layerH = Math.floor(i / 22) * 0.068;
      // Subtle earthy sand color variety (warm quartz & dark mineral grains)
      sandColor.setHex(i % 3 === 0 ? 0x92400e : i % 3 === 1 ? 0xb45309 : 0x78350f);
      sandMesh.setColorAt(i, sandColor);
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        startY: 2.35 + (i % 7) * 0.12,
        endY: bottomY + 0.045 + layerH + (i % 3) * 0.015,
        rotX: (i * 1.1) % Math.PI,
        rotY: (i * 1.7) % Math.PI,
        scale: 0.78 + (i % 4) * 0.14,
        delay: (i % 10) * 0.03,
      };
    });
    if (sandMesh.instanceColor) sandMesh.instanceColor.needsUpdate = true;
    scene.add(sandMesh);

    // 2) Wood shavings: elongated, thin, pale birch/pine wood curls/flakes (distinct shape + pale tan/cream wood color, float on surface!)
    const woodCount = 34;
    const woodGeo = new THREE.BoxGeometry(0.24, 0.024, 0.085);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a, // bright pale birch/wood shaving hue (strongly contrasting with dark ochre sand & blue water)
      roughness: 0.72,
      metalness: 0.02,
    });
    const woodMesh = new THREE.InstancedMesh(woodGeo, woodMat, woodCount);
    woodMesh.frustumCulled = false;
    woodMesh.renderOrder = 4;

    const woodColor = new THREE.Color();
    const woodSeeds = Array.from({ length: woodCount }, (_, i) => {
      const a = i * 2.39996 + 0.6;
      const r = Math.sqrt((i + 0.5) / woodCount) * (beaker.radius - 0.18);
      woodColor.setHex(i % 2 === 0 ? 0xfef08a : 0xfde047);
      woodMesh.setColorAt(i, woodColor);
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        startY: 2.55 + (i % 6) * 0.11,
        rotY: (i * 1.9) % (Math.PI * 2),
        tiltZ: ((i % 5) - 2) * 0.12,
        scaleX: 0.8 + (i % 4) * 0.18,
        scaleZ: 0.8 + (i % 3) * 0.16,
        phase: i * 0.8,
        delay: (i % 8) * 0.035,
      };
    });
    if (woodMesh.instanceColor) woodMesh.instanceColor.needsUpdate = true;
    scene.add(woodMesh);

    const _dummy = new THREE.Object3D();

    return {
      onUpdate: (dt: number, elapsed: number) => {
        if (sandWoodMixedRef.current && mixAnimRef.current < 1) {
          mixAnimRef.current = Math.min(1, mixAnimRef.current + dt * 0.48);
        } else if (!sandWoodMixedRef.current) {
          mixAnimRef.current = 0;
        }

        const p = mixAnimRef.current;

        // Before mixing: hide/hover mixture above or keep clean water ready
        if (p <= 0.001) {
          sandMesh.visible = false;
          woodMesh.visible = false;
          return;
        }

        sandMesh.visible = true;
        woodMesh.visible = true;

        // Update sinking sand grains
        for (let i = 0; i < sandCount; i++) {
          const s = sandSeeds[i];
          const t = THREE.MathUtils.clamp((p - s.delay) / 0.65, 0, 1);
          // Ease-in-out gravity sink straight to beaker floor
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const y = THREE.MathUtils.lerp(s.startY, s.endY, ease);
          _dummy.position.set(s.x, y, s.z);
          _dummy.rotation.set(s.rotX + (1 - t) * 2.5, s.rotY + (1 - t) * 2, 0);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          sandMesh.setMatrixAt(i, _dummy.matrix);
        }
        sandMesh.instanceMatrix.needsUpdate = true;

        // Update floating elongated wood shavings
        for (let i = 0; i < woodCount; i++) {
          const w = woodSeeds[i];
          const t = THREE.MathUtils.clamp((p - w.delay) / 0.55, 0, 1);
          // Drop into water slightly, then bob gently right on water surface
          const splashDip = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 0.16 : 0;
          const bob = Math.sin(elapsed * 2.4 + w.phase) * 0.018;
          const y =
            t < 0.38
              ? THREE.MathUtils.lerp(w.startY, waterTopY + 0.015, t / 0.38)
              : waterTopY + 0.015 - splashDip * (1 - t) + bob;

          _dummy.position.set(
            w.x + Math.sin(elapsed * 0.6 + w.phase) * 0.025,
            y,
            w.z + Math.cos(elapsed * 0.5 + w.phase) * 0.025
          );
          _dummy.rotation.set(
            Math.sin(elapsed * 1.8 + w.phase) * 0.08,
            w.rotY + elapsed * 0.12,
            w.tiltZ + Math.cos(elapsed * 1.5 + w.phase) * 0.08
          );
          _dummy.scale.set(w.scaleX, 1, w.scaleZ);
          _dummy.updateMatrix();
          woodMesh.setMatrixAt(i, _dummy.matrix);
        }
        woodMesh.instanceMatrix.needsUpdate = true;
      },
    };
  }, []);

  const currentModeInfo =
    PARTICLE_MODES.find((m) => m.id === state.particleMode) || PARTICLE_MODES[0];

  const airVolumeLeft = Math.round(100 - state.airCompression * 0.72);
  const waterVolumeLeft = Math.max(98, Math.round(100 - state.waterCompression * 0.02));

  return (
    <div className="space-y-8">
      {/* 1. 3D Particle Model */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-indigo-600">
              Model 1 · Zərrəciklər arasındakı məsafə
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              3D Zərrəcik Modeli (Bərk · Maye · Qaz)
            </h2>
          </div>
          <p className="text-xs text-slate-500">Maddənin hallarını dəyiş və zərrəcikləri izlə</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupParticleCubeScene}
              cameraPosition={[3.3, 2.75, 4.1]}
              cameraTarget={[0, 1.25, 0]}
              heightClass="h-[310px] sm:h-[370px]"
              ariaLabel="Bərk, maye və qaz halında zərrəciklərin 3D kub modeli"
              testId="viewport-particles-cube"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              {/* Mode selector buttons */}
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1.5" role="tablist">
                {PARTICLE_MODES.map((m) => {
                  const active = state.particleMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onChange((prev) => ({ ...prev, particleMode: m.id }))}
                      className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white/70 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                  <Atom className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span data-testid="particle-mode-count">{currentModeInfo.countText}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {currentModeInfo.summary}
                </p>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/75 p-4 text-xs leading-relaxed text-sky-950">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-sky-900">Elmi dəqiqlik qeydi:</p>
                    <p className="mt-1">
                      Maddələrin əksəriyyətində bərk halın sıxlığı maye haldan böyükdür, lakin{' '}
                      <strong>bu ardıcıllıq bütün maddələrdə eyni deyil</strong>. Məsələn, su donub
                      buza çevriləndə zərrəciklər arasında boşluq artır — buzun sıxlığı{' '}
                      <span className="font-mono-num font-semibold">0,92 q/sm³</span>, suyun sıxlığı{' '}
                      <span className="font-mono-num font-semibold">1 q/sm³</span> olduğu üçün buz
                      suda üzür!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3D Syringe Experiment (Air vs Water) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-sky-700">
              Təcrübə 2 · Qaz və Mayenin sıxılması
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              3D Şpris Təcrübəsi (Hava vs Su)
            </h2>
          </div>
          <p className="text-xs text-slate-500">Hər iki şprisin ucu qırmızı qapaqla bağlanıb</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupSyringeScene}
              cameraPosition={[0.4, 3.3, 5.4]}
              cameraTarget={[0.1, 0.35, 0]}
              heightClass="h-[300px] sm:h-[360px]"
              ariaLabel="Ucu qapalı hava və su dolu iki 3D şpris"
              testId="viewport-syringes"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-5">
              {/* Air syringe separate slider */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="air-syringe-slider"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-950"
                  >
                    <Wind className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>Hava şprisini sıx (arxadakı)</span>
                  </label>
                  <span className="font-mono-num text-xs font-bold text-indigo-700" data-testid="air-volume-readout">
                    Həcm: {airVolumeLeft}%
                  </span>
                </div>
                <input
                  id="air-syringe-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={state.airCompression}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      airCompression: Number(e.target.value),
                    }))
                  }
                  className="lab-slider w-full"
                />
                <p className="mt-2 text-xs text-slate-600">
                  {state.airCompression > 45
                    ? 'Porşen asanlıqla irəli gedir! Hava zərrəcikləri arasındakı boşluq böyük olduğu üçün onlar bir-birinə yaxınlaşır.'
                    : 'Sürgünü sağa çək və hava zərrəciklərinin necə sıxıldığını gör.'}
                </p>
              </div>

              {/* Water syringe separate slider */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="water-syringe-slider"
                    className="text-sm font-bold text-sky-950"
                  >
                    Su şprisini sıx (öndəki)
                  </label>
                  <span className="font-mono-num text-xs font-bold text-sky-700" data-testid="water-volume-readout">
                    Həcm: {waterVolumeLeft}%
                  </span>
                </div>
                <input
                  id="water-syringe-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={state.waterCompression}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      waterCompression: Number(e.target.value),
                    }))
                  }
                  className="lab-slider w-full"
                />
                <p className="mt-2 text-xs text-slate-600">
                  {state.waterCompression > 35
                    ? 'Nə qədər güc tətbiq etsən də porşen demək olar yerindən tərpənmir! Suda zərrəciklər bir-birinə çox sıx yerləşib.'
                    : 'İndi su dolu şprisi sıxmağa çalış və fərqi müqayisə et.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 3D Sand & Wood Shavings Separation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Təcrübə 3 · Düşün, Müzakirə et, Paylaş
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              3D Qum və Ağac Yonqarı Qarışığı Suda
            </h2>
          </div>
          <p className="text-xs text-slate-500">Sıxlıq fərqi ilə qarışığın ayrılması</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupSandWoodScene}
              cameraPosition={[0, 2.25, 4.65]}
              cameraTarget={[0, 1.05, 0]}
              heightClass="h-[300px] sm:h-[360px]"
              ariaLabel="Suda batan qum dənələri və üzən ağac yonqarları 3D stəkanda"
              testId="viewport-sand-wood"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-700">
                Qum və ağac yonqarından ibarət qarışığı su olan stəkana əlavə etdikdə hər iki maddə
                özünü necə aparacaq?
              </p>

              {/* Legend distinguishing Sand vs Wood Shavings by both shape & color */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#92400e]" aria-hidden="true" />
                    <span>Qum dənələri</span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    Tünd qəhvəyi-qızılı ağır dənəciklər · Sıxlığı sudan böyükdür (≈ 2,6 q/sm³).
                  </p>
                </div>

                <div className="rounded-xl border border-yellow-200 bg-yellow-50/70 p-3">
                  <div className="flex items-center gap-2 font-bold text-yellow-950">
                    <span className="h-2.5 w-5 rounded-sm bg-[#fde047] border border-yellow-500" aria-hidden="true" />
                    <span>Ağac yonqarı</span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    Açıq sarı uzunsov nazik taxta qırıntıları · Sıxlığı sudan azdır (≈ 0,6 q/sm³).
                  </p>
                </div>
              </div>

              {state.sandWoodMixed && (
                <div
                  className="rounded-xl border border-emerald-200 bg-emerald-50/85 p-4 text-sm text-emerald-950"
                  data-testid="sand-wood-result"
                >
                  <p className="font-bold text-emerald-900">Müşahidə nəticəsi:</p>
                  <p className="mt-1 leading-relaxed">
                    <strong>Ağac yonqarı</strong> suyun səthində üzür (sıxlığı sudan kiçikdir),{' '}
                    <strong>qum dənələri</strong> isə stəkanın dibinə çökür (sıxlığı sudan
                    böyükdür). Beləliklə, qarışıq asanlıqla iki hissəyə ayrılır!
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, sandWoodMixed: true }))}
                disabled={state.sandWoodMixed}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
              >
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Qarışığı suya əlavə et</span>
              </button>

              {state.sandWoodMixed && (
                <button
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, sandWoodMixed: false }))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Təmizlə</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
