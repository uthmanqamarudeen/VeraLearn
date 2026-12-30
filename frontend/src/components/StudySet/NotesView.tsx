'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import { NotesData } from '@/types';

interface NotesViewProps {
  notes?: NotesData;
}

export const NotesView: React.FC<NotesViewProps> = ({ notes }) => {
  if (!notes) {
    return (
      <div className="py-20 text-center text-zinc-500">
        No notes generated yet for this study set.
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto py-4 px-3 pb-24">
      <h1 className="text-xl font-bold text-white mb-6 leading-snug">
        {notes.title}
      </h1>

      {notes.sections && notes.sections.length > 0 ? (
        <div className="flex flex-col gap-6">
          {notes.sections.map((section, idx) => (
            <div
              key={idx}
              className="p-5 rounded-3xl bg-[#18191E] border border-[#2A2C37] flex flex-col gap-3 shadow-lg"
            >
              <h2 className="text-base font-bold text-[#FF5226] tracking-wide">
                {section.heading}
              </h2>
              {section.subheading && (
                <h3 className="text-sm font-semibold text-zinc-300">
                  {section.subheading}
                </h3>
              )}

              {section.bullet_points.length > 0 && (
                <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-300 leading-relaxed pl-1">
                  {section.bullet_points.map((point, pIdx) => (
                    <li key={pIdx}>{point}</li>
                  ))}
                </ul>
              )}

              {section.key_terms && section.key_terms.length > 0 && (
                <div className="mt-2 pt-3 border-t border-[#262833] flex flex-col gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Key Terminology
                  </div>
                  {section.key_terms.map((kt, ktIdx) => (
                    <div key={ktIdx} className="text-xs text-zinc-300">
                      <span className="font-semibold text-white">{kt.term}: </span>
                      <span>{kt.definition}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="prose prose-invert max-w-none text-xs leading-relaxed text-zinc-300 p-4 bg-[#18191E] rounded-3xl border border-[#2A2C37] space-y-2">
          <ReactMarkdown>{notes.content_markdown}</ReactMarkdown>
        </div>
      )}
    </div>
  );
};
