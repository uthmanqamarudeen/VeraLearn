import React from 'react';
import {
  FileText,
  CheckSquare,
  Layers,
  PenTool,
  ClipboardList,
  GraduationCap,
  Headphones,
  BookOpen,
} from 'lucide-react';
import { StudyMethod } from '@/types';

interface MethodTabsProps {
  activeMethod: StudyMethod;
  onSelectMethod: (method: StudyMethod) => void;
}

const METHODS: { id: StudyMethod; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'quiz', label: 'Quiz', icon: CheckSquare },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'fill_in_blanks', label: 'Fill in the Blank', icon: PenTool },
  { id: 'written_test', label: 'Written Test', icon: ClipboardList },
  { id: 'tutor_lesson', label: 'Personal Tutor', icon: GraduationCap },
  { id: 'podcast', label: 'Podcast', icon: Headphones },
  { id: 'content', label: 'Content', icon: BookOpen },
];

export const MethodTabs: React.FC<MethodTabsProps> = ({ activeMethod, onSelectMethod }) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 border-b border-[#24262E]">
      {METHODS.map((method) => {
        const Icon = method.icon;
        const isActive = activeMethod === method.id;
        return (
          <button
            key={method.id}
            onClick={() => onSelectMethod(method.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              isActive
                ? 'bg-[#2E3038] text-white shadow-sm'
                : 'text-zinc-400 hover:text-white hover:bg-[#1E2026]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{method.label}</span>
          </button>
        );
      })}
    </div>
  );
};
