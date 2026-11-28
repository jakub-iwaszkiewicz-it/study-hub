'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  AttemptRecord,
  ErrorDiagnosisType,
  SubjectId,
} from '@/lib/types';
import { SKILL_NODES } from '@/lib/curriculum';
import { QUESTION_BANK } from '@/lib/question-bank';
import {
  computeSkillMasteries,
  evaluateStudyAnswer,
} from '@/lib/study-engine';
import { MathFormula, MathText } from './MathFormula';

interface DiagnosticViewProps {
  attempts: AttemptRecord[];
  onRecordBatchAttempts: (newAttempts: AttemptRecord[]) => void;
  onOpenCitation: (sourceId: string, pageNumber: number) => void;
  onJumpToStudySkill: (subject: SubjectId, skillId: string) => void;
}

const QUESTIONS_PER_PAGE = 3;

function getDiagnosisCategoryLabel(cat: ErrorDiagnosisType): string {
  switch (cat) {
    case 'LACK_OF_BASICS':
      return 'Brak podstaw („Nie wiem”)';
    case 'CALCULATION_OR_SYNTAX_ERROR':
      return 'Błąd rachunkowy / składniowy';
    case 'PROCESS_MISUNDERSTANDING':
      return 'Nierozumienie procesu / pułapki';
    case 'TOO_SLOW':
      return 'Zbyt wolne tempo pod presją czasu';
    case 'RANDOM_GUESS':
      return 'Przypadkowy strzał (< 4 s)';
  }
}

export function DiagnosticView({
  attempts,
  onRecordBatchAttempts,
  onOpenCitation,
  onJumpToStudySkill,
}: DiagnosticViewProps) {
  const [activeSessionSubject, setActiveSessionSubject] =
    useState<SubjectId>('PPJ');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [responses, setResponses] = useState<
    Record<string, { answer: string; dontKnow: boolean; updatedAt: number }>
  >({});
  const [sessionSubmitted, setSessionSubmitted] = useState<boolean>(false);
  const sessionStartTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    sessionStartTimeRef.current = Date.now();
  }, []);

  const sessionQuestions = useMemo(() => {
    return QUESTION_BANK.filter(
      (q) => q.subject === activeSessionSubject && q.isDiagnostic
    ).slice(0, 12);
  }, [activeSessionSubject]);

  const totalPages = Math.ceil(sessionQuestions.length / QUESTIONS_PER_PAGE);
  const currentSlice = sessionQuestions.slice(
    pageIndex * QUESTIONS_PER_PAGE,
    (pageIndex + 1) * QUESTIONS_PER_PAGE
  );

  const handleSelectSubject = (subj: SubjectId) => {
    setActiveSessionSubject(subj);
    setPageIndex(0);
    setResponses({});
    setSessionSubmitted(false);
    sessionStartTimeRef.current = Date.now();
  };

  const handleSetAnswer = (qId: string, answer: string, dontKnow: boolean) => {
    setResponses((prev) => ({
      ...prev,
      [qId]: { answer, dontKnow, updatedAt: Date.now() },
    }));
  };

  const handleFinishDiagnostic = () => {
    const nowIso = new Date().toISOString();
    const startMs = sessionStartTimeRef.current || Date.now() - 30000;
    const totalElapsedSec = Math.max(
      12,
      Math.round((Date.now() - startMs) / 1000)
    );
    const avgSecPerQ = Math.max(
      2,
      Math.round(totalElapsedSec / sessionQuestions.length)
    );

    const newRecords: AttemptRecord[] = sessionQuestions.map((q) => {
      const entry = responses[q.id];
      const answeredDontKnow =
        !entry || entry.dontKnow || entry.answer.trim() === '';
      const userAnswer = answeredDontKnow ? 'NIE WIEM' : entry.answer;

      const evalOut = evaluateStudyAnswer({
        question: q,
        userAnswer,
        durationSec: avgSecPerQ,
        usedHintsCount: 0,
        revealedSolution: false,
        answeredDontKnow,
      });

      return {
        id: `diag-${q.id}-${Date.now()}`,
        questionId: q.id,
        subject: q.subject,
        skillId: q.skillId,
        timestamp: nowIso,
        isCorrect: evalOut.isCorrect,
        answeredDontKnow,
        usedHintsCount: 0,
        revealedSolution: false,
        durationSec: avgSecPerQ,
        userAnswer,
        isIndependentSuccess: evalOut.isIndependentSuccess,
        isVerificationCheck: true,
        isSimulation: false,
        errorDiagnosis: evalOut.errorDiagnosis,
      };
    });

    onRecordBatchAttempts(newRecords);
    setSessionSubmitted(true);
  };

  const ppjMasteries = useMemo(
    () => computeSkillMasteries(attempts, 'PPJ'),
    [attempts]
  );
  const amMasteries = useMemo(
    () => computeSkillMasteries(attempts, 'AM'),
    [attempts]
  );

  const subjectAttempts = useMemo(
    () => attempts.filter((a) => a.subject === activeSessionSubject),
    [attempts, activeSessionSubject]
  );

  const errorBreakdown = useMemo(() => {
    const counts = new Map<ErrorDiagnosisType, number>();
    for (const a of subjectAttempts) {
      if (a.errorDiagnosis) {
        counts.set(a.errorDiagnosis, (counts.get(a.errorDiagnosis) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [subjectAttempts]);

  const answeredCount = sessionQuestions.filter((q) => {
    const r = responses[q.id];
    return r && (r.dontKnow || r.answer.trim().length > 0);
  }).length;

  return (
    <div className="space-y-6">
      {/* Header & Session Switcher */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Krótki Test Diagnostyczny (Mapa Umiejętności PPJ + AM)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Dwie sesje po 12 reprezentatywnych pytań (po 3 zadania na ekran). Zaznacz „NIE WIEM” zamiast zgadywać — poprawne odpowiedzi poznasz po wystawieniu diagnozy.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleSelectSubject('PPJ')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                activeSessionSubject === 'PPJ'
                  ? 'bg-[#0000FF] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sesja 1: Diagnoza PPJ (12 pytań)
            </button>
            <button
              type="button"
              onClick={() => handleSelectSubject('AM')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                activeSessionSubject === 'AM'
                  ? 'bg-[#0000FF] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sesja 2: Diagnoza AM (12 pytań)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          <span>
            Postęp wypełnienia sesji {activeSessionSubject}:{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {answeredCount} / {sessionQuestions.length}
            </strong>
          </span>
          <span>
            Ekran {pageIndex + 1} z {totalPages}
          </span>
        </div>
      </div>

      {/* Active Diagnostic Questions (3 per page, no answers leaked before submit) */}
      {!sessionSubmitted ? (
        <div className="space-y-4">
          {currentSlice.map((q, idx) => {
            const globalIdx = pageIndex * QUESTIONS_PER_PAGE + idx + 1;
            const currentResp = responses[q.id];
            const isDontKnow = currentResp?.dontKnow === true;
            const currentVal = currentResp?.answer ?? '';

            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                    Pytanie {globalIdx} / {sessionQuestions.length} · {q.subject}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCitation(q.citation.sourceId, q.citation.pageNumber)
                    }
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {q.citation.filename} (str. {q.citation.pageNumber})
                    </span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {q.title}
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    <MathText text={q.prompt} />
                  </p>
                </div>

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
                      const selected = !isDontKnow && currentVal === opt;
                      const isLatex =
                        q.subject === 'AM' &&
                        (opt.includes('\\') || opt.includes('^'));
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleSetAnswer(q.id, opt, false)}
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-slate-900 dark:text-white font-semibold'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isLatex ? <MathFormula latex={opt} /> : opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      value={isDontKnow ? '' : currentVal}
                      onChange={(e) => handleSetAnswer(q.id, e.target.value, false)}
                      placeholder="Wpisz odpowiedź lub wybierz „NIE WIEM” poniżej..."
                      aria-label={`Odpowiedź na pytanie ${globalIdx}`}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => handleSetAnswer(q.id, '', true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      isDontKnow
                        ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 font-semibold'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    NIE WIEM (zaznacz lukę podstawową bez zgadywania)
                  </button>

                  {isDontKnow && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                      Zapisano: NIE WIEM
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Pagination & Finish Controls */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <button
              type="button"
              disabled={pageIndex === 0}
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Poprzednie 3 pytania
            </button>

            <div className="flex items-center gap-2.5">
              {pageIndex < totalPages - 1 ? (
                <button
                  type="button"
                  onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                >
                  <span>Następne 3 pytania</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleFinishDiagnostic}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Zakończ i oblicz Mapę Umiejętności {activeSessionSubject}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Sesja diagnostyczna {activeSessionSubject} zakończona — Mapa Umiejętności została zaktualizowana!
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Poniżej widzisz rozkład umiejętności oraz profil przyczyn błędów bez oceniania Cię etykietami. Kliknij dowolny dział, aby przejść bezpośrednio do treningu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSessionSubmitted(false);
              setPageIndex(0);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Powtórz sesję {activeSessionSubject}</span>
          </button>
        </div>
      )}

      {/* Diagnostic Error Profile & Skill Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PPJ Skill Map */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Mapa Umiejętności PPJ (Java)
            </h2>
            <span className="text-xs font-mono text-slate-500">8 węzłów P1–P2</span>
          </div>
          <div className="space-y-2.5">
            {SKILL_NODES.filter((s) => s.subject === 'PPJ').map((node) => {
              const m = ppjMasteries.find((x) => x.skillId === node.id);
              const status = m?.masteryLevel ?? 'UNDIAGNOSED';
              return (
                <div
                  key={node.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {node.code}: {node.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Priorytet {node.priority} · Samodzielne zaliczenia:{' '}
                      {m?.independentSuccessCount ?? 0} / {m?.independentAttemptCount ?? 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        status === 'SOLID_INDEPENDENT'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : status === 'DEVELOPING'
                          ? 'text-blue-600 dark:text-blue-400'
                          : status === 'CRITICAL_GAP'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {status === 'SOLID_INDEPENDENT'
                        ? 'OPANOWANE'
                        : status === 'DEVELOPING'
                        ? 'W TRAKCIE'
                        : status === 'CRITICAL_GAP'
                        ? 'LUKA DO TRENINGU'
                        : 'DO DIAGNOZY'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToStudySkill('PPJ', node.id)}
                      className="p-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={`Trenuj ${node.code}`}
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AM Skill Map */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Mapa Umiejętności AM (Analiza Matematyczna)
            </h2>
            <span className="text-xs font-mono text-slate-500">9 węzłów W0–W5</span>
          </div>
          <div className="space-y-2.5">
            {SKILL_NODES.filter((s) => s.subject === 'AM').map((node) => {
              const m = amMasteries.find((x) => x.skillId === node.id);
              const status = m?.masteryLevel ?? 'UNDIAGNOSED';
              return (
                <div
                  key={node.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {node.code}: {node.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Priorytet {node.priority} · Samodzielne zaliczenia:{' '}
                      {m?.independentSuccessCount ?? 0} / {m?.independentAttemptCount ?? 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        status === 'SOLID_INDEPENDENT'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : status === 'DEVELOPING'
                          ? 'text-blue-600 dark:text-blue-400'
                          : status === 'CRITICAL_GAP'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {status === 'SOLID_INDEPENDENT'
                        ? 'OPANOWANE'
                        : status === 'DEVELOPING'
                        ? 'W TRAKCIE'
                        : status === 'CRITICAL_GAP'
                        ? 'LUKA DO TRENINGU'
                        : 'DO DIAGNOZY'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToStudySkill('AM', node.id)}
                      className="p-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={`Trenuj ${node.code}`}
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Diagnosed Error Types Profile */}
      {errorBreakdown.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Zdiagnozowany profil trudności ({activeSessionSubject}):
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {errorBreakdown.map(([cat, count]) => (
              <div
                key={cat}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between"
              >
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  {getDiagnosisCategoryLabel(cat)}
                </span>
                <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                  {count}x
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
