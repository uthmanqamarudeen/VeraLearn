import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VeraLearn - AI-Powered Active Recall Study Platform',
  description: 'AI-Powered Study Sets, Spaced Repetition, and Conversational Personal Tutor',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#0F1012] text-zinc-100 min-h-screen antialiased select-none">
        {children}
      </body>
    </html>
  );
}
