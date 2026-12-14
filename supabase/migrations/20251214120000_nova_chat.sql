create table if not exists public.chatbot_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_token_hash text not null,
  language text not null default 'en',
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chatbot_conversations_owner_hash_check check (
    char_length(owner_token_hash) = 64
  ),
  constraint chatbot_conversations_status_check check (status in ('open', 'closed'))
);

create table if not exists public.chatbot_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chatbot_conversations(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint chatbot_messages_role_check check (role in ('user', 'assistant')),
  constraint chatbot_messages_content_check check (char_length(content) between 1 and 4000)
);

create index if not exists chatbot_messages_conversation_created_idx
  on public.chatbot_messages(conversation_id, created_at desc);
create index if not exists chatbot_conversations_owner_updated_idx
  on public.chatbot_conversations(owner_token_hash, updated_at desc);

alter table public.chatbot_conversations enable row level security;
alter table public.chatbot_messages enable row level security;

-- No browser/anon policies are created. The service-role API is the only
-- supported access path, preventing visitors from reading private messages.
revoke all on table public.chatbot_conversations from anon, authenticated;
revoke all on table public.chatbot_messages from anon, authenticated;
