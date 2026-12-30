'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Award, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { WrittenQuestion } from '@/types';
import { evaluateWrittenOffline, WrittenEvalResult } from '@/lib/mastery';

interface WrittenTestViewProps {
  questions: WrittenQuestion[];
  onEvaluate?: (question: WrittenQuestion, studentAnswer: string) => Promise<WrittenEvalResult>;
  onRecordAttempt?: (questionId: string, isCorrect: boolean) => void;
}

export const WrittenTestView: React.FC<WrittenTestViewProps> = ({
  questions,
  onEvaluate,
  onRecordAttempt,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<WrittenEvalResult | null>(null);

  if (!questions || questions.length === 0) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No written test questions generated yet for this study set.
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  const handleSubmit = async () => {
    if (!answerText.trim() || isEvaluating) return;

    let result: WrittenEvalResult;
    if (onEvaluate) {
      setIsEvaluating(true);
      try {
        result = await onEvaluate(currentQ, answerText);
      } catch {
        result = evaluateWrittenOffline(answerText, currentQ.rubric_keywords);
      } finally {
        setIsEvaluating(false);
      }
    } else {
      result = evaluateWrittenOffline(answerText, currentQ.rubric_keywords);
    }

    setEvaluation(result);
    if (onRecordAttempt) {
      onRecordAttempt(currentQ.id, result.is_correct_or_passing);
    }
  };

  const handleNext = () => {
    setAnswerText('');
    setEvaluation(null);
    setCurrentIndex((prev) => (prev + 1) % questions.length);
  };

  const handlePrev = () => {
    setAnswerText('');
    setEvaluation(null);
    setCurrentIndex((prev) => (prev - 1 + questions.length) % questions.length);
  };

  return (
    <div className="flex flex-col justify-between min-h-[520px] w-full max-w-md mx-auto py-4 px-2">
      {/* Question Stem */}
      <div className="mb-4">
        <h2 className="text-lg font-medium text-white leading-relaxed">
          {currentQ.prompt}
        </h2>
      </div>

      {/* Answer Area or Evaluation Result */}
      {!evaluation ? (
        <div className="flex flex-col gap-4 my-auto">
          <textarea
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Type your answer here..."
            rows={7}
            className="w-full p-4 rounded-3xl bg-[#18191E] border border-[#2A2C37] text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#FF5226] text-sm leading-relaxed resize-none transition-colors"
          />

          <button
            onClick={handleSubmit}
            disabled={!answerText.trim() || isEvaluating}
            className="w-full py-4 rounded-2xl bg-[#1F4194] hover:bg-[#2750B5] disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Evaluating response...</span>
              </>
            ) : (
              <span>Submit</span>
            )}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 my-auto overflow-y-auto max-h-[380px] pr-1">
          {/* Score Badge */}
          <div className="p-4 rounded-2xl bg-[#1C1E26] border border-[#2F323D] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-400" />
              <div>
                <span className="font-semibold text-sm text-zinc-200 block">
                  {evaluation.is_offline_check ? 'Rubric Self-Check' : 'Evaluation Score'}
                </span>
                {evaluation.is_offline_check && (
                  <span className="text-[10px] text-zinc-400">
                    Connect backend for AI grading
                  </span>
                )}
              </div>
            </div>
            <span
              className={`text-lg font-bold ${
                evaluation.score_percentage >= 60 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {evaluation.score_percentage}%
            </span>
          </div>

          {/* Feedback */}
          <div className="p-4 rounded-2xl bg-[#18191E] border border-[#2A2C37] text-xs leading-relaxed text-zinc-300">
            <p className="font-medium text-zinc-200 mb-2">{evaluation.feedback}</p>
            {evaluation.strengths.length > 0 && (
              <div className="mt-2 text-emerald-400 flex items-start gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>{evaluation.strengths.join(', ')}</span>
              </div>
            )}
            {evaluation.missing_key_points.length > 0 && (
              <div className="mt-2 text-rose-400 flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>Key areas: {evaluation.missing_key_points.join(', ')}</span>
              </div>
            )}
          </div>

          {/* Model Answer Standard */}
          <div className="p-4 rounded-2xl bg-[#15161C] border border-[#262833] text-xs leading-relaxed">
            <div className="text-zinc-400 font-semibold uppercase tracking-wider mb-1">
              Benchmark Model Answer
            </div>
            <p className="text-zinc-200">{currentQ.model_answer}</p>
            <div className="text-zinc-400 font-semibold uppercase tracking-wider mt-3 mb-1">
              Explanation
            </div>
            <p className="text-zinc-400">{currentQ.explanation}</p>
          </div>

          <button
            onClick={handleNext}
            className="w-full py-3.5 rounded-2xl bg-[#FF5226] hover:bg-[#E84318] text-white font-semibold text-sm transition-all shadow-md"
          >
            Next Question
          </button>
        </div>
      )}

      {/* Bottom Pagination */}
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
