'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  AttemptRecord,
  StudyQuestion,
  SubjectId,
  UserSettings,
} from '@/lib/types';
import { QUESTION_BANK } from '@/lib/question-bank';
import { evaluateStudyAnswer } from '@/lib/study-engine';
import { MathFormula, MathText } from './MathFormula';

interface SimulationViewProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onRecordBatchAttempts: (newAttempts: AttemptRecord[]) => void;
  onOpenCitation: (sourceId: string, pageNumber: number) => void;
}

type SimMode =
  | 'PPJ_THEORY'
  | 'PPJ_WRITTEN'
  | 'PPJ_FULL'
  | 'AM_MIXED'
  | 'AM_TOPICAL'
  | 'AM_EXTRA';

export function SimulationView({
  settings,
  onUpdateSettings,
  onRecordBatchAttempts,
  onOpenCitation,
}: SimulationViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('PPJ');
  const [simMode, setSimMode] = useState<SimMode>('PPJ_FULL');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(3600);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const activeQuestions: StudyQuestion[] = useMemo(() => {
    const ppjPool = QUESTION_BANK.filter(
      (q) => q.subject === 'PPJ' && q.mathVerificationStatus === 'VERIFIED'
    );
    const amPool = QUESTION_BANK.filter(
      (q) => q.subject === 'AM' && q.mathVerificationStatus === 'VERIFIED'
    );

    switch (simMode) {
      case 'PPJ_THEORY':
        return ppjPool
          .filter((q) => q.format !== 'WRITE_FROM_SCRATCH')
          .slice(0, 10);
      case 'PPJ_WRITTEN':
        return [
          ...ppjPool.filter((q) => q.format === 'WHAT_WILL_IT_PRINT').slice(0, 2),
          ...ppjPool.filter((q) => q.format === 'WRITE_FROM_SCRATCH').slice(0, 2),
        ];
      case 'PPJ_FULL':
        return [
          ...ppjPool
            .filter((q) => q.format !== 'WRITE_FROM_SCRATCH')
            .slice(0, 10),
          ...ppjPool.filter((q) => q.format === 'WRITE_FROM_SCRATCH').slice(0, 2),
        ];
      case 'AM_TOPICAL':
        return amPool.slice(0, 5);
      case 'AM_MIXED':
        return amPool.slice(0, 8);
      case 'AM_EXTRA':
        return amPool.slice(4, 10);
    }
  }, [simMode]);

  const handleStartSimulation = (mode: SimMode) => {
    setSimMode(mode);
    let minutes = settings.amSimulationMinutes;
    if (mode === 'PPJ_THEORY') minutes = settings.ppjTheoryMinutes;
    else if (mode === 'PPJ_WRITTEN') minutes = settings.ppjWrittenMinutes;
    else if (mode === 'PPJ_FULL')
      minutes = settings.ppjTheoryMinutes + settings.ppjWrittenMinutes;

    const initialAnswers: Record<string, string> = {};
    for (const q of QUESTION_BANK) {
      if (q.starterCode) {
        initialAnswers[q.id] = q.starterCode;
      }
    }
    setAnswers(initialAnswers);
    setRemainingSeconds(Math.max(1, minutes) * 60);
    setIsFinished(false);
    setIsRunning(true);
  };

  const handleFinishSimulation = () => {
    setIsRunning(false);
    setIsFinished(true);

    const nowIso = new Date().toISOString();
    const newRecords: AttemptRecord[] = activeQuestions.map((q) => {
      const userAns = answers[q.id] ?? '';
      const evalOut = evaluateStudyAnswer({
        question: q,
        userAnswer: userAns,
        durationSec: 0,
        usedHintsCount: 0,
        revealedSolution: false,
        answeredDontKnow: userAns.trim() === '',
      });

      return {
        id: `sim-${q.id}-${Date.now()}`,
        questionId: q.id,
        subject: q.subject,
        skillId: q.skillId,
        timestamp: nowIso,
        isCorrect: evalOut.isCorrect,
        answeredDontKnow: userAns.trim() === '',
        usedHintsCount: 0,
        revealedSolution: false,
        durationSec: 0,
        userAnswer: userAns,
        isIndependentSuccess: evalOut.isIndependentSuccess,
        isVerificationCheck: true,
        isSimulation: true,
        errorDiagnosis: evalOut.errorDiagnosis,
      };
    });

    onRecordBatchAttempts(newRecords);
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          // Finish in a separate effect, including recording attempts.
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);
  useEffect(() => { if (isRunning && remainingSeconds === 0) handleFinishSimulation(); }, [isRunning, remainingSeconds]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const resultsSummary = useMemo(() => {
    if (!isFinished) return null;
    const evaluated = activeQuestions.map((q) => {
      const userAns = answers[q.id] ?? '';
      const out = evaluateStudyAnswer({
        question: q,
        userAnswer: userAns,
        durationSec: 0,
        usedHintsCount: 0,
        revealedSolution: false,
        answeredDontKnow: userAns.trim() === '',
      });
      return { question: q, userAns, out };
    });

    const correctCount = evaluated.filter((e) => e.out.isCorrect).length;
    const maxTotalPoints =
      selectedSubject === 'PPJ'
        ? settings.ppjPointsTheory +
          settings.ppjPointsCodeAnalysis +
          settings.ppjPointsProgramming
        : activeQuestions.length * 2;

    const earnedScaled =
      activeQuestions.length > 0
        ? Math.round((correctCount / activeQuestions.length) * maxTotalPoints * 10) /
          10
        : 0;

    return {
      evaluated,
      correctCount,
      totalCount: activeQuestions.length,
      earnedScaled,
      maxTotalPoints,
    };
  }, [isFinished, activeQuestions, answers, selectedSubject, settings]);

  return (
    <div className="space-y-6">
      {/* Header & Subject Switch */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Symulacje Kolokwiów pod Presją Czasu (PPJ + AM)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              W trakcie symulacji wszystkie podpowiedzi są wyłączone. Po zakończeniu otrzymasz rzetelne podsumowanie, wyniki przykładowych zadań i wskazówki.
            </p>
          </div>

          {!isRunning && (
            <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('PPJ');
                  setSimMode('PPJ_FULL');
                  setIsFinished(false);
                }}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                  selectedSubject === 'PPJ'
                    ? 'bg-[#0000FF] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                SYMULACJA PPJ
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('AM');
                  setSimMode('AM_MIXED');
                  setIsFinished(false);
                }}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                  selectedSubject === 'AM'
                    ? 'bg-[#0000FF] text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                SYMULACJA AM
              </button>
            </div>
          )}
        </div>

        {/* Organizational Info Banner for PPJ */}
        {selectedSubject === 'PPJ' && !isRunning && (
          <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 space-y-3 text-xs">
            <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <strong>INFORMACJA ORGANIZACYJNA DO POTWIERDZENIA W TEAMS:</strong>{' '}
                Pierwsze kolokwium PPJ ma łącznie{' '}
                <strong>
                  {settings.ppjPointsTheory +
                    settings.ppjPointsCodeAnalysis +
                    settings.ppjPointsProgramming}{' '}
                  pkt
                </strong>{' '}
                — obejmuje 10 pytań teoretycznych na komputerze przez{' '}
                <strong>{settings.ppjTheoryMinutes} min</strong> ({settings.ppjPointsTheory}{' '}
                pkt) oraz część pisemną trwającą{' '}
                <strong>{settings.ppjWrittenMinutes} min</strong>: analizę wyniku działania
                kodu ({settings.ppjPointsCodeAnalysis} pkt) i zadanie programistyczne (
                {settings.ppjPointsProgramming} pkt). Nie mieszaj tego formatu z późniejszym
                egzaminem semestralnym. Podczas prawdziwego kolokwium użycie AI jest
                całkowicie zabronione.
              </div>
            </div>

            {/* Editable Time & Points Configuration */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-amber-200/70 dark:border-amber-900/50">
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Czas teorii (min):
                </span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={settings.ppjTheoryMinutes}
                  onChange={(e) =>
                    onUpdateSettings({
                      ppjTheoryMinutes: Math.max(5, Number(e.target.value) || 15),
                    })
                  }
                  className="w-full px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Czas pisemny (min):
                </span>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={settings.ppjWrittenMinutes}
                  onChange={(e) =>
                    onUpdateSettings({
                      ppjWrittenMinutes: Math.max(10, Number(e.target.value) || 45),
                    })
                  }
                  className="w-full px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Pkt teoria (dom. 4):
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={settings.ppjPointsTheory}
                  onChange={(e) =>
                    onUpdateSettings({
                      ppjPointsTheory: Math.max(1, Number(e.target.value) || 4),
                    })
                  }
                  className="w-full px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Pkt analiza kodu (dom. 3):
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={settings.ppjPointsCodeAnalysis}
                  onChange={(e) =>
                    onUpdateSettings({
                      ppjPointsCodeAnalysis: Math.max(1, Number(e.target.value) || 3),
                    })
                  }
                  className="w-full px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Pkt programowanie (dom. 3):
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={settings.ppjPointsProgramming}
                  onChange={(e) =>
                    onUpdateSettings({
                      ppjPointsProgramming: Math.max(1, Number(e.target.value) || 3),
                    })
                  }
                  className="w-full px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                />
              </label>
            </div>
          </div>
        )}

        {/* Mode Selection Cards when not running */}
        {!isRunning && !isFinished && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {selectedSubject === 'PPJ' ? (
              <>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                      CZĘŚĆ 1 · {settings.ppjTheoryMinutes} MIN · {settings.ppjPointsTheory} PKT
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Test Teoretyczny na Komputerze (10 pytań)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Szybkie pytania z literałów, systemów 2/8/16, operatorów, krótkiego spięcia i pętli.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('PPJ_THEORY')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Rozpocznij teorię ({settings.ppjTheoryMinutes} min)</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                      CZĘŚĆ 2 · {settings.ppjWrittenMinutes} MIN ·{' '}
                      {settings.ppjPointsCodeAnalysis + settings.ppjPointsProgramming} PKT
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Część Pisemna: Analiza Kodu + Programowanie
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Śledzenie wyniku pętli i tablic ({settings.ppjPointsCodeAnalysis} pkt) oraz pisanie algorytmu od zera ({settings.ppjPointsProgramming} pkt).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('PPJ_WRITTEN')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Rozpocznij część pisemną ({settings.ppjWrittenMinutes} min)</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                      PEŁNA SYMULACJA ·{' '}
                      {settings.ppjTheoryMinutes + settings.ppjWrittenMinutes} MIN ·{' '}
                      {settings.ppjPointsTheory +
                        settings.ppjPointsCodeAnalysis +
                        settings.ppjPointsProgramming}{' '}
                      PKT
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Pełne Próbne Kolokwium 1 PPJ (4+3+3 pkt)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Kompletny arkusz łączący część teoretyczną, analizę Dry-Run oraz pisanie kodu bez podpowiedzi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('PPJ_FULL')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      Uruchom pełne kolokwium (
                      {settings.ppjTheoryMinutes + settings.ppjWrittenMinutes} min)
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="md:col-span-3 flex items-center justify-between gap-4 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
                  <span>
                    Zadaj własny czas odliczania dla symulacji Analizy Matematycznej (minuty):
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={settings.amSimulationMinutes}
                    onChange={(e) =>
                      onUpdateSettings({
                        amSimulationMinutes: Math.max(10, Number(e.target.value) || 45),
                      })
                    }
                    aria-label="Czas trwania symulacji AM w minutach"
                    className="w-24 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                  />
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                      TEST TEMATYCZNY · {settings.amSimulationMinutes} MIN
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Krótki Test: Dziedzina, Granice i Pochodne (W0–W3)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      5 zadań sprawdzających fundamenty rachunku różniczkowego i granic.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('AM_TOPICAL')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start ({settings.amSimulationMinutes} min)</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                      ARKUSZ MIESZANY · {settings.amSimulationMinutes} MIN
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Przekrojowy Arkusz AM (W0–W5, Z00–Z09)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      8 zadań obejmujących granice, asymptoty, de l’Hospitala, Taylora, ekstrema i całki.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('AM_MIXED')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start arkusza mieszanego ({settings.amSimulationMinutes} min)</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-900/70 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-amber-700 dark:text-amber-400">
                      DODATKOWE ĆWICZENIE
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Trening na bazie arkuszy 24-25 AM1 Zaoczne
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Zestaw autorskich przykładów demonstracyjnych, nie oficjalny arkusz.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation('AM_EXTRA')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Rozpocznij dodatkowy zestaw</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Active Simulation Runner */}
      {isRunning && (
        <div className="space-y-5">
          {/* Sticky Timer & Locked Hints Notice */}
          <div className="sticky top-2 z-20 rounded-xl border border-blue-500/60 bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between gap-4 flex-wrap shadow-lg">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-blue-400" />
              <div>
                <div className="text-xs text-slate-400">Pozostały czas symulacji</div>
                <div
                  data-testid="simulation-timer"
                  className="text-lg font-mono font-bold tabular-nums"
                >
                  {formatTimer(remainingSeconds)}
                </div>
              </div>
            </div>

            <div
              data-testid="simulation-hints-locked"
              className="flex items-center gap-2 text-xs text-amber-300 bg-amber-950/60 border border-amber-800/70 px-3 py-1.5 rounded-lg"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Tryb egzaminacyjny: podpowiedzi, kroki i rozwiązania są zablokowane do zakończenia testu
              </span>
            </div>

            <button
              type="button"
              onClick={handleFinishSimulation}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
            >
              Zakończ i oceń kolokwium teraz
            </button>
          </div>

          {/* Questions List */}
          <div className="space-y-4">
            {activeQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    Zadanie {idx + 1} / {activeQuestions.length} · {q.title}
                  </span>
                  <span className="font-mono">
                    {q.format === 'WRITE_FROM_SCRATCH'
                      ? 'Zadanie programistyczne (pisemne)'
                      : 'Zadanie punktowane'}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300">
                  <MathText text={q.prompt} />
                </p>

                {q.codeSnippet && (
                  <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto border border-slate-800">
                    {q.codeSnippet}
                  </pre>
                )}

                {q.latexFormula && (
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <MathFormula latex={q.latexFormula} block />
                  </div>
                )}

                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = answers[q.id] === opt;
                      const isLatex =
                        q.subject === 'AM' &&
                        (opt.includes('\\') || opt.includes('^'));
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-slate-900 dark:text-white font-semibold'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isLatex ? <MathFormula latex={opt} /> : opt}
                        </button>
                      );
                    })}
                  </div>
                ) : q.format === 'WRITE_FROM_SCRATCH' ? (
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                      Edytor JAVA — walidacja kryterialna po zakończeniu (OCENA KRYTERIALNA / BEZ URUCHOMIENIA)
                    </div>
                    <textarea
                      rows={8}
                      value={answers[q.id] ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      aria-label={`Kod rozwiązania dla zadania ${idx + 1}`}
                      className="w-full p-3 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={answers[q.id] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Wpisz swoją odpowiedź..."
                    aria-label={`Odpowiedź do zadania ${idx + 1}`}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results & Remediation Plan after Simulation */}
      {isFinished && resultsSummary && (
        <div
          data-testid="simulation-results-panel"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
        >
          <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                WYNIK SYMULACJI ({selectedSubject})
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Zdobyte punkty: {resultsSummary.earnedScaled} /{' '}
                {resultsSummary.maxTotalPoints} pkt (Poprawne zadania:{' '}
                {resultsSummary.correctCount} / {resultsSummary.totalCount})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pamiętaj: wynik symulacji mierzy samodzielne wykonanie bieżącego zestawu i nie stanowi gwarancji zdania kolokwium.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsFinished(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Wróć do wyboru arkusza</span>
            </button>
          </div>

          {/* Detailed Question Breakdown & Remediation */}
          <div className="space-y-4">
            {resultsSummary.evaluated.map(({ question: q, userAns, out }, i) => (
              <div
                key={q.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  out.isCorrect
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {out.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    )}
                    <span className="text-slate-900 dark:text-white">
                      Zadanie {i + 1}: {q.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCitation(q.citation.sourceId, q.citation.pageNumber)
                    }
                    className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      Źródło: {q.citation.filename} (str. {q.citation.pageNumber})
                    </span>
                  </button>
                </div>

                <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  Twoja odpowiedź: <strong>{userAns || '(brak odpowiedzi)'}</strong> ·
                  Wzorzec: <strong>{q.expectedAnswer}</strong>
                </div>

                {out.rubricResult && (
                  <div className="text-xs font-mono text-amber-700 dark:text-amber-300">
                    {out.rubricResult.evaluationLabel}: zaliczono{' '}
                    {out.rubricResult.earnedPoints} / {out.rubricResult.maxPoints}{' '}
                    kryteriów (sprawdź ręcznie przypadki brzegowe kompilacji).
                  </div>
                )}

                <div className="text-xs text-slate-700 dark:text-slate-300 pt-1">
                  <strong>Wyjaśnienie i plan naprawczy:</strong>{' '}
                  <MathText text={q.fullSolution} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
