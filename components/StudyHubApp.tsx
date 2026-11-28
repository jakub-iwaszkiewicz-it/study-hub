'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Download,
  Eye,
  FileArchive,
  FileText,
  FolderArchive,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sigma,
  Sun,
  Timer,
  Upload,
} from 'lucide-react';
import {
  AttemptRecord,
  PersistedAppState,
  StudyQuestion,
  SubjectId,
  UserSettings,
} from '@/lib/types';
import { SKILL_NODES } from '@/lib/curriculum';
import { QUESTION_BANK } from '@/lib/question-bank';
import {
  calculateDaysUntilExam,
  computeSkillMasteries,
  computeSubjectReadiness,
  findVariantQuestion,
  generateDailyStudyPlan,
  getWarsawDateString,
} from '@/lib/study-engine';
import {
  buildReferenceMaterialsZipUint8Array,
  parseAndValidateMaterialsZip,
} from '@/lib/zip-importer';
import {
  DEFAULT_APP_STATE,
  exportProgressJson,
  loadPersistedState,
  savePersistedState,
  validateAndMergeImportedProgress,
} from '@/lib/storage';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { QuestionWorkspace } from './QuestionWorkspace';
import { SourcesView } from './SourcesView';
import { DiagnosticView } from './DiagnosticView';
import { SimulationView } from './SimulationView';
import { MathFormula, MathText } from './MathFormula';

export type NavTabId =
  | 'START'
  | 'STUDY_PPJ'
  | 'STUDY_AM'
  | 'MISTAKES'
  | 'SIMULATION'
  | 'SOURCES'
  | 'DIAGNOSTIC'
  | 'PLAN'
  | 'READINESS'
  | 'SETTINGS';

export function StudyHubApp() {
  const [appState, setAppState] = useState<PersistedAppState>(DEFAULT_APP_STATE);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<NavTabId>('START');

  // Study selection state
  const [selectedPpjSkillId, setSelectedPpjSkillId] =
    useState<string>('ppj-skill-1');
  const [selectedAmSkillId, setSelectedAmSkillId] =
    useState<string>('am-skill-1');
  const [activePpjQuestionId, setActivePpjQuestionId] =
    useState<string>('ppj-q-101');
  const [activeAmQuestionId, setActiveAmQuestionId] =
    useState<string>('am-q-201');
  const [isVerifyMode, setIsVerifyMode] = useState<boolean>(false);
  const [fiveMinModeBanner, setFiveMinModeBanner] = useState<boolean>(false);

  // ZIP Import status
  const [isImportingZip, setIsImportingZip] = useState<boolean>(false);
  const [importProgressMsg, setImportProgressMsg] = useState<string>('');
  const [importPercent, setImportPercent] = useState<number>(0);
  const [importError, setImportError] = useState<string | null>(null);
  const [isStartDragOver, setIsStartDragOver] = useState<boolean>(false);

  // Document Preview Modal state
  const [previewDoc, setPreviewDoc] = useState<{
    sourceId: string | null;
    pageNumber: number;
  }>({ sourceId: null, pageNumber: 1 });

  // Settings / JSON status
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [amDateDraft, setAmDateDraft] = useState<string>('');

  // Load state from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadPersistedState().then((loaded) => {
      if (!mounted) return;
      setAppState(loaded);
      setAmDateDraft(loaded.settings.amExamDate ?? '');
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Synchronize theme class on <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    if (appState.settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [appState.settings.theme]);

  // Persist state whenever appState changes after hydration
  useEffect(() => {
    if (!isHydrated) return;
    savePersistedState(appState);
  }, [appState, isHydrated]);

  const currentWarsawDateStr = useMemo(() => getWarsawDateString(), []);
  const daysUntilPpj = useMemo(
    () =>
      calculateDaysUntilExam(currentWarsawDateStr, appState.settings.ppjExamDate),
    [currentWarsawDateStr, appState.settings.ppjExamDate]
  );
  const daysUntilAm = useMemo(
    () =>
      calculateDaysUntilExam(currentWarsawDateStr, appState.settings.amExamDate),
    [currentWarsawDateStr, appState.settings.amExamDate]
  );

  const updateSettings = (partial: Partial<UserSettings>) => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const handleRecordAttempt = (attempt: AttemptRecord) => {
    setAppState((prev) => ({
      ...prev,
      attempts: [...prev.attempts, attempt],
    }));
  };

  const handleRecordBatchAttempts = (newAttempts: AttemptRecord[]) => {
    setAppState((prev) => ({
      ...prev,
      attempts: [...prev.attempts, ...newAttempts],
    }));
  };

  const handleDraftChange = (questionId: string, val: string) => {
    setAppState((prev) => ({
      ...prev,
      draftAnswers: {
        ...prev.draftAnswers,
        [questionId]: val,
      },
    }));
  };

  const handleImportZipBytes = async (bytes: ArrayBuffer | Uint8Array) => {
    setIsImportingZip(true);
    setImportError(null);
    setImportProgressMsg('Inicjalizacja odczytu archiwum...');
    setImportPercent(5);
    try {
      const result = await parseAndValidateMaterialsZip(
        bytes,
        (msg, pct) => {
          setImportProgressMsg(msg);
          setImportPercent(pct);
        }
      );

      setAppState((prev) => ({
        ...prev,
        corpusStats: result.stats,
        materials: result.materials,
        contentIndex: result.contentIndex,
      }));
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Nie udało się zaimportować archiwum ZIP.'
      );
    } finally {
      setIsImportingZip(false);
    }
  };

  const handleUploadZipFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setImportError('Wybierz plik z rozszerzeniem .zip.');
      return;
    }
    if (file.size > 256 * 1024) { setImportError('Limit pakietu demonstracyjnego: 256 KiB.'); return; }
    const buf = await file.arrayBuffer();
    await handleImportZipBytes(buf);
  };

  const handleLoadReferenceZip = async () => {
    setIsImportingZip(true);
    setImportError(null);
    setImportProgressMsg('Generowanie i weryfikacja pakietu 17 notatek PPJ + AM...');
    setImportPercent(10);
    try {
      const zipBytes = await buildReferenceMaterialsZipUint8Array();
      await handleImportZipBytes(zipBytes);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Błąd wczytywania pakietu.'
      );
      setIsImportingZip(false);
    }
  };

  const ppjReadiness = useMemo(
    () => computeSubjectReadiness('PPJ', appState.attempts),
    [appState.attempts]
  );
  const amReadiness = useMemo(
    () => computeSubjectReadiness('AM', appState.attempts),
    [appState.attempts]
  );

  const studyPlan = useMemo(
    () =>
      generateDailyStudyPlan(
        appState.settings,
        appState.attempts,
        currentWarsawDateStr
      ),
    [appState.settings, appState.attempts, currentWarsawDateStr]
  );

  const allQuestions = useMemo(
    () => [...QUESTION_BANK, ...appState.aiGeneratedQuestions],
    [appState.aiGeneratedQuestions]
  );

  const ppjSkillQuestions = useMemo(
    () =>
      allQuestions.filter(
        (q) => q.subject === 'PPJ' && q.skillId === selectedPpjSkillId
      ),
    [allQuestions, selectedPpjSkillId]
  );

  const amSkillQuestions = useMemo(
    () =>
      allQuestions.filter(
        (q) => q.subject === 'AM' && q.skillId === selectedAmSkillId
      ),
    [allQuestions, selectedAmSkillId]
  );

  const currentPpjQuestion = useMemo(
    () =>
      allQuestions.find((q) => q.id === activePpjQuestionId) ??
      ppjSkillQuestions[0] ??
      allQuestions.find((q) => q.subject === 'PPJ')!,
    [allQuestions, activePpjQuestionId, ppjSkillQuestions]
  );

  const currentAmQuestion = useMemo(
    () =>
      allQuestions.find((q) => q.id === activeAmQuestionId) ??
      amSkillQuestions[0] ??
      allQuestions.find((q) => q.subject === 'AM')!,
    [allQuestions, activeAmQuestionId, amSkillQuestions]
  );

  const failedAttempts = useMemo(() => {
    const map = new Map<string, AttemptRecord>();
    for (const att of appState.attempts) {
      if (!att.isIndependentSuccess) {
        map.set(att.questionId, att);
      } else {
        // If later solved independently, remove from active mistakes
        map.delete(att.questionId);
      }
    }
    return Array.from(map.values()).reverse();
  }, [appState.attempts]);

  // Accessibility dynamic container classes
  const fontSizeClass =
    appState.settings.fontSize === 'xlarge'
      ? 'text-lg'
      : appState.settings.fontSize === 'large'
      ? 'text-base'
      : 'text-sm';

  const lineHeightClass =
    appState.settings.lineHeight === 'loose'
      ? 'leading-loose'
      : appState.settings.lineHeight === 'relaxed'
      ? 'leading-relaxed'
      : 'leading-normal';

  const containerWidthClass =
    appState.settings.textWidth === 'narrow'
      ? 'max-w-4xl'
      : appState.settings.textWidth === 'wide'
      ? 'max-w-7xl'
      : 'max-w-6xl';

  return (
    <div
      className={`min-h-screen transition-colors ${
        appState.settings.highContrast
          ? 'bg-white dark:bg-black text-black dark:text-white'
          : 'bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100'
      } ${fontSizeClass} ${lineHeightClass}`}
    >
      {/* Top Bar following 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('START')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 text-left"
          >
            JAKEN STUDY HUB
          </button>

          {/* Zone 2: 5 concise single-line navigation links (hidden in Focus Mode) */}
          {!appState.settings.focusMode && (
            <nav
              aria-label="Główna nawigacja"
              className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {[
                { id: 'START', label: 'Start' },
                { id: 'STUDY_PPJ', label: 'Nauka PPJ' },
                { id: 'STUDY_AM', label: 'Nauka AM' },
                { id: 'SIMULATION', label: 'Symulacje' },
                { id: 'SOURCES', label: 'Materiały' },
              ].map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id as NavTabId)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    activeTab === nav.id
                      ? 'border-[#0000FF] text-slate-900 dark:text-white font-semibold'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {nav.label}
                </button>
              ))}
            </nav>
          )}

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                updateSettings({ focusMode: !appState.settings.focusMode })
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                appState.settings.focusMode
                  ? 'bg-[#0000FF] text-white'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
              }`}
            >
              {appState.settings.focusMode
                ? 'Wyjdź z koncentracji'
                : 'Tryb koncentracji'}
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Workspace Toolbar (Hidden in Focus Mode) */}
      {!appState.settings.focusMode && (
        <div className="border-b border-slate-200 dark:border-slate-800/70 bg-slate-100/70 dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4 overflow-x-auto">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'START', label: 'Panel Główny' },
                { id: 'DIAGNOSTIC', label: 'Diagnoza (2x12)' },
                { id: 'STUDY_PPJ', label: 'Nauka PPJ' },
                { id: 'STUDY_AM', label: 'Nauka AM' },
                { id: 'PLAN', label: 'Plan Dzienny' },
                {
                  id: 'MISTAKES',
                  label: `Moje Błędy (${failedAttempts.length})`,
                },
                { id: 'SIMULATION', label: 'Próbne Kolokwium' },
                { id: 'READINESS', label: 'Gotowość' },
                {
                  id: 'SOURCES',
                  label: `Materiały (${appState.corpusStats.totalOriginalSources}/17)`,
                },
                { id: 'SETTINGS', label: 'Ustawienia' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as NavTabId)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === item.id
                      ? 'bg-[#0000FF] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Warszawa: {currentWarsawDateStr}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    theme: appState.settings.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label="Przełącz motyw jasny / ciemny"
                className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                {appState.settings.theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className={`${containerWidthClass} mx-auto px-4 sm:px-6 py-6 space-y-6`}>
        {fiveMinModeBanner && (
          <div className="p-4 rounded-xl border border-blue-400 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 flex items-center justify-between gap-4 flex-wrap text-xs">
            <div>
              <strong className="text-blue-900 dark:text-blue-200">
                Tryb „Nie mam siły” — 5-minutowe minimum aktywne:
              </strong>{' '}
              <span className="text-slate-700 dark:text-slate-300">
                Zrób dziś tylko 1 zadanie samodzielne i 1 krótką powtórkę bez presji i bez kar. Każda samodzielna próba buduje gotowość.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFiveMinModeBanner(false)}
              className="px-3 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-medium"
            >
              Zamknij komunikat
            </button>
          </div>
        )}

        {/* ==================================================================
            VIEW 1: START (ONBOARDING, TIME/ENERGY, ZIP IMPORT, 6 CORE ACTIONS)
           ================================================================== */}
        {activeTab === 'START' && (
          <div className="space-y-6">
            {/* Dates & Session Pace Bar */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    NIEZALEŻNY PROTOTYP EDUKACYJNY · STREFA EUROPE/WARSAW:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {currentWarsawDateStr}
                    </strong>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Przygotowanie do Kolokwiów: PPJ (Java) oraz AM (Analiza Matematyczna)
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                    Gotowość mierzona wyłącznie <strong>samodzielnie rozwiązanymi zadaniami</strong> bez podpowiedzi. Krótkie bloki tekstu, śledzenie zmiennych krok po kroku i natychmiastowa weryfikacja ze źródłem.
                  </p>
                </div>

                {/* Exam Countdown Status */}
                <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      1. Kolokwium PPJ (Java)
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      <input aria-label="Termin PPJ" type="date" value={appState.settings.ppjExamDate} onChange={e=>updateSettings({ppjExamDate:e.target.value})} className="bg-transparent max-w-full" />
                    </div>
                    <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                      {daysUntilPpj !== null
                        ? daysUntilPpj >= 0
                          ? `Pozostało: ${daysUntilPpj} dni`
                          : `Termin minął (${Math.abs(daysUntilPpj)} dni temu)`
                        : 'Brak daty'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Kolokwium AM (Analiza Matematyczna)
                    </div>
                    <div
                      data-testid="am-exam-date-status"
                      className="text-sm font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5"
                    >
                      {appState.settings.amExamDate
                        ? appState.settings.amExamDate
                        : 'BRAK POTWIERDZONEJ DATY'}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <input
                        type="date"
                        value={amDateDraft}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAmDateDraft(v);
                          updateSettings({ amExamDate: v || null });
                        }}
                        aria-label="Wpisz potwierdzoną datę kolokwium AM"
                        className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono"
                      />
                      {appState.settings.amExamDate && (
                        <button
                          type="button"
                          onClick={() => {
                            setAmDateDraft('');
                            updateSettings({ amExamDate: null });
                          }}
                          className="text-[11px] text-slate-500 hover:text-red-500"
                        >
                          Wyczyść
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Time & Energy Selectors (Section 5 requirement) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    1. Ile masz teraz czasu na sesję?
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {([15, 25, 45] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => updateSettings({ sessionMinutes: mins })}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          appState.settings.sessionMinutes === mins
                            ? 'bg-[#0000FF] border-[#0000FF] text-white'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        MAM {mins} MIN
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    2. Jak oceniasz dzisiejszą energię? (dostosowuje tempo, nie zmienia kryteriów)
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {[
                      { id: 'LOW', label: 'CZUJĘ SIĘ: NISKA ENERGIA' },
                      { id: 'MEDIUM', label: 'ŚREDNIA ENERGIA' },
                      { id: 'HIGH', label: 'WYSOKA ENERGIA' },
                    ].map((en) => (
                      <button
                        key={en.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            energyLevel: en.id as UserSettings['energyLevel'],
                          })
                        }
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          appState.settings.energyLevel === en.id
                            ? 'bg-[#0000FF] border-[#0000FF] text-white'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {en.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Prominent ZIP Import Panel on First Screen (Section 2 requirement) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsStartDragOver(true);
              }}
              onDragLeave={() => setIsStartDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsStartDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleUploadZipFile(f);
              }}
              className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
                isStartDragOver
                  ? 'border-[#0000FF] bg-blue-50/40 dark:bg-blue-950/30'
                  : appState.corpusStats.isImported
                  ? 'border-emerald-300 dark:border-emerald-900/70 bg-white dark:bg-slate-900'
                  : 'border-blue-400 dark:border-blue-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3.5">
                  <FolderArchive className="w-8 h-8 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {appState.corpusStats.isImported
                        ? `Zaimportowano korpus: ${appState.corpusStats.ppjSourcesCount} źródeł PPJ, ${appState.corpusStats.amSourcesCount} źródeł AM (${appState.corpusStats.totalOriginalSources} oryginałów), ${appState.corpusStats.indexedPagesCount} notatek, ${appState.corpusStats.nestedJavaCount} pliki JAVA z zagnieżdżonych ZIP-ów`
                        : 'Archiwum źródeł: study-hub-demo.zip (nie wczytano — przeciągnij pakiet demonstracyjny lub zaimportuj poniżej)'}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {appState.corpusStats.isImported
                        ? 'Korpus zapisany lokalnie w IndexedDB. Wszystkie przypisy w zadaniach otwierają właściwe strony dokumentów.'
                        : 'Aplikacja nie udaje, że materiały są wczytane przed importem. Wybierz niezmodyfikowany pakiet demonstracyjny lub załaduj wbudowany pakiet (17 notatek demonstracyjnych).'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>IMPORTUJ MATERIAŁY PPJ + AM</span>
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadZipFile(f);
                      }}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleLoadReferenceZip}
                    disabled={isImportingZip}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FileArchive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Wczytaj pakiet ZIP (17 notatek demonstracyjnych)</span>
                  </button>
                </div>
              </div>

              {isImportingZip && (
                <div className="mt-3 text-xs font-mono text-blue-600 dark:text-blue-400">
                  {importProgressMsg} ({importPercent}%)
                </div>
              )}

              {importError && (
                <div className="mt-3 text-xs text-red-600 dark:text-red-400 font-medium">
                  {importError}
                </div>
              )}
            </div>

            {/* 6 Focused Start Actions (Section 8: KONTYNUUJ, DZISIAJ: PPJ, DZISIAJ: AM, MOJE BŁĘDY, PRÓBNE KOLOKWIUM, MATERIAŁY) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* 1. KONTYNUUJ */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                    SZYBKI START · {appState.settings.sessionMinutes} MIN
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    KONTYNUUJ
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {appState.attempts.length === 0
                      ? 'Zacznij od krótkiego testu diagnostycznego (12 pytań PPJ + 12 AM) lub przejdź do ostatniego zadania.'
                      : `Kontynuuj naukę od ostatniego działu (wykonano dotąd ${appState.attempts.length} prób).`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab(
                        appState.attempts.length === 0 ? 'DIAGNOSTIC' : 'STUDY_PPJ'
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {appState.attempts.length === 0
                        ? 'KONTYNUUJ (Test Diagnostyczny)'
                        : 'KONTYNUUJ NAUKĘ'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 2. DZISIAJ: PPJ */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                    PODSTAWY PROGRAMOWANIA W JAVIE · DEMO
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    DZISIAJ: PPJ
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Śledzik zmiennych Dry-Run, literały 2/8/16, pętle z gwiazdkami, tablice 1D/2D i edytor kodu JAVA.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('STUDY_PPJ')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>DZISIAJ: PPJ (Rozpocznij sesję)</span>
                </button>
              </div>

              {/* 3. DZISIAJ: AM */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    ANALIZA MATEMATYCZNA · W0–W5 / Z00–Z09
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    DZISIAJ: AM
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Dziedziny, granice ciągów i funkcji, pochodne, reguła de l’Hospitala, wzór Taylora, ekstrema i całki (KaTeX).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('STUDY_AM')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
                >
                  <Sigma className="w-3.5 h-3.5" />
                  <span>DZISIAJ: AM (Rozpocznij sesję)</span>
                </button>
              </div>

              {/* 4. MOJE BŁĘDY */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                    POWTÓRKI AKTYWNE · DO ODTWORZENIA: {failedAttempts.length}
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    MOJE BŁĘDY
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Rejestr zadań z błędem lub użytymi podpowiedziami — powtarzaj w nowych, analogicznych wariantach.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('MISTAKES')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>MOJE BŁĘDY ({failedAttempts.length})</span>
                </button>
              </div>

              {/* 5. PRÓBNE KOLOKWIUM */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-slate-500">
                    TRYB Z TIMEREM BEZ PODPOWIEDZI
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    PRÓBNE KOLOKWIUM
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Symulacja PPJ (15 min teoria 4 pkt + 45 min pisemne 3+3 pkt) oraz arkusze tematyczne i mieszane AM.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('SIMULATION')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>PRÓBNE KOLOKWIUM</span>
                </button>
              </div>

              {/* 6. MATERIAŁY */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-slate-500">
                    INDEKS ŹRÓDEŁ ({appState.corpusStats.totalOriginalSources}/17 PLIKÓW)
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    MATERIAŁY
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Przeglądaj 8 notatek Java i 9 notatek matematycznych, bez dokumentów uczelnianych.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('SOURCES')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>NOTATKI DEMONSTRACYJNE</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
            VIEW 2: NAUKA PPJ (HIERARCHY + INTERACTIVE WORKSPACE)
           ================================================================== */}
        {activeTab === 'STUDY_PPJ' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {!appState.settings.focusMode && (
              <aside className="order-2 lg:order-1 lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Mapa Wiedzy PPJ (Java)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Od fundamentów kompilacji i literałów do tablic 2D i pułapek Dry-Run.
                  </p>
                </div>

                <div className="space-y-1.5">
                  {SKILL_NODES.filter((s) => s.subject === 'PPJ').map((node) => {
                    const isSelected = selectedPpjSkillId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          setSelectedPpjSkillId(node.id);
                          setIsVerifyMode(false);
                          const firstQ = allQuestions.find(
                            (q) => q.subject === 'PPJ' && q.skillId === node.id
                          );
                          if (firstQ) setActivePpjQuestionId(firstQ.id);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-slate-900 dark:text-white font-semibold'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-blue-600 dark:text-blue-400">
                            {node.code}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {node.priority}
                          </span>
                        </div>
                        <div className="mt-0.5 line-clamp-1">{node.title}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Question Switcher within Skill */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Zadania w wybranym dziale ({ppjSkillQuestions.length}):
                  </div>
                  <div className="space-y-1">
                    {ppjSkillQuestions.map((q, idx) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setActivePpjQuestionId(q.id);
                          setIsVerifyMode(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded text-xs transition-colors ${
                          currentPpjQuestion.id === q.id
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Zad. {idx + 1}: {q.title}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            )}

            <div
              className={`order-1 lg:order-2 ${
                appState.settings.focusMode ? 'lg:col-span-12' : 'lg:col-span-8'
              }`}
            >
              <QuestionWorkspace
                key={currentPpjQuestion.id}
                question={currentPpjQuestion}
                skillNode={SKILL_NODES.find((s) => s.id === currentPpjQuestion.skillId)}
                draftValue={appState.draftAnswers[currentPpjQuestion.id] ?? ''}
                onDraftChange={handleDraftChange}
                onRecordAttempt={handleRecordAttempt}
                onOpenCitation={(sourceId, pageNumber) =>
                  setPreviewDoc({ sourceId, pageNumber })
                }
                onSelectQuestion={(q) => {
                  setActivePpjQuestionId(q.id);
                  setIsVerifyMode(false);
                }}
                onTriggerVerifySkill={(baseQ) => {
                  const variant = findVariantQuestion(baseQ, allQuestions);
                  setActivePpjQuestionId(variant.id);
                  setIsVerifyMode(true);
                }}
                onTriggerFiveMinuteMinimum={() => setFiveMinModeBanner(true)}
                isVerificationMode={isVerifyMode}
              />
            </div>
          </div>
        )}

        {/* ==================================================================
            VIEW 3: NAUKA AM (HIERARCHY + KATEX MATH WORKSPACE)
           ================================================================== */}
        {activeTab === 'STUDY_AM' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {!appState.settings.focusMode && (
              <aside className="order-2 lg:order-1 lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Mapa Wiedzy AM (Analiza Matematyczna)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rozdziały W0–W5 oraz zadania Z00–Z09 z pełnym renderowaniem wzorów KaTeX.
                  </p>
                </div>

                <div className="space-y-1.5">
                  {SKILL_NODES.filter((s) => s.subject === 'AM').map((node) => {
                    const isSelected = selectedAmSkillId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          setSelectedAmSkillId(node.id);
                          setIsVerifyMode(false);
                          const firstQ = allQuestions.find(
                            (q) => q.subject === 'AM' && q.skillId === node.id
                          );
                          if (firstQ) setActiveAmQuestionId(firstQ.id);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 text-slate-900 dark:text-white font-semibold'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-emerald-600 dark:text-emerald-400">
                            {node.code}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {node.priority}
                          </span>
                        </div>
                        <div className="mt-0.5 line-clamp-1">{node.title}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Zadania w wybranym dziale ({amSkillQuestions.length}):
                  </div>
                  <div className="space-y-1">
                    {amSkillQuestions.map((q, idx) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setActiveAmQuestionId(q.id);
                          setIsVerifyMode(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded text-xs transition-colors ${
                          currentAmQuestion.id === q.id
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Zad. {idx + 1}: {q.title}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            )}

            <div
              className={`order-1 lg:order-2 ${
                appState.settings.focusMode ? 'lg:col-span-12' : 'lg:col-span-8'
              }`}
            >
              <QuestionWorkspace
                key={currentAmQuestion.id}
                question={currentAmQuestion}
                skillNode={SKILL_NODES.find((s) => s.id === currentAmQuestion.skillId)}
                draftValue={appState.draftAnswers[currentAmQuestion.id] ?? ''}
                onDraftChange={handleDraftChange}
                onRecordAttempt={handleRecordAttempt}
                onOpenCitation={(sourceId, pageNumber) =>
                  setPreviewDoc({ sourceId, pageNumber })
                }
                onSelectQuestion={(q) => {
                  setActiveAmQuestionId(q.id);
                  setIsVerifyMode(false);
                }}
                onTriggerVerifySkill={(baseQ) => {
                  const variant = findVariantQuestion(baseQ, allQuestions);
                  setActiveAmQuestionId(variant.id);
                  setIsVerifyMode(true);
                }}
                onTriggerFiveMinuteMinimum={() => setFiveMinModeBanner(true)}
                isVerificationMode={isVerifyMode}
              />
            </div>
          </div>
        )}

        {/* ==================================================================
            VIEW 4: ŹRÓDŁA (MATERIAŁY)
           ================================================================== */}
        {activeTab === 'SOURCES' && (
          <SourcesView
            corpusStats={appState.corpusStats}
            materials={appState.materials}
            contentIndex={appState.contentIndex}
            isImporting={isImportingZip}
            importProgressMsg={importProgressMsg}
            importPercent={importPercent}
            importError={importError}
            onUploadZipFile={handleUploadZipFile}
            onLoadReferenceArchive={handleLoadReferenceZip}
            onOpenPreview={(sourceId, pageNumber) =>
              setPreviewDoc({ sourceId, pageNumber })
            }
          />
        )}

        {/* ==================================================================
            VIEW 5: DIAGNOZA
           ================================================================== */}
        {activeTab === 'DIAGNOSTIC' && (
          <DiagnosticView
            attempts={appState.attempts}
            onRecordBatchAttempts={handleRecordBatchAttempts}
            onOpenCitation={(sourceId, pageNumber) =>
              setPreviewDoc({ sourceId, pageNumber })
            }
            onJumpToStudySkill={(subj, skillId) => {
              if (subj === 'PPJ') {
                setSelectedPpjSkillId(skillId);
                const q = allQuestions.find(
                  (x) => x.subject === 'PPJ' && x.skillId === skillId
                );
                if (q) setActivePpjQuestionId(q.id);
                setActiveTab('STUDY_PPJ');
              } else {
                setSelectedAmSkillId(skillId);
                const q = allQuestions.find(
                  (x) => x.subject === 'AM' && x.skillId === skillId
                );
                if (q) setActiveAmQuestionId(q.id);
                setActiveTab('STUDY_AM');
              }
            }}
          />
        )}

        {/* ==================================================================
            VIEW 6: PLAN PRZYGOTOWAŃ
           ================================================================== */}
        {activeTab === 'PLAN' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                    Dynamiczny Plan Przygotowań (Kolejność P1 → P2 → P3)
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Harmonogram nie przekracza zadeklarowanego czasu sesji ({appState.settings.sessionMinutes} min/dzień). Dzień przed kolokwium jest zarezerwowany wyłącznie na powtórkę błędów.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => updateSettings({ priorityMode: 'EQUAL' })}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                      appState.settings.priorityMode === 'EQUAL'
                        ? 'bg-[#0000FF] text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    RÓWNO PPJ I AM
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ priorityMode: 'WEAKEST_FIRST' })}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                      appState.settings.priorityMode === 'WEAKEST_FIRST'
                        ? 'bg-[#0000FF] text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    NAJSŁABSZY PRZEDMIOT
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span>Termin 1. Kolokwium PPJ:</span>
                  <strong className="font-mono">
                    {appState.settings.ppjExamDate || 'Brak daty'} (
                    {daysUntilPpj !== null ? `${daysUntilPpj} dni` : 'brak'})
                  </strong>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span>Termin Kolokwium AM:</span>
                  <strong className="font-mono text-amber-600 dark:text-amber-400">
                    {appState.settings.amExamDate
                      ? `${appState.settings.amExamDate} (${daysUntilAm} dni)`
                      : 'BRAK POTWIERDZONEJ DATY'}
                  </strong>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {studyPlan.map((session) => (
                <div
                  key={session.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4 flex-wrap"
                >
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {session.dateStr}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          session.subject === 'PPJ'
                            ? 'text-blue-600 dark:text-blue-400 font-semibold'
                            : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        }
                      >
                        {session.subject}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Priorytet {session.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span>Szacowany czas: {session.estimatedMinutes} min</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {session.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <strong>Warunek ukończenia:</strong> {session.completionCondition}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const skillId = session.skillIds[0];
                      if (session.isPreExamReview) {
                        setActiveTab('MISTAKES');
                        return;
                      }
                      if (session.subject === 'PPJ') {
                        setSelectedPpjSkillId(skillId);
                        setActiveTab('STUDY_PPJ');
                      } else {
                        setSelectedAmSkillId(skillId);
                        setActiveTab('STUDY_AM');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Realizuj sesję</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================
            VIEW 7: MOJE BŁĘDY (ACTIVE RECALL WITH VARIANT PROBLEMS)
           ================================================================== */}
        {activeTab === 'MISTAKES' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Moje Błędy i Powtórki Aktywne ({failedAttempts.length})
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Każda niepoprawna próba lub zadanie rozwiązane przy użyciu podpowiedzi trafia do kolejki powtórek. Aby zaliczyć umiejętność, rozwiąż analogiczny wariant zadania bez podpowiedzi.
              </p>
            </div>

            {failedAttempts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <div className="text-base font-semibold text-slate-900 dark:text-white">
                  Brak nierozwiązanych błędów w kolejce powtórek
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Gdy popełnisz błąd lub skorzystasz ze wskazówki w modułach Nauka PPJ, Nauka AM lub Diagnoza, zadanie pojawi się tutaj z nowym wariantem do przećwiczenia.
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('STUDY_PPJ')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0000FF] text-white"
                  >
                    Przejdź do zadań PPJ
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('STUDY_AM')}
                    className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700"
                  >
                    Przejdź do zadań AM
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {failedAttempts.map((att) => {
                  const q = allQuestions.find((x) => x.id === att.questionId);
                  if (!q) return null;
                  return (
                    <div
                      key={att.id}
                      data-testid="mistake-item"
                      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-900 p-5 flex items-start justify-between gap-4 flex-wrap"
                    >
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            {att.subject}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Twoja odpowiedź: {att.userAnswer || '(brak)'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Użyte wskazówki: {att.usedHintsCount}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {q.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          <strong>Najczęstsza pułapka:</strong>{' '}
                          <MathText text={q.commonMistake} />
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const variant = findVariantQuestion(q, allQuestions);
                            if (q.subject === 'PPJ') {
                              setSelectedPpjSkillId(variant.skillId);
                              setActivePpjQuestionId(variant.id);
                              setIsVerifyMode(true);
                              setActiveTab('STUDY_PPJ');
                            } else {
                              setSelectedAmSkillId(variant.skillId);
                              setActiveAmQuestionId(variant.id);
                              setIsVerifyMode(true);
                              setActiveTab('STUDY_AM');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Powtórz w nowym wariancie (bez podpowiedzi)</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================================================================
            VIEW 8: PRÓBNE KOLOKWIA
           ================================================================== */}
        {activeTab === 'SIMULATION' && (
          <SimulationView
            settings={appState.settings}
            onUpdateSettings={updateSettings}
            onRecordBatchAttempts={handleRecordBatchAttempts}
            onOpenCitation={(sourceId, pageNumber) =>
              setPreviewDoc({ sourceId, pageNumber })
            }
          />
        )}

        {/* ==================================================================
            VIEW 9: GOTOWOŚĆ (HONEST METRICS SEPARATED BY PPJ & AM)
           ================================================================== */}
        {activeTab === 'READINESS' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Rzetelna Ocena Gotowości (PPJ oraz AM oddzielnie)
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Wskaźnik procentowy uwzględnia wyłącznie <strong>samodzielne próby bez podpowiedzi</strong>. Przy małej liczbie prób system uczciwie wyświetla „ZA MAŁO DANYCH” zamiast zmyślonej dokładności. Żaden wskaźnik 100% nie stanowi gwarancji zdania.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[ppjReadiness, amReadiness].map((rep) => (
                <div
                  key={rep.subject}
                  data-testid={`readiness-card-${rep.subject}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-slate-500">
                        PRZEDMIOT: {rep.subject}
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {rep.subject === 'PPJ'
                          ? 'Podstawy Programowania w Javie (PPJ)'
                          : 'Analiza Matematyczna (AM)'}
                      </h2>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded border ${
                        rep.confidenceLabel === 'ZA MAŁO DANYCH'
                          ? 'border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/30'
                          : 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30'
                      }`}
                    >
                      Pewność danych: {rep.confidenceLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <div className="text-[11px] text-slate-500">
                        Skuteczność bez podpowiedzi
                      </div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {rep.independentAccuracyPercent !== null
                          ? `${rep.independentAccuracyPercent}%`
                          : 'ZA MAŁO DANYCH'}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <div className="text-[11px] text-slate-500">
                        Pokrycie działów
                      </div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {rep.topicCoveragePercent}%
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                      <div className="text-[11px] text-slate-500">
                        Średnie tempo
                      </div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {rep.averageDurationSec > 0
                          ? `${rep.averageDurationSec} s / zad.`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span>Samodzielne poprawne próby / wszystkie samodzielne:</span>
                      <strong className="font-mono">
                        {rep.independentSuccesses} / {rep.independentAttempts} (łącznie prób:{' '}
                        {rep.totalAttempts})
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Ostatnia samodzielna próba:</span>
                      <strong className="font-mono">
                        {rep.lastIndependentAttemptAt
                          ? rep.lastIndependentAttemptAt.slice(0, 16).replace('T', ' ')
                          : 'Brak samodzielnej próby'}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Nierozwiązane błędy w kolejce:</span>
                      <strong className="font-mono">{rep.unresolvedMistakesCount}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================
            VIEW 10: USTAWIENIA (ACCESSIBILITY, DATES, JSON EXPORT/IMPORT)
           ================================================================== */}
        {activeTab === 'SETTINGS' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Ustawienia Dostępności, Terminów i Kopii Zapasowej (JSON)
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Dostosuj rozmiar czcionki, interlinię, szerokość kolumny i kontrast pod komfort czytania. Eksportuj lub zaimportuj swoje postępy w formacie JSON.
                </p>
              </div>

              {/* Typography & Contrast Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold">
                    Rozmiar tekstu:
                  </label>
                  <div className="flex gap-2">
                    {[
                      { id: 'normal', label: 'Standardowy' },
                      { id: 'large', label: 'Powiększony' },
                      { id: 'xlarge', label: 'Bardzo duży' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            fontSize: opt.id as UserSettings['fontSize'],
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          appState.settings.fontSize === opt.id
                            ? 'bg-[#0000FF] text-white border-[#0000FF]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold">
                    Interlinia (odstępy między wierszami):
                  </label>
                  <div className="flex gap-2">
                    {[
                      { id: 'normal', label: 'Zwykła' },
                      { id: 'relaxed', label: 'Luźna' },
                      { id: 'loose', label: 'Maksymalna' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            lineHeight: opt.id as UserSettings['lineHeight'],
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          appState.settings.lineHeight === opt.id
                            ? 'bg-[#0000FF] text-white border-[#0000FF]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold">
                    Szerokość szpalty tekstu:
                  </label>
                  <div className="flex gap-2">
                    {[
                      { id: 'narrow', label: 'Wąska (skupienie)' },
                      { id: 'normal', label: 'Standardowa' },
                      { id: 'wide', label: 'Szeroka' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            textWidth: opt.id as UserSettings['textWidth'],
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          appState.settings.textWidth === opt.id
                            ? 'bg-[#0000FF] text-white border-[#0000FF]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Theme & High Contrast */}
              <div className="flex items-center gap-4 flex-wrap pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      theme: appState.settings.theme === 'dark' ? 'light' : 'dark',
                    })
                  }
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
                >
                  Motyw: {appState.settings.theme === 'dark' ? 'Ciemny (Grafit)' : 'Jasny'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      highContrast: !appState.settings.highContrast,
                    })
                  }
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
                >
                  Wysoki kontrast: {appState.settings.highContrast ? 'WŁĄCZONY' : 'WYŁĄCZONY'}
                </button>
              </div>

              {/* Export / Import Progress JSON */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kopia zapasowa postępów (IndexedDB ↔ JSON)
                </h2>
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const jsonStr = exportProgressJson(appState);
                      const blob = new Blob([jsonStr], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `pjatk-study-hub-postepy-${currentWarsawDateStr}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      setSettingsFeedback('Wyeksportowano postępy do pliku JSON.');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0000FF] text-white hover:bg-blue-700 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>EKSPORTUJ POSTĘPY (JSON)</span>
                  </button>

                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>IMPORTUJ POSTĘPY (JSON)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          if (f.size > 1024 * 1024) throw new Error("Limit pliku JSON: 1 MiB.");
                          const txt = await f.text();
                          const merged = validateAndMergeImportedProgress(
                            appState,
                            txt
                          );
                          setAppState(merged);
                          setSettingsFeedback(
                            'Pomyślnie zaimportowano postępy z pliku JSON.'
                          );
                        } catch (err) {
                          setSettingsFeedback(
                            err instanceof Error
                              ? err.message
                              : 'Błąd importu JSON.'
                          );
                        }
                      }}
                      className="sr-only"
                    />
                  </label>

                  {!confirmResetOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(true)}
                      className="px-4 py-2.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      Wyczyść historię prób
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAppState((prev) => ({
                            ...prev,
                            attempts: [],
                            draftAnswers: {},
                          }));
                          setConfirmResetOpen(false);
                          setSettingsFeedback('Wyczyszczono historię prób.');
                        }}
                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white"
                      >
                        Potwierdź usunięcie prób
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(false)}
                        className="px-3 py-2 rounded-lg text-xs border border-slate-300 dark:border-slate-700"
                      >
                        Anuluj
                      </button>
                    </div>
                  )}
                </div>

                {settingsFeedback && (
                  <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {settingsFeedback}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Source Document & Page Preview Modal */}
      <DocumentPreviewModal
        sourceId={previewDoc.sourceId}
        initialPage={previewDoc.pageNumber}
        materials={appState.materials}
        contentIndex={appState.contentIndex}
        onClose={() => setPreviewDoc({ sourceId: null, pageNumber: 1 })}
      />
    </div>
  );
}
