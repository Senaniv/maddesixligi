import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  registerClickable: (object: THREE.Object3D, onClick: () => void) => void;
  clearClickables: () => void;
  requestRender: () => void;
}

export interface ThreeSceneSetupResult {
  onUpdate?: (delta: number, elapsed: number) => void;
  dispose?: () => void;
}

export interface ThreeViewportProps {
  /** Called once when the Three.js scene mounts */
  onSetup: (ctx: ThreeSceneContext) => ThreeSceneSetupResult | void;
  /** Initial camera position [x, y, z] */
  cameraPosition?: [number, number, number];
  /** Initial OrbitControls target [x, y, z] */
  cameraTarget?: [number, number, number];
  /** Camera field of view */
  fov?: number;
  /** Min / max zoom distance */
  minDistance?: number;
  maxDistance?: number;
  /** Background / fog hex color */
  backgroundColor?: number;
  /** Height classes for the viewport container */
  heightClass?: string;
  /** Accessible label for the 3D scene */
  ariaLabel: string;
  /** Unique test id for the viewport */
  testId?: string;
  /** Optional subtle caption in bottom-left */
  hintText?: string;
  /** Whether continuous animation runs (true) or renders on demand (false) */
  continuous?: boolean;
}

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export const ThreeViewport: React.FC<ThreeViewportProps> = ({
  onSetup,
  cameraPosition = [0, 3.2, 6.2],
  cameraTarget = [0, 0.8, 0],
  fov = 40,
  minDistance = 2.4,
  maxDistance = 14,
  backgroundColor = 0xeef5ff,
  heightClass = 'h-[320px] sm:h-[380px]',
  ariaLabel,
  testId,
  hintText = '360° döndər · Yaxınlaşdır',
  continuous = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSetupRef = useRef(onSetup);
  onSetupRef.current = onSetup;

  const resetFnRef = useRef<(() => void) | null>(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 220);

    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColor);
    scene.fog = new THREE.Fog(backgroundColor, 14, 34);

    // Procedural Studio Environment (RoomEnvironment via PMREM)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Balanced 3-point warm/cool laboratory lighting
    const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0xd8e2ef, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7eb, 1.45);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -6.5;
      keyLight.shadow.camera.right = 6.5;
      keyLight.shadow.camera.top = 6.5;
      keyLight.shadow.camera.bottom = -6.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    rimLight.position.set(-5.5, 4.5, -5.0);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 80);
    camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.12;
    controls.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2]);
    controls.update();
    controls.saveState();

    // Reset view handler clearing residual damping inertia cleanly
    const handleResetView = () => {
      const prevDamping = controls.enableDamping;
      controls.enableDamping = false;
      controls.reset();
      controls.update();
      controls.enableDamping = prevDamping;
      requestRender();
    };
    resetFnRef.current = handleResetView;

    // Raycasting registry
    const clickables: { object: THREE.Object3D; onClick: () => void }[] = [];
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const registerClickable = (object: THREE.Object3D, onClick: () => void) => {
      clickables.push({ object, onClick });
    };

    const clearClickables = () => {
      clickables.length = 0;
    };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (clickables.length === 0) return;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return; // dragged to orbit

      if (!updateNdc(e.clientX, e.clientY)) return;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = clickables.map((c) => c.object);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let hitObj: THREE.Object3D | null = hits[0].object;
        while (hitObj) {
          const entry = clickables.find((c) => c.object === hitObj);
          if (entry) {
            entry.onClick();
            requestRender();
            break;
          }
          hitObj = hitObj.parent;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (clickables.length === 0) return;
      const now = performance.now();
      if (now - lastHoverCheck < 75) return;
      lastHoverCheck = now;
      if (!updateNdc(e.clientX, e.clientY)) return;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = clickables.map((c) => c.object);
      const hits = raycaster.intersectObjects(targets, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Pacing loop (GPU: requestAnimationFrame; Software WebGL: afterDraw fence sync)
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        let polls = 0;
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          polls++;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED && polls < 12) {
            timeoutId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 8);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    }

    let setupResult: ThreeSceneSetupResult | void = undefined;

    function renderOnce() {
      if (disposed) return;
      const now = performance.now();
      const maxDt = isSoftwareGl ? 0.16 : 0.05;
      const dt = Math.min((now - lastTime) / 1000, maxDt);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      controls.update();
      setupResult?.onUpdate?.(dt, elapsed);
      renderer.render(scene, camera);
    }

    function requestRender() {
      if (disposed || continuous) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        renderOnce();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const sceneCtx: ThreeSceneContext = {
      scene,
      camera,
      renderer,
      controls,
      isSoftwareGl,
      registerClickable,
      clearClickables,
      requestRender,
    };

    setupResult = onSetupRef.current(sceneCtx);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    controls.addEventListener('change', requestRender);

    let lastW = width;
    let lastH = height;
    let isVisible = true;
    let loopActive = false;

    function scheduleNextTick() {
      if (disposed || !continuous || !isVisible) {
        loopActive = false;
        return;
      }
      loopActive = true;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function tick() {
      if (disposed || !isVisible) {
        loopActive = false;
        return;
      }
      renderOnce();
      scheduleNextTick();
    }

    // ResizeObserver: only resize when dimensions truly changed, and immediately repaint
    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 200);
        const h = Math.max(Math.floor(entry.contentRect.height), 180);
        if (w === lastW && h === lastH) continue;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        renderOnce();
      }
    });
    resizeObserver.observe(container);

    // IntersectionObserver: pause off-screen loops so visible 3D scenes stay responsive
    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          if (disposed) return;
          const visibleNow = entries.some((e) => e.isIntersecting);
          isVisible = visibleNow;
          if (visibleNow) {
            lastTime = performance.now();
            renderOnce();
            if (continuous && !loopActive) {
              scheduleNextTick();
            }
          }
        },
        { rootMargin: '120px' }
      );
      intersectionObserver.observe(container);
    }

    // Initial render immediately so every viewport has a painted frame from frame 0
    renderOnce();
    if (continuous) {
      scheduleNextTick();
    }

    return () => {
      disposed = true;
      resetFnRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);

      setupResult?.dispose?.();
      controls.dispose();
      envTarget.dispose();

      // Dispose all geometries and materials remaining in scene
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      renderer.forceContextLoss();
      container.innerHTML = '';
    };
  }, [backgroundColor, continuous, fov, maxDistance, minDistance]);

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border border-slate-200/90 bg-[#eef5ff]`}
      data-testid={testId}
    >
      <div
        ref={mountRef}
        className="h-full w-full"
        role="img"
        aria-label={ariaLabel}
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 p-6 text-center text-sm text-slate-600">
          3D görüntü brauzerdə yüklənə bilmədi. Zəhmət olmasa səhifəni yeniləyin.
        </div>
      )}

      {/* Top-right Reset View button — solid surface, no backdrop-filter over WebGL */}
      <button
        type="button"
        onClick={() => resetFnRef.current?.()}
        aria-label={`Baxışı sıfırla — ${ariaLabel}`}
        className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap">Baxışı sıfırla</span>
      </button>

      {/* Bottom-left subtle 360 hint */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 z-10 rounded-lg border border-slate-200/80 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-600">
        {hintText}
      </div>
    </div>
  );
};
