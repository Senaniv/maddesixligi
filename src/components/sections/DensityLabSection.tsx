import React, { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { CheckCircle2, Cylinder, Scale } from 'lucide-react';
import {
  LAB_SAMPLES,
  LabAppState,
  SampleId,
  SamplePlacement,
} from '../../data/curriculum';
import {
  calculateDensity,
  calculateDisplacedVolume,
  calculateMass,
  formatAzNumber,
} from '../../utils/physics';
import { ThreeSceneContext, ThreeViewport } from '../three/ThreeViewport';
import {
  createBalanceScale,
  createContactShadow,
  createElectronicScale,
  createGraduatedCylinder,
  createLabBench,
  createSampleMesh,
} from '../three/labEquipment';

interface DensityLabSectionProps {
  state: LabAppState;
  onChange: (updater: (prev: LabAppState) => LabAppState) => void;
}

export const DensityLabSection: React.FC<DensityLabSectionProps> = ({ state, onChange }) => {
  const activeSampleRef = useRef<SampleId | null>(state.activeSampleId);
  activeSampleRef.current = state.activeSampleId;

  const activePlacementRef = useRef<SamplePlacement>(state.activePlacement);
  activePlacementRef.current = state.activePlacement;

  const balanceComparedRef = useRef(state.balanceCompared);
  balanceComparedRef.current = state.balanceCompared;

  const cubeMaterialRef = useRef(state.cubeMaterial);
  cubeMaterialRef.current = state.cubeMaterial;

  const cubeCountRef = useRef(state.cubeCount);
  cubeCountRef.current = state.cubeCount;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const placeSample = (sampleId: SampleId, placement: SamplePlacement) => {
    onChange((prev) => {
      const currentM = prev.measurements[sampleId];
      return {
        ...prev,
        activeSampleId: sampleId,
        activePlacement: placement,
        measurements: {
          ...prev.measurements,
          [sampleId]: {
            massMeasured: currentM.massMeasured || placement === 'scale',
            volumeMeasured: currentM.volumeMeasured || placement === 'cylinder',
          },
        },
      };
    });
  };

  // --- Scene 1: Activity 2 Virtual Density Lab ---
  const setupDensityLabScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer, registerClickable } = ctx;

    const bench = createLabBench(12, 7, renderer);
    scene.add(bench);

    // Left: Electronic scale
    const scale = createElectronicScale(renderer);
    scale.group.position.set(-2.25, 0, -0.45);
    scene.add(scale.group);

    // Right: Graduated cylinder (50 ml initial)
    const cylinder = createGraduatedCylinder(renderer);
    cylinder.group.position.set(2.25, 0, -0.45);
    scene.add(cylinder.group);

    // Front tray mats for the 4 specimens
    const sampleHomePositions: Record<SampleId, THREE.Vector3> = {
      copper: new THREE.Vector3(-2.1, 0, 1.85),
      aluminum: new THREE.Vector3(-0.7, 0, 1.85),
      gold: new THREE.Vector3(0.7, 0, 1.85),
      glass: new THREE.Vector3(2.1, 0, 1.85),
    };

    const padGeo = new THREE.CylinderGeometry(0.46, 0.48, 0.04, 24);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.08,
    });

    const sampleMeshes: Record<SampleId, THREE.Group> = {} as Record<SampleId, THREE.Group>;

    for (const s of LAB_SAMPLES) {
      const home = sampleHomePositions[s.id];
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(home.x, 0.02, home.z);
      pad.receiveShadow = true;
      scene.add(pad);

      const mesh = createSampleMesh(s.id);
      mesh.position.set(home.x, 0.04, home.z);
      scene.add(mesh);
      sampleMeshes[s.id] = mesh;

      registerClickable(mesh, () => {
        onChangeRef.current((prev) => ({
          ...prev,
          activeSampleId: s.id,
          activePlacement: 'scale',
          measurements: {
            ...prev.measurements,
            [s.id]: {
              ...prev.measurements[s.id],
              massMeasured: true,
            },
          },
        }));
      });
    }

    const scalePanPos = new THREE.Vector3(-2.25, scale.panTopY + 0.01, -0.63);
    const cylinderBottomPos = new THREE.Vector3(2.25, cylinder.innerBottomY + 0.04, -0.45);

    let currentLevelMl = 50;
    let displayedMass = 0;
    let lastDrawnMass = -1;
    let lastSubtitle = '';

    const _target = new THREE.Vector3();

    return {
      onUpdate: (dt: number) => {
        const activeId = activeSampleRef.current;
        const placement = activePlacementRef.current;
        const alpha = 1 - Math.exp(-7.5 * dt);

        let targetMass = 0;
        let subtitle = 'TƏRƏZİ • 0,00';
        let targetLevelMl = 50;

        for (const s of LAB_SAMPLES) {
          const mesh = sampleMeshes[s.id];
          const home = sampleHomePositions[s.id];
          let targetRotZ = 0;

          if (activeId === s.id && placement === 'scale') {
            _target.copy(scalePanPos);
            if (mesh.position.distanceTo(scalePanPos) < 0.45) {
              targetMass = s.massGrams;
              subtitle = s.name.toUpperCase();
            }
          } else if (activeId === s.id && placement === 'cylinder') {
            _target.copy(cylinderBottomPos);
            // Stand nails upright inside narrow cylinder
            if (s.id === 'copper' || s.id === 'aluminum') {
              targetRotZ = Math.PI / 2;
            }
            if (mesh.position.distanceTo(cylinderBottomPos) < 0.7) {
              targetLevelMl = s.v2Ml; // 52 ml
            }
          } else {
            _target.set(home.x, 0.04, home.z);
          }

          // Arc gently upward when traveling horizontally so specimens don't clip through cylinder walls
          const horizDist = Math.hypot(
            mesh.position.x - _target.x,
            mesh.position.z - _target.z
          );
          if (horizDist > 0.7 && placement === 'cylinder' && activeId === s.id) {
            _target.y = Math.max(_target.y, 3.6);
          }

          mesh.position.lerp(_target, alpha);
          mesh.rotation.z = THREE.MathUtils.damp(mesh.rotation.z, targetRotZ, 8, dt);
        }

        // Smooth water level rise 50 ml -> 52 ml
        currentLevelMl = THREE.MathUtils.damp(currentLevelMl, targetLevelMl, 6.5, dt);
        cylinder.setLevelMl(currentLevelMl);

        // Smooth LCD readout
        displayedMass = THREE.MathUtils.damp(displayedMass, targetMass, 9, dt);
        const rounded = Math.round(displayedMass * 100) / 100;
        if (Math.abs(rounded - lastDrawnMass) >= 0.02 || subtitle !== lastSubtitle) {
          lastDrawnMass = rounded;
          lastSubtitle = subtitle;
          scale.setMass(rounded < 0.04 ? 0 : rounded, subtitle);
        }
      },
    };
  }, []);

  // --- Scene 2A: 3D Twin-Pan Balance Scale (1 sm³ Copper vs 1 sm³ Aluminum) ---
  const setupBalanceScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(8, 5, renderer);
    scene.add(bench);

    const balance = createBalanceScale();
    scene.add(balance.group);

    // 1 cm³ Copper cube on left pan (composite cube with beveled frame trim)
    const makeLabeledCube = (color: number, metalness: number, roughness: number, text: string) => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.46),
        new THREE.MeshStandardMaterial({ color, metalness, roughness })
      );
      body.position.y = 0.23;
      body.castShadow = true;
      grp.add(body);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const c = canvas.getContext('2d')!;
      c.fillStyle = 'rgba(255,255,255,0.92)';
      c.fillRect(0, 0, 256, 128);
      c.strokeStyle = '#334155';
      c.lineWidth = 6;
      c.strokeRect(4, 4, 248, 120);
      c.fillStyle = '#0f172a';
      c.font = '700 34px "Noto Sans", sans-serif';
      c.textAlign = 'center';
      c.fillText(text, 128, 76);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.38, 0.19),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      plaque.position.set(0, 0.23, 0.236);
      grp.add(plaque);
      return grp;
    };

    const copperCube = makeLabeledCube(0xc87533, 0.88, 0.24, 'Mis 1 sm³');
    balance.leftPanContainer.add(copperCube);

    const aluminumCube = makeLabeledCube(0xcbd5e1, 0.85, 0.28, 'Al 1 sm³');
    balance.rightPanContainer.add(aluminumCube);

    let currentTilt = 0;
    let tiltVelocity = 0;

    return {
      onUpdate: (dt: number) => {
        // Positive Z rotation tips left side (-X, Copper) down!
        const targetTilt = balanceComparedRef.current ? 0.24 : 0;
        const stiffness = 42;
        const damping = 5.5;
        const accel = (targetTilt - currentTilt) * stiffness - tiltVelocity * damping;
        tiltVelocity += accel * dt;
        currentTilt += tiltVelocity * dt;
        balance.setTiltRadians(currentTilt);
      },
    };
  }, []);

  // --- Scene 2B: 1–5 sm³ Cubes (Quantity vs Constant Density) ---
  const setupQuantityCubesScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, renderer } = ctx;

    const bench = createLabBench(8, 5, renderer);
    scene.add(bench);

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc87533,
      metalness: 0.88,
      roughness: 0.24,
    });
    const aluminumMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.28,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.5,
      metalness: 0.4,
    });

    const cubeGroups: { group: THREE.Group; body: THREE.Mesh }[] = [];
    const cubeSize = 0.68;
    const gap = 0.14;

    for (let i = 0; i < 5; i++) {
      const grp = new THREE.Group();
      grp.add(createContactShadow(0.46, 0.26));

      const body = new THREE.Mesh(new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize), copperMat);
      body.position.y = cubeSize / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      // Recessed chamfer plate on top for multi-part craftsmanship
      const cap = new THREE.Mesh(new THREE.BoxGeometry(cubeSize * 0.82, 0.03, cubeSize * 0.82), edgeMat);
      cap.position.y = cubeSize + 0.015;
      grp.add(cap);

      const initiallyVisible = i < cubeCountRef.current;
      grp.scale.setScalar(initiallyVisible ? 1 : 0.001);
      grp.visible = initiallyVisible;
      scene.add(grp);
      cubeGroups.push({ group: grp, body });
    }

    return {
      onUpdate: (dt: number) => {
        const count = cubeCountRef.current;
        const mat = cubeMaterialRef.current === 'copper' ? copperMat : aluminumMat;
        const totalWidth = count * cubeSize + (count - 1) * gap;
        const startX = -totalWidth / 2 + cubeSize / 2;

        for (let i = 0; i < 5; i++) {
          const item = cubeGroups[i];
          item.body.material = mat;
          const visible = i < count;
          const targetScale = visible ? 1 : 0.001;
          const nextScale = THREE.MathUtils.damp(item.group.scale.x, targetScale, 16, dt);
          item.group.scale.setScalar(nextScale);
          item.group.visible = nextScale > 0.02;

          const targetX = startX + i * (cubeSize + gap);
          item.group.position.x = THREE.MathUtils.damp(item.group.position.x, targetX, 14, dt);
        }
      },
    };
  }, []);

  const activeSample = LAB_SAMPLES.find((s) => s.id === state.activeSampleId) || LAB_SAMPLES[0];
  const activeMeasure = state.measurements[activeSample.id];
  const displacedVol = calculateDisplacedVolume(activeSample.v1Ml, activeSample.v2Ml);
  const computedDensity = calculateDensity(activeSample.massGrams, displacedVol);

  const selectedUnitDensity = state.cubeMaterial === 'copper' ? 8.96 : 2.7;
  const totalCubeMass = calculateMass(selectedUnitDensity, state.cubeCount);

  return (
    <div className="space-y-8">
      {/* Part 1: 3D Virtual Density Laboratory (Activity 2) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-indigo-600">
              Fəaliyyət 2 · 3D Virtual Sıxlıq Laboratoriyası
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              Maddələrin sıxlığını necə tapmaq olar?
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            1) Tərəzidə kütləni ölç · 2) Silindrdə həcmi tap · 3) ρ = m / V
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 3D Lab Table Viewport */}
          <div className="space-y-4 lg:col-span-7">
            <ThreeViewport
              onSetup={setupDensityLabScene}
              cameraPosition={[0, 3.25, 7.2]}
              cameraTarget={[0, 1.0, 0.2]}
              heightClass="h-[320px] sm:h-[400px]"
              ariaLabel="Elektron tərəzi, 50 ml ölçü silindri və 4 nümunə olan 3D laboratoriya masası"
              testId="viewport-density-lab"
              hintText="360° döndər · Nümunəyə kliklə və ya düymələri seç"
            />

            {/* Formula card */}
            <div
              className="rounded-xl border border-indigo-200 bg-indigo-50/75 p-4"
              data-testid="formula-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-700">
                    Aktiv nümunə: {activeSample.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {activeMeasure.massMeasured && activeMeasure.volumeMeasured ? (
                      <>
                        Kütlə və həcm ölçüldü — sıxlıq avtomatik hesablandı:
                      </>
                    ) : (
                      <>
                        Sıxlığı hesablamaq üçün <strong>{activeSample.name}</strong> nümunəsini həm
                        tərəziyə qoy, həm də ölçü silindrinə sal.
                      </>
                    )}
                  </p>
                </div>

                <div className="font-mono-num rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-indigo-950">
                  {activeMeasure.massMeasured && activeMeasure.volumeMeasured ? (
                    <span>
                      ρ = {formatAzNumber(activeSample.massGrams)} / {formatAzNumber(displacedVol)} ={' '}
                      <span className="text-indigo-700">{formatAzNumber(computedDensity)} q/sm³</span>
                    </span>
                  ) : (
                    <span>
                      ρ = m / V{' '}
                      <span className="font-normal text-slate-500">
                        (m = {activeMeasure.massMeasured ? `${formatAzNumber(activeSample.massGrams)} q` : '?'}, V ={' '}
                        {activeMeasure.volumeMeasured ? `${formatAzNumber(displacedVol)} sm³` : '?'})
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Specimen Controls + Auto-filling Results Table */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="space-y-2.5">
              {LAB_SAMPLES.map((sample) => {
                const m = state.measurements[sample.id];
                const isSelected = state.activeSampleId === sample.id;
                const doneBoth = m.massMeasured && m.volumeMeasured;
                return (
                  <div
                    key={sample.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/45'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                          style={{ backgroundColor: sample.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold text-slate-900">{sample.name}</span>
                      </div>
                      {doneBoth && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Ölçüldü
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => placeSample(sample.id, 'scale')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isSelected && state.activePlacement === 'scale'
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Tərəziyə qoy</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => placeSample(sample.id, 'cylinder')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isSelected && state.activePlacement === 'cylinder'
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                        }`}
                      >
                        <Cylinder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Silindrə sal</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Results Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700">
                Ölçmə nəticələri cədvəli
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-y border-slate-200 bg-slate-50/70 text-slate-500">
                      <th className="px-3 py-2 font-semibold">Nümunə</th>
                      <th className="px-2 py-2 text-right font-semibold">m (q)</th>
                      <th className="px-2 py-2 text-right font-semibold">V (sm³)</th>
                      <th className="px-3 py-2 text-right font-semibold">ρ (q/sm³)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {LAB_SAMPLES.map((s) => {
                      const meas = state.measurements[s.id];
                      const vol = calculateDisplacedVolume(s.v1Ml, s.v2Ml);
                      const dens = calculateDensity(s.massGrams, vol);
                      return (
                        <tr key={s.id} className="bg-white">
                          <td className="px-3 py-2 font-medium text-slate-800">{s.name}</td>
                          <td className="font-mono-num px-2 py-2 text-right text-slate-700">
                            {meas.massMeasured ? formatAzNumber(s.massGrams) : '—'}
                          </td>
                          <td className="font-mono-num px-2 py-2 text-right text-slate-700">
                            {meas.volumeMeasured ? `${formatAzNumber(vol)}` : '—'}
                          </td>
                          <td className="font-mono-num px-3 py-2 text-right font-bold text-indigo-700">
                            {meas.massMeasured && meas.volumeMeasured
                              ? formatAzNumber(dens)
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Part 2: 1 sm³ Cubes & Quantity Experiment */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: 3D Twin-Pan Balance Scale */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <p className="text-xs font-semibold text-amber-700">
              Müqayisə · Eyni həcm (1 sm³), fərqli kütlə
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              1 sm³ Mis və 1 sm³ Alüminium tərəzidə
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Hər iki kubun ölçüsü eynidir (1 sm³). Tərəzini sərbəst buraxanda hansı tərəf aşağı
              əyiləcək?
            </p>

            <div className="mt-4">
              <ThreeViewport
                onSetup={setupBalanceScene}
                cameraPosition={[0, 2.25, 5.2]}
                cameraTarget={[0, 1.1, 0]}
                heightClass="h-[260px] sm:h-[300px]"
                ariaLabel="1 kub santimetr mis və alüminium kubları qollu tərəzidə"
                testId="viewport-balance-cubes"
              />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  balanceCompared: !prev.balanceCompared,
                }))
              }
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {state.balanceCompared ? 'Tərəzini düzəlt' : 'Müqayisə et'}
            </button>

            {state.balanceCompared && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-sm text-emerald-950">
                Tərəzi <strong>Mis</strong> tərəfə əyildi! Çünki 1 sm³ misin kütləsi{' '}
                <strong className="font-mono-num">8,96 q</strong>, 1 sm³ alüminiumun kütləsi isə{' '}
                <strong className="font-mono-num">2,7 q</strong>-dır.
              </div>
            )}
          </div>
        </div>

        {/* Right: 1–5 sm³ Quantity Slider */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Miqdar təcrübəsi · Sıxlıq miqdardan asılıdırmı?
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              1–5 sm³ kublarla sıxlığın sabitliyi
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Kubların sayını artırdıqca kütlənin və sıxlığın necə dəyişdiyini müşahidə et.
            </p>

            <div className="mt-4">
              <ThreeViewport
                onSetup={setupQuantityCubesScene}
                cameraPosition={[0, 2.35, 5.1]}
                cameraTarget={[0, 0.4, 0]}
                heightClass="h-[260px] sm:h-[300px]"
                ariaLabel="1-dən 5 kub santimetrə qədər mis və ya alüminium kubları"
                testId="viewport-quantity-cubes"
              />
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {/* Material selector */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, cubeMaterial: 'copper' }))}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  state.cubeMaterial === 'copper'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mis (8,96 q/sm³)
              </button>
              <button
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, cubeMaterial: 'aluminum' }))}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                  state.cubeMaterial === 'aluminum'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Alüminium (2,7 q/sm³)
              </button>
            </div>

            {/* Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="cube-count-slider">Kubların həcmi (V)</label>
                <span className="font-mono-num text-indigo-700">{state.cubeCount} sm³</span>
              </div>
              <input
                id="cube-count-slider"
                type="range"
                min={1}
                max={5}
                step={1}
                value={state.cubeCount}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, cubeCount: Number(e.target.value) }))
                }
                className="lab-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] font-medium text-slate-400">
                <span>1 sm³</span>
                <span>2 sm³</span>
                <span>3 sm³</span>
                <span>4 sm³</span>
                <span>5 sm³</span>
              </div>
            </div>

            {/* Proportionality readout */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <div>
                <p className="text-[11px] font-medium text-slate-500">Həcm (V)</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-slate-900">
                  {state.cubeCount} sm³
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Kütlə (m)</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-slate-900" data-testid="cube-mass-total">
                  {formatAzNumber(totalCubeMass)} q
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-emerald-700">Sıxlıq (ρ = m/V)</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-emerald-700" data-testid="cube-density-const">
                  {formatAzNumber(selectedUnitDensity)} q/sm³
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              Həcm artdıqca kütlə də eyni dəfə artır, ona görə də{' '}
              <strong>sıxlıq sabit qalır</strong> — sıxlıq cismin ölçüsündən deyil, maddənin
              növündən asılıdır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
