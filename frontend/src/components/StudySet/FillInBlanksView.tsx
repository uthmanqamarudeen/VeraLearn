'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Check, X } from 'lucide-react';
import { FillInBlankItem } from '@/types';

interface FillInBlanksViewProps {
  items: FillInBlankItem[];
  onRecordAttempt?: (itemId: string, isCorrect: boolean) => void;
}

export const FillInBlanksView: React.FC<FillInBlanksViewProps> = ({ items, onRecordAttempt }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  if (!items || items.length === 0) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No fill-in-the-blank items generated yet for this study set.
      </div>
    );
  }

  const currentItem = items[currentIndex];

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputVal.trim() || submitted) return;

    const normalizedInput = inputVal.trim().toLowerCase();
    const normalizedTarget = currentItem.blank_answer.trim().toLowerCase();
    const correct = normalizedInput === normalizedTarget;

    setIsCorrect(correct);
    setSubmitted(true);

    if (onRecordAttempt) {
      onRecordAttempt(currentItem.id, correct);
    }
  };

  const handleNext = () => {
    setInputVal('');
    setShowHint(false);
    setSubmitted(false);
    setIsCorrect(null);
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  const handlePrev = () => {
    setInputVal('');
    setShowHint(false);
    setSubmitted(false);
    setIsCorrect(null);
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  return (
    <div className="flex flex-col justify-between min-h-[520px] w-full max-w-md mx-auto py-4 px-2">
      {/* Central Question Card */}
      <div className="w-full bg-[#18191E] border border-[#2B2D38] rounded-3xl p-7 my-auto shadow-xl">
        <p className="text-lg font-medium text-white text-center leading-relaxed mb-8">
          {currentItem.prompt_with_blank}
        </p>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            disabled={submitted}
            placeholder="Type your answer"
            className="w-full px-5 py-4 rounded-2xl bg-[#121316] border border-[#2E313D] text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5226] text-center font-medium text-base transition-colors"
          />

          {/* Hint Trigger */}
          {currentItem.hint && !submitted && (
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="flex items-center justify-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors py-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Need a hint?</span>
            </button>
          )}

          {/* Hint Box */}
          {showHint && !submitted && (
            <div className="p-3 bg-sky-950/30 border border-sky-800/40 rounded-xl text-xs text-sky-200 text-center animate-fadeIn">
              {currentItem.hint}
            </div>
          )}

          {/* Submission Result Feedback */}
          {submitted && (
            <div
              className={`p-4 rounded-2xl border text-center animate-fadeIn ${
                isCorrect
                  ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/30 border-rose-500/50 text-rose-300'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 font-bold text-sm mb-1">
                {isCorrect ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Correct!</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-rose-400" />
                    <span>Correct answer: {currentItem.blank_answer}</span>
                  </>
                )}
              </div>
              <p className="text-xs text-zinc-300 mt-1">{currentItem.full_sentence}</p>
            </div>
          )}

          {/* Primary Action Button */}
          {!submitted ? (
            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="w-full py-4 rounded-2xl bg-[#1F4194] hover:bg-[#2750B5] disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-md mt-2"
            >
              Submit
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-4 rounded-2xl bg-[#FF5226] hover:bg-[#E84318] text-white font-semibold text-sm transition-all shadow-md mt-2"
            >
              Next Question
            </button>
          )}
        </form>
      </div>

      {/* Bottom Navigation */}
      <div className="flex items-center justify-between w-full px-6 py-4 mt-2">
        <button
          onClick={handlePrev}
          className="w-11 h-11 rounded-full bg-[#202229] hover:bg-[#2A2D36] text-white flex items-center justify-center transition-colors"
          aria-label="Previous question"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="text-sm font-semibold tracking-wider text-zinc-300">
          {currentIndex + 1} / {items.length}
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
