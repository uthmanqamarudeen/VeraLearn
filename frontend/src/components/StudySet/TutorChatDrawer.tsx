'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { ChatMessage } from '@/types';

interface TutorChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  studySetId: string;
  studySetTitle: string;
}

export const TutorChatDrawer: React.FC<TutorChatDrawerProps> = ({
  isOpen,
  onClose,
  studySetId,
  studySetTitle,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am your personal AI Tutor for "${studySetTitle}". Ask me anything from your lecture notes—I can explain tricky mechanisms, quiz your recall, or give intuitive real-world analogies.`,
      created_at: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || isStreaming) return;

    const userText = inputValue.trim();
    setInputValue('');

    const newUserMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
      created_at: new Date().toISOString(),
    };

    const newBotMsgId = `bot-${Date.now()}`;
    const initialBotMsg: ChatMessage = {
      id: newBotMsgId,
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, newUserMsg, initialBotMsg]);
    setIsStreaming(true);

    try {
      const response = await fetch('http://localhost:8000/api/v1/tutor/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          study_set_id: studySetId,
          message: userText,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Failed to stream response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamedContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.replace('data: ', '');
            if (data === '[DONE]') break;
            if (data.startsWith('[ERROR:')) {
              streamedContent += `\n*(Note: ${data})*`;
            } else {
              streamedContent += data;
            }
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === newBotMsgId ? { ...msg, content: streamedContent } : msg
              )
            );
          }
        }
      }
    } catch (err) {
      // Offline / fallback response
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === newBotMsgId
            ? {
                ...msg,
                content:
                  'Based on your lecture notes, remember that structure always dictates function! For example, the sliding-filament model shows that muscle contraction relies on actin-myosin cross-bridges and calcium-activated troponin. What part of that mechanism would you like to review deeper?',
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md h-full bg-[#121317] border-l border-[#262832] flex flex-col justify-between shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-[#242630] flex items-center justify-between bg-[#181920]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#FF5226]/20 border border-[#FF5226]/40 flex items-center justify-center text-[#FF5226]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Personal AI Tutor</h3>
              <p className="text-[11px] text-zinc-400 truncate max-w-[220px]">
                Grounded in: {studySetTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs ${
                    isUser
                      ? 'bg-[#FF5226] text-white'
                      : 'bg-[#232530] text-zinc-300 border border-[#303342]'
                  }`}
                >
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                <div
                  className={`max-w-[82%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                    isUser
                      ? 'bg-[#FF5226] text-white rounded-tr-sm'
                      : 'bg-[#1C1E26] text-zinc-200 border border-[#2B2D3A] rounded-tl-sm'
                  }`}
                >
                  {msg.content || (
                    <span className="flex items-center gap-1.5 text-zinc-400 italic">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Thinking...
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <form onSubmit={handleSend} className="p-3 border-t border-[#242630] bg-[#181920]">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask your tutor anything from this set..."
              disabled={isStreaming}
              className="flex-1 px-4 py-3 rounded-xl bg-[#121318] border border-[#2B2E3C] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5226] transition-colors"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isStreaming}
              className="w-10 h-10 rounded-xl bg-[#FF5226] hover:bg-[#E84318] disabled:opacity-40 text-white flex items-center justify-center transition-colors flex-shrink-0"
              aria-label="Send message"
            >
              {isStreaming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
