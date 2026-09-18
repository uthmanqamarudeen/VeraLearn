'use client';

import React, { useState } from 'react';
import {
  X,
  FileText,
  UploadCloud,
  Headphones,
  Layers,
  CheckSquare,
  ClipboardList,
  PenTool,
  GraduationCap,
  Trash2,
  Plus,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { StudyMethod } from '@/types';

interface GenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateSuccess: (newSetData: any) => void;
}

type Step = 'select_file' | 'choose_methods' | 'generating';

export const GenerateModal: React.FC<GenerateModalProps> = ({
  isOpen,
  onClose,
  onGenerateSuccess,
}) => {
  const [step, setStep] = useState<Step>('select_file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedMethods, setSelectedMethods] = useState<StudyMethod[]>([
    'notes',
    'flashcards',
    'quiz',
    'fill_in_blanks',
    'written_test',
    'tutor_lesson',
  ]);
  const [language, setLanguage] = useState('English');
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const toggleMethod = (method: StudyMethod) => {
    setSelectedMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleStartGeneration = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setStep('generating');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('user_id', '00000000-0000-0000-0000-000000000000');
      formData.append('selected_methods', selectedMethods.join(','));
      formData.append('language', language);

      const res = await fetch('http://localhost:8000/api/v1/generate/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      onGenerateSuccess(data);
      onClose();
    } catch (err) {
      // Offline fallback simulation
      setTimeout(() => {
        onGenerateSuccess({
          title: selectedFile.name.replace('.pdf', ''),
          selected_methods: selectedMethods,
        });
        onClose();
      }, 2000);
    } finally {
      setIsUploading(false);
    }
  };

  const METHOD_CARDS: { id: StudyMethod; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'notes', label: 'Notes', icon: FileText },
    { id: 'podcast', label: 'Podcast', icon: Headphones },
    { id: 'flashcards', label: 'Flashcards', icon: Layers },
    { id: 'quiz', label: 'Quiz', icon: CheckSquare },
    { id: 'written_test', label: 'Written', icon: ClipboardList },
    { id: 'fill_in_blanks', label: 'Fill in the Bla...', icon: PenTool },
    { id: 'tutor_lesson', label: 'Tutor', icon: GraduationCap },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-[#16171D] border border-[#272935] rounded-3xl p-6 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-zinc-400 hover:text-white rounded-full hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* STEP 1: Upload File */}
        {step === 'select_file' && (
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Please upload your file</h2>
            <p className="text-xs text-zinc-400 mb-6">
              We will turn your file into insane, curriculum-grade study material.
            </p>

            {!selectedFile ? (
              <label className="border-2 border-dashed border-[#2E313E] hover:border-[#FF5226] rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#111216]">
                <UploadCloud className="w-10 h-10 text-[#FF5226] mb-3 stroke-[1.5]" />
                <span className="text-sm font-semibold text-white">Click to select PDF</span>
                <span className="text-xs text-zinc-500 mt-1">PDF lecture slides, textbook, notes</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="p-4 rounded-2xl bg-[#1D1F27] border border-[#2B2E3C] flex items-center justify-between">
                  <div className="flex items-center gap-3 truncate">
                    <FileText className="w-6 h-6 text-[#FF5226] flex-shrink-0" />
                    <div className="truncate">
                      <div className="text-xs font-semibold text-white truncate">
                        {selectedFile.name}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        PDF • {(selectedFile.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="p-2 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-zinc-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <label className="border border-dashed border-[#2E313E] rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer bg-[#111216]">
                  <Plus className="w-4 h-4" />
                  <span>Replace or select different file</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  onClick={() => setStep('choose_methods')}
                  className="w-full py-4 rounded-2xl bg-[#FF5226] hover:bg-[#E84318] text-white font-semibold text-sm transition-all shadow-md mt-4"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Choose Methods (Matching 4.jpg) */}
        {step === 'choose_methods' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Choose Methods</h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-6">
              {METHOD_CARDS.map((m) => {
                const Icon = m.icon;
                const isSelected = selectedMethods.includes(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={() => toggleMethod(m.id)}
                    className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'bg-[#232530] border-[#FF5226] text-white shadow-md shadow-[#FF5226]/10'
                        : 'bg-[#181920] border-[#262833] text-zinc-400 hover:border-zinc-600'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 ${
                        isSelected ? 'text-[#FF5226]' : 'text-zinc-500'
                      }`}
                    />
                    <span className="text-xs font-semibold truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Language Selector */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#181920] border border-[#272935] mb-6">
              <span className="text-xs font-medium text-zinc-400">Study Set Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="English" className="bg-[#181920]">
                  🇺🇸 English
                </option>
                <option value="French" className="bg-[#181920]">
                  🇫🇷 French
                </option>
                <option value="Spanish" className="bg-[#181920]">
                  🇪🇸 Spanish
                </option>
              </select>
            </div>

            <button
              onClick={handleStartGeneration}
              disabled={selectedMethods.length === 0}
              className="w-full py-4 rounded-2xl bg-[#FF5226] hover:bg-[#E84318] disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-[#FF5226]/20"
            >
              Generate
            </button>
          </div>
        )}

        {/* STEP 3: Generating Screen */}
        {step === 'generating' && (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#FF5226]/20 border border-[#FF5226] flex items-center justify-center text-[#FF5226] mb-4 animate-pulse">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">
              Synthesizing Your Study Set...
            </h3>
            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed mb-6">
              Gemini 1.5 Flash is extracting lecture slides, generating active recall pairs, and
              calibrating plausible test distractors.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#FF5226] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Decomposing course concepts</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
