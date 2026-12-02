import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Beaker, CheckCircle2, Droplets, RotateCcw, Scale } from 'lucide-react';
import {
  BeakerChoice,
  LabAppState,
  OIL_QUESTION_OPTIONS,
} from '../../data/curriculum';
import { formatAzNumber } from '../../utils/physics';
import { ThreeSceneContext, ThreeViewport } from '../three/ThreeViewport';
import {
  createElectronicScale,
  createLabBeaker,
  createLabBench,
  createOilPitcher,
} from '../three/labEquipment';

interface OilWaterSectionProps {
  state: LabAppState;
  onChange: (updater: (prev: LabAppState) => LabAppState) => void;
}

export const OilWaterSection: React.FC<OilWaterSectionProps> = ({ state, onChange }) => {
  // Refs so Three.js animation loops always read latest React state without tearing down WebGL
  const oilPouredRef = useRef(state.oilPoured);
  oilPouredRef.current = state.oilPoured;

  const scaleBeakerRef = useRef<BeakerChoice>(state.scaleBeaker);
  scaleBeakerRef.current = state.scaleBeaker;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Trigger a fresh pour animation when transitioning false -> true
  const pourProgressRef = useRef(state.oilPoured ? 1 : 0);
  useEffect(() => {
    if (!state.oilPoured) {
      pourProgressRef.current = 0;
    }
  }, [state.oilPoured]);

  // --- Experiment 1: 3D Oil Pouring into Water ---
  const setupOilPourScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(10, 6, renderer);
    scene.add(bench);

    // Main water beaker centered slightly left
    const beaker = createLabBeaker({
      radius: 0.86,
      height: 1.92,
      liquidColor: 0x38bdf8,
      liquidOpacity: 0.65,
      liquidRatio: 0.56,
      renderer,
    });
    beaker.group.position.set(-0.25, 0, 0);
    scene.add(beaker.group);

    const waterTopY = beaker.getLiquidTopY();

    // Oil top layer inside the beaker (grows from 0 to 0.34 thickness as oil rises)
    const oilLayerGeo = new THREE.CylinderGeometry(
      beaker.radius - 0.038,
      beaker.radius - 0.038,
      1,
      36
    );
    oilLayerGeo.translate(0, 0.5, 0);
    const oilLayerMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.88,
      roughness: 0.12,
      metalness: 0.04,
      depthWrite: false,
    });
    const oilLayerMesh = new THREE.Mesh(oilLayerGeo, oilLayerMat);
    oilLayerMesh.position.set(-0.25, waterTopY + 0.005, 0);
    oilLayerMesh.scale.y = 0.001;
    oilLayerMesh.visible = false;
    oilLayerMesh.renderOrder = 4;
    scene.add(oilLayerMesh);

    const oilTopCap = new THREE.Mesh(
      new THREE.CircleGeometry(beaker.radius - 0.04, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.1,
        metalness: 0.06,
      })
    );
    oilTopCap.rotation.x = -Math.PI / 2;
    oilTopCap.position.set(-0.25, waterTopY + 0.01, 0);
    oilTopCap.visible = false;
    oilTopCap.renderOrder = 4;
    scene.add(oilTopCap);

    // Oil pitcher hovering above right of beaker
    const pitcherPivot = new THREE.Group();
    pitcherPivot.position.set(1.18, 2.38, 0);
    const pitcher = createOilPitcher();
    pitcher.position.set(0, -0.6, 0);
    pitcherPivot.add(pitcher);
    scene.add(pitcherPivot);

    // Golden pouring stream
    const streamGeo = new THREE.CylinderGeometry(0.032, 0.055, 1.55, 16);
    const streamMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      roughness: 0.1,
    });
    const streamMesh = new THREE.Mesh(streamGeo, streamMat);
    streamMesh.position.set(0.18, 1.72, 0);
    streamMesh.rotation.z = 0.34;
    streamMesh.visible = false;
    scene.add(streamMesh);

    // 16 3D oil droplets plunging into water then rising back up to float on top
    const dropletCount = 16;
    const dropGeo = new THREE.SphereGeometry(0.075, 14, 12);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.92,
    });
    const droplets = new THREE.InstancedMesh(dropGeo, dropMat, dropletCount);
    droplets.frustumCulled = false;
    droplets.visible = false;
    scene.add(droplets);

    const dropSeeds = Array.from({ length: dropletCount }, (_, i) => {
      const angle = (i * 2.399) % (Math.PI * 2);
      const radial = 0.12 + ((i * 29) % 100) / 100 * 0.56;
      return {
        offset: (i / dropletCount) * 0.45,
        x: -0.25 + Math.cos(angle) * radial,
        z: Math.sin(angle) * radial,
        plungeDepth: 0.32 + (i % 4) * 0.14,
        scale: 0.72 + (i % 5) * 0.14,
      };
    });

    const _dummy = new THREE.Object3D();

    return {
      onUpdate: (dt: number, elapsed: number) => {
        const target = oilPouredRef.current ? 1 : 0;
        if (target === 1 && pourProgressRef.current < 1) {
          pourProgressRef.current = Math.min(1, pourProgressRef.current + dt * 0.36);
        } else if (target === 0) {
          pourProgressRef.current = 0;
        }

        const p = pourProgressRef.current;

        // Pitcher tilt: tilts during p in [0, 0.72], then gently returns
        let targetTilt = 0.18;
        if (p > 0 && p < 0.72) {
          const tIn = Math.min(1, p / 0.18);
          const tOut = p > 0.56 ? Math.max(0, 1 - (p - 0.56) / 0.16) : 1;
          targetTilt = 0.18 + 0.92 * tIn * tOut;
        }
        pitcherPivot.rotation.z = THREE.MathUtils.damp(
          pitcherPivot.rotation.z,
          targetTilt,
          7,
          dt
        );
        pitcherPivot.position.y = 2.38 + Math.sin(elapsed * 1.5) * 0.03;

        // Pouring stream visible during p in [0.14, 0.58]
        const pouringNow = p >= 0.14 && p <= 0.58;
        streamMesh.visible = pouringNow;
        if (pouringNow) {
          const pulse = 1 + Math.sin(elapsed * 22) * 0.08;
          streamMesh.scale.set(pulse, 1, pulse);
        }

        // Droplets plunge into water and float back up to the surface during p in [0.2, 0.92]
        const dropletsActive = p > 0.18 && p < 0.94;
        droplets.visible = dropletsActive;
        if (dropletsActive) {
          for (let i = 0; i < dropletCount; i++) {
            const s = dropSeeds[i];
            const localT = THREE.MathUtils.clamp((p - 0.18 - s.offset * 0.5) / 0.52, 0, 1);
            if (localT <= 0 || localT >= 1) {
              _dummy.scale.setScalar(0.001);
              _dummy.position.set(s.x, waterTopY, s.z);
            } else {
              // Parabolic plunge down into water then buoyant rise to top surface
              const depth = Math.sin(localT * Math.PI) * s.plungeDepth;
              const y = waterTopY - depth + 0.08 * localT;
              const sc = s.scale * Math.sin(localT * Math.PI);
              _dummy.position.set(s.x, y, s.z);
              _dummy.scale.set(sc, sc * 0.9, sc);
            }
            _dummy.updateMatrix();
            droplets.setMatrixAt(i, _dummy.matrix);
          }
          droplets.instanceMatrix.needsUpdate = true;
        }

        // Top golden oil layer grows smoothly as oil separates upward (p in [0.32, 1.0])
        const layerFrac = THREE.MathUtils.smoothstep(p, 0.3, 0.95);
        if (layerFrac > 0.01) {
          const layerHeight = layerFrac * 0.36;
          oilLayerMesh.visible = true;
          oilTopCap.visible = true;
          oilLayerMesh.scale.y = layerHeight;
          oilTopCap.position.y = waterTopY + 0.005 + layerHeight + 0.003;
        } else {
          oilLayerMesh.visible = false;
          oilTopCap.visible = false;
        }
      },
    };
  }, []);

  // --- Experiment 2: 100 ml Water & 100 ml Oil on 3D Electronic Scale ---
  const setupScaleScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer, registerClickable } = ctx;

    const bench = createLabBench(11, 6, renderer);
    scene.add(bench);

    const scale = createElectronicScale(renderer);
    scale.group.position.set(0, 0, 0);
    scene.add(scale.group);

    const waterBeaker = createLabBeaker({
      radius: 0.58,
      height: 1.42,
      liquidColor: 0x38bdf8,
      liquidOpacity: 0.68,
      liquidRatio: 0.72,
      labelText: '100 ml Su',
      renderer,
    });
    const waterHome = new THREE.Vector3(-2.35, 0, 0.25);
    waterBeaker.group.position.copy(waterHome);
    scene.add(waterBeaker.group);

    const oilBeaker = createLabBeaker({
      radius: 0.58,
      height: 1.42,
      liquidColor: 0xf59e0b,
      liquidOpacity: 0.85,
      liquidRatio: 0.72,
      labelText: '100 ml Yağ',
      renderer,
    });
    const oilHome = new THREE.Vector3(2.35, 0, 0.25);
    oilBeaker.group.position.copy(oilHome);
    scene.add(oilBeaker.group);

    const panCenter = new THREE.Vector3(0, scale.panTopY, -0.18);

    // Direct 3D raycasting clicks on the beakers!
    registerClickable(waterBeaker.group, () => {
      onChangeRef.current((prev) => ({
        ...prev,
        scaleBeaker: prev.scaleBeaker === 'water' ? 'none' : 'water',
        measuredWaterBeaker: true,
      }));
    });

    registerClickable(oilBeaker.group, () => {
      onChangeRef.current((prev) => ({
        ...prev,
        scaleBeaker: prev.scaleBeaker === 'oil' ? 'none' : 'oil',
        measuredOilBeaker: true,
      }));
    });

    let displayedMass = 0;
    let lastDrawnMass = -1;
    let lastSubtitle = '';

    const _waterTarget = new THREE.Vector3();
    const _oilTarget = new THREE.Vector3();

    return {
      onUpdate: (dt: number) => {
        const active = scaleBeakerRef.current;

        if (active === 'water') {
          _waterTarget.copy(panCenter);
          _oilTarget.copy(oilHome);
        } else if (active === 'oil') {
          _waterTarget.copy(waterHome);
          _oilTarget.copy(panCenter);
        } else {
          _waterTarget.copy(waterHome);
          _oilTarget.copy(oilHome);
        }

        const lerpAlpha = 1 - Math.exp(-8 * dt);
        waterBeaker.group.position.lerp(_waterTarget, lerpAlpha);
        oilBeaker.group.position.lerp(_oilTarget, lerpAlpha);

        // Compute target mass once beaker nears pan
        let targetMass = 0;
        let subtitle = 'TƏRƏZİ • BOŞ';
        if (active === 'water' && waterBeaker.group.position.distanceTo(panCenter) < 0.45) {
          targetMass = 100;
          subtitle = '100 ml SU';
        } else if (active === 'oil' && oilBeaker.group.position.distanceTo(panCenter) < 0.45) {
          targetMass = 92;
          subtitle = '100 ml YAĞ';
        }

        displayedMass = THREE.MathUtils.damp(displayedMass, targetMass, 9, dt);
        const rounded = Math.round(displayedMass * 100) / 100;
        if (Math.abs(rounded - lastDrawnMass) >= 0.05 || subtitle !== lastSubtitle) {
          lastDrawnMass = rounded;
          lastSubtitle = subtitle;
          scale.setMass(rounded < 0.08 ? 0 : rounded, subtitle);
        }
      },
    };
  }, []);

  const selectedOption = OIL_QUESTION_OPTIONS.find((o) => o.id === state.oilGuess) || null;
  const bothMeasured = state.measuredWaterBeaker && state.measuredOilBeaker;

  return (
    <div className="space-y-8">
      {/* Təcrübə 1 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-indigo-600">Təcrübə 1 · Müşahidə və Fərziyyə</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              Yağ niyə suyun üzərində qalır?
            </h2>
          </div>
          <p className="text-xs text-slate-500">Əvvəl təxmin et · Sonra 3D təcrübəni işə sal</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3D Viewport */}
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupOilPourScene}
              cameraPosition={[0.4, 2.55, 5.2]}
              cameraTarget={[0.1, 1.25, 0]}
              heightClass="h-[310px] sm:h-[380px]"
              ariaLabel="Günəbaxan yağının suya tökülməsi 3D səhnəsi"
              testId="viewport-oil-pour"
            />
          </div>

          {/* Interactive Hypothesis & Action Panel */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              <div className="rounded-xl bg-sky-50/80 p-4 text-sm font-medium text-slate-800">
                Niyə günəbaxan yağı suyun üzərində qalır, amma stəkanın dibinə çökmür?
              </div>

              <div className="space-y-2.5" role="radiogroup" aria-label="Fərziyyə variantları">
                {OIL_QUESTION_OPTIONS.map((opt) => {
                  const isSelected = state.oilGuess === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          oilGuess: opt.id,
                        }))
                      }
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>

              {/* Pre-experiment reaction (does NOT spoil the final scientific answer before pouring) */}
              {selectedOption && !state.oilPoured && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-sm text-indigo-950">
                  {selectedOption.preExperimentReaction}
                </div>
              )}

              {/* Scientific explanation unlocked AFTER pouring */}
              {state.oilPoured && (
                <div
                  className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-950"
                  data-testid="oil-explanation"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <div className="space-y-1.5">
                      <p className="font-bold text-emerald-900">
                        {selectedOption?.isCorrect
                          ? 'Təxminin tam doğru çıxdı!'
                          : 'Təcrübə nəticəsi:'}
                      </p>
                      <p className="leading-relaxed">
                        Günəbaxan yağı suya töküləndə damcılar yenidən yuxarı qalxıb üst qat yaradır.
                        Bunun əsas səbəbi <strong>yağın sıxlığının suyun sıxlığından az olmasıdır</strong>{' '}
                        (yağ ≈ 0,92 q/sm³, su ≈ 1 q/sm³). Eyni zamanda yağ suda həll olmur.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    oilPoured: true,
                  }))
                }
                disabled={state.oilPoured}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
              >
                <Droplets className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Yağı stəkana əlavə et</span>
              </button>

              {state.oilPoured && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      oilPoured: false,
                    }))
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Yenidən tök</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Təcrübə 2: 100 ml Su və 100 ml Yağ 3D Tərəzidə */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-sky-700">Təcrübə 2 · Fəaliyyət 1 (3D Tərəzi)</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              100 ml Su və 100 ml Yağ 3D Tərəzidə
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Düymələrə və ya birbaşa 3D stəkanlara klikləyərək ölç
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThreeViewport
              onSetup={setupScaleScene}
              cameraPosition={[0, 2.7, 6.2]}
              cameraTarget={[0, 0.72, 0]}
              heightClass="h-[310px] sm:h-[380px]"
              ariaLabel="100 ml su və 100 ml yağ stəkanları 3D elektron tərəzidə"
              testId="viewport-oil-water-scale"
              hintText="360° döndər · Stəkanlara kliklə"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-600">
                Hər iki stəkanda eyni <strong>100 ml</strong> maye var. Onları növbə ilə elektron
                tərəzinin üzərinə qoy və kütlələrini müqayisə et.
              </p>

              {/* Controls */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      scaleBeaker: 'water',
                      measuredWaterBeaker: true,
                    }))
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    state.scaleBeaker === 'water'
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  <Beaker className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>100 ml Su</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      scaleBeaker: 'oil',
                      measuredOilBeaker: true,
                    }))
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    state.scaleBeaker === 'oil'
                      ? 'border-amber-500 bg-amber-500 text-white'
                      : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <Droplets className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>100 ml Yağ</span>
                </button>
              </div>

              {state.scaleBeaker !== 'none' && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      scaleBeaker: 'none',
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  Stəkanı tərəzidən götür
                </button>
              )}

              {/* Live measurement readout table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="grid grid-cols-3 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600">
                  <span>Maye</span>
                  <span className="text-center">Həcm (V)</span>
                  <span className="text-right">Kütlə (m)</span>
                </div>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="grid grid-cols-3 items-center px-3.5 py-2.5">
                    <span className="font-medium text-sky-800">Su</span>
                    <span className="font-mono-num text-center text-slate-600">100 ml</span>
                    <span className="font-mono-num text-right font-bold text-slate-900" data-testid="water-mass-readout">
                      {state.measuredWaterBeaker ? `≈ ${formatAzNumber(100)} q` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 items-center px-3.5 py-2.5">
                    <span className="font-medium text-amber-800">Günəbaxan yağı</span>
                    <span className="font-mono-num text-center text-slate-600">100 ml</span>
                    <span className="font-mono-num text-right font-bold text-slate-900" data-testid="oil-mass-readout">
                      {state.measuredOilBeaker ? `≈ ${formatAzNumber(92)} q` : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Qeyd: Göstərilən qiymətlər (Su ≈ 100 q, Yağ ≈ 92 q) tədris məqsədli təxmini simulyasiya
                qiymətləridir (stəkanın kütləsi sıfırlanmış — TARE qəbul edilmişdir).
              </p>
            </div>

            {bothMeasured ? (
              <div
                className="rounded-xl border border-emerald-200 bg-emerald-50/85 p-4 text-sm text-emerald-950"
                data-testid="scale-conclusion"
              >
                <div className="flex items-start gap-2.5">
                  <Scale className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-emerald-900">Yekun nəticə:</p>
                    <p className="mt-1 leading-relaxed">
                      Hər iki mayenin həcmi eyni (100 ml) olsa da, <strong>suyun kütləsi (≈ 100 q)</strong>{' '}
                      yağın kütləsindən (≈ 92 q) çoxdur. Deməli, suyun sıxlığı yağın sıxlığından böyükdür.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-medium text-slate-600">
                Yekun nəticəni görmək üçün həm <strong>100 ml Su</strong>, həm də{' '}
                <strong>100 ml Yağ</strong> stəkanını tərəzidə ölç.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
