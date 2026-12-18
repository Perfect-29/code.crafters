alter table public.enquiries
  add column if not exists submission_key uuid,
  add column if not exists whatsapp_status text not null default 'not_configured',
  add column if not exists whatsapp_attempt_count integer not null default 0,
  add column if not exists whatsapp_next_attempt_at timestamptz,
  add column if not exists whatsapp_started_at timestamptz,
  add column if not exists whatsapp_part_index integer not null default 0,
  add column if not exists whatsapp_part_count integer not null default 0,
  add column if not exists whatsapp_message_ids jsonb not null default '[]'::jsonb,
  add column if not exists whatsapp_part_statuses jsonb not null default '[]'::jsonb,
  add column if not exists whatsapp_last_error text,
  add column if not exists email_status text not null default 'not_configured',
  add column if not exists email_attempt_count integer not null default 0,
  add column if not exists email_next_attempt_at timestamptz,
  add column if not exists email_started_at timestamptz,
  add column if not exists email_first_attempt_at timestamptz,
  add column if not exists email_message_id text,
  add column if not exists email_last_error text;

create unique index if not exists enquiries_submission_key_uidx
  on public.enquiries(submission_key)
  where submission_key is not null;

create index if not exists enquiries_whatsapp_retry_idx
  on public.enquiries(whatsapp_next_attempt_at)
  where whatsapp_status = 'pending';

create index if not exists enquiries_email_retry_idx
  on public.enquiries(email_next_attempt_at)
  where email_status = 'pending';

alter table public.enquiries enable row level security;
revoke all on table public.enquiries from anon, authenticated;
