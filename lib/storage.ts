import { QUESTION_BANK } from './question-bank';
import { evaluateStudyAnswer } from './study-engine';
import { CorpusStats, PersistedAppState, UserSettings } from './types';

export const CURRENT_SCHEMA_VERSION = 1;
const IDB_NAME = 'jaken_study_hub_db';
const IDB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary_state_v1';
const LOCAL_BACKUP_KEY = 'jaken_study_hub_state_backup_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  hasCompletedOnboarding: false,
  sessionMinutes: 25,
  energyLevel: 'MEDIUM',
  ppjExamDate: '',
  amExamDate: null, // "BRAK POTWIERDZONEJ DATY"
  priorityMode: 'EQUAL',
  theme: 'dark',
  focusMode: false,
  fontSize: 'normal',
  lineHeight: 'relaxed',
  textWidth: 'normal',
  highContrast: false,
  ppjTheoryMinutes: 15,
  ppjWrittenMinutes: 45,
  ppjPointsTheory: 4,
  ppjPointsCodeAnalysis: 3,
  ppjPointsProgramming: 3,
  amSimulationMinutes: 45,
};

export const INITIAL_CORPUS_STATS: CorpusStats = {
  isImported: false,
  importMode: 'NONE',
  importedAt: null,
  totalOriginalSources: 0,
  ppjSourcesCount: 0,
  amSourcesCount: 0,
  indexedPagesCount: 0,
  nestedJavaCount: 0,
  warnings: [],
};

export const DEFAULT_APP_STATE: PersistedAppState = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  settings: DEFAULT_SETTINGS,
  corpusStats: INITIAL_CORPUS_STATS,
  materials: [],
  contentIndex: [],
  attempts: [],
  draftAnswers: {},
  aiGeneratedQuestions: [],
};

function migrateState(raw: Partial<PersistedAppState> | null | undefined): PersistedAppState {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_APP_STATE;
  }
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(raw.settings ?? {}),
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    corpusStats: {
      ...INITIAL_CORPUS_STATS,
      ...(raw.corpusStats ?? {}),
    },
    materials: Array.isArray(raw.materials) ? raw.materials : [],
    contentIndex: Array.isArray(raw.contentIndex) ? raw.contentIndex : [],
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    draftAnswers:
      raw.draftAnswers && typeof raw.draftAnswers === 'object' ? raw.draftAnswers : {},
    aiGeneratedQuestions: Array.isArray(raw.aiGeneratedQuestions)
      ? raw.aiGeneratedQuestions
      : [],
  };
}

function openStudyDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadPersistedState(): Promise<PersistedAppState> {
  if (typeof window === 'undefined') {
    return DEFAULT_APP_STATE;
  }

  try {
    const db = await openStudyDatabase();
    const fromIdb = await new Promise<Partial<PersistedAppState> | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();
    if (fromIdb) {
      return migrateState(fromIdb);
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const rawStr = window.localStorage.getItem(LOCAL_BACKUP_KEY);
    if (rawStr) {
      return migrateState(JSON.parse(rawStr));
    }
  } catch {
    // Ignore parse error
  }

  return DEFAULT_APP_STATE;
}

export async function savePersistedState(state: PersistedAppState): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    // Keep a compact backup in localStorage (excluding contentIndex if needed, or full if fits)
    const compactBackup: PersistedAppState = {
      ...state,
      contentIndex: state.contentIndex.length > 100 ? state.contentIndex.slice(0, 60) : state.contentIndex,
    };
    window.localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(compactBackup));
  } catch {
    // Ignore quota errors on localStorage backup
  }

  try {
    const db = await openStudyDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Already saved compact backup in localStorage
  }
}

export function exportProgressJson(state: PersistedAppState): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Study Hub | JAKEN',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    settings: state.settings,
    attempts: state.attempts,
    draftAnswers: state.draftAnswers,
    aiGeneratedQuestions: state.aiGeneratedQuestions,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateAndMergeImportedProgress(
  currentState: PersistedAppState,
  jsonString: string
): PersistedAppState {
  if (jsonString.length > 1024 * 1024) throw new Error('Limit JSON: 1 MiB.');
  const parsed = JSON.parse(jsonString);
  if (!parsed || parsed.app !== 'Study Hub | JAKEN' || parsed.schemaVersion !== CURRENT_SCHEMA_VERSION || !Array.isArray(parsed.attempts) || parsed.attempts.length > 2000) throw new Error('Nieprawidłowa kopia postępów Study Hub.');
  const seen = new Set<string>();
  const attempts = parsed.attempts.map((a: any) => {
    const q = QUESTION_BANK.find(q => q.id === a?.questionId);
    if (!q || typeof a.id !== 'string' || a.id.length > 100 || seen.has(a.id) || a.subject !== q.subject || a.skillId !== q.skillId || typeof a.timestamp !== 'string' || !Number.isFinite(Date.parse(a.timestamp)) || typeof a.userAnswer !== 'string' || a.userAnswer.length > 10000 || !Number.isFinite(a.durationSec) || a.durationSec < 0 || a.durationSec > 86400 || !Number.isInteger(a.usedHintsCount) || a.usedHintsCount < 0 || a.usedHintsCount > 100 || typeof a.revealedSolution !== 'boolean' || typeof a.answeredDontKnow !== 'boolean') throw new Error('Nieprawidłowy rekord próby.');
    seen.add(a.id);
    const result = evaluateStudyAnswer({question:q,userAnswer:a.userAnswer,durationSec:a.durationSec,usedHintsCount:a.usedHintsCount,revealedSolution:a.revealedSolution,answeredDontKnow:a.answeredDontKnow});
    return {id:a.id,questionId:q.id,subject:q.subject,skillId:q.skillId,timestamp:new Date(a.timestamp).toISOString(),userAnswer:a.userAnswer,durationSec:a.durationSec,usedHintsCount:a.usedHintsCount,revealedSolution:a.revealedSolution,answeredDontKnow:a.answeredDontKnow,isCorrect:result.isCorrect,isIndependentSuccess:result.isIndependentSuccess,errorDiagnosis:result.errorDiagnosis,isVerificationCheck:false,isSimulation:a.isSimulation===true};
  });
  // Imported settings, drafts and generated questions are intentionally not trusted.
  return {...currentState, attempts};
}
