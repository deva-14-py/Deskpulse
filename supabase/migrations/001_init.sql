-- ============================================================================
-- DeskPulse Phase 2 Step 2: Cloud Persistence Schema & RLS Policies
-- Migration: 001_init.sql
-- Run this inside the Supabase SQL Editor (or via `supabase db push`).
-- ============================================================================

-- Helper trigger function to keep `updated_at` current automatically
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Business Brain / Workspace Profile (1 row per authenticated user)
create table if not exists public.businesses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_name text not null default 'My Business',
  category text not null default '',
  brain_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. Unified AI Inbox Threads (WhatsApp + Email)
create table if not exists public.inbox_threads (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  channel text not null check (channel in ('whatsapp', 'email')),
  customer_name text not null default '',
  customer_contact text not null default '',
  status text not null default 'new',
  temperature text not null default 'warm' check (temperature in ('hot', 'warm', 'cold')),
  unread boolean not null default false,
  last_activity_at timestamptz not null default timezone('utc', now()),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

-- 3. Smart Lead CRM / Pipeline Board
create table if not exists public.pipeline_leads (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  name text not null,
  contact text not null default '',
  service text not null default '',
  value numeric(12, 2) not null default 0,
  quantity integer not null default 1,
  stage text not null default 'new_enquiry'
    check (stage in ('new_enquiry', 'quoted', 'follow_up', 'won', 'lost')),
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'email')),
  temperature text not null default 'warm' check (temperature in ('hot', 'warm', 'cold')),
  enquiry_id text,
  invoice_id text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

-- 4. Expenses & Bill Scanner Ledger
create table if not exists public.expenses (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  vendor text not null,
  date date not null default current_date,
  category text not null default 'Other'
    check (category in ('Supplies', 'Utilities', 'Rent', 'Marketing', 'Staff', 'Other')),
  tax_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null default 0,
  summary text not null default '',
  thumbnail_url text,
  source text not null default 'manual' check (source in ('gemini', 'demo', 'manual')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

-- 5. Quotes & Tax Invoices
create table if not exists public.invoices (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  doc_type text not null default 'quote' check (doc_type in ('quote', 'invoice')),
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date not null default current_date,
  enquiry_id text,
  lead_id text,
  customer_name text not null default '',
  customer_contact text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid')),
  total_amount numeric(12, 2) not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

-- 6. Review & Marketing Studio History (Reviews, Captions, Promo Images)
create table if not exists public.studio_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('review', 'marketing', 'promo_image')),
  platform text not null default '',
  input_summary text not null default '',
  output text not null default '',
  source text not null default 'demo' check (source in ('gemini', 'demo')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, id)
);

-- ============================================================================
-- Indexes for fast per-user hydration
-- ============================================================================
create index if not exists idx_inbox_threads_user_activity
  on public.inbox_threads (user_id, last_activity_at desc);

create index if not exists idx_pipeline_leads_user_stage
  on public.pipeline_leads (user_id, stage, updated_at desc);

create index if not exists idx_expenses_user_date
  on public.expenses (user_id, date desc);

create index if not exists idx_invoices_user_created
  on public.invoices (user_id, created_at desc);

create index if not exists idx_studio_items_user_created
  on public.studio_items (user_id, created_at desc);

-- ============================================================================
-- Triggers for `updated_at`
-- ============================================================================
drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_inbox_threads_updated_at on public.inbox_threads;
create trigger trg_inbox_threads_updated_at
  before update on public.inbox_threads
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_pipeline_leads_updated_at on public.pipeline_leads;
create trigger trg_pipeline_leads_updated_at
  before update on public.pipeline_leads
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_expenses_updated_at on public.expenses;
create trigger trg_expenses_updated_at
  before update on public.expenses
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at
  before update on public.invoices
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- Row Level Security (RLS) — Strict per-user tenant isolation
-- ============================================================================
alter table public.businesses enable row level security;
alter table public.inbox_threads enable row level security;
alter table public.pipeline_leads enable row level security;
alter table public.expenses enable row level security;
alter table public.invoices enable row level security;
alter table public.studio_items enable row level security;

-- businesses policies
drop policy if exists "Users can view own business" on public.businesses;
create policy "Users can view own business"
  on public.businesses for select using (auth.uid() = user_id);
drop policy if exists "Users can insert own business" on public.businesses;
create policy "Users can insert own business"
  on public.businesses for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own business" on public.businesses;
create policy "Users can update own business"
  on public.businesses for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own business" on public.businesses;
create policy "Users can delete own business"
  on public.businesses for delete using (auth.uid() = user_id);

-- inbox_threads policies
drop policy if exists "Users manage own inbox threads" on public.inbox_threads;
create policy "Users manage own inbox threads"
  on public.inbox_threads for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- pipeline_leads policies
drop policy if exists "Users manage own pipeline leads" on public.pipeline_leads;
create policy "Users manage own pipeline leads"
  on public.pipeline_leads for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- expenses policies
drop policy if exists "Users manage own expenses" on public.expenses;
create policy "Users manage own expenses"
  on public.expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- invoices policies
drop policy if exists "Users manage own invoices" on public.invoices;
create policy "Users manage own invoices"
  on public.invoices for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- studio_items policies
drop policy if exists "Users manage own studio items" on public.studio_items;
create policy "Users manage own studio items"
  on public.studio_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
