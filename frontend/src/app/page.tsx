'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageCircle,
  FolderPlus,
  Sparkles,
  RotateCcw,
  UserCheck,
  UserCircle2,
  Search,
  Camera,
  X,
  Plus,
} from 'lucide-react';
import { MasteryHeader } from '@/components/StudySet/MasteryHeader';
import { MethodTabs } from '@/components/StudySet/MethodTabs';
import { FlashcardsView } from '@/components/StudySet/FlashcardsView';
import { QuizView } from '@/components/StudySet/QuizView';
import { FillInBlanksView } from '@/components/StudySet/FillInBlanksView';
import { WrittenTestView } from '@/components/StudySet/WrittenTestView';
import { NotesView } from '@/components/StudySet/NotesView';
import { TutorLessonView } from '@/components/StudySet/TutorLessonView';
import { TutorChatDrawer } from '@/components/StudySet/TutorChatDrawer';
import { BottomNav } from '@/components/Navigation/BottomNav';
import { GenerateModal } from '@/components/Modals/GenerateModal';
import { AuthModal } from '@/components/Auth/AuthModal';
import {
  StudyMethod,
  MasteryStatus,
  Flashcard,
  QuizQuestion,
  FillInBlankItem,
  WrittenQuestion,
  NotesData,
  TutorLessonData,
} from '@/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';
import {
  computeNextMasteryStatus,
  mapMethodToItemType,
  summarizeMastery,
  WrittenEvalResult,
} from '@/lib/mastery';

const SAMPLE_FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-1',
    question: 'What is anatomy?',
    answer:
      'Anatomy is the study of the structure of living organisms, examining bones, muscles, organs, and tissues to understand how the body is organized.',
    topic_tag: 'Foundations',
    order_index: 0,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fc-2',
    question: 'What is the role of troponin in muscle contraction?',
    answer:
      'Troponin acts as a calcium-dependent switch that binds calcium ions, shifting tropomyosin to expose the myosin-binding sites on actin.',
    topic_tag: 'Muscular System',
    order_index: 1,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fc-3',
    question: 'What is the difference between cancellous and compact bone?',
    answer:
      'Cancellous bone has an open, interlacing spongy framework, whereas compact bone is dense and solid due to additional deposition of calcium salts into osteons.',
    topic_tag: 'Skeletal System',
    order_index: 2,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fc-4',
    question: 'What are the three structural layers of mammalian skin?',
    answer:
      'The three structural layers of mammalian skin are the epidermis, the dermis, and the subcutis (hypodermis).',
    topic_tag: 'Integumentary System',
    order_index: 3,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fc-5',
    question: 'What is the sliding filament model of muscle contraction?',
    answer:
      'Thick (myosin) and thin (actin) filaments slide past one another as cross-bridges pull actin toward the center of the sarcomere without the filaments themselves shortening.',
    topic_tag: 'Muscular System',
    order_index: 4,
    mastery_status: 'unfamiliar',
  },
];

const SAMPLE_QUIZ: QuizQuestion[] = [
  {
    id: 'qz-1',
    question: "What is an important general function of the skin's barrier?",
    options: [
      'It limits passage of water, electrolytes, and harmful substances',
      'It allows unrestricted movement of all chemicals into the body',
      'It prevents all exchange between the body and environment',
      'It replaces the functions of the circulatory and nervous systems',
    ],
    correct_option_index: 0,
    explanation:
      'The skin acts as an active physical and chemical interface, selectively controlling water and electrolyte permeability while shielding against pathogens and mechanical injury.',
    topic_tag: 'Integumentary System',
    order_index: 0,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'qz-2',
    question: 'What characterizes slow muscle fibers?',
    options: [
      'They produce only brief, powerful contractions and fatigue rapidly',
      'They support sustained contractions and resist fatigue',
      'They lack mitochondria and myoglobin completely',
      'They function only under anaerobic conditions',
    ],
    correct_option_index: 1,
    explanation:
      'Slow (red) muscle fibers have extensive capillary blood supplies, abundant myoglobin, and high mitochondrial density, making them fatigue-resistant for sustained posture.',
    topic_tag: 'Muscular System',
    order_index: 1,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'qz-3',
    question: 'Which pelvic bone is the largest and longest part of each innominate bone?',
    options: ['Ischium', 'Pubis', 'Ilium', 'Acetabulum'],
    correct_option_index: 2,
    explanation:
      'Each innominate bone of the pelvic girdle consists of the ilium, ischium, and pubis; the ilium forms the largest and longest upper part.',
    topic_tag: 'Skeletal System',
    order_index: 2,
    mastery_status: 'unfamiliar',
  },
];

const SAMPLE_BLANKS: FillInBlankItem[] = [
  {
    id: 'fib-1',
    prompt_with_blank: 'The study of the structure of living organisms is called __________.',
    blank_answer: 'anatomy',
    full_sentence: 'The study of the structure of living organisms is called anatomy.',
    hint: 'Begins with "A", counterpart to physiology',
    order_index: 0,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fib-2',
    prompt_with_blank: 'The calcium-dependent switch that controls muscle contraction is __________.',
    blank_answer: 'troponin',
    full_sentence: 'The calcium-dependent switch that controls muscle contraction is troponin.',
    hint: 'A complex of three globular proteins on thin filaments',
    order_index: 1,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'fib-3',
    prompt_with_blank:
      'Bone that develops from eroding embryonic cartilage is called __________ bone.',
    blank_answer: 'endochondral',
    full_sentence:
      'Bone that develops from eroding embryonic cartilage is called endochondral bone.',
    hint: 'Contrasts with intramembranous bone formation',
    order_index: 2,
    mastery_status: 'unfamiliar',
  },
];

const SAMPLE_WRITTEN: WrittenQuestion[] = [
  {
    id: 'wr-1',
    prompt: 'What is anatomy, and what does it examine in animals?',
    model_answer:
      'Anatomy is the study of the structure of living organisms. In animals, it examines structures such as bones, muscles, organs, and tissues to understand how the body is organized.',
    explanation:
      'Anatomy describes how the body is organized structurally, establishing the structural framework that makes physiological function possible.',
    rubric_keywords: ['structure', 'bones', 'muscles', 'organs', 'tissues'],
    order_index: 0,
    mastery_status: 'unfamiliar',
  },
  {
    id: 'wr-2',
    prompt: 'Distinguish between endochondral and intramembranous bone formation.',
    model_answer:
      'Endochondral bone develops by replacing embryonic cartilage models (e.g. long bones), whereas intramembranous bone develops directly from sheets of embryonic cells without a cartilage precursor (e.g. cranial and facial bones).',
    explanation:
      'These two distinct developmental pathways account for all bones of the mammalian skeleton.',
    rubric_keywords: ['embryonic cartilage', 'sheets of cells', 'long bones', 'cranial bones'],
    order_index: 1,
    mastery_status: 'unfamiliar',
  },
];

const SAMPLE_NOTES: NotesData = {
  title: 'Mammalian Anatomy and Physiology - Notes',
  content_markdown:
    '# The Mammalian Body\n\n## Foundations of Structure & Function\n- **Anatomy**: The study of internal and external structures.\n- **Physiology**: The study of functional mechanisms.',
  sections: [
    {
      heading: 'Foundations of Anatomy and Physiology',
      subheading: 'Structural Organization',
      bullet_points: [
        'Anatomy explains what body structures are, whereas physiology explains how they function.',
        'The body progresses hierarchically: Cells -> Tissues -> Organs -> Organ Systems -> Organism.',
        'Damage at a lower cellular level directly impairs organ-level and organism-level function.',
      ],
      key_terms: [
        { term: 'Anatomy', definition: 'The study of biological structure and spatial organization.' },
        { term: 'Physiology', definition: 'The study of vital biological processes and mechanisms.' },
      ],
    },
    {
      heading: 'Integumentary System (Mammalian Skin)',
      subheading: 'Layers and Cell Maturation',
      bullet_points: [
        'The skin represents ~16% of body weight and is the largest single organ.',
        'Three primary layers: Epidermis (stratified squamous), Dermis (connective), Subcutis (fat depot).',
        'Keratinocytes mature upwards through the Stratum Basale, Spinosum, Granulosum, and Corneum.',
      ],
      key_terms: [
        {
          term: 'Corneocytes',
          definition: 'Flattened, non-viable keratinized cells forming the protective barrier.',
        },
        {
          term: 'Melanocytes',
          definition: 'Dendritic cells producing UV-absorbing melanin in melanosomes.',
        },
      ],
    },
  ],
};

const SAMPLE_TUTOR_LESSON: TutorLessonData = {
  title: 'Mammalian Anatomy and Physiology - Tutor Lesson',
  content_markdown: `Understanding the mammalian body requires two complementary areas of study: anatomy and physiology. Anatomy explains how the body is built, while physiology explains how that structure allows the body to function.

A useful analogy is a house. Anatomy examines the walls, rooms, pipes, and electrical wiring. Physiology explains how those parts work together to provide shelter, circulate water, deliver power, and maintain ideal conditions inside.

In the same way, the mammalian body connects architecture with survival mechanisms.`,
  analogies: [
    {
      concept: 'Anatomy vs. Physiology',
      analogy: 'The Architecture & Utilities of a House',
      explanation: 'Walls and beams are anatomy; electricity and plumbing currents are physiology.',
    },
  ],
  think_about_it_prompts: [
    'How would the function of a body system change if one of its organs were structurally damaged?',
    'Why is the skin considered a living, dynamic organ rather than merely a passive wrapper?',
  ],
  summary:
    'Every mammalian structure—from microscopic sarcomeres to large limb girdles—directly supports metabolic maintenance and survival.',
};

function createInitialStatusMap(): Record<string, MasteryStatus> {
  const map: Record<string, MasteryStatus> = {};
  for (const item of SAMPLE_FLASHCARDS) map[item.id] = 'unfamiliar';
  for (const item of SAMPLE_QUIZ) map[item.id] = 'unfamiliar';
  for (const item of SAMPLE_BLANKS) map[item.id] = 'unfamiliar';
  for (const item of SAMPLE_WRITTEN) map[item.id] = 'unfamiliar';
  return map;
}

export default function StudySetPage() {
  const [activeMethod, setActiveMethod] = useState<StudyMethod>('flashcards');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [bottomNavTab, setBottomNavTab] = useState<'search' | 'sets' | 'solve'>('sets');
  const [searchQuery, setSearchQuery] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [activeStudySetId, setActiveStudySetId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState('Mammalian Anatomy and Physiology');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, MasteryStatus>>(
    createInitialStatusMap
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const mastery = useMemo(() => summarizeMastery(statusMap), [statusMap]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const matches: { id: string; method: StudyMethod; label: string; preview: string }[] = [];

    for (const c of SAMPLE_FLASHCARDS) {
      if (c.question.toLowerCase().includes(q) || c.answer.toLowerCase().includes(q)) {
        matches.push({ id: c.id, method: 'flashcards', label: 'Flashcard', preview: c.question });
      }
    }
    for (const item of SAMPLE_QUIZ) {
      if (
        item.question.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q)
      ) {
        matches.push({ id: item.id, method: 'quiz', label: 'Quiz', preview: item.question });
      }
    }
    for (const item of SAMPLE_BLANKS) {
      if (
        item.prompt_with_blank.toLowerCase().includes(q) ||
        item.blank_answer.toLowerCase().includes(q)
      ) {
        matches.push({
          id: item.id,
          method: 'fill_in_blanks',
          label: 'Fill in the Blank',
          preview: item.prompt_with_blank,
        });
      }
    }
    for (const item of SAMPLE_WRITTEN) {
      if (
        item.prompt.toLowerCase().includes(q) ||
        item.model_answer.toLowerCase().includes(q)
      ) {
        matches.push({
          id: item.id,
          method: 'written_test',
          label: 'Written Test',
          preview: item.prompt,
        });
      }
    }
    for (const sec of SAMPLE_NOTES.sections || []) {
      const text = `${sec.heading} ${sec.bullet_points.join(' ')}`.toLowerCase();
      if (text.includes(q)) {
        matches.push({
          id: `note-${sec.heading}`,
          method: 'notes',
          label: 'Notes',
          preview: sec.heading,
        });
      }
    }

    return matches;
  }, [searchQuery]);

  const handleResetProgress = () => {
    setStatusMap(createInitialStatusMap());
    showToast('Demo mastery progress reset.');
  };

  const handleRecordAttempt = (itemId: string, isCorrectOrQuality: boolean | number) => {
    setStatusMap((prev) => ({
      ...prev,
      [itemId]: computeNextMasteryStatus(prev[itemId] ?? 'unfamiliar', isCorrectOrQuality),
    }));

    const itemType = mapMethodToItemType(activeMethod);
    if (!userEmail || !activeStudySetId || !itemType) {
      return;
    }

    getAuthHeaders({ 'Content-Type': 'application/json' }).then((headers) => {
      if (!headers.Authorization) return;
      fetch(`${getApiBaseUrl()}/api/v1/mastery/attempt`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          study_set_id: activeStudySetId,
          item_type: itemType,
          item_id: itemId,
          is_correct:
            typeof isCorrectOrQuality === 'boolean'
              ? isCorrectOrQuality
              : isCorrectOrQuality >= 3,
          quality_score:
            typeof isCorrectOrQuality === 'number' ? isCorrectOrQuality : undefined,
        }),
      }).catch(() => {
        // Keep optimistic local state when backend is unavailable.
      });
    });
  };

  const handleEvaluateWritten = async (
    q: WrittenQuestion,
    studentAns: string
  ): Promise<WrittenEvalResult> => {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    if (!headers.Authorization) {
      throw new Error('Sign in required for AI grading');
    }

    const res = await fetch(`${getApiBaseUrl()}/api/v1/tutor/evaluate-written`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        question_prompt: q.prompt,
        model_answer: q.model_answer,
        rubric_keywords: q.rubric_keywords || [],
        student_response: studentAns,
      }),
    });

    if (!res.ok) {
      throw new Error(`Grading request failed (${res.status})`);
    }
    return (await res.json()) as WrittenEvalResult;
  };

  return (
    <main className="min-h-screen pb-24 max-w-md mx-auto flex flex-col bg-[#0F1012] border-x border-[#1C1D24] shadow-2xl relative">
      {/* Dismissible In-App Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-sm w-[calc(100%-2rem)] px-4 py-3 rounded-2xl bg-[#1E2028] border border-[#FF5226]/50 text-xs text-white shadow-2xl flex items-center justify-between gap-3"
        >
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-zinc-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between border-b border-[#1C1E26] bg-[#0F1012]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="truncate pr-2">
          <h1 className="text-sm font-semibold text-white truncate">{activeTitle}</h1>
          <p className="text-[10px] text-zinc-500 font-medium truncate">
            {mastery.total_questions} Practice Items •{' '}
            {userEmail ? userEmail : 'Offline Demo Mode'}
          </p>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={handleResetProgress}
            className="p-2 rounded-full text-zinc-400 hover:text-white hover:bg-[#1E2028] transition-colors"
            aria-label="Reset demo mastery progress"
            title="Reset progress"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsChatOpen(true)}
            className="p-2 rounded-full text-zinc-300 hover:text-white hover:bg-[#1E2028] transition-colors"
            aria-label="Open AI Tutor Chat"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="p-2 rounded-full text-zinc-300 hover:text-white hover:bg-[#1E2028] transition-colors"
            aria-label="Account"
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign in'}
          >
            {userEmail ? (
              <UserCheck className="w-5 h-5 text-emerald-400" />
            ) : (
              <UserCircle2 className="w-5 h-5" />
            )}
          </button>
        </div>
      </header>

      {/* BottomNav: SEARCH TAB */}
      {bottomNavTab === 'search' && (
        <div className="flex-1 p-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flashcards, quiz, blanks, written, or notes..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#181920] border border-[#2B2E3C] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5226]"
            />
          </div>

          {!searchQuery.trim() ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              Type a keyword (e.g., <span className="text-zinc-300">troponin</span>,{' '}
              <span className="text-zinc-300">skin</span>,{' '}
              <span className="text-zinc-300">bone</span>) to search this study set.
            </div>
          ) : searchResults.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              No matching items found for &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] text-zinc-500 font-medium">
                {searchResults.length} result{searchResults.length === 1 ? '' : 's'}
              </p>
              {searchResults.map((res) => (
                <button
                  key={`${res.method}-${res.id}`}
                  onClick={() => {
                    setActiveMethod(res.method);
                    setBottomNavTab('sets');
                  }}
                  className="w-full p-3.5 rounded-2xl bg-[#18191E] border border-[#2A2C37] hover:border-[#FF5226]/60 text-left transition-colors"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FF5226]">
                    {res.label}
                  </span>
                  <p className="text-xs text-zinc-200 mt-1 line-clamp-2">{res.preview}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BottomNav: SOLVE TAB (Honest Roadmap State) */}
      {bottomNavTab === 'solve' && (
        <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 mb-4 rounded-2xl bg-[#1C1E26] border border-[#2B2E3C] flex items-center justify-center text-[#FF5226]">
            <Camera className="w-7 h-7" />
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FF5226]/15 border border-[#FF5226]/40 text-[#FF5226] text-[10px] font-semibold uppercase tracking-wider mb-3">
            Coming Soon
          </span>
          <h2 className="text-base font-bold text-white mb-2">Snap &amp; Solve</h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mb-6">
            Camera-based OCR and step-by-step problem solving are planned on the VeraLearn
            roadmap and are not yet implemented in this build.
          </p>
          <button
            onClick={() => setBottomNavTab('sets')}
            className="px-5 py-2.5 rounded-xl bg-[#232530] hover:bg-[#2E313F] text-white text-xs font-semibold transition-colors"
          >
            Back to Study Sets
          </button>
        </div>
      )}

      {/* BottomNav: STUDY SETS TAB */}
      {bottomNavTab === 'sets' && (
        <>
          <div className="px-3 bg-[#121318]">
            <MethodTabs activeMethod={activeMethod} onSelectMethod={setActiveMethod} />
          </div>

          <div className="px-3 py-1 bg-[#121318] border-b border-[#1C1E26]">
            <MasteryHeader mastery={mastery} />
          </div>

          <div className="flex-1 px-2 flex flex-col">
            {activeMethod === 'flashcards' && (
              <FlashcardsView
                cards={SAMPLE_FLASHCARDS}
                onRecordAttempt={handleRecordAttempt}
              />
            )}

            {activeMethod === 'quiz' && (
              <QuizView
                questions={SAMPLE_QUIZ}
                onRecordAttempt={(qId, correct) => handleRecordAttempt(qId, correct)}
              />
            )}

            {activeMethod === 'fill_in_blanks' && (
              <FillInBlanksView
                items={SAMPLE_BLANKS}
                onRecordAttempt={(bId, correct) => handleRecordAttempt(bId, correct)}
              />
            )}

            {activeMethod === 'written_test' && (
              <WrittenTestView
                questions={SAMPLE_WRITTEN}
                onEvaluate={handleEvaluateWritten}
                onRecordAttempt={(wId, correct) => handleRecordAttempt(wId, correct)}
              />
            )}

            {activeMethod === 'notes' && <NotesView notes={SAMPLE_NOTES} />}

            {activeMethod === 'tutor_lesson' && (
              <TutorLessonView
                lesson={SAMPLE_TUTOR_LESSON}
                onOpenChat={() => setIsChatOpen(true)}
              />
            )}

            {activeMethod === 'content' && (
              <div className="p-6 text-center text-xs text-zinc-400 my-auto space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1C1E26] border border-[#2B2E3C] flex items-center justify-center text-zinc-300">
                  <FolderPlus className="w-6 h-6" />
                </div>
                <p className="font-semibold text-white">Demo Sample Study Pack</p>
                <p className="text-[11px] text-zinc-500 max-w-xs mx-auto leading-relaxed">
                  You are viewing the bundled sample dataset (13 interactive practice items).
                  Sign in and upload your own PDF to extract lecture text and create a private
                  study set.
                </p>
                <button
                  onClick={() => setIsGenerateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF5226] hover:bg-[#E84318] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload PDF</span>
                </button>
              </div>
            )}

            {activeMethod === 'podcast' && (
              <div className="p-6 text-center text-xs text-zinc-400 my-auto space-y-2">
                <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#1C1E26] border border-[#2B2E3C] flex items-center justify-center text-[#FF5226]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <span className="inline-block px-2.5 py-1 rounded-full bg-[#FF5226]/15 border border-[#FF5226]/40 text-[#FF5226] text-[10px] font-semibold uppercase tracking-wider">
                  Coming Soon
                </span>
                <p className="font-semibold text-white">Audio Overview Podcast</p>
                <p className="text-[11px] text-zinc-500 max-w-xs mx-auto leading-relaxed">
                  Multi-speaker audio summaries generated from lecture notes are planned on the
                  roadmap and not yet implemented.
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Floating Tutor Conversational Chat Drawer */}
      <TutorChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        studySetId={activeStudySetId}
        studySetTitle={activeTitle}
      />

      {/* Upload & Generation Modal */}
      <GenerateModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onGenerateSuccess={(data) => {
          if (data.study_set_id) setActiveStudySetId(data.study_set_id);
          if (data.title) setActiveTitle(data.title);
          showToast(
            `Uploaded "${data.title || 'Study Material'}" (${data.selected_methods.length} method(s) selected).`
          );
        }}
      />

      {/* Supabase Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        userEmail={userEmail}
        onAuthChange={setUserEmail}
      />

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav
        activeTab={bottomNavTab}
        onTabChange={setBottomNavTab}
        onOpenCreate={() => setIsGenerateModalOpen(true)}
      />
    </main>
  );
}
