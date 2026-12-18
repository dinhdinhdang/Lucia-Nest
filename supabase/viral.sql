-- =====================================================================
-- Lucia Nest – Video viral Douyin / RedNote (Admin → Video viral)
-- Cách dùng: Supabase → SQL Editor → New query → dán toàn bộ file → Run.
-- Chạy sau schema.sql. Chạy lại nhiều lần vẫn an toàn (không xoá dữ liệu).
-- Mọi bảng ở đây chỉ admin đọc/ghi được (cả trang Admin lẫn máy thu thập đăng nhập bằng tài khoản admin).
-- =====================================================================

-- ---------- Kho video ----------
create table if not exists public.viral_videos (
  id text primary key,                       -- dy_<aweme_id> hoặc xhs_<note_id>
  platform text not null check (platform in ('douyin', 'xhs')),
  post_id text not null,
  keywords text[] not null default '{}',     -- các chủ đề đã tìm ra bài này
  title text not null default '',
  title_vi text,                             -- bản dịch tiêu đề (bấm "Dịch tiêu đề" trong Admin)
  author text not null default '',
  likes bigint not null default 0,
  comments bigint not null default 0,
  shares bigint not null default 0,
  collects bigint not null default 0,
  engagement bigint generated always as (likes + comments * 3 + shares * 5 + collects * 2) stored,
  posted_at timestamptz,                     -- RedNote thường không có ngày đăng trong kết quả tìm
  duration int not null default 0,          -- giây (chỉ Douyin)
  cover text,
  url text,
  tags text[] not null default '{}',
  is_video boolean not null default true,
  media jsonb not null default '[]'::jsonb,  -- link tải Douyin (hết hạn sau vài giờ)
  token text not null default '',            -- xsec_token của RedNote
  file_path text,                            -- đường dẫn trong Storage bucket 'viral' sau khi tải
  file_size bigint,
  file_info jsonb,                           -- {height, h265, origin}
  local_file text,                           -- đường dẫn file trên máy thu thập
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists viral_videos_kw on public.viral_videos using gin (keywords);
create index if not exists viral_videos_likes on public.viral_videos (likes desc);
alter table public.viral_videos enable row level security;
drop policy if exists "admin viral videos" on public.viral_videos;
create policy "admin viral videos" on public.viral_videos for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Lịch sử bảng hot (mỗi lần lấy là một dòng) ----------
create table if not exists public.viral_hot (
  id bigserial primary key,
  platform text not null check (platform in ('douyin', 'xhs')),
  items jsonb not null default '[]'::jsonb,  -- [{rank, word, hot, label, videos, vi?}]
  captured_at timestamptz not null default now()
);
create index if not exists viral_hot_time on public.viral_hot (platform, captured_at desc);
alter table public.viral_hot enable row level security;
drop policy if exists "admin viral hot" on public.viral_hot;
create policy "admin viral hot" on public.viral_hot for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Hàng đợi lệnh: Admin tạo lệnh, máy thu thập nhận và chạy ----------
create table if not exists public.viral_jobs (
  id bigserial primary key,
  kind text not null check (kind in ('login', 'hot', 'search', 'download')),
  params jsonb not null default '{}'::jsonb,
  status text not null default 'cho' check (status in ('cho', 'chay', 'xong', 'loi')),
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists viral_jobs_wait on public.viral_jobs (status, id);
alter table public.viral_jobs enable row level security;
drop policy if exists "admin viral jobs" on public.viral_jobs;
create policy "admin viral jobs" on public.viral_jobs for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Máy thu thập báo "đang bật" ----------
create table if not exists public.viral_worker (
  id text primary key,
  seen_at timestamptz not null default now(),
  info jsonb not null default '{}'::jsonb
);
alter table public.viral_worker enable row level security;
drop policy if exists "admin viral worker" on public.viral_worker;
create policy "admin viral worker" on public.viral_worker for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Lưu kết quả tìm kiếm (gộp chủ đề, giữ file đã tải) ----------
create or replace function public.viral_save(p_items jsonb) returns int
language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select count(*) into n from (select distinct e->>'id' as id from jsonb_array_elements(p_items) e) x
    where not exists (select 1 from viral_videos v where v.id = x.id);
  insert into viral_videos as v (id, platform, post_id, keywords, title, author, likes, comments, shares, collects,
                                 posted_at, duration, cover, url, tags, is_video, media, token)
  select distinct on (e->>'id')
    e->>'id', e->>'platform', e->>'post_id', array[e->>'keyword'], coalesce(e->>'title', ''), coalesce(e->>'author', ''),
    coalesce((e->>'likes')::bigint, 0), coalesce((e->>'comments')::bigint, 0), coalesce((e->>'shares')::bigint, 0),
    coalesce((e->>'collects')::bigint, 0),
    case when coalesce((e->>'created')::bigint, 0) > 0 then to_timestamp((e->>'created')::bigint) end,
    coalesce((e->>'duration')::int, 0), e->>'cover', e->>'url',
    array(select jsonb_array_elements_text(coalesce(e->'tags', '[]'::jsonb))),
    coalesce((e->>'is_video')::int, 1) = 1, coalesce(e->'media', '[]'::jsonb), coalesce(e->>'token', '')
  from jsonb_array_elements(p_items) e
  where e->>'id' is not null
  on conflict (id) do update set
    keywords = array(select distinct unnest(v.keywords || excluded.keywords)),
    title = excluded.title, author = excluded.author,
    likes = excluded.likes, comments = excluded.comments, shares = excluded.shares, collects = excluded.collects,
    posted_at = coalesce(excluded.posted_at, v.posted_at),
    duration = greatest(excluded.duration, v.duration),
    cover = coalesce(excluded.cover, v.cover), url = coalesce(excluded.url, v.url), tags = excluded.tags,
    is_video = excluded.is_video,
    media = case when excluded.media <> '[]'::jsonb then excluded.media else v.media end,
    token = case when excluded.token <> '' then excluded.token else v.token end,
    updated_at = now();
  return n;
end $$;

-- ---------- Lưu bản dịch tiêu đề: p = [{id, vi}] ----------
create or replace function public.viral_set_vi(p jsonb) returns void
language sql security invoker set search_path = public as $$
  update viral_videos v set title_vi = e->>'vi' from jsonb_array_elements(p) e where v.id = e->>'id';
$$;

-- ---------- Bỏ một chủ đề: video chỉ thuộc chủ đề này bị xoá, trả về file cần xoá khỏi Storage ----------
create or replace function public.viral_forget(p_keyword text) returns text[]
language plpgsql security invoker set search_path = public as $$
declare files text[];
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select coalesce(array_agg(file_path) filter (where file_path is not null), '{}') into files
    from viral_videos where keywords = array[p_keyword];
  delete from viral_videos where keywords = array[p_keyword];
  update viral_videos set keywords = array_remove(keywords, p_keyword) where p_keyword = any(keywords);
  return files;
end $$;

-- ---------- Thống kê theo chủ đề và hashtag ----------
create or replace function public.viral_stats(p_platform text default '') returns jsonb
language sql stable security invoker set search_path = public as $$
  with v as (select * from viral_videos where coalesce(p_platform, '') = '' or platform = p_platform),
  t as (
    select platform, k as keyword, count(*) as count, sum(likes) as likes, sum(comments) as comments,
           sum(shares) as shares, max(likes) as top, (sum(likes) / count(*))::bigint as avg,
           count(*) filter (where file_path is not null or local_file is not null) as downloaded
    from v, unnest(keywords) k group by 1, 2
  ),
  g as (select tag, sum(likes) as likes from v, unnest(tags) tag group by 1 order by 2 desc limit 30)
  select jsonb_build_object(
    'total', (select count(*) from v),
    'downloaded', (select count(*) from v where file_path is not null),
    'stored_mb', (select round(coalesce(sum(file_size), 0) / 1048576.0, 1) from v where file_path is not null),
    'topics', coalesce((select jsonb_agg(to_jsonb(t) order by t.likes desc) from t), '[]'::jsonb),
    'tags', coalesce((select jsonb_agg(to_jsonb(g) order by g.likes desc) from g), '[]'::jsonb))
$$;

-- ---------- File video đã tải: bucket riêng tư 'viral' (chỉ admin xem/tải lên/xoá) ----------
-- Gói miễn phí: tối đa 50 MB mỗi file, tổng 1 GB. Video lớn hơn chỉ nằm trên máy thu thập.
insert into storage.buckets (id, name, public, file_size_limit) values ('viral', 'viral', false, 52428800)
  on conflict (id) do nothing;
drop policy if exists "admin xem video viral" on storage.objects;
create policy "admin xem video viral" on storage.objects for select to authenticated using (bucket_id = 'viral' and public.is_admin());
drop policy if exists "admin tai video viral" on storage.objects;
create policy "admin tai video viral" on storage.objects for insert to authenticated with check (bucket_id = 'viral' and public.is_admin());
drop policy if exists "admin sua video viral" on storage.objects;
create policy "admin sua video viral" on storage.objects for update to authenticated using (bucket_id = 'viral' and public.is_admin());
drop policy if exists "admin xoa video viral" on storage.objects;
create policy "admin xoa video viral" on storage.objects for delete to authenticated using (bucket_id = 'viral' and public.is_admin());

-- ---------- Quyền cho tài khoản đăng nhập (dự án Supabase mới không tự cấp; RLS ở trên vẫn chỉ cho admin) ----------
grant select, insert, update, delete on public.viral_videos, public.viral_hot, public.viral_jobs, public.viral_worker to authenticated;
grant usage, select on sequence public.viral_hot_id_seq, public.viral_jobs_id_seq to authenticated;
grant execute on function public.viral_save(jsonb), public.viral_set_vi(jsonb), public.viral_forget(text), public.viral_stats(text) to authenticated;
