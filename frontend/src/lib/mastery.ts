import { MasteryStatus, MasterySummary, StudyMethod } from '@/types';

export type BackendItemType = 'flashcard' | 'quiz' | 'fill_in_blank' | 'written';

export function mapMethodToItemType(method: StudyMethod): BackendItemType | null {
  switch (method) {
    case 'flashcards':
      return 'flashcard';
    case 'quiz':
      return 'quiz';
    case 'fill_in_blanks':
      return 'fill_in_blank';
    case 'written_test':
      return 'written';
    default:
      return null;
  }
}

export function computeNextMasteryStatus(
  current: MasteryStatus,
  isCorrectOrQuality: boolean | number
): MasteryStatus {
  const isSuccess =
    typeof isCorrectOrQuality === 'boolean'
      ? isCorrectOrQuality
      : isCorrectOrQuality >= 3;

  if (!isSuccess) {
    return 'unfamiliar';
  }

  switch (current) {
    case 'unfamiliar':
      return 'learning';
    case 'learning':
      return 'familiar';
    case 'familiar':
    case 'mastered':
      return 'mastered';
  }
}

export function summarizeMastery(
  statusMap: Record<string, MasteryStatus>
): MasterySummary {
  const summary: MasterySummary = {
    unfamiliar: 0,
    learning: 0,
    familiar: 0,
    mastered: 0,
    total_questions: 0,
  };

  for (const status of Object.values(statusMap)) {
    summary[status] += 1;
    summary.total_questions += 1;
  }

  return summary;
}

export interface WrittenEvalResult {
  score_percentage: number;
  feedback: string;
  strengths: string[];
  missing_key_points: string[];
  is_correct_or_passing: boolean;
  is_offline_check?: boolean;
}

export function evaluateWrittenOffline(
  studentAnswer: string,
  rubricKeywords: string[] = []
): WrittenEvalResult {
  const normalized = studentAnswer.trim().toLowerCase();
  const cleanKeywords = rubricKeywords
    .map((k) => k.trim())
    .filter((k) => k.length > 0);

  if (cleanKeywords.length === 0) {
    const wordCount = normalized.split(/\s+/).filter(Boolean).length;
    const passing = wordCount >= 12;
    return {
      score_percentage: passing ? 65 : 35,
      feedback:
        'Offline Self-Check: Compare your response with the benchmark model answer below (connect the backend for AI grading).',
      strengths: wordCount >= 8 ? ['Provided a structured explanation'] : [],
      missing_key_points: passing
        ? []
        : ['Expand your explanation with key definitions and mechanisms'],
      is_correct_or_passing: passing,
      is_offline_check: true,
    };
  }

  const matched = cleanKeywords.filter((kw) => normalized.includes(kw.toLowerCase()));
  const missing = cleanKeywords.filter((kw) => !normalized.includes(kw.toLowerCase()));
  const score = Math.round((matched.length / cleanKeywords.length) * 100);
  const passing = score >= 60;

  return {
    score_percentage: score,
    feedback: passing
      ? `Offline Rubric Check: Matched ${matched.length} of ${cleanKeywords.length} key concepts. Connect the authenticated backend for full AI feedback.`
      : `Offline Rubric Check: Matched ${matched.length} of ${cleanKeywords.length} key concepts. Review the missing terms and benchmark answer below.`,
    strengths: matched.map((kw) => `Mentioned "${kw}"`),
    missing_key_points: missing,
    is_correct_or_passing: passing,
    is_offline_check: true,
  };
}
