-- =====================================================================
-- Lucia Nest – Đăng bài mạng xã hội (Admin → Đăng bài)
-- Cách dùng: Supabase → SQL Editor → New query → dán toàn bộ file → Run.
-- Chạy sau schema.sql. Chạy lại nhiều lần vẫn an toàn (không xoá dữ liệu).
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------- Bài đăng (admin đọc/ghi) ----------
create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  content jsonb not null default '{}'::jsonb,   -- {facebook: {text, tags[], title}, instagram: {...}, ...}
  media jsonb not null default '[]'::jsonb,     -- [{path, type: image|video, w, h, dur, size, cover}]
  options jsonb not null default '{}'::jsonb,   -- {link, board, privacy}
  platforms text[] not null default '{}',
  thumb text,                                   -- ảnh thu nhỏ (data:image)
  status text not null default 'nhap' check (status in ('nhap', 'dang')),  -- nháp / đã lên lịch hoặc đã đăng
  scheduled_at timestamptz,
  purged_at timestamptz,                        -- lúc file ảnh/video được dọn khỏi Storage
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists social_posts_time on public.social_posts (created_at desc);

-- Mỗi trang cần đăng của một bài là một dòng, có trạng thái riêng.
create table if not exists public.social_targets (
  post_id uuid not null references public.social_posts (id) on delete cascade,
  platform text not null check (platform in ('facebook', 'instagram', 'threads', 'pinterest', 'tiktok', 'youtube', 'shopee')),
  status text not null default 'cho' check (status in ('cho', 'chay', 'xong', 'can_app', 'loi')),
  state jsonb not null default '{}'::jsonb,     -- bước đang làm dở (mã file tạm trên từng trang)
  url text,
  note text,
  error text,
  tries int not null default 0,
  next_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now(),
  primary key (post_id, platform)
);
-- bản cài trước chưa có Shopee trong danh sách trang
alter table public.social_targets drop constraint if exists social_targets_platform_check;
alter table public.social_targets add constraint social_targets_platform_check check (platform in ('facebook', 'instagram', 'threads', 'pinterest', 'tiktok', 'youtube', 'shopee'));
create index if not exists social_targets_due on public.social_targets (next_at) where status in ('cho', 'chay');

-- ---------- Tài khoản và khoá (trình duyệt KHÔNG đọc được, chỉ hàm "social" trên máy chủ) ----------
create table if not exists public.social_accounts (
  platform text primary key,
  account_id text,
  name text not null default '',
  avatar text,
  secret jsonb not null default '{}'::jsonb,    -- access_token, refresh_token...
  expires_at timestamptz,
  refresh_at timestamptz,                       -- lúc cần tự gia hạn
  error text,
  updated_at timestamptz not null default now()
);
create table if not exists public.social_config (key text primary key, value jsonb not null);
insert into public.social_config (key, value)
  values ('cron_secret', to_jsonb(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')))
  on conflict (key) do nothing;

alter table public.social_posts enable row level security;
alter table public.social_targets enable row level security;
alter table public.social_accounts enable row level security;  -- không có policy: chỉ máy chủ đọc được
alter table public.social_config enable row level security;    -- không có policy: chỉ máy chủ đọc được
drop policy if exists "admin social posts" on public.social_posts;
create policy "admin social posts" on public.social_posts for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin social targets" on public.social_targets;
create policy "admin social targets" on public.social_targets for all using (public.is_admin()) with check (public.is_admin());

revoke all on public.social_accounts, public.social_config from anon, authenticated;
revoke all on public.social_posts, public.social_targets from anon;
grant select, insert, update, delete on public.social_posts, public.social_targets to authenticated;
grant select, insert, update, delete on public.social_posts, public.social_targets, public.social_accounts, public.social_config to service_role;

-- ---------- Lưu bài và (nếu không phải nháp) xếp lịch đăng ----------
create or replace function public.social_save(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce((p ->> 'id')::uuid, gen_random_uuid());
        v_draft boolean := coalesce((p ->> 'draft')::boolean, false);
        v_at timestamptz := coalesce((p ->> 'scheduled_at')::timestamptz, now());
        v_pl text[] := array(select jsonb_array_elements_text(coalesce(p -> 'platforms', '[]'::jsonb)));
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if not v_draft and cardinality(v_pl) = 0 then raise exception 'no_platform'; end if;
  -- đã bắt đầu đăng thì không cho sửa nữa, tránh đăng trùng
  if exists (select 1 from social_targets where post_id = v_id and (status <> 'cho' or locked_until > now()) for update) then
    raise exception 'already_running';
  end if;
  insert into social_posts as s (id, name, content, media, options, platforms, thumb, status, scheduled_at)
  values (v_id, coalesce(p ->> 'name', ''), coalesce(p -> 'content', '{}'::jsonb), coalesce(p -> 'media', '[]'::jsonb),
          coalesce(p -> 'options', '{}'::jsonb), v_pl, p ->> 'thumb', case when v_draft then 'nhap' else 'dang' end,
          case when v_draft then null else v_at end)
  on conflict (id) do update set name = excluded.name, content = excluded.content, media = excluded.media, options = excluded.options,
    platforms = excluded.platforms, thumb = excluded.thumb, status = excluded.status, scheduled_at = excluded.scheduled_at, updated_at = now();
  delete from social_targets where post_id = v_id;
  if not v_draft then
    insert into social_targets (post_id, platform, next_at) select v_id, x, v_at from unnest(v_pl) x;
  end if;
  return v_id;
end $$;

-- Thử lại một trang bị lỗi (làm lại từ đầu cho trang đó)
create or replace function public.social_retry(p_post uuid, p_platform text) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update social_targets set status = 'cho', state = '{}'::jsonb, error = null, note = null, tries = 0, next_at = now(), locked_until = null, updated_at = now()
    where post_id = p_post and platform = p_platform and status = 'loi';
end $$;

-- Bạn đã tự bấm đăng trong app (TikTok, Shopee)
create or replace function public.social_done(p_post uuid, p_platform text) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update social_targets set status = 'xong', note = null, updated_at = now()
    where post_id = p_post and platform = p_platform and status = 'can_app';
end $$;

-- ---------- Máy chủ nhận việc: giữ chỗ các trang tới giờ đăng của MỘT bài ----------
create or replace function public.social_claim(p_post uuid default null) returns setof public.social_targets
language plpgsql security definer set search_path = public as $$
declare v_post uuid;
begin
  select t.post_id into v_post from social_targets t
    where t.status in ('cho', 'chay') and t.next_at <= now() and (t.locked_until is null or t.locked_until < now())
      and (p_post is null or t.post_id = p_post)
    order by t.next_at limit 1 for update skip locked;
  if v_post is null then return; end if;
  return query
    update social_targets t set status = 'chay', locked_until = now() + interval '4 minutes', updated_at = now()
    where (t.post_id, t.platform) in (
      select x.post_id, x.platform from social_targets x
      where x.post_id = v_post and x.status in ('cho', 'chay') and x.next_at <= now() and (x.locked_until is null or x.locked_until < now())
      for update skip locked)
    returning t.*;
end $$;

-- File tạm trên Storage dọn được: bài đã đăng xong hết hơn 7 ngày, hoặc còn trang lỗi mà hơn 30 ngày không ai thử lại
create or replace function public.social_purgeable() returns table (id uuid, media jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.media from social_posts p
  where p.status = 'dang' and p.purged_at is null and p.media <> '[]'::jsonb
    and exists (select 1 from social_targets t where t.post_id = p.id)
    and not exists (select 1 from social_targets t where t.post_id = p.id
      and (t.status in ('cho', 'chay') or t.updated_at > now() - case when t.status in ('loi', 'can_app') then interval '30 days' else interval '7 days' end))
  limit 20
$$;

-- ---------- Đồng hồ hẹn giờ: mỗi phút xem có việc không, có thì gọi hàm "social" ----------
create or replace function public.social_tick() returns void
language plpgsql security definer set search_path = public as $$
declare v_url text; v_key text;
begin
  insert into social_config values ('last_tick', to_jsonb(now())) on conflict (key) do update set value = excluded.value;
  if extract(minute from now()) = 0 then  -- nhật ký đồng hồ mỗi phút thêm một dòng, chỉ giữ 2 ngày cho khỏi đầy cơ sở dữ liệu
    begin
      delete from cron.job_run_details where end_time < now() - interval '2 days'
        and jobid in (select jobid from cron.job where jobname = 'lucia-social');
    exception when others then null;  -- dọn không được cũng không ảnh hưởng việc đăng bài
    end;
  end if;
  select value #>> '{}' into v_url from social_config where key = 'fn_url';   -- hàm "social" tự ghi khi admin mở trang Đăng bài
  select value #>> '{}' into v_key from social_config where key = 'cron_secret';
  if v_url is null or v_key is null then return; end if;
  if exists (select 1 from social_targets where status in ('cho', 'chay') and next_at <= now() and (locked_until is null or locked_until < now()))
     or exists (select 1 from social_accounts where refresh_at <= now())
     or exists (select 1 from social_purgeable()) then
    perform net.http_post(url := v_url, body := '{"task":"tick"}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_key), timeout_milliseconds := 20000);
  end if;
end $$;
select cron.schedule('lucia-social', '* * * * *', 'select public.social_tick()');

revoke execute on function public.social_claim(uuid), public.social_purgeable(), public.social_tick() from public, anon, authenticated;
grant execute on function public.social_claim(uuid), public.social_purgeable() to service_role;
revoke execute on function public.social_save(jsonb), public.social_retry(uuid, text), public.social_done(uuid, text) from public, anon;
grant execute on function public.social_save(jsonb), public.social_retry(uuid, text), public.social_done(uuid, text) to authenticated;

-- ---------- File ảnh/video chờ đăng: bucket riêng tư 'social' (gói miễn phí tối đa 50 MB mỗi file) ----------
insert into storage.buckets (id, name, public, file_size_limit) values ('social', 'social', false, 52428800)
  on conflict (id) do nothing;
drop policy if exists "admin file social" on storage.objects;
create policy "admin file social" on storage.objects for all to authenticated
  using (bucket_id = 'social' and public.is_admin()) with check (bucket_id = 'social' and public.is_admin());
