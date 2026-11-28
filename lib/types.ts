export type SubjectId = 'PPJ' | 'AM';

export type SourceOriginType =
  | 'FROM_MATERIALS'
  | 'GENERATED_FROM_MATERIALS'
  | 'EXTRA_EXPLANATION';

export type MaterialRole =
  | 'LECTURE'
  | 'EXERCISE'
  | 'SAMPLE_EXAM'
  | 'SUPPLEMENTARY_STATIONARY'
  | 'HISTORICAL_EXAM_KEY'
  | 'SOLUTION_KEY'
  | 'RULES'
  | 'JAVA_SOURCE'
  | 'NESTED_JAVA';

export interface MaterialItem {
  id: string;
  subject: SubjectId;
  filename: string;
  path: string;
  type: 'PDF' | 'JAVA' | 'TEXT';
  role: MaterialRole;
  roleLabel: string;
  roleWarning?: string;
  pageCount: number;
  sha256: string;
  isNestedJava?: boolean;
  parentArchive?: string;
  javaSourceCode?: string;
}

export interface ContentIndexPage {
  id: string;
  sourceId: string;
  subject: SubjectId;
  filename: string;
  pageNumber: number;
  text: string;
  latexFormulas?: string[];
  mathVerified: boolean;
}

export interface CorpusStats {
  isImported: boolean;
  importMode: 'MANIFEST' | 'RAW_FALLBACK' | 'NONE';
  importedAt: string | null;
  totalOriginalSources: number;
  ppjSourcesCount: number;
  amSourcesCount: number;
  indexedPagesCount: number;
  nestedJavaCount: number;
  warnings: string[];
}

export interface Citation {
  subject: SubjectId;
  sourceId: string;
  filename: string;
  pageNumber: number;
  taskNumber?: string;
  origin: SourceOriginType;
  excerpt: string;
}

export type PriorityTier = 'P1' | 'P2' | 'P3';

export interface SkillNode {
  id: string;
  subject: SubjectId;
  code: string;
  title: string;
  chapter: string;
  priority: PriorityTier;
  summary: string;
  amConceptGuide?: {
    whyNeeded: string;
    whatItMeans: string;
    howToRecognize: string;
    stepByStepAlgorithm: string[];
    workedExampleLatex: string;
    workedExampleExplanation: string;
    commonMistake: string;
  };
  ppjConceptGuide?: {
    summary: string;
    syntaxPattern: string;
    dryRunTip: string;
    commonTrap: string;
  };
}

export type QuestionFormat =
  | 'WHAT_WILL_IT_PRINT'
  | 'FIND_BUG'
  | 'COMPLETE_CODE'
  | 'ARRANGE_ALGORITHM'
  | 'WRITE_FROM_SCRATCH'
  | 'TRUE_FALSE'
  | 'MULTIPLE_CHOICE'
  | 'MATH_STEP'
  | 'MATH_LATEX';

export interface VariableTraceRow {
  stepLabel: string;
  variables: Record<string, string>;
  consoleOutput: string;
}

export interface CodeRubricCriterion {
  id: string;
  label: string;
  requiredPattern: string; // regex string
  negativePattern?: string; // regex string that must not appear
  points: number;
  explanation: string;
}

export interface StudyQuestion {
  id: string;
  subject: SubjectId;
  skillId: string;
  format: QuestionFormat;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string;
  codeSnippet?: string;
  starterCode?: string;
  latexFormula?: string;
  domainConditionLatex?: string;
  mathVerificationStatus: 'VERIFIED' | 'REQUIRES_VERIFICATION';
  options?: string[];
  expectedAnswer: string;
  acceptableAnswers?: string[];
  expectedConsoleOutput?: string;
  variableTrace?: VariableTraceRow[];
  rubric?: CodeRubricCriterion[];
  hints: [string, string, string];
  nextStepOnly: string;
  simplerExplanation: string;
  stuckAnalogy: string;
  fullSolution: string;
  fullSolutionLatex?: string;
  commonMistake: string;
  citation: Citation;
  variantGroup: string;
  isDiagnostic?: boolean;
}

export type ErrorDiagnosisType =
  | 'LACK_OF_BASICS'
  | 'CALCULATION_OR_SYNTAX_ERROR'
  | 'PROCESS_MISUNDERSTANDING'
  | 'TOO_SLOW'
  | 'RANDOM_GUESS';

export interface AttemptRecord {
  id: string;
  questionId: string;
  subject: SubjectId;
  skillId: string;
  timestamp: string;
  isCorrect: boolean;
  answeredDontKnow: boolean;
  usedHintsCount: number;
  revealedSolution: boolean;
  durationSec: number;
  userAnswer: string;
  consoleAnswer?: string;
  isIndependentSuccess: boolean;
  isVerificationCheck: boolean;
  isSimulation: boolean;
  errorDiagnosis?: ErrorDiagnosisType;
  mistakeResolved?: boolean;
}

export interface SkillMastery {
  skillId: string;
  subject: SubjectId;
  independentSuccessCount: number;
  independentAttemptCount: number;
  assistedAttemptCount: number;
  dontKnowCount: number;
  averageDurationSec: number;
  lastIndependentAttemptAt: string | null;
  nextReviewDueAt: string | null;
  masteryLevel: 'UNDIAGNOSED' | 'CRITICAL_GAP' | 'DEVELOPING' | 'SOLID_INDEPENDENT';
}

export interface DailyStudySessionPlan {
  id: string;
  dateStr: string;
  dayOffset: number;
  subject: SubjectId;
  title: string;
  priority: PriorityTier;
  skillIds: string[];
  estimatedMinutes: number;
  completionCondition: string;
  isPreExamReview: boolean;
}

export interface UserSettings {
  schemaVersion: number;
  hasCompletedOnboarding: boolean;
  sessionMinutes: 15 | 25 | 45;
  energyLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  ppjExamDate: string; // empty until user sets a date
  amExamDate: string | null; // default null -> "BRAK POTWIERDZONEJ DATY"
  priorityMode: 'EQUAL' | 'WEAKEST_FIRST';
  theme: 'dark' | 'light';
  focusMode: boolean;
  fontSize: 'normal' | 'large' | 'xlarge';
  lineHeight: 'normal' | 'relaxed' | 'loose';
  textWidth: 'normal' | 'narrow' | 'wide';
  highContrast: boolean;
  ppjTheoryMinutes: number; // default 15
  ppjWrittenMinutes: number; // default 45
  ppjPointsTheory: number; // default 4
  ppjPointsCodeAnalysis: number; // default 3
  ppjPointsProgramming: number; // default 3
  amSimulationMinutes: number; // default 45
}

export interface PersistedAppState {
  schemaVersion: number;
  settings: UserSettings;
  corpusStats: CorpusStats;
  materials: MaterialItem[];
  contentIndex: ContentIndexPage[];
  attempts: AttemptRecord[];
  draftAnswers: Record<string, string>;
  aiGeneratedQuestions: StudyQuestion[];
}
