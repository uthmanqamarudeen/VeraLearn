'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { Flashcard, MasteryStatus } from '@/types';

interface FlashcardsViewProps {
  cards: Flashcard[];
  onRecordAttempt?: (cardId: string, qualityScore: number) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ cards, onRecordAttempt }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (!cards || cards.length === 0) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No flashcards generated yet for this study set.
      </div>
    );
  }

  const currentCard = cards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % cards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  const handleRate = (quality: number) => {
    if (onRecordAttempt && currentCard) {
      onRecordAttempt(currentCard.id, quality);
    }
    handleNext();
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-[480px] w-full max-w-md mx-auto py-4 px-2 select-none">
      {/* 3D Flippable Card Container */}
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="w-full h-80 cursor-pointer perspective-1000 relative my-auto"
      >
        <div
          className={`w-full h-full rounded-3xl p-6 transition-transform duration-500 transform-style-preserve-3d relative shadow-xl border border-[#2E313A] ${
            isFlipped ? 'rotate-y-180 bg-[#1F2128]' : 'bg-[#18191E]'
          }`}
        >
          {/* Card Front (Question) */}
          <div className="absolute inset-0 p-8 flex flex-col justify-between items-center text-center backface-hidden">
            <div className="text-xs tracking-wider uppercase text-zinc-400 font-semibold">
              {currentCard.topic_tag || 'Recall Question'}
            </div>
            <div className="text-xl font-medium text-white px-2 leading-relaxed">
              {currentCard.question}
            </div>
            <div className="text-xs text-zinc-500 flex items-center gap-1.5 font-medium">
              <RotateCw className="w-3.5 h-3.5" />
              <span>Click to flip</span>
            </div>
          </div>

          {/* Card Back (Answer) */}
          <div className="absolute inset-0 p-8 flex flex-col justify-between items-center text-center backface-hidden rotate-y-180">
            <div className="text-xs tracking-wider uppercase text-emerald-400 font-semibold">
              Answer
            </div>
            <div className="text-base font-normal text-zinc-100 px-2 leading-relaxed overflow-y-auto">
              {currentCard.answer}
            </div>
            <div className="text-xs text-zinc-400 font-medium">
              Rate your recall below to optimize review intervals
            </div>
          </div>
        </div>
      </div>

      {/* SM-2 Recall Feedback Buttons (Active when flipped) */}
      {isFlipped && (
        <div className="w-full grid grid-cols-4 gap-2 mb-4 animate-fadeIn">
          <button
            onClick={() => handleRate(1)}
            className="py-2.5 rounded-xl text-xs font-semibold bg-[#2A1416] text-rose-400 border border-rose-500/30 hover:bg-rose-950/40"
          >
            Again
          </button>
          <button
            onClick={() => handleRate(3)}
            className="py-2.5 rounded-xl text-xs font-semibold bg-[#2B2113] text-amber-400 border border-amber-500/30 hover:bg-amber-950/40"
          >
            Hard
          </button>
          <button
            onClick={() => handleRate(4)}
            className="py-2.5 rounded-xl text-xs font-semibold bg-[#122038] text-blue-400 border border-blue-500/30 hover:bg-blue-950/40"
          >
            Good
          </button>
          <button
            onClick={() => handleRate(5)}
            className="py-2.5 rounded-xl text-xs font-semibold bg-[#10281E] text-emerald-400 border border-emerald-500/30 hover:bg-emerald-950/40"
          >
            Easy
          </button>
        </div>
      )}

      {/* Bottom Pagination & Navigation (Matching Screenshot) */}
      <div className="flex items-center justify-between w-full px-6 py-2">
        <button
          onClick={handlePrev}
          className="w-11 h-11 rounded-full bg-[#202229] hover:bg-[#2A2D36] text-white flex items-center justify-center transition-colors"
          aria-label="Previous card"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="text-sm font-semibold tracking-wider text-zinc-300">
          {currentIndex + 1} / {cards.length}
        </span>

        <button
          onClick={handleNext}
          className="w-11 h-11 rounded-full bg-[#202229] hover:bg-[#2A2D36] text-white flex items-center justify-center transition-colors"
          aria-label="Next card"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
