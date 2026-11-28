import {
  AttemptRecord,
  CodeRubricCriterion,
  DailyStudySessionPlan,
  ErrorDiagnosisType,
  SkillMastery,
  StudyQuestion,
  SubjectId,
  UserSettings,
} from './types';
import { SKILL_NODES } from './curriculum';
import { QUESTION_BANK } from './question-bank';

/**
 * Formats a Date in Europe/Warsaw timezone as YYYY-MM-DD.
 */
export function getWarsawDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Calculates calendar days between current Warsaw date (YYYY-MM-DD) and target exam date (YYYY-MM-DD).
 * Returns null if targetDateStr is null or empty ("BRAK POTWIERDZONEJ DATY").
 */
export function calculateDaysUntilExam(
  currentWarsawDateStr: string,
  targetDateStr: string | null | undefined
): number | null {
  if (!targetDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr.trim())) {
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(currentWarsawDateStr)) return null;
  const [cy, cm, cd] = currentWarsawDateStr.split('-').map(Number);
  const [ty, tm, td] = targetDateStr.trim().split('-').map(Number);
  const currentUtc = Date.UTC(cy, cm - 1, cd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  if (new Date(currentUtc).toISOString().slice(0,10) !== currentWarsawDateStr || new Date(targetUtc).toISOString().slice(0,10) !== targetDateStr.trim()) return null;
  return Math.round((targetUtc - currentUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Normalizes mathematical / LaTeX / console expressions so minor formatting or spacing typos
 * do not penalize a mathematically or syntactically valid answer.
 */
export function normalizeMathOrTextAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\,/g, '')
    .replace(/\\;/g, '')
    .replace(/\\cup/gi, 'u')
    .replace(/∪/g, 'u')
    .replace(/\s*([=+\-*/^(),[\]{}])\s*/g, '$1')
    .toLowerCase();
}

export interface RubricEvaluationResult {
  passed: boolean;
  earnedPoints: number;
  maxPoints: number;
  criteriaResults: {
    criterion: CodeRubricCriterion;
    matched: boolean;
  }[];
  evaluationLabel: string;
}

/**
 * Evaluates Java source code against an explicit list of criteria without running arbitrary shell code.
 */
export function evaluateJavaCodeWithRubric(
  code: string,
  rubric: CodeRubricCriterion[]
): RubricEvaluationResult {
  const cleanCode = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  let earnedPoints = 0;
  let maxPoints = 0;

  const criteriaResults = rubric.map((criterion) => {
    maxPoints += criterion.points;
    const reqRegex = new RegExp(criterion.requiredPattern, 'm');
    const hasRequired = reqRegex.test(cleanCode);
    const hasForbidden = criterion.negativePattern
      ? new RegExp(criterion.negativePattern, 'm').test(cleanCode)
      : false;
    const matched = hasRequired && !hasForbidden;
    if (matched) {
      earnedPoints += criterion.points;
    }
    return { criterion, matched };
  });

  return {
    passed: earnedPoints === maxPoints && maxPoints > 0,
    earnedPoints,
    maxPoints,
    criteriaResults,
    evaluationLabel: 'OCENA KRYTERIALNA / BEZ URUCHOMIENIA',
  };
}

export interface AnswerEvaluationOutcome {
  isCorrect: boolean;
  isIndependentSuccess: boolean;
  errorDiagnosis?: ErrorDiagnosisType;
  feedbackMessage: string;
  rubricResult?: RubricEvaluationResult;
}

export function evaluateStudyAnswer(params: {
  question: StudyQuestion;
  userAnswer: string;
  durationSec: number;
  usedHintsCount: number;
  revealedSolution: boolean;
  answeredDontKnow: boolean;
}): AnswerEvaluationOutcome {
  const {
    question,
    userAnswer,
    durationSec,
    usedHintsCount,
    revealedSolution,
    answeredDontKnow,
  } = params;

  if (answeredDontKnow) {
    return {
      isCorrect: false,
      isIndependentSuccess: false,
      errorDiagnosis: 'LACK_OF_BASICS',
      feedbackMessage:
        'Zaznaczono „NIE WIEM”. To uczciwy sygnał diagnostyczny — przejdziemy przez podstawy krok po kroku.',
    };
  }

  let isCorrect = false;
  let rubricResult: RubricEvaluationResult | undefined;

  if (question.format === 'WRITE_FROM_SCRATCH' && question.rubric) {
    rubricResult = evaluateJavaCodeWithRubric(userAnswer, question.rubric);
    isCorrect = rubricResult.passed;
  } else {
    const normalize = question.subject === 'PPJ' && question.format === 'WHAT_WILL_IT_PRINT' ? (s: string) => s.replace(/\r\n/g, '\n').replace(/\n$/, '') : normalizeMathOrTextAnswer;
    const normUser = normalize(userAnswer);
    const candidates = [
      question.expectedAnswer,
      ...(question.acceptableAnswers ?? []),
    ].map(normalize);

    isCorrect = candidates.includes(normUser);
  }

  // Honest mastery rule: viewing the full solution or using hints never counts as an independent mastery pass
  const isIndependentSuccess =
    isCorrect && !rubricResult && usedHintsCount === 0 && !revealedSolution && !answeredDontKnow;

  let errorDiagnosis: ErrorDiagnosisType | undefined;

  if (!isCorrect) {
    if (durationSec > 0 && durationSec < 4 && userAnswer.trim().length > 0) {
      errorDiagnosis = 'RANDOM_GUESS';
    } else if (question.format === 'WRITE_FROM_SCRATCH' || question.format === 'MATH_LATEX') {
      errorDiagnosis = 'CALCULATION_OR_SYNTAX_ERROR';
    } else {
      errorDiagnosis = 'PROCESS_MISUNDERSTANDING';
    }
  } else if (durationSec > 180) {
    errorDiagnosis = 'TOO_SLOW';
  }

  const feedbackMessage = isCorrect
    ? isIndependentSuccess
      ? 'Poprawnie i w pełni samodzielnie (bez podpowiedzi). Umiejętność została zaliczona do gotowości.'
      : 'Odpowiedź poprawna, ale ze wsparciem podpowiedzi lub po odsłonięciu rozwiązania — zaplanowano wariant sprawdzający bez podpowiedzi.'
    : 'Spróbuj innej metody. Przeanalizuj najczęstszy błąd poniżej lub skorzystaj ze stopniowanej wskazówki.';

  return {
    isCorrect,
    isIndependentSuccess,
    errorDiagnosis,
    feedbackMessage,
    rubricResult,
  };
}

/**
 * Computes skill mastery strictly per subject so PPJ and AM never mix.
 */
export function computeSkillMasteries(
  attempts: AttemptRecord[],
  subject?: SubjectId
): SkillMastery[] {
  const nodes = subject
    ? SKILL_NODES.filter((n) => n.subject === subject)
    : SKILL_NODES;

  return nodes.map((node) => {
    const nodeAttempts = attempts.filter(
      (a) => a.skillId === node.id && a.subject === node.subject
    );
    const independentAttempts = nodeAttempts.filter(
      (a) => a.usedHintsCount === 0 && !a.revealedSolution && !a.answeredDontKnow
    );
    const independentSuccesses = independentAttempts.filter(
      (a) => a.isCorrect && a.isIndependentSuccess
    );
    const assistedAttempts = nodeAttempts.filter(
      (a) => a.usedHintsCount > 0 || a.revealedSolution
    );
    const dontKnowCount = nodeAttempts.filter((a) => a.answeredDontKnow).length;

    const totalDuration = nodeAttempts.reduce((acc, a) => acc + a.durationSec, 0);
    const averageDurationSec =
      nodeAttempts.length > 0 ? Math.round(totalDuration / nodeAttempts.length) : 0;

    const sortedIndependent = [...independentAttempts].sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp)
    );
    const lastIndependentAttemptAt =
      sortedIndependent.length > 0 ? sortedIndependent[0].timestamp : null;

    let masteryLevel: SkillMastery['masteryLevel'] = 'UNDIAGNOSED';
    if (nodeAttempts.length === 0) {
      masteryLevel = 'UNDIAGNOSED';
    } else if (
      independentSuccesses.length >= 2 &&
      independentSuccesses.length / Math.max(1, independentAttempts.length) >= 0.7
    ) {
      masteryLevel = 'SOLID_INDEPENDENT';
    } else if (independentSuccesses.length >= 1 || assistedAttempts.length >= 1) {
      const recentFailed =
        nodeAttempts[nodeAttempts.length - 1] &&
        !nodeAttempts[nodeAttempts.length - 1].isCorrect;
      masteryLevel = recentFailed && independentSuccesses.length === 0 ? 'CRITICAL_GAP' : 'DEVELOPING';
    } else {
      masteryLevel = 'CRITICAL_GAP';
    }

    // Active recall spacing interval calculation
    let nextReviewDueAt: string | null = null;
    if (nodeAttempts.length > 0) {
      const latest = nodeAttempts[nodeAttempts.length - 1];
      const latestTime = new Date(latest.timestamp).getTime();
      const hoursOffset =
        masteryLevel === 'CRITICAL_GAP'
          ? 1 // immediate / same day review
          : masteryLevel === 'DEVELOPING'
          ? 24 // 1 day
          : 72; // 3 days for solid skills
      nextReviewDueAt = new Date(latestTime + hoursOffset * 3600 * 1000).toISOString();
    }

    return {
      skillId: node.id,
      subject: node.subject,
      independentSuccessCount: independentSuccesses.length,
      independentAttemptCount: independentAttempts.length,
      assistedAttemptCount: assistedAttempts.length,
      dontKnowCount,
      averageDurationSec,
      lastIndependentAttemptAt,
      nextReviewDueAt,
      masteryLevel,
    };
  });
}

export interface SubjectReadinessReport {
  subject: SubjectId;
  hasEnoughData: boolean;
  confidenceLabel: 'ZA MAŁO DANYCH' | 'NISKA PRÓBKA' | 'WIARYGODNA PRÓBKA';
  independentAccuracyPercent: number | null;
  topicCoveragePercent: number;
  totalAttempts: number;
  independentAttempts: number;
  independentSuccesses: number;
  averageDurationSec: number;
  lastIndependentAttemptAt: string | null;
  topErrorCategories: { category: ErrorDiagnosisType; count: number }[];
  unresolvedMistakesCount: number;
}

export function computeSubjectReadiness(
  subject: SubjectId,
  attempts: AttemptRecord[]
): SubjectReadinessReport {
  const subjectAttempts = attempts.filter((a) => a.subject === subject);
  const subjectSkills = SKILL_NODES.filter((s) => s.subject === subject);
  const masteries = computeSkillMasteries(subjectAttempts, subject);

  const practicedSkillsCount = masteries.filter(
    (m) => m.masteryLevel !== 'UNDIAGNOSED'
  ).length;
  const topicCoveragePercent =
    subjectSkills.length > 0
      ? Math.round((practicedSkillsCount / subjectSkills.length) * 100)
      : 0;

  const independentAttemptsList = subjectAttempts.filter(
    (a) => a.usedHintsCount === 0 && !a.revealedSolution && !a.answeredDontKnow
  );
  const independentSuccessesList = independentAttemptsList.filter(
    (a) => a.isCorrect && a.isIndependentSuccess
  );

  const distinctSkillsWithIndependent = new Set(
    independentAttemptsList.map((a) => a.skillId)
  ).size;

  // Honest sample requirement: at least 5 independent attempts across at least 3 distinct skills
  const hasEnoughData =
    independentAttemptsList.length >= 5 && distinctSkillsWithIndependent >= 3;

  let confidenceLabel: SubjectReadinessReport['confidenceLabel'] = 'ZA MAŁO DANYCH';
  if (independentAttemptsList.length >= 12 && distinctSkillsWithIndependent >= 6) {
    confidenceLabel = 'WIARYGODNA PRÓBKA';
  } else if (hasEnoughData) {
    confidenceLabel = 'NISKA PRÓBKA';
  }

  const independentAccuracyPercent = hasEnoughData
    ? Math.round(
        (independentSuccessesList.length / independentAttemptsList.length) * 100
      )
    : null;

  const avgSec =
    subjectAttempts.length > 0
      ? Math.round(
          subjectAttempts.reduce((s, a) => s + a.durationSec, 0) /
            subjectAttempts.length
        )
      : 0;

  const sortedInd = [...independentAttemptsList].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );

  const errorMap = new Map<ErrorDiagnosisType, number>();
  for (const att of subjectAttempts) {
    if (att.errorDiagnosis) {
      errorMap.set(att.errorDiagnosis, (errorMap.get(att.errorDiagnosis) ?? 0) + 1);
    }
  }
  const topErrorCategories = Array.from(errorMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // Unresolved mistakes: questions where the latest attempt for that question/skill was not an independent success
  const latestBySkill = new Map<string, AttemptRecord>();
  for (const att of subjectAttempts) {
    const prev = latestBySkill.get(att.skillId);
    if (!prev || att.timestamp >= prev.timestamp) {
      latestBySkill.set(att.skillId, att);
    }
  }
  const unresolvedMistakesCount = Array.from(latestBySkill.values()).filter(
    (a) => !a.isIndependentSuccess
  ).length;

  return {
    subject,
    hasEnoughData,
    confidenceLabel,
    independentAccuracyPercent,
    topicCoveragePercent,
    totalAttempts: subjectAttempts.length,
    independentAttempts: independentAttemptsList.length,
    independentSuccesses: independentSuccessesList.length,
    averageDurationSec: avgSec,
    lastIndependentAttemptAt: sortedInd.length > 0 ? sortedInd[0].timestamp : null,
    topErrorCategories,
    unresolvedMistakesCount,
  };
}

/**
 * Finds an isomorphic variant question for the same skill or variantGroup, avoiding the exact same question when possible.
 */
export function findVariantQuestion(
  baseQuestion: StudyQuestion,
  allQuestions: StudyQuestion[] = QUESTION_BANK
): StudyQuestion {
  const sameGroup = allQuestions.filter(
    (q) =>
      q.subject === baseQuestion.subject &&
      q.variantGroup === baseQuestion.variantGroup &&
      q.id !== baseQuestion.id &&
      q.mathVerificationStatus === 'VERIFIED'
  );
  if (sameGroup.length > 0) {
    return sameGroup[0];
  }

  const sameSkill = allQuestions.filter(
    (q) =>
      q.subject === baseQuestion.subject &&
      q.skillId === baseQuestion.skillId &&
      q.id !== baseQuestion.id &&
      q.mathVerificationStatus === 'VERIFIED'
  );
  if (sameSkill.length > 0) {
    return sameSkill[0];
  }

  return baseQuestion;
}

/**
 * Generates a realistic 7-day study schedule respecting user sessionMinutes, P1 -> P2 -> P3 priority,
 * exam dates, and pre-exam error review day rule.
 */
export function generateDailyStudyPlan(
  settings: UserSettings,
  attempts: AttemptRecord[],
  currentWarsawDateStr: string
): DailyStudySessionPlan[] {
  const plans: DailyStudySessionPlan[] = [];
  const [baseY, baseM, baseD] = currentWarsawDateStr.split('-').map(Number);
  const baseUtc = Date.UTC(baseY, baseM - 1, baseD);

  const ppjReadiness = computeSubjectReadiness('PPJ', attempts);
  const amReadiness = computeSubjectReadiness('AM', attempts);

  const ppjScore = ppjReadiness.independentAccuracyPercent ?? 0;
  const amScore = amReadiness.independentAccuracyPercent ?? 0;
  const weakestSubject: SubjectId = ppjScore <= amScore ? 'PPJ' : 'AM';

  const priorityOrder: Record<string, number> = { P1: 1, P2: 2, P3: 3 };

  const getOrderedSkills = (subj: SubjectId) => {
    const masteries = computeSkillMasteries(attempts, subj);
    const masteryOrder: Record<SkillMastery['masteryLevel'], number> = {
      CRITICAL_GAP: 0,
      UNDIAGNOSED: 1,
      DEVELOPING: 2,
      SOLID_INDEPENDENT: 3,
    };

    return SKILL_NODES.filter((s) => s.subject === subj).sort((a, b) => {
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pDiff !== 0) return pDiff;
      const ma = masteries.find((m) => m.skillId === a.id)?.masteryLevel ?? 'UNDIAGNOSED';
      const mb = masteries.find((m) => m.skillId === b.id)?.masteryLevel ?? 'UNDIAGNOSED';
      return masteryOrder[ma] - masteryOrder[mb];
    });
  };

  const ppjSkills = getOrderedSkills('PPJ');
  const amSkills = getOrderedSkills('AM');

  let ppjIdx = 0;
  let amIdx = 0;

  for (let offset = 0; offset < 7; offset++) {
    const dayDate = new Date(baseUtc + offset * 24 * 3600 * 1000);
    const dateStr = dayDate.toISOString().slice(0, 10);

    const daysToPpj = calculateDaysUntilExam(dateStr, settings.ppjExamDate);
    const daysToAm = calculateDaysUntilExam(dateStr, settings.amExamDate);

    const isDayBeforePpj = daysToPpj === 1;
    const isDayBeforeAm = daysToAm === 1;

    let subject: SubjectId;
    if (isDayBeforePpj) {
      subject = 'PPJ';
    } else if (isDayBeforeAm) {
      subject = 'AM';
    } else if (settings.priorityMode === 'WEAKEST_FIRST' && offset % 3 !== 2) {
      subject = weakestSubject;
    } else {
      subject = offset % 2 === 0 ? 'PPJ' : 'AM';
    }

    const isPreExamReview = isDayBeforePpj || isDayBeforeAm;
    const pool = subject === 'PPJ' ? ppjSkills : amSkills;
    const chosenSkill =
      subject === 'PPJ'
        ? pool[ppjIdx++ % pool.length]
        : pool[amIdx++ % pool.length];

    const tasksCount =
      settings.sessionMinutes === 15 ? 2 : settings.sessionMinutes === 25 ? 3 : 5;

    plans.push({
      id: `plan-day-${offset}-${dateStr}`,
      dateStr,
      dayOffset: offset,
      subject,
      title: isPreExamReview
        ? `Dzień przed kolokwium ${subject}: Powtórka własnych błędów i pułapek (zero nowego materiału)`
        : `${chosenSkill.code}: ${chosenSkill.title}`,
      priority: isPreExamReview ? 'P1' : chosenSkill.priority,
      skillIds: [chosenSkill.id],
      estimatedMinutes: settings.sessionMinutes,
      completionCondition: isPreExamReview
        ? `Rozwiąż samodzielnie ${tasksCount} wcześniejsze błędy z rejestru „Moje Błędy” bez użycia podpowiedzi.`
        : `Ukończ ${tasksCount} samodzielne zadania różnego typu z działu ${chosenSkill.code} bez odsłaniania rozwiązania.`,
      isPreExamReview,
    });
  }

  return plans;
}
