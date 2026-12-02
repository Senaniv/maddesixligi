import React, { useEffect, useState } from 'react';
import { FlaskConical, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import {
  createInitialLabState,
  LabAppState,
  NAV_TABS,
  TabId,
} from './data/curriculum';
import { OilWaterSection } from './components/sections/OilWaterSection';
import { DensityLabSection } from './components/sections/DensityLabSection';
import { ParticlesSection } from './components/sections/ParticlesSection';
import { LiquidLayersSection } from './components/sections/LiquidLayersSection';
import { QuizProblemsSection } from './components/sections/QuizProblemsSection';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('oil-water');
  const [labState, setLabState] = useState<LabAppState>(() => createInitialLabState());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside some embedded iframes; ignore safely
    }
  };

  const handleResetAll = () => {
    setLabState(createInitialLabState());
  };

  return (
    <div className="min-h-screen bg-[#F4F8FD] text-slate-900">
      {/* Compact single header panel with platform title, Reset All, Fullscreen, and single-row 5-section menu */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Top row: Brand + Action buttons */}
          <div className="flex items-center justify-between gap-3 py-2.5 sm:py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs"
                aria-hidden="true"
              >
                <FlaskConical className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base md:text-lg">
                  FİZİKA LABORATORİYASI – MADDƏNİN SIXLIĞI
                </h1>
                <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                  6-cı sinif • İnteraktiv 3D Virtual Laboratoriya
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleResetAll}
                aria-label="Bütün təcrübələri sıfırla"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline whitespace-nowrap">Sıfırla</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline whitespace-nowrap">
                  {isFullscreen ? 'Çıxış' : 'Tam ekran'}
                </span>
              </button>
            </div>
          </div>

          {/* Single-row 5-section menu (horizontally scrollable on mobile) */}
          <nav
            aria-label="Laboratoriya bölmələri"
            className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 sm:mx-0 sm:px-0"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Laboratory Workspace — only the active section mounts its WebGL contexts */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'oil-water' && (
          <OilWaterSection state={labState} onChange={setLabState} />
        )}
        {activeTab === 'density-lab' && (
          <DensityLabSection state={labState} onChange={setLabState} />
        )}
        {activeTab === 'particles' && (
          <ParticlesSection state={labState} onChange={setLabState} />
        )}
        {activeTab === 'liquid-layers' && (
          <LiquidLayersSection state={labState} onChange={setLabState} />
        )}
        {activeTab === 'quiz' && (
          <QuizProblemsSection state={labState} onChange={setLabState} />
        )}
      </main>
    </div>
  );
}
