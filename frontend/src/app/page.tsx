'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  MessageCircle,
  MoreVertical,
  Plus,
  FolderPlus,
  Sparkles,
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
import {
  StudyMethod,
  MasterySummary,
  Flashcard,
  QuizQuestion,
  FillInBlankItem,
  WrittenQuestion,
  NotesData,
  TutorLessonData,
} from '@/types';

// Ground-truth sample data drawn directly from the reference artifacts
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
      'The model states that thick (myosin) and thin (actin) filaments slide past one another as cross-bridges pull actin toward the center of the sarcomere without the filaments themselves shortening.',
    topic_tag: 'Muscular System',
    order_index: 4,
    mastery_status: 'unfamiliar',
  },
];

const SAMPLE_QUIZ: QuizQuestion[] = [
  {
    id: 'qz-1',
    question: 'What is an important general function of the skin\'s barrier?',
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
    '# The Mammalian Body\n\n## Foundations of Structure & Function\n- **Anatomy**: The study of internal and external structures...\n- **Physiology**: The study of functional mechanisms...',
  sections: [
    {
      heading: 'Foundations of Anatomy and Physiology',
      subheading: 'Structural Organization',
      bullet_points: [
        'Anatomy explains what body structures are, whereas physiology explains how they function.',
        'The body progresses hierarchically: Cells → Tissues → Organs → Organ Systems → Organism.',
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
        { term: 'Corneocytes', definition: 'Flattened, non-viable keratinized cells forming the protective barrier.' },
        { term: 'Melanocytes', definition: 'Dendritic cells producing UV-absorbing melanin in melanosomes.' },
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
      explanation:
        'Walls and beams are anatomy; electricity and plumbing currents are physiology.',
    },
  ],
  think_about_it_prompts: [
    'How would the function of a body system change if one of its organs were structurally damaged?',
    'Why is the skin considered a living, dynamic organ rather than merely a passive wrapper?',
  ],
  summary:
    'Every mammalian structure—from microscopic sarcomeres to large limb girdles—directly supports metabolic maintenance and survival.',
};

export default function StudySetPage() {
  const [activeMethod, setActiveMethod] = useState<StudyMethod>('flashcards');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [bottomNavTab, setBottomNavTab] = useState<'search' | 'sets' | 'solve'>('sets');

  // Mastery summary state matching the 533-item count seen in the screenshots
  const [mastery, setMastery] = useState<MasterySummary>({
    unfamiliar: 395,
    learning: 137,
    familiar: 1,
    mastered: 0,
    total_questions: 533,
  });

  const handleRecordAttempt = (itemId: string, isCorrectOrQuality: boolean | number) => {
    // Local optimistic update for active recall progression
    setMastery((prev) => {
      if (typeof isCorrectOrQuality === 'boolean') {
        if (isCorrectOrQuality && prev.unfamiliar > 0) {
          return {
            ...prev,
            unfamiliar: prev.unfamiliar - 1,
            learning: prev.learning + 1,
          };
        }
      } else {
        if (isCorrectOrQuality >= 3 && prev.unfamiliar > 0) {
          return {
            ...prev,
            unfamiliar: prev.unfamiliar - 1,
            learning: prev.learning + 1,
          };
        }
      }
      return prev;
    });

    // Notify backend
    fetch('http://localhost:8000/api/v1/mastery/attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: '00000000-0000-0000-0000-000000000000',
        study_set_id: '00000000-0000-0000-0000-000000000000',
        item_type: activeMethod === 'flashcards' ? 'flashcard' : activeMethod,
        item_id: itemId,
        is_correct:
          typeof isCorrectOrQuality === 'boolean' ? isCorrectOrQuality : isCorrectOrQuality >= 3,
        quality_score: typeof isCorrectOrQuality === 'number' ? isCorrectOrQuality : undefined,
      }),
    }).catch(() => {
      // Graceful offline fallback
    });
  };

  return (
    <main className="min-h-screen pb-24 max-w-md mx-auto flex flex-col bg-[#0F1012] border-x border-[#1C1D24] shadow-2xl relative">
      {/* Top Header */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between border-b border-[#1C1E26] bg-[#0F1012]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2 truncate">
          <button className="p-1.5 -ml-1 text-zinc-400 hover:text-white rounded-full transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="truncate">
            <h1 className="text-sm font-semibold text-white truncate">
              Mammalian Anatomy and Physiology
            </h1>
            <p className="text-[10px] text-zinc-500 font-medium">533 Questions Total</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setIsChatOpen(true)}
            className="p-2 rounded-full text-zinc-300 hover:text-white hover:bg-[#1E2028] transition-colors"
            aria-label="Open AI Tutor Chat"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsGenerateModalOpen(true)}
            className="p-2 rounded-full text-zinc-300 hover:text-white hover:bg-[#1E2028] transition-colors"
            aria-label="Options"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Horizontal Method Tabs (Notes, Quiz, Flashcards, Cloze, Written, Tutor) */}
      <div className="px-3 bg-[#121318]">
        <MethodTabs activeMethod={activeMethod} onSelectMethod={setActiveMethod} />
      </div>

      {/* Live Mastery Status Badges (Unfamiliar, Learning, Familiar, Mastered) */}
      <div className="px-3 py-1 bg-[#121318] border-b border-[#1C1E26]">
        <MasteryHeader mastery={mastery} />
      </div>

      {/* Main Active Study View */}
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
            onEvaluate={async (q, studentAns) => {
              const res = await fetch('http://localhost:8000/api/v1/tutor/evaluate-written', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  question_prompt: q.prompt,
                  model_answer: q.model_answer,
                  rubric_keywords: q.rubric_keywords || [],
                  student_response: studentAns,
                }),
              });
              return await res.json();
            }}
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
          <div className="p-6 text-center text-xs text-zinc-400 my-auto">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#1C1E26] border border-[#2B2E3C] flex items-center justify-center text-zinc-300">
              <FolderPlus className="w-6 h-6" />
            </div>
            <p className="font-semibold text-white mb-1">
              ZOO112 SkinskeletalmuscularsystemsLMS2021a.pdf
            </p>
            <p className="text-[11px] text-zinc-500">68 Slides • Extracted & Indexed for AI</p>
          </div>
        )}

        {activeMethod === 'podcast' && (
          <div className="p-6 text-center text-xs text-zinc-400 my-auto">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#1C1E26] border border-[#2B2E3C] flex items-center justify-center text-[#FF5226]">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="font-semibold text-white mb-1">Audio Overview Ready</p>
            <p className="text-[11px] text-zinc-500">
              Conversational episode by Michael & Anna summarizing the course pack.
            </p>
          </div>
        )}
      </div>

      {/* Floating Tutor Conversational Chat Drawer */}
      <TutorChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        studySetId="00000000-0000-0000-0000-000000000000"
        studySetTitle="Mammalian Anatomy and Physiology"
      />

      {/* Onboarding & Upload Modal */}
      <GenerateModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onGenerateSuccess={(data) => {
          alert(`Study set generation initiated for "${data.title || 'Course'}"!`);
        }}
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
