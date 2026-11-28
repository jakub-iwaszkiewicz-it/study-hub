'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  Eye,
  FileText,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AttemptRecord,
  SkillNode,
  SourceOriginType,
  StudyQuestion,
} from '@/lib/types';
import {
  AnswerEvaluationOutcome,
  evaluateStudyAnswer,
} from '@/lib/study-engine';
import { MathFormula, MathText } from './MathFormula';

interface QuestionWorkspaceProps {
  question: StudyQuestion;
  skillNode?: SkillNode;
  draftValue: string;
  onDraftChange: (questionId: string, val: string) => void;
  onRecordAttempt: (attempt: AttemptRecord) => void;
  onOpenCitation: (sourceId: string, pageNumber: number) => void;
  onSelectQuestion: (question: StudyQuestion) => void;
  onTriggerVerifySkill: (baseQuestion: StudyQuestion) => void;
  onTriggerFiveMinuteMinimum?: () => void;
  isVerificationMode?: boolean;
  hideConceptGuide?: boolean;
}

function formatOriginLabel(origin: SourceOriginType): string {
  switch (origin) {
    case 'FROM_MATERIALS':
      return 'Z MATERIAŁÓW';
    case 'GENERATED_FROM_MATERIALS':
      return 'WYGENEROWANE NA PODSTAWIE MATERIAŁÓW';
    case 'EXTRA_EXPLANATION':
      return 'DODATKOWE OBJAŚNIENIE';
  }
}

export function QuestionWorkspace({
  question,
  skillNode,
  draftValue,
  onDraftChange,
  onRecordAttempt,
  onOpenCitation,
  onTriggerVerifySkill,
  onTriggerFiveMinuteMinimum,
  isVerificationMode = false,
  hideConceptGuide = false,
}: QuestionWorkspaceProps) {
  const [userInput, setUserInput] = useState<string>(
    draftValue || question.starterCode || ''
  );
  const [unlockedHints, setUnlockedHints] = useState<number>(0);
  const [showNextStep, setShowNextStep] = useState<boolean>(false);
  const [showSimpler, setShowSimpler] = useState<boolean>(false);
  const [showStuck, setShowStuck] = useState<boolean>(false);
  const [revealedSolution, setRevealedSolution] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<AnswerEvaluationOutcome | null>(null);
  const [hasAttemptedOnce, setHasAttemptedOnce] = useState<boolean>(false);
  const [traceScratchpad, setTraceScratchpad] = useState<Record<string, string>>({});
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [aiTutorNotes, setAiTutorNotes] = useState<string[] | null>(null);
  const [aiTutorLoading] = useState<boolean>(false);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [showTheoryPanel, setShowTheoryPanel] = useState<boolean>(false);

  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    startTimeRef.current = Date.now();
  }, [question.id]);

  const handleInputChange = (val: string) => {
    setUserInput(val);
    onDraftChange(question.id, val);
  };

  const handleInsertSymbol = (snippet: string) => {
    const next = userInput ? `${userInput}${snippet}` : snippet;
    handleInputChange(next);
  };

  const handleSubmit = (answeredDontKnow = false) => {
    if (!answeredDontKnow && !userInput.trim()) {
      return;
    }
    const durationSec = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const totalAssistanceCount =
      unlockedHints +
      (showNextStep ? 1 : 0) +
      (showStuck ? 1 : 0) + (showSimpler ? 1 : 0) + (showTheoryPanel ? 1 : 0) + (hasAttemptedOnce ? 1 : 0);

    const outcome = evaluateStudyAnswer({
      question,
      userAnswer: userInput,
      durationSec,
      usedHintsCount: totalAssistanceCount,
      revealedSolution,
      answeredDontKnow,
    });

    setEvaluation(outcome);
    setHasAttemptedOnce(true);

    const record: AttemptRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      questionId: question.id,
      subject: question.subject,
      skillId: question.skillId,
      timestamp: new Date().toISOString(),
      isCorrect: outcome.isCorrect,
      answeredDontKnow,
      usedHintsCount: totalAssistanceCount,
      revealedSolution,
      durationSec,
      userAnswer: answeredDontKnow ? 'NIE WIEM' : userInput,
      isIndependentSuccess: outcome.isIndependentSuccess,
      isVerificationCheck: isVerificationMode,
      isSimulation: false,
      errorDiagnosis: outcome.errorDiagnosis,
    };

    onRecordAttempt(record);
  };

  const handleSpeakExplanation = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const textToRead = `${question.title}. ${question.simplerExplanation}. Najczęstszy błąd: ${question.commonMistake}`;
    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = 'pl-PL';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleAskAiSimpler = async () => {
    setShowSimpler(true);
    if (aiTutorNotes || aiTutorLoading) return;
    setAiTutorNotes([question.simplerExplanation]);
    setAiStatusNote('Tryb lokalny: wbudowane wyjaśnienie, bez połączenia z AI.');
  };

  const codeLines = (userInput || '').split('\n');

  return (
    <div className="space-y-6">
      {/* Optional Collapsible Concept Guide for the Skill */}
      {!hideConceptGuide && skillNode && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {skillNode.chapter} · Priorytet {skillNode.priority}
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {skillNode.code}: {skillNode.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowTheoryPanel((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {showTheoryPanel
                ? 'Ukryj pigułkę teorii i wzorzec'
                : 'Pokaż teorię i przykład krok po kroku'}
            </button>
          </div>

          {showTheoryPanel && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4 text-sm">
              {skillNode.amConceptGuide && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        PO CO?{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {skillNode.amConceptGuide.whyNeeded}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        CO OZNACZA?{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {skillNode.amConceptGuide.whatItMeans}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        JAK ROZPOZNAĆ ZADANIE?{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {skillNode.amConceptGuide.howToRecognize}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      ALGORYTM KROK PO KROKU:
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {skillNode.amConceptGuide.stepByStepAlgorithm.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="md:col-span-2 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      PRZYKŁAD WSPÓLNIE:
                    </div>
                    <MathFormula
                      latex={skillNode.amConceptGuide.workedExampleLatex}
                      block
                    />
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {skillNode.amConceptGuide.workedExampleExplanation}
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-300 pt-1">
                      <strong>NAJCZĘSTSZY BŁĄD:</strong>{' '}
                      {skillNode.amConceptGuide.commonMistake}
                    </p>
                  </div>
                </div>
              )}

              {skillNode.ppjConceptGuide && (
                <div className="space-y-3">
                  <p className="text-slate-700 dark:text-slate-300">
                    {skillNode.ppjConceptGuide.summary}
                  </p>
                  <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto border border-slate-800">
                    {skillNode.ppjConceptGuide.syntaxPattern}
                  </pre>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <strong className="text-slate-900 dark:text-white">
                        Wskazówka Dry-Run:{' '}
                      </strong>
                      <span className="text-slate-600 dark:text-slate-300">
                        {skillNode.ppjConceptGuide.dryRunTip}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                      <strong className="text-amber-900 dark:text-amber-200">
                        Najczęstsza pułapka:{' '}
                      </strong>
                      <span className="text-amber-800 dark:text-amber-300">
                        {skillNode.ppjConceptGuide.commonTrap}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Question Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        {/* Top Metadata & Citation Row */}
        <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {question.subject}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ formatOriginLabel(question.citation.origin) }</span>
            {isVerificationMode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  TRYB „SPRAWDŹ, CZY UMIESZ” (BEZ PODPOWIEDZI)
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() =>
                onOpenCitation(
                  question.citation.sourceId,
                  question.citation.pageNumber
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
              title="Otwórz oryginalną stronę dokumentu źródłowego"
            >
              <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                Źródło: {question.citation.filename} · str.{' '}
                {question.citation.pageNumber}
                {question.citation.taskNumber
                  ? ` (${question.citation.taskNumber})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSpeakExplanation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={
                isSpeaking ? 'Zatrzymaj odsłuch' : 'Odsłuchaj wyjaśnienie głosowo'
              }
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-red-500" />
                  <span>Zatrzymaj głos</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Odsłuchaj</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Title & Prompt */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            TERAZ TY — ROZWIĄŻ SAMODZIELNIE:
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {question.title}
          </h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <MathText text={question.prompt} />
          </p>
        </div>

        {/* Code Snippet for PPJ */}
        {question.codeSnippet && (
          <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>Main.java</span>
              <span>Analiza statyczna / Dry-Run</span>
            </div>
            <pre className="p-4 text-xs sm:text-sm font-mono text-slate-100 overflow-x-auto leading-relaxed">
              {question.codeSnippet
                .split('\n')
                .map((line, idx) => `${String(idx + 1).padStart(2, ' ')} | ${line}`)
                .join('\n')}
            </pre>
          </div>
        )}

        {/* Interactive Variable Trace Table for PPJ WHAT_WILL_IT_PRINT */}
        {question.variableTrace && question.variableTrace.length > 0 && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Interaktywna tabela śledzenia zmiennych (Dry-Run — Twój brudnopis):
              </span>
              <span className="text-xs text-slate-500">
                Zapisz pośrednie wartości zmiennych przed wpisaniem końcowego wyniku
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Krok wykonania</th>
                    <th className="py-2 px-3">Twoje notatki stanu zmiennych</th>
                    <th className="py-2 pl-3">Stan zweryfikowany (po próbie)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {question.variableTrace.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                        {row.stepLabel}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={traceScratchpad[String(idx)] ?? ''}
                          onChange={(e) =>
                            setTraceScratchpad((prev) => ({
                              ...prev,
                              [String(idx)]: e.target.value,
                            }))
                          }
                          placeholder="np. i=0, t[1]=3"
                          aria-label={`Notatka zmiennych dla kroku ${row.stepLabel}`}
                          className="w-full max-w-xs px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                        />
                      </td>
                      <td className="py-2 pl-3 text-slate-600 dark:text-slate-400">
                        {hasAttemptedOnce || revealedSolution ? (
                          <span>
                            {Object.entries(row.variables)
                              .map(([k, v]) => `${k}=${v}`)
                              .join(', ')}
                            {row.consoleOutput
                              ? ` → Konsola: "${row.consoleOutput}"`
                              : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">
                            Ukryte do czasu próby
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* KaTeX Formula Display for AM */}
        {question.latexFormula && (
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
            <MathFormula latex={question.latexFormula} block />
            {question.domainConditionLatex && (
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                <span>Warunek dziedziny / uwagi o znaku:</span>
                <MathFormula latex={question.domainConditionLatex} />
              </div>
            )}
          </div>
        )}

        {/* Answer Input Area */}
        <div className="space-y-3">
          {question.options && question.options.length > 0 ? (
            <div className="space-y-2" role="radiogroup" aria-label={question.title}>
              {question.options.map((opt, idx) => {
                const isSelected = userInput === opt;
                const looksLikeLatex =
                  question.subject === 'AM' &&
                  !opt.includes('Funkcja ');
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleInputChange(opt)}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-slate-900 dark:text-white font-medium'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-xs text-slate-400">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {looksLikeLatex ? (
                        <MathFormula latex={opt} />
                      ) : (
                        <span>{opt}</span>
                      )}
                    </span>
                    {isSelected && (
                      <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                        Wybrano
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : question.format === 'WRITE_FROM_SCRATCH' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <label htmlFor={`editor-${question.id}`} className="font-medium">
                  Edytor kodu JAVA (monospaced, numeracja linii, autozapis):
                </label>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  OCENA KRYTERIALNA / BEZ URUCHOMIENIA
                </span>
              </div>
              <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs overflow-hidden">
                <div
                  aria-hidden="true"
                  className="py-3 px-2.5 bg-slate-900 text-slate-500 select-none text-right border-r border-slate-800 leading-relaxed"
                >
                  {codeLines.map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  id={`editor-${question.id}`}
                  rows={Math.max(8, codeLines.length + 1)}
                  value={userInput}
                  onChange={(e) => handleInputChange(e.target.value)}
                  spellCheck={false}
                  className="w-full p-3 bg-transparent text-slate-100 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                  placeholder="// Wpisz kod Java tutaj..."
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor={`input-${question.id}`}
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {question.subject === 'AM'
                  ? 'Twoja odpowiedź (liczba, przedział lub zapis LaTeX — literówki w odstępach są ignorowane):'
                  : 'Wpisz dokładny wynik wypisany na konsoli:'}
              </label>

              {question.subject === 'AM' && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { label: 'ułamek a/b', val: '\\frac{a}{b}' },
                    { label: '√x', val: '\\sqrt{x}' },
                    { label: 'e^{-6}', val: 'e^{-6}' },
                    { label: '∪ (suma)', val: ' \\cup ' },
                    { label: '∞', val: '\\infty' },
                    { label: 'ln(x)', val: '\\ln(x)' },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleInsertSymbol(btn.val)}
                      className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-mono bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}

              <input
                id={`input-${question.id}`}
                type="text"
                value={userInput}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit(false);
                  }
                }}
                placeholder={
                  question.subject === 'AM'
                    ? 'np. 3 lub e^{-6} lub (-2, -1) u (-1, 3]'
                    : 'np. YES lub 4 3 0 -2'
                }
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />

              {question.subject === 'AM' && userInput.trim().length > 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span>Podgląd wzoru:</span>
                  <MathFormula latex={userInput} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
            >
              Sprawdź odpowiedź
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="px-3.5 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Nie wiem (zdiagnozuj lukę)
            </button>

            <button
              type="button"
              onClick={() => onTriggerVerifySkill(question)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sprawdź, czy umiesz (nowy wariant)</span>
            </button>
          </div>

          {onTriggerFiveMinuteMinimum && (
            <button
              type="button"
              onClick={onTriggerFiveMinuteMinimum}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Nie mam siły (Minimum 5 min)
            </button>
          )}
        </div>

        {/* Support & Graduated Hints Bar (Disabled in Verification Mode) */}
        {!isVerificationMode && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setUnlockedHints((h) => Math.min(3, h + 1))}
                disabled={unlockedHints >= 3}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {unlockedHints === 0
                    ? 'Wskazówka 1: Co sprawdzić'
                    : unlockedHints === 1
                    ? 'Wskazówka 2: Jaka reguła'
                    : unlockedHints === 2
                    ? 'Wskazówka 3: Pierwszy krok'
                    : 'Wszystkie 3 wskazówki odkryte'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowNextStep(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                <span>Pokaż tylko następny krok</span>
              </button>

              <button
                type="button"
                onClick={handleAskAiSimpler}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                <span>Wyjaśnij prościej</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStuck(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Compass className="w-3.5 h-3.5 text-emerald-500" />
                <span>Utknąłem (prostszy przypadek)</span>
              </button>

              <button
                type="button"
                onClick={() => setRevealedSolution(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pełne rozwiązanie (nie zalicza samodzielności)</span>
              </button>
            </div>

            {/* Displayed Hints */}
            {unlockedHints > 0 && (
              <div className="space-y-2">
                {question.hints.slice(0, unlockedHints).map((hintText, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <strong className="text-amber-900 dark:text-amber-300">
                      WSKAZÓWKA {idx + 1}:{' '}
                    </strong>
                    <MathText text={hintText} />
                  </div>
                ))}
              </div>
            )}

            {showNextStep && (
              <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs text-slate-800 dark:text-slate-200">
                <strong className="text-blue-900 dark:text-blue-300">
                  POJEDYNCZY NASTĘPNY KROK:{' '}
                </strong>
                <MathText text={question.nextStepOnly} />
              </div>
            )}

            {showStuck && (
              <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs text-slate-800 dark:text-slate-200">
                <strong className="text-emerald-900 dark:text-emerald-300">
                  UTKNĄŁEM — PROSTSZA ANALOGIA:{' '}
                </strong>
                <MathText text={question.stuckAnalogy} />
              </div>
            )}

            {showSimpler && (
              <div className="p-3.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div>
                  <strong className="text-slate-900 dark:text-white">
                    WYJAŚNIENIE PROSTYMI SŁOWAMI (DODATKOWE OBJAŚNIENIE):{' '}
                  </strong>
                  <MathText text={question.simplerExplanation} />
                </div>
                {aiTutorLoading && (
                  <div className="text-slate-500">
                    Generowanie dodatkowego rozbicia kroków przez model Gemini...
                  </div>
                )}
                {aiTutorNotes && aiTutorNotes.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-700">
                    {aiTutorNotes.map((step, i) => (
                      <li key={i}>
                        <MathText text={step} />
                      </li>
                    ))}
                  </ul>
                )}
                {aiStatusNote && (
                  <div className="text-[11px] text-slate-500 font-mono">
                    {aiStatusNote}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Evaluation Result Banner */}
        {evaluation && (
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              evaluation.isCorrect
                ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/70'
                : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70'
            }`}
          >
            <div className="flex items-start gap-3">
              {evaluation.isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {evaluation.isCorrect
                    ? evaluation.isIndependentSuccess
                      ? 'Zadanie rozwiązane samodzielnie!'
                      : 'Poprawna odpowiedź (ze wsparciem)'
                    : 'Spróbuj innej metody'}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {evaluation.feedbackMessage}
                </p>
              </div>
            </div>

            {/* Java Rubric Breakdown */}
            {evaluation.rubricResult && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold">
                    {evaluation.rubricResult.evaluationLabel}
                  </span>
                  <span>
                    Punkty kryterialne: {evaluation.rubricResult.earnedPoints} /{' '}
                    {evaluation.rubricResult.maxPoints}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {evaluation.rubricResult.criteriaResults.map((item) => (
                    <div
                      key={item.criterion.id}
                      className="flex items-start gap-2 text-xs"
                    >
                      <span
                        className={`font-mono font-bold ${
                          item.matched
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {item.matched ? '[ZALICZONO]' : '[BRAK]'}
                      </span>
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {item.criterion.label}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {' '}
                          — {item.criterion.explanation}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
              <strong>Najczęstsza pułapka w tym typie zadań:</strong>{' '}
              <MathText text={question.commonMistake} />
            </div>
          </div>
        )}

        {/* Full Solution Box */}
        {revealedSolution && (
          <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-500" />
                PEŁNE ROZWIĄZANIE WZORCOWE
              </span>
              <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                Odsłonięcie rozwiązania nie liczy się jako samodzielnie opanowana umiejętność
              </span>
            </div>
            <div className="text-xs sm:text-sm whitespace-pre-line text-slate-800 dark:text-slate-200 leading-relaxed font-mono">
              <MathText text={question.fullSolution} />
            </div>
            {question.fullSolutionLatex && (
              <div className="p-3 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <MathFormula latex={question.fullSolutionLatex} block />
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onTriggerVerifySkill(question)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Teraz rozwiąż analogiczny wariant samodzielnie</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
