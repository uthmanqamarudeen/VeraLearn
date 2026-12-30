'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Lightbulb, MessageCircle, HelpCircle } from 'lucide-react';
import { TutorLessonData } from '@/types';

interface TutorLessonViewProps {
  lesson?: TutorLessonData;
  onOpenChat: () => void;
}

export const TutorLessonView: React.FC<TutorLessonViewProps> = ({ lesson, onOpenChat }) => {
  if (!lesson) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No tutor lesson generated yet for this study set.
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto py-4 px-3 pb-28 relative">
      <h1 className="text-xl font-bold text-white mb-6 leading-snug">
        {lesson.title}
      </h1>

      <div className="flex flex-col gap-6 text-xs text-zinc-300 leading-relaxed">
        {/* Analogies Card */}
        {lesson.analogies && lesson.analogies.length > 0 && (
          <div className="p-5 rounded-3xl bg-[#1D1E26] border border-[#2B2D3A] shadow-lg">
            <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider text-[11px] mb-2">
              <Lightbulb className="w-4 h-4" />
              <span>Intuitive Analogy</span>
            </div>
            {lesson.analogies.map((a, idx) => (
              <div key={idx} className="mt-2">
                <span className="font-semibold text-white">{a.analogy}: </span>
                <span>{a.explanation}</span>
              </div>
            ))}
          </div>
        )}

        {/* Lesson Markdown Content */}
        <div className="p-5 rounded-3xl bg-[#18191E] border border-[#2A2C37] leading-relaxed shadow-lg space-y-3 prose prose-invert max-w-none text-xs">
          <ReactMarkdown>{lesson.content_markdown}</ReactMarkdown>
        </div>

        {/* Reflective "Think About It" Section */}
        {lesson.think_about_it_prompts && lesson.think_about_it_prompts.length > 0 && (
          <div className="p-5 rounded-3xl bg-[#192230] border border-[#2B3A52] shadow-lg">
            <div className="flex items-center gap-2 text-sky-400 font-bold uppercase tracking-wider text-[11px] mb-2">
              <HelpCircle className="w-4 h-4" />
              <span>Think About It</span>
            </div>
            <ul className="space-y-2 mt-2">
              {lesson.think_about_it_prompts.map((prompt, idx) => (
                <li key={idx} className="text-sky-100 font-medium italic">
                  &ldquo;{prompt}&rdquo;
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary Card */}
        {lesson.summary && (
          <div className="p-5 rounded-3xl bg-[#16171D] border border-[#282933] shadow-lg">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
              Comprehensive Review
            </div>
            <p className="text-zinc-300 leading-relaxed">{lesson.summary}</p>
          </div>
        )}
      </div>

      {/* Floating Chat Bubble Button (Identical to Screenshots) */}
      <button
        onClick={onOpenChat}
        className="fixed bottom-20 right-6 z-40 w-14 h-14 rounded-full bg-white hover:bg-zinc-200 text-black flex items-center justify-center shadow-2xl active:scale-95 transition-all"
        aria-label="Ask Personal AI Tutor"
      >
        <MessageCircle className="w-7 h-7 fill-black" />
      </button>
    </div>
  );
};
