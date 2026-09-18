'use client';

import React from 'react';
import { Search, LayoutGrid, Camera, Plus } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'search' | 'sets' | 'solve';
  onTabChange: (tab: 'search' | 'sets' | 'solve') => void;
  onOpenCreate: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  onOpenCreate,
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-3 pointer-events-none">
      <div className="w-full max-w-md px-4 flex items-center justify-between pointer-events-auto">
        {/* Navigation pill bar */}
        <div className="bg-[#18191E]/95 backdrop-blur-md border border-[#2B2D33] rounded-full px-4 py-2 flex items-center gap-6 shadow-2xl">
          <button
            onClick={() => onTabChange('search')}
            className={`p-2.5 rounded-full transition-colors ${
              activeTab === 'search' ? 'text-white bg-[#282A30]' : 'text-zinc-400 hover:text-white'
            }`}
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            onClick={() => onTabChange('sets')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full font-medium text-sm transition-colors ${
              activeTab === 'sets' ? 'bg-[#2E3038] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Study Sets</span>
          </button>

          <button
            onClick={() => onTabChange('solve')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'solve' ? 'bg-[#2E3038] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Solve</span>
          </button>
        </div>

        {/* Prominent floating orange action button */}
        <button
          onClick={onOpenCreate}
          className="w-14 h-14 rounded-full bg-[#FF5226] hover:bg-[#E84318] active:scale-95 transition-all text-white flex items-center justify-center shadow-lg shadow-[#FF5226]/30"
          aria-label="Create new study set"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
