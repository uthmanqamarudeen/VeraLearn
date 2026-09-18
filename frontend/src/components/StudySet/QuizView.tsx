'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Info } from 'lucide-react';
import { QuizQuestion } from '@/types';

interface QuizViewProps {
  questions: QuizQuestion[];
  onRecordAttempt?: (questionId: string, isCorrect: boolean) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({ questions, onRecordAttempt }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  if (!questions || questions.length === 0) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No quiz questions generated yet for this study set.
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const hasAnswered = selectedOption !== null;

  const handleSelectOption = (index: number) => {
    if (hasAnswered) return;
    setSelectedOption(index);
    const isCorrect = index === currentQ.correct_option_index;
    if (onRecordAttempt) {
      onRecordAttempt(currentQ.id, isCorrect);
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    setCurrentIndex((prev) => (prev + 1) % questions.length);
  };

  const handlePrev = () => {
    setSelectedOption(null);
    setCurrentIndex((prev) => (prev - 1 + questions.length) % questions.length);
  };

  return (
    <div className="flex flex-col justify-between min-h-[520px] w-full max-w-md mx-auto py-4 px-2">
      {/* Question Stem */}
      <div className="mb-6">
        <h2 className="text-lg font-medium text-white leading-relaxed">
          {currentQ.question}
        </h2>
      </div>

      {/* 4 Numbered Option Buttons (Matching Screenshot) */}
      <div className="flex flex-col gap-3 my-auto">
        {currentQ.options.map((optionText, idx) => {
          const isSelected = selectedOption === idx;
          const isCorrect = idx === currentQ.correct_option_index;

          let btnStyles = 'bg-[#1C1D24] border-[#2A2C35] text-zinc-200 hover:border-zinc-500';
          let badgeStyles = 'bg-[#2A2B35] text-zinc-400';

          if (hasAnswered) {
            if (isCorrect) {
              btnStyles = 'bg-[#0E2A1E] border-emerald-500/80 text-emerald-100 shadow-md shadow-emerald-950/40';
              badgeStyles = 'bg-emerald-500 text-black font-bold';
            } else if (isSelected) {
              btnStyles = 'bg-[#2E1418] border-rose-500/80 text-rose-100';
              badgeStyles = 'bg-rose-500 text-white font-bold';
            } else {
              btnStyles = 'bg-[#16171C] border-zinc-800/60 text-zinc-600 opacity-60';
            }
          }

          return (
            <button
              key={idx}
              onClick={() => handleSelectOption(idx)}
              disabled={hasAnswered}
              className={`w-full p-4 rounded-2xl border text-left flex items-start gap-3.5 transition-all text-sm leading-relaxed ${btnStyles}`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center text-xs font-semibold ${badgeStyles}`}
              >
                {idx + 1}
              </span>
              <span className="pt-0.5 flex-1">{optionText}</span>
              {hasAnswered && isCorrect && (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              )}
              {hasAnswered && isSelected && !isCorrect && (
                <XCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation Box (Revealed upon answer) */}
      {hasAnswered && (
        <div className="mt-4 p-4 rounded-2xl bg-[#17181F] border border-[#2B2D38] animate-fadeIn">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1.5">
            <Info className="w-3.5 h-3.5" />
            <span>Explanation</span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">{currentQ.explanation}</p>
        </div>
      )}

      {/* Bottom Pagination Bar */}
      <div className="flex items-center justify-between w-full px-6 py-4 mt-2">
        <button
          onClick={handlePrev}
          className="w-11 h-11 rounded-full bg-[#202229] hover:bg-[#2A2D36] text-white flex items-center justify-center transition-colors"
          aria-label="Previous question"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="text-sm font-semibold tracking-wider text-zinc-300">
          {currentIndex + 1} / {questions.length}
        </span>

        <button
          onClick={handleNext}
          className="w-11 h-11 rounded-full bg-[#202229] hover:bg-[#2A2D36] text-white flex items-center justify-center transition-colors"
          aria-label="Next question"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
