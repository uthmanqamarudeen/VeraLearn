import React from 'react';
import { MasterySummary } from '@/types';

interface MasteryHeaderProps {
  mastery: MasterySummary;
}

export const MasteryHeader: React.FC<MasteryHeaderProps> = ({ mastery }) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 px-1">
      {/* Unfamiliar */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#2A1416] border border-[#EF4444]/40 text-[#EF4444] whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
        <span>{mastery.unfamiliar} Unfamiliar</span>
      </div>

      {/* Learning */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#2B2113] border border-[#F59E0B]/40 text-[#F59E0B] whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
        <span>{mastery.learning} Learning</span>
      </div>

      {/* Familiar */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#122038] border border-[#3B82F6]/40 text-[#3B82F6] whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
        <span>{mastery.familiar} Familiar</span>
      </div>

      {/* Mastered */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#10281E] border border-[#10B981]/40 text-[#10B981] whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-[#10B981]" />
        <span>{mastery.mastered} Mastered</span>
      </div>
    </div>
  );
};
