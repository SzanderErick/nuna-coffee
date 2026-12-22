-- Store open/close controls, weekly schedule and temporary test override.
-- Existing stores default to AUTO (follow weekly schedule) with the previous
-- 09:00–12:00 and 16:00–21:00 hours for every day, so behavior is preserved.
alter table public.store_settings
  add column if not exists store_status text not null default 'AUTO'
    check (store_status in ('AUTO', 'OPEN', 'CLOSED')),
  add column if not exists business_hours jsonb not null default '[
    {"day": 1, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 2, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 3, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 4, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 5, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 6, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]},
    {"day": 7, "closed": false, "intervals": [{"open": "09:00", "close": "12:00"}, {"open": "16:00", "close": "21:00"}]}
  ]'::jsonb
    check (jsonb_typeof(business_hours) = 'array'),
  add column if not exists test_mode_force_open boolean not null default false;

comment on column public.store_settings.store_status is
  'AUTO follows business_hours; OPEN/CLOSED are manual overrides for the store.';
comment on column public.store_settings.business_hours is
  'Weekly schedule in America/La_Paz: array of 7 days (1=Monday..7=Sunday) with closed flag and up to 2 intervals.';
comment on column public.store_settings.test_mode_force_open is
  'Temporary test/demo override: when true the schedule and manual status are ignored and ordering is always allowed.';

-- Private storage bucket used as fallback persistence only if the API code runs
-- before this migration is applied. Not public; all access uses the service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-settings', 'store-settings', false, 102400, array['application/json'])
on conflict (id) do nothing;
