export type MasteryStatus = 'unfamiliar' | 'learning' | 'familiar' | 'mastered';

export type StudyMethod =
  | 'notes'
  | 'flashcards'
  | 'quiz'
  | 'fill_in_blanks'
  | 'written_test'
  | 'tutor_lesson'
  | 'podcast'
  | 'content';

export interface MasterySummary {
  unfamiliar: number;
  learning: number;
  familiar: number;
  mastered: number;
  total_questions: number;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  topic_tag?: string;
  order_index: number;
  mastery_status: MasteryStatus;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correct_option_index: number; // 0 to 3
  explanation: string;
  topic_tag?: string;
  order_index: number;
  mastery_status: MasteryStatus;
}

export interface FillInBlankItem {
  id: string;
  prompt_with_blank: string;
  blank_answer: string;
  full_sentence: string;
  hint?: string;
  topic_tag?: string;
  order_index: number;
  mastery_status: MasteryStatus;
}

export interface WrittenQuestion {
  id: string;
  prompt: string;
  model_answer: string;
  explanation: string;
  rubric_keywords?: string[];
  topic_tag?: string;
  order_index: number;
  mastery_status: MasteryStatus;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface NoteSection {
  heading: string;
  subheading?: string;
  bullet_points: string[];
  key_terms?: KeyTerm[];
}

export interface NotesData {
  title: string;
  content_markdown: string;
  sections?: NoteSection[];
}

export interface Analogy {
  concept: string;
  analogy: string;
  explanation: string;
}

export interface TutorLessonData {
  title: string;
  content_markdown: string;
  analogies?: Analogy[];
  think_about_it_prompts?: string[];
  summary?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export interface StudySet {
  id: string;
  title: string;
  description?: string;
  language: string;
  created_at: string;
  updated_at: string;
  mastery: MasterySummary;
  has_notes: boolean;
  has_flashcards: boolean;
  has_quiz: boolean;
  has_fill_in_blanks: boolean;
  has_written_test: boolean;
  has_tutor_lesson: boolean;
  has_podcast?: boolean;
}
