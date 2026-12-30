-- ==============================================================================
-- VERALEARN - INITIAL DATABASE SCHEMA (SUPABASE POSTGRESQL)
-- ==============================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. CUSTOM TYPES & ENUMS
create type mastery_status as enum ('unfamiliar', 'learning', 'familiar', 'mastered');
create type item_type_enum as enum ('flashcard', 'quiz', 'fill_in_blank', 'written');
create type message_role as enum ('user', 'assistant', 'system');

-- 3. PROFILES TABLE (Mirrors Supabase Auth Users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  tier text default 'free' check (tier in ('free', 'starter', 'pro')),
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 4. STUDY SETS TABLE
create table if not exists public.study_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  language text default 'English',
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 5. SOURCE DOCUMENTS TABLE (Uploaded PDFs & Course Material)
create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  file_size_bytes bigint,
  mime_type text not null default 'application/pdf',
  extracted_text text,
  extracted_tokens integer default 0,
  page_count integer default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 6. NOTES ARTIFACT
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  title text not null,
  content_markdown text not null,
  sections jsonb default '[]'::jsonb, -- Structured topic hierarchy
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique(study_set_id)
);

-- 7. FLASHCARDS ARTIFACT
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  question text not null,
  answer text not null,
  topic_tag text,
  order_index integer not null default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 8. QUIZ / MULTIPLE CHOICE QUESTIONS
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  question text not null,
  options jsonb not null, -- Array of 4 strings e.g. ["A", "B", "C", "D"]
  correct_option_index integer not null check (correct_option_index between 0 and 3),
  explanation text not null,
  topic_tag text,
  order_index integer not null default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 9. FILL IN THE BLANKS (CLOZE DELETION)
create table if not exists public.fill_in_blanks (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  prompt_with_blank text not null,
  blank_answer text not null,
  full_sentence text not null,
  hint text,
  topic_tag text,
  order_index integer not null default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 10. WRITTEN TEST QUESTIONS
create table if not exists public.written_questions (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  prompt text not null,
  model_answer text not null,
  explanation text not null,
  rubric_keywords jsonb default '[]'::jsonb,
  topic_tag text,
  order_index integer not null default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 11. TUTOR LESSON ARTIFACT
create table if not exists public.tutor_lessons (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  title text not null,
  content_markdown text not null,
  analogies jsonb default '[]'::jsonb,
  think_about_it_prompts jsonb default '[]'::jsonb,
  summary text,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique(study_set_id)
);

-- 12. INTERACTIVE TUTOR CHAT (GROUNDED MULTI-TURN CONVERSATIONS)
create table if not exists public.tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text default 'Tutor Session',
  created_at timestamptz default timezone('utc'::text, now()) not null
);

create table if not exists public.tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.tutor_conversations(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role message_role not null,
  content text not null,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 13. ITEM MASTERY (SPACED REPETITION & ADAPTIVE LEARNING ENGINE)
create table if not exists public.item_mastery (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  study_set_id uuid not null references public.study_sets(id) on delete cascade,
  item_type item_type_enum not null,
  item_id uuid not null,
  status mastery_status default 'unfamiliar' not null,
  repetitions integer default 0 not null,
  ease_factor double precision default 2.5 not null,
  interval_days integer default 0 not null,
  next_review_at timestamptz default timezone('utc'::text, now()) not null,
  last_reviewed_at timestamptz,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique(user_id, item_type, item_id)
);

-- 14. INDEXES FOR HIGH-EFFICIENCY QUERIES
create index if not exists idx_study_sets_user on public.study_sets(user_id);
create index if not exists idx_source_documents_set on public.source_documents(study_set_id);
create index if not exists idx_flashcards_set on public.flashcards(study_set_id);
create index if not exists idx_quiz_set on public.quiz_questions(study_set_id);
create index if not exists idx_blanks_set on public.fill_in_blanks(study_set_id);
create index if not exists idx_written_set on public.written_questions(study_set_id);
create index if not exists idx_mastery_lookup on public.item_mastery(user_id, study_set_id, status);
create index if not exists idx_mastery_review on public.item_mastery(user_id, next_review_at);
create index if not exists idx_tutor_messages_conv on public.tutor_messages(conversation_id);

-- 15. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.profiles enable row level security;
alter table public.study_sets enable row level security;
alter table public.source_documents enable row level security;
alter table public.notes enable row level security;
alter table public.flashcards enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.fill_in_blanks enable row level security;
alter table public.written_questions enable row level security;
alter table public.tutor_lessons enable row level security;
alter table public.tutor_conversations enable row level security;
alter table public.tutor_messages enable row level security;
alter table public.item_mastery enable row level security;

-- Profiles: users can view and update their own profile, but cannot self-upgrade tier
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and tier = (select p.tier from public.profiles p where p.id = auth.uid())
  );

-- Study Sets: users can only manage their own sets
create policy "Users can view own study sets" on public.study_sets
  for select using (auth.uid() = user_id);
create policy "Users can insert own study sets" on public.study_sets
  for insert with check (auth.uid() = user_id);
create policy "Users can update own study sets" on public.study_sets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own study sets" on public.study_sets
  for delete using (auth.uid() = user_id);

-- Source Documents: scoped strictly to owning study_set
create policy "Users view source documents" on public.source_documents
  for select using (exists (select 1 from public.study_sets s where s.id = source_documents.study_set_id and s.user_id = auth.uid()));
create policy "Users manage source documents" on public.source_documents
  for all
  using (exists (select 1 from public.study_sets s where s.id = source_documents.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = source_documents.study_set_id and s.user_id = auth.uid()));

-- Child Artifacts Policies (via study_sets join with explicit USING and WITH CHECK)
create policy "Users view child items" on public.flashcards
  for select using (exists (select 1 from public.study_sets s where s.id = flashcards.study_set_id and s.user_id = auth.uid()));
create policy "Users manage flashcards" on public.flashcards
  for all
  using (exists (select 1 from public.study_sets s where s.id = flashcards.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = flashcards.study_set_id and s.user_id = auth.uid()));

create policy "Users view quiz questions" on public.quiz_questions
  for select using (exists (select 1 from public.study_sets s where s.id = quiz_questions.study_set_id and s.user_id = auth.uid()));
create policy "Users manage quiz questions" on public.quiz_questions
  for all
  using (exists (select 1 from public.study_sets s where s.id = quiz_questions.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = quiz_questions.study_set_id and s.user_id = auth.uid()));

create policy "Users view fill in blanks" on public.fill_in_blanks
  for select using (exists (select 1 from public.study_sets s where s.id = fill_in_blanks.study_set_id and s.user_id = auth.uid()));
create policy "Users manage fill in blanks" on public.fill_in_blanks
  for all
  using (exists (select 1 from public.study_sets s where s.id = fill_in_blanks.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = fill_in_blanks.study_set_id and s.user_id = auth.uid()));

create policy "Users view written questions" on public.written_questions
  for select using (exists (select 1 from public.study_sets s where s.id = written_questions.study_set_id and s.user_id = auth.uid()));
create policy "Users manage written questions" on public.written_questions
  for all
  using (exists (select 1 from public.study_sets s where s.id = written_questions.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = written_questions.study_set_id and s.user_id = auth.uid()));

create policy "Users view notes" on public.notes
  for select using (exists (select 1 from public.study_sets s where s.id = notes.study_set_id and s.user_id = auth.uid()));
create policy "Users manage notes" on public.notes
  for all
  using (exists (select 1 from public.study_sets s where s.id = notes.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = notes.study_set_id and s.user_id = auth.uid()));

create policy "Users view tutor lessons" on public.tutor_lessons
  for select using (exists (select 1 from public.study_sets s where s.id = tutor_lessons.study_set_id and s.user_id = auth.uid()));
create policy "Users manage tutor lessons" on public.tutor_lessons
  for all
  using (exists (select 1 from public.study_sets s where s.id = tutor_lessons.study_set_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.study_sets s where s.id = tutor_lessons.study_set_id and s.user_id = auth.uid()));

create policy "Users manage tutor conversations" on public.tutor_conversations
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.study_sets s where s.id = tutor_conversations.study_set_id and s.user_id = auth.uid())
  );

create policy "Users manage tutor messages" on public.tutor_messages
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.study_sets s where s.id = tutor_messages.study_set_id and s.user_id = auth.uid())
  );

create policy "Users manage item mastery" on public.item_mastery
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.study_sets s where s.id = item_mastery.study_set_id and s.user_id = auth.uid())
  );

-- 16. PROFILE AUTO-CREATION TRIGGER
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
