import React from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { LabAppState, QUIZ_QUESTIONS } from '../../data/curriculum';
import {
  calculateCuboidVolume,
  calculateDensity,
  calculateMass,
  calculateProblemPoints,
  calculateVolume,
  formatAzNumber,
  isAnswerCorrect,
} from '../../utils/physics';

interface QuizProblemsSectionProps {
  state: LabAppState;
  onChange: (updater: (prev: LabAppState) => LabAppState) => void;
}

export const QuizProblemsSection: React.FC<QuizProblemsSectionProps> = ({ state, onChange }) => {
  const { problemInputs, problemProgress, problemFeedback } = state;

  const totalProblemPoints =
    problemProgress.p1.points +
    problemProgress.p2.points +
    problemProgress.p3.points +
    problemProgress.p4.points;
  const maxProblemPoints = 60; // 4 * 15 (10 base + 5 hint-free bonus)
  const solvedCount = [
    problemProgress.p1.solved,
    problemProgress.p2.solved,
    problemProgress.p3.solved,
    problemProgress.p4.solved,
  ].filter(Boolean).length;

  const setInput = (key: keyof LabAppState['problemInputs'], value: string) => {
    onChange((prev) => ({
      ...prev,
      problemInputs: {
        ...prev.problemInputs,
        [key]: value,
      },
    }));
  };

  const revealHint = (key: 'p1' | 'p2' | 'p3' | 'p4') => {
    onChange((prev) => ({
      ...prev,
      problemProgress: {
        ...prev.problemProgress,
        [key]: {
          ...prev.problemProgress[key],
          usedHint: true,
        },
      },
    }));
  };

  const checkProblem1 = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = calculateDensity(160, 200); // 0.8
    if (isAnswerCorrect(problemInputs.p1, expected)) {
      const pts = calculateProblemPoints(problemProgress.p1.usedHint);
      onChange((prev) => ({
        ...prev,
        problemProgress: {
          ...prev.problemProgress,
          p1: { ...prev.problemProgress.p1, solved: true, points: pts.total },
        },
        problemFeedback: {
          ...prev.problemFeedback,
          p1: pts.bonus > 0
            ? `Doğrudur! Köməksiz həll etdiyin üçün +${pts.bonus} bonus xal qazandın (Cəmi: ${pts.total} xal).`
            : `Doğrudur! ${pts.total} xal qazandın.`,
        },
      }));
    } else {
      onChange((prev) => ({
        ...prev,
        problemFeedback: {
          ...prev.problemFeedback,
          p1: 'Hələ dəqiq deyil. Kütləni (160 q) həcmə (200 sm³) böldüyünə əmin ol (həm vergül, həm nöqtə yaza bilərsən).',
        },
      }));
    }
  };

  const checkProblem2 = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = calculateDensity(38.6, 2); // 19.3
    if (isAnswerCorrect(problemInputs.p2, expected)) {
      const pts = calculateProblemPoints(problemProgress.p2.usedHint);
      onChange((prev) => ({
        ...prev,
        problemProgress: {
          ...prev.problemProgress,
          p2: { ...prev.problemProgress.p2, solved: true, points: pts.total },
        },
        problemFeedback: {
          ...prev.problemFeedback,
          p2: pts.bonus > 0
            ? `Əla! Köməksiz həll etdiyin üçün +${pts.bonus} bonus xal qazandın (Cəmi: ${pts.total} xal).`
            : `Doğrudur! ${pts.total} xal qazandın.`,
        },
      }));
    } else {
      onChange((prev) => ({
        ...prev,
        problemFeedback: {
          ...prev.problemFeedback,
          p2: 'Yenidən hesabla: ρ = m / V düsturunda m = 38,6 q və V = 2 sm³-dir.',
        },
      }));
    }
  };

  const checkProblem3 = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedVol = calculateCuboidVolume(5, 2, 2); // 20
    const expectedMass = calculateMass(8.96, expectedVol); // 179.2
    const volOk = isAnswerCorrect(problemInputs.p3Vol, expectedVol);
    const massOk = isAnswerCorrect(problemInputs.p3Mass, expectedMass);

    if (volOk && massOk) {
      const pts = calculateProblemPoints(problemProgress.p3.usedHint);
      onChange((prev) => ({
        ...prev,
        problemProgress: {
          ...prev.problemProgress,
          p3: { ...prev.problemProgress.p3, solved: true, points: pts.total },
        },
        problemFeedback: {
          ...prev.problemFeedback,
          p3: pts.bonus > 0
            ? `Super! Həm həcmi, həm kütləni köməksiz tapdın (+${pts.bonus} bonus · Cəmi: ${pts.total} xal).`
            : `Doğrudur! ${pts.total} xal qazandın.`,
        },
      }));
    } else if (!volOk) {
      onChange((prev) => ({
        ...prev,
        problemFeedback: {
          ...prev.problemFeedback,
          p3: 'Əvvəlcə kuboidin həcmini yoxla: V = a · b · c = 5 · 2 · 2.',
        },
      }));
    } else {
      onChange((prev) => ({
        ...prev,
        problemFeedback: {
          ...prev.problemFeedback,
          p3: 'Həcm doğrudur! İndi kütləni tapmaq üçün m = ρ · V düsturundan istifadə et.',
        },
      }));
    }
  };

  const checkProblem4 = (e: React.FormEvent) => {
    e.preventDefault();
    const waterExpected = calculateDensity(150, 150); // 1
    const iceExpected = calculateMass(0.92, 50); // 46
    const silverExpected = calculateVolume(210, 10.5); // 20

    const okWater = isAnswerCorrect(problemInputs.p4WaterDensity, waterExpected);
    const okIce = isAnswerCorrect(problemInputs.p4IceMass, iceExpected);
    const okSilver = isAnswerCorrect(problemInputs.p4SilverVol, silverExpected);

    if (okWater && okIce && okSilver) {
      const pts = calculateProblemPoints(problemProgress.p4.usedHint);
      onChange((prev) => ({
        ...prev,
        problemProgress: {
          ...prev.problemProgress,
          p4: { ...prev.problemProgress.p4, solved: true, points: pts.total },
        },
        problemFeedback: {
          ...prev.problemFeedback,
          p4: pts.bonus > 0
            ? `Cədvəl tam düzgün tamamlandı! Köməksiz həllə görə +${pts.bonus} bonus (Cəmi: ${pts.total} xal).`
            : `Cədvəl tam doğrudur! ${pts.total} xal qazandın.`,
        },
      }));
    } else {
      const missing: string[] = [];
      if (!okWater) missing.push('Suyun sıxlığı (ρ = m / V)');
      if (!okIce) missing.push('Buzun kütləsi (m = ρ · V)');
      if (!okSilver) missing.push('Gümüşün həcmi (V = m / ρ)');
      onChange((prev) => ({
        ...prev,
        problemFeedback: {
          ...prev.problemFeedback,
          p4: `Bu xanaları yenidən yoxla: ${missing.join(', ')}.`,
        },
      }));
    }
  };

  // --- Quiz Logic (11 questions) ---
  const currentQ = QUIZ_QUESTIONS[state.quizIndex] || QUIZ_QUESTIONS[0];
  const currentAnswer = state.quizAnswers[currentQ.id];
  const quizCorrectCount = Object.values(state.quizAnswers).filter((a) => a.isCorrect).length;
  const quizCompleted = quizCorrectCount === QUIZ_QUESTIONS.length;

  const selectQuizOption = (optionId: string) => {
    if (currentAnswer?.isCorrect) return; // already mastered
    const isCorrect = optionId === currentQ.correctId;
    onChange((prev) => {
      const prevEntry = prev.quizAnswers[currentQ.id];
      const nextAttempts = (prevEntry?.attempts || 0) + 1;
      const nextStreak = isCorrect ? prev.quizStreak + 1 : 0;
      const nextBestStreak = Math.max(prev.quizBestStreak, nextStreak);
      return {
        ...prev,
        quizAnswers: {
          ...prev.quizAnswers,
          [currentQ.id]: {
            selectedId: optionId,
            isCorrect,
            attempts: nextAttempts,
          },
        },
        quizStreak: nextStreak,
        quizBestStreak: nextBestStreak,
      };
    });
  };

  const resetQuizOnly = () => {
    onChange((prev) => ({
      ...prev,
      quizIndex: 0,
      quizAnswers: {},
      quizStreak: 0,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Problems (4) and Quiz (11) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Tapşırıq alt bölmələri">
          <button
            type="button"
            role="tab"
            aria-selected={state.quizSubTab === 'problems'}
            onClick={() => onChange((prev) => ({ ...prev, quizSubTab: 'problems' }))}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              state.quizSubTab === 'problems'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Məsələləri həll et (4)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={state.quizSubTab === 'test'}
            onClick={() => onChange((prev) => ({ ...prev, quizSubTab: 'test' }))}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              state.quizSubTab === 'test'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bilik sınağı (11 sual)</span>
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
          {state.quizSubTab === 'problems' ? (
            <>
              <span>
                Həll olunub: <strong className="font-mono-num text-slate-900">{solvedCount}/4</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-indigo-700" data-testid="problem-points-total">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono-num">{totalProblemPoints}/{maxProblemPoints} xal</span>
              </span>
            </>
          ) : (
            <>
              <span data-testid="quiz-score">
                Doğru: <strong className="font-mono-num text-emerald-700">{quizCorrectCount}/11</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono-num">Ardıcıllıq: {state.quizStreak}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: 4 MATH PROBLEMS */}
      {state.quizSubTab === 'problems' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Məsələ 1: Etil spirti */}
          <form
            onSubmit={checkProblem1}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-indigo-600">Məsələ 1 · Etil spirti</p>
                {problemProgress.p1.solved && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    +{problemProgress.p1.points} xal
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                Etil spirtinin sıxlığını hesabla
              </h3>
              <p className="text-sm leading-relaxed text-slate-700">
                Həcmi <strong className="font-mono-num">V = 200 sm³</strong> olan etil spirtinin
                kütləsi <strong className="font-mono-num">m = 160 q</strong>-dır. Etil spirtinin
                sıxlığını (<span className="font-mono-num">q/sm³</span>) tap.
              </p>

              <div className="pt-1">
                <label htmlFor="p1-input" className="block text-xs font-semibold text-slate-600">
                  Sıxlıq ρ (q/sm³)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="p1-input"
                    type="text"
                    inputMode="decimal"
                    value={problemInputs.p1}
                    onChange={(e) => setInput('p1', e.target.value)}
                    placeholder="Cavab daxil et"
                    className="font-mono-num flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                  >
                    Yoxla
                  </button>
                </div>
              </div>

              {problemProgress.p1.usedHint && !problemProgress.p1.solved && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  İpucu: <span className="font-mono-num font-bold">ρ = m / V</span> düsturunu tətbiq
                  et — 160-ı 200-ə böl.
                </div>
              )}

              {problemFeedback.p1 && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    problemProgress.p1.solved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                  data-testid="p1-feedback"
                >
                  <p className="font-semibold">{problemFeedback.p1}</p>
                  {problemProgress.p1.solved && (
                    <p className="font-mono-num mt-1.5 text-emerald-900">
                      Həlli: ρ = m / V = 160 / 200 = {formatAzNumber(0.8)} q/sm³
                    </p>
                  )}
                </div>
              )}
            </div>

            {!problemProgress.p1.solved && !problemProgress.p1.usedHint && (
              <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Köməksiz həllə +5 bonus xal</span>
                <button
                  type="button"
                  onClick={() => revealHint('p1')}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>İpucu göstər</span>
                </button>
              </div>
            )}
          </form>

          {/* Məsələ 2: Qızıl bilərzik */}
          <form
            onSubmit={checkProblem2}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-indigo-600">Məsələ 2 · Qızıl bilərzik</p>
                {problemProgress.p2.solved && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    +{problemProgress.p2.points} xal
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                Qızılın sıxlığını tap
              </h3>
              <p className="text-sm leading-relaxed text-slate-700">
                Qızıldan hazırlanmış bilərziyin kütləsi{' '}
                <strong className="font-mono-num">m = 38,6 q</strong>, həcmi isə{' '}
                <strong className="font-mono-num">V = 2 sm³</strong>-dir. Qızılın sıxlığını (
                <span className="font-mono-num">q/sm³</span>) hesabla.
              </p>

              <div className="pt-1">
                <label htmlFor="p2-input" className="block text-xs font-semibold text-slate-600">
                  Sıxlıq ρ (q/sm³)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="p2-input"
                    type="text"
                    inputMode="decimal"
                    value={problemInputs.p2}
                    onChange={(e) => setInput('p2', e.target.value)}
                    placeholder="Cavab daxil et"
                    className="font-mono-num flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                  >
                    Yoxla
                  </button>
                </div>
              </div>

              {problemProgress.p2.usedHint && !problemProgress.p2.solved && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  İpucu: <span className="font-mono-num font-bold">ρ = m / V</span> → 38,6 qramı 2
                  sm³-ə böl.
                </div>
              )}

              {problemFeedback.p2 && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    problemProgress.p2.solved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                  data-testid="p2-feedback"
                >
                  <p className="font-semibold">{problemFeedback.p2}</p>
                  {problemProgress.p2.solved && (
                    <p className="font-mono-num mt-1.5 text-emerald-900">
                      Həlli: ρ = 38,6 / 2 = {formatAzNumber(19.3)} q/sm³
                    </p>
                  )}
                </div>
              )}
            </div>

            {!problemProgress.p2.solved && !problemProgress.p2.usedHint && (
              <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Köməksiz həllə +5 bonus xal</span>
                <button
                  type="button"
                  onClick={() => revealHint('p2')}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>İpucu göstər</span>
                </button>
              </div>
            )}
          </form>

          {/* Məsələ 3: Mis kuboid */}
          <form
            onSubmit={checkProblem3}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-indigo-600">Məsələ 3 · Mis kuboid</p>
                {problemProgress.p3.solved && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    +{problemProgress.p3.points} xal
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                Mis kuboidin həcmini və kütləsini tap
              </h3>
              <p className="text-sm leading-relaxed text-slate-700">
                Misin sıxlığı <strong className="font-mono-num">ρ = 8,96 q/sm³</strong>-dir.
                Ölçüləri <strong className="font-mono-num">5 sm × 2 sm × 2 sm</strong> olan mis
                kuboidin əvvəlcə həcmini, sonra isə kütləsini hesabla.
              </p>

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <div>
                  <label htmlFor="p3-vol-input" className="block text-xs font-semibold text-slate-600">
                    1) Həcm V (sm³)
                  </label>
                  <input
                    id="p3-vol-input"
                    type="text"
                    inputMode="decimal"
                    value={problemInputs.p3Vol}
                    onChange={(e) => setInput('p3Vol', e.target.value)}
                    placeholder="Ədəd daxil et"
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="p3-mass-input" className="block text-xs font-semibold text-slate-600">
                    2) Kütlə m (q)
                  </label>
                  <input
                    id="p3-mass-input"
                    type="text"
                    inputMode="decimal"
                    value={problemInputs.p3Mass}
                    onChange={(e) => setInput('p3Mass', e.target.value)}
                    placeholder="Ədəd daxil et"
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Həcm və kütləni yoxla
              </button>

              {problemProgress.p3.usedHint && !problemProgress.p3.solved && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  İpucu: Addım 1: <span className="font-mono-num font-bold">V = a · b · c</span>.
                  Addım 2: <span className="font-mono-num font-bold">m = ρ · V</span>.
                </div>
              )}

              {problemFeedback.p3 && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    problemProgress.p3.solved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                  data-testid="p3-feedback"
                >
                  <p className="font-semibold">{problemFeedback.p3}</p>
                  {problemProgress.p3.solved && (
                    <div className="font-mono-num mt-1.5 space-y-0.5 text-emerald-900">
                      <p>1) V = 5 · 2 · 2 = 20 sm³</p>
                      <p>2) m = 8,96 · 20 = 179,2 q</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!problemProgress.p3.solved && !problemProgress.p3.usedHint && (
              <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Köməksiz həllə +5 bonus xal</span>
                <button
                  type="button"
                  onClick={() => revealHint('p3')}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>İpucu göstər</span>
                </button>
              </div>
            )}
          </form>

          {/* Məsələ 4: İnteraktiv cədvəl (Su, Buz, Gümüş) */}
          <form
            onSubmit={checkProblem4}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-indigo-600">
                  Məsələ 4 · İnteraktiv cədvəl
                </p>
                {problemProgress.p4.solved && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    +{problemProgress.p4.points} xal
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                Cədvəldəki boş xanaları tamamla
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-2 font-semibold">Maddə</th>
                      <th className="px-2 py-2 font-semibold">Həcm (sm³)</th>
                      <th className="px-2 py-2 font-semibold">Kütlə (q)</th>
                      <th className="px-2 py-2 font-semibold">Sıxlıq (q/sm³)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">Su</td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">150</td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">150</td>
                      <td className="px-2 py-2">
                        <input
                          aria-label="Suyun sıxlığı (q/sm³)"
                          type="text"
                          inputMode="decimal"
                          value={problemInputs.p4WaterDensity}
                          onChange={(e) => setInput('p4WaterDensity', e.target.value)}
                          placeholder="Cavab"
                          className="font-mono-num w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">Buz</td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">50</td>
                      <td className="px-2 py-2">
                        <input
                          aria-label="Buzun kütləsi (q)"
                          type="text"
                          inputMode="decimal"
                          value={problemInputs.p4IceMass}
                          onChange={(e) => setInput('p4IceMass', e.target.value)}
                          placeholder="Cavab"
                          className="font-mono-num w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">0,92</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">Gümüş</td>
                      <td className="px-2 py-2">
                        <input
                          aria-label="Gümüşün həcmi (sm³)"
                          type="text"
                          inputMode="decimal"
                          value={problemInputs.p4SilverVol}
                          onChange={(e) => setInput('p4SilverVol', e.target.value)}
                          placeholder="Cavab"
                          className="font-mono-num w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">210</td>
                      <td className="font-mono-num px-2 py-2.5 text-slate-700">10,5</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Cədvəli yoxla
              </button>

              {problemProgress.p4.usedHint && !problemProgress.p4.solved && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  İpucu: Su üçün <span className="font-mono-num font-bold">ρ = m / V</span>, Buz
                  üçün <span className="font-mono-num font-bold">m = ρ · V</span>, Gümüş üçün{' '}
                  <span className="font-mono-num font-bold">V = m / ρ</span> düsturlarını işlət.
                </div>
              )}

              {problemFeedback.p4 && (
                <div
                  className={`rounded-xl border p-3 text-xs leading-relaxed ${
                    problemProgress.p4.solved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                  data-testid="p4-feedback"
                >
                  <p className="font-semibold">{problemFeedback.p4}</p>
                  {problemProgress.p4.solved && (
                    <div className="font-mono-num mt-1.5 space-y-0.5 text-emerald-900">
                      <p>Su: ρ = 150 / 150 = 1 q/sm³</p>
                      <p>Buz: m = 0,92 · 50 = 46 q</p>
                      <p>Gümüş: V = 210 / 10,5 = 20 sm³</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!problemProgress.p4.solved && !problemProgress.p4.usedHint && (
              <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Köməksiz həllə +5 bonus xal</span>
                <button
                  type="button"
                  onClick={() => revealHint('p4')}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>İpucu göstər</span>
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* SUB-TAB 2: 11-QUESTION KNOWLEDGE QUIZ */}
      {state.quizSubTab === 'test' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {/* Question progress strip */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-indigo-600">
                Sual {state.quizIndex + 1} / {QUIZ_QUESTIONS.length} · {currentQ.topic}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="navigation" aria-label="Sual nömrələri">
                {QUIZ_QUESTIONS.map((q, idx) => {
                  const ans = state.quizAnswers[q.id];
                  const isCurrent = idx === state.quizIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      aria-label={`Sual ${idx + 1}`}
                      onClick={() => onChange((prev) => ({ ...prev, quizIndex: idx }))}
                      className={`font-mono-num h-8 w-8 rounded-lg border text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : ans?.isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : ans && !ans.isCorrect
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={resetQuizOnly}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sınağı yenilə</span>
            </button>
          </div>

          {/* Active Question Card */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              {currentQ.question}
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentQ.options.map((opt) => {
                const isSelected = currentAnswer?.selectedId === opt.id;
                const isRightOption = opt.id === currentQ.correctId;
                const showCorrect = currentAnswer?.isCorrect && isRightOption;
                const showWrong = isSelected && currentAnswer && !currentAnswer.isCorrect;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectQuizOption(opt.id)}
                    className={`rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                      showCorrect
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                        : showWrong
                        ? 'border-amber-400 bg-amber-50 text-amber-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    <span className="font-mono-num mr-2 font-bold text-indigo-700">
                      {opt.id}){' '}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Guiding hint on wrong answer (gentle, non-scolding) */}
            {currentAnswer && !currentAnswer.isCorrect && (
              <div
                className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950"
                data-testid="quiz-hint"
              >
                <div className="flex items-start gap-2.5">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-amber-900">Yönləndirici ipucu — bir də yoxla:</p>
                    <p className="mt-1 leading-relaxed">{currentQ.wrongHint}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Explanation on correct answer */}
            {currentAnswer?.isCorrect && (
              <div
                className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-950"
                data-testid="quiz-explanation"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-emerald-900">Əla, düzgün cavab!</p>
                    <p className="mt-1 leading-relaxed">{currentQ.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Summary Banner when all 11 answered correctly */}
            {quizCompleted && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
                <p className="font-bold text-indigo-900">
                  Təbriklər! 11 sualın hamısını düzgün cavablandırdın!
                </p>
                <p className="mt-1">
                  Ən uzun ardıcıllığın: <strong className="font-mono-num">{state.quizBestStreak}</strong> ·
                  Maddənin sıxlığı mövzusunu əla mənimsədin.
                </p>
              </div>
            )}

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={state.quizIndex === 0}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    quizIndex: Math.max(0, prev.quizIndex - 1),
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Əvvəlki</span>
              </button>

              <button
                type="button"
                disabled={state.quizIndex === QUIZ_QUESTIONS.length - 1}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    quizIndex: Math.min(QUIZ_QUESTIONS.length - 1, prev.quizIndex + 1),
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Növbəti sual</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
