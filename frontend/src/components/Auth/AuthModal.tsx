'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2, LogOut, ShieldCheck, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  onAuthChange: (email: string | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  onAuthChange,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setInfo(null);
      setPassword('');
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isSupabaseConfigured) {
      setError(
        'Supabase is not configured. Copy frontend/.env.example to frontend/.env.local to enable authentication.'
      );
      return;
    }

    setIsLoading(true);
    try {
      if (mode === 'signin') {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        onAuthChange(data.user?.email ?? null);
        onClose();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session?.user?.email) {
          onAuthChange(data.session.user.email);
          onClose();
        } else {
          setInfo(
            'Account created! Check your email to confirm your address before signing in.'
          );
        }
      }
    } catch {
      setError('Authentication request failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await supabase.auth.signOut();
      onAuthChange(null);
      onClose();
    } catch {
      setError('Could not sign out. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-[#16171D] border border-[#272935] rounded-3xl p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-full hover:bg-zinc-800 transition-colors"
          aria-label="Close account dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-full bg-[#FF5226]/20 border border-[#FF5226]/40 flex items-center justify-center text-[#FF5226]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              {userEmail ? 'Account' : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="text-[11px] text-zinc-400">
              Secured by Supabase Auth
            </p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 text-xs text-amber-200 leading-relaxed">
              Supabase environment variables are not configured yet. You can continue exploring
              the interactive offline Demo Mode, or copy{' '}
              <code className="px-1 py-0.5 rounded bg-black/40">frontend/.env.example</code> to{' '}
              <code className="px-1 py-0.5 rounded bg-black/40">frontend/.env.local</code> to
              enable live authentication and PDF generation.
            </div>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-[#2E3038] hover:bg-[#3A3D47] text-white text-xs font-semibold transition-colors"
            >
              Continue in Demo Mode
            </button>
          </div>
        ) : userEmail ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#1D1F27] border border-[#2B2E3C] text-xs text-zinc-200">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Signed in as
              </div>
              <div className="font-semibold break-all">{userEmail}</div>
            </div>
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              onClick={handleSignOut}
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121318] border border-[#2B2E3C] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5226]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121318] border border-[#2B2E3C] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5226]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-[#FF5226] hover:bg-[#E84318] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              className="w-full text-center text-[11px] text-zinc-400 hover:text-white transition-colors pt-1"
            >
              {mode === 'signin'
                ? 'Need an account? Sign up'
                : 'Already have an account? Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
