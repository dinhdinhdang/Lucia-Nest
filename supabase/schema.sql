-- =====================================================================
-- Lucia Nest – cơ sở dữ liệu Supabase
-- Cách dùng: Supabase → SQL Editor → New query → dán toàn bộ file → Run.
-- Chạy lại nhiều lần vẫn an toàn (không xoá dữ liệu).
-- Sau đó thêm email admin ở cuối file (xem README).
-- =====================================================================

-- ---------- Ai là admin ----------
-- Chỉ những email nằm trong bảng này mới sửa được dữ liệu cửa hàng và xem đơn.
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security; -- không có policy: trình duyệt không đọc được bảng này

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;

-- ---------- Dữ liệu cửa hàng ----------
-- 'public' : sản phẩm, danh mục, giá, mã giảm giá, giao diện, trang, blog... (ai cũng đọc được)
-- 'private': kho (lô nhập, giá vốn, lịch sử), token API hãng vận chuyển... (chỉ admin)
create table if not exists public.shop_state (
  id text primary key check (id in ('public', 'private')),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.shop_state enable row level security;
drop policy if exists "doc cong khai" on public.shop_state;
create policy "doc cong khai" on public.shop_state for select using (id = 'public' or public.is_admin());
drop policy if exists "admin ghi" on public.shop_state;
create policy "admin ghi" on public.shop_state for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Đơn hàng ----------
-- Khách không đọc/sửa bảng này trực tiếp. Khách đặt đơn qua hàm place_order
-- và tra đơn qua track_order (cần đúng mã đơn + số điện thoại).
create table if not exists public.orders (
  code text primary key,
  phone text not null,
  status int not null default 0,
  processed boolean not null default false, -- true khi admin đã trừ kho chính thức (giá vốn FIFO)
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_unprocessed on public.orders (processed) where not processed;
create index if not exists orders_phone on public.orders (phone);
alter table public.orders enable row level security;
drop policy if exists "admin don hang" on public.orders;
create policy "admin don hang" on public.orders for all using (public.is_admin()) with check (public.is_admin());

-- Hàng đang được giữ cho đơn mới (chưa trừ kho chính thức).
-- Web trừ số này khỏi tồn kho khi hiển thị, để không bán quá số hàng còn.
create or replace function public.reserved_stock()
returns table (pid text, key text, qty int)
language sql stable security definer set search_path = public as $$
  select i ->> 'id', (i ->> 'color') || '|' || (i ->> 'size'), sum((i ->> 'qty')::int)::int
  from public.orders o, jsonb_array_elements(o.data -> 'items') i
  where not o.processed
  group by 1, 2
$$;

-- Khách đặt hàng. Máy chủ tự kiểm tra tồn kho, tự tính lại giá, phí ship và mã giảm giá,
-- tự tạo mã đơn. Trả về đơn hàng đã lưu.
create or replace function public.place_order(o jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  pub jsonb; adj jsonb; it jsonb; p jsonb; k text; q int;
  have int; held int; used jsonb := '{}'::jsonb;
  price bigint; sub bigint := 0; disc bigint; ship bigint;
  items jsonb := '[]'::jsonb; new_code text; v_phone text; pay text; d jsonb;
  cat_sum jsonb := '{}'::jsonb; v_region text; v_coupon text; cp jsonb; base bigint;
begin
  -- xử lý lần lượt từng đơn để hai khách không mua trùng món cuối cùng
  perform pg_advisory_xact_lock(428100);

  select data into pub from public.shop_state where id = 'public';
  if pub is null or jsonb_typeof(pub -> 'products') <> 'array' then raise exception 'shop_not_ready'; end if;
  adj := coalesce(pub -> 'size_adj', '{}'::jsonb);

  v_phone := regexp_replace(coalesce(o #>> '{ship_to,phone}', ''), '\s', '', 'g');
  if v_phone !~ '^0[0-9]{9}$' then raise exception 'bad_phone'; end if;
  if length(coalesce(o #>> '{ship_to,name}', '')) not between 1 and 120
     or length(coalesce(o #>> '{ship_to,street}', '')) not between 1 and 300 then raise exception 'bad_address'; end if;
  if length(o::text) > 20000 then raise exception 'too_large'; end if;
  pay := coalesce(o ->> 'pay', 'cod');
  if pay not in ('cod', 'bank', 'momo', 'zalopay', 'vnpay', 'card') then raise exception 'bad_pay'; end if;

  -- chống spam: tối đa 5 đơn chưa xử lý cho mỗi số điện thoại
  if (select count(*) from public.orders where orders.phone = v_phone and not processed) >= 5 then
    raise exception 'too_many_pending';
  end if;

  if jsonb_typeof(o -> 'items') <> 'array' or jsonb_array_length(o -> 'items') not between 1 and 50 then
    raise exception 'bad_items';
  end if;

  for it in select value from jsonb_array_elements(o -> 'items') loop
    p := null;
    select x into p from jsonb_array_elements(pub -> 'products') x where x ->> 'id' = it ->> 'id' limit 1;
    if p is null then raise exception 'no_product'; end if;
    if coalesce(it ->> 'qty', '') !~ '^[0-9]{1,2}$' or (it ->> 'qty')::int < 1 then raise exception 'bad_qty'; end if;
    q := (it ->> 'qty')::int;
    k := (it ->> 'color') || '|' || (it ->> 'size');
    have := coalesce((p -> 'stock' ->> k)::int, 0);
    select coalesce(sum(r.qty), 0) into held from public.reserved_stock() r where r.pid = it ->> 'id' and r.key = k;
    held := held + coalesce((used ->> ((it ->> 'id') || '#' || k))::int, 0);
    if have - held < q then
      raise exception 'out_of_stock:%', (p ->> 'name') || ' (' || (it ->> 'color') || ', ' || (it ->> 'size') || ') chỉ còn ' || greatest(have - held, 0);
    end if;
    used := used || jsonb_build_object((it ->> 'id') || '#' || k, coalesce((used ->> ((it ->> 'id') || '#' || k))::int, 0) + q);
    price := (p ->> 'price')::bigint + coalesce((adj ->> (it ->> 'size'))::bigint, 0);
    sub := sub + price * q;
    cat_sum := cat_sum || jsonb_build_object(p ->> 'cat', coalesce((cat_sum ->> (p ->> 'cat'))::bigint, 0) + price * q);
    items := items || jsonb_build_object('id', it -> 'id', 'color', it -> 'color', 'size', it -> 'size', 'qty', q, 'price', price);
  end loop;

  -- phí ship theo vùng của tỉnh/thành, miễn phí khi đủ mức
  select x ->> 1 into v_region from jsonb_array_elements(coalesce(pub -> 'provinces', '[]'::jsonb)) x
    where x ->> 0 = o #>> '{ship_to,prov}' limit 1;
  if v_region is null then raise exception 'bad_province'; end if;
  ship := coalesce((pub -> 'ship' ->> v_region)::bigint, 0);
  if sub >= coalesce((pub #>> '{settings,freeShip}')::bigint, 999999999999) then ship := 0; end if;

  -- mã giảm giá: máy chủ tự tính lại theo cùng quy tắc với trang thanh toán
  disc := 0;
  v_coupon := upper(trim(coalesce(o ->> 'coupon', '')));
  cp := case when v_coupon = '' then null else pub -> 'coupons' -> v_coupon end;
  if cp is not null and coalesce((cp ->> 'limit')::int, 0) > 0
     and coalesce((cp ->> 'used')::int, 0)
         + (select count(*) from public.orders where not processed and data ->> 'coupon' = v_coupon) >= (cp ->> 'limit')::int then
    cp := null;
  end if;
  if cp is not null then
    base := case when coalesce(cp ->> 'cat', '') <> '' then coalesce((cat_sum ->> (cp ->> 'cat'))::bigint, 0) else sub end;
    if coalesce(cp ->> 'cat', '') <> '' and base = 0 then cp := null;
    elsif cp ->> 'type' = 'pct' then
      disc := least(coalesce((cp ->> 'max')::bigint, 999999999999), round(base * (cp ->> 'value')::numeric / 100)::bigint);
    elsif cp ->> 'type' = 'cash' then
      if sub >= coalesce((cp ->> 'min')::bigint, 0) then disc := least((cp ->> 'value')::bigint, base); else cp := null; end if;
    elsif cp ->> 'type' = 'ship' then
      ship := 0;
    end if;
  end if;
  if cp is null then v_coupon := ''; end if;
  disc := least(greatest(disc, 0), sub);

  new_code := 'LC' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  d := (o - 'items' - 'sample' - 'processed' - 'invDone' - 'tracking' - 'events' - 'recon' - 'txn' - 'paidAt')
    || jsonb_build_object(
      'code', new_code, 'at', (extract(epoch from now()) * 1000)::bigint, 'items', items,
      'coupon', v_coupon, 'sub', sub, 'disc', disc, 'ship', ship, 'total', greatest(sub - disc + ship, 0),
      'pay', pay, 'payStatus', case when pay = 'cod' then 'cod' else 'unpaid' end,
      'channel', 'web', 'status', 0, 'pending', true);
  insert into public.orders (code, phone, status, data) values (new_code, v_phone, 0, d);
  return d;
end $$;

-- Khách tra cứu đơn: cần đúng mã đơn và số điện thoại đặt hàng.
create or replace function public.track_order(p_code text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.orders
  where code = upper(trim(p_code)) and phone = regexp_replace(coalesce(p_phone, ''), '\s', '', 'g')
$$;

-- Admin lưu tất cả trong một lần: dữ liệu cửa hàng, các đơn đã sửa, các đơn đã xoá.
-- Đơn khách đặt trên web có pending = true; khi admin đã trừ kho chính thức thì invDone = true.
create or replace function public.admin_sync(pub jsonb, priv jsonb, upd jsonb, del text[]) returns void
language plpgsql security definer set search_path = public as $$
declare o jsonb;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if pub is not null then
    insert into public.shop_state (id, data, updated_at) values ('public', pub, now())
    on conflict (id) do update set data = excluded.data, updated_at = now();
  end if;
  if priv is not null then
    insert into public.shop_state (id, data, updated_at) values ('private', priv, now())
    on conflict (id) do update set data = excluded.data, updated_at = now();
  end if;
  for o in select value from jsonb_array_elements(coalesce(upd, '[]'::jsonb)) loop
    insert into public.orders (code, phone, status, processed, data, updated_at)
    values (o ->> 'code', regexp_replace(coalesce(o #>> '{ship_to,phone}', ''), '\s', '', 'g'),
            coalesce((o ->> 'status')::int, 0),
            not (coalesce((o ->> 'pending')::boolean, false) and not coalesce((o ->> 'invDone')::boolean, false)), o, now())
    on conflict (code) do update set status = excluded.status, processed = excluded.processed, data = excluded.data, updated_at = now();
  end loop;
  if del is not null then delete from public.orders where code = any (del); end if;
end $$;

-- ---------- Quyền gọi hàm ----------
revoke all on function public.place_order(jsonb), public.track_order(text, text), public.reserved_stock(),
  public.admin_sync(jsonb, jsonb, jsonb, text[]), public.is_admin() from public;
grant execute on function public.place_order(jsonb), public.track_order(text, text), public.reserved_stock() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_sync(jsonb, jsonb, jsonb, text[]) to authenticated;
grant select on public.shop_state to anon, authenticated;
grant select, insert, update, delete on public.shop_state, public.orders to authenticated;

-- ---------- Ảnh sản phẩm (Supabase Storage) ----------
-- Ảnh admin tải lên được cất ở bucket 'images' (ai cũng xem được, chỉ admin tải lên/xoá).
insert into storage.buckets (id, name, public) values ('images', 'images', true) on conflict (id) do nothing;
drop policy if exists "admin tai anh" on storage.objects;
create policy "admin tai anh" on storage.objects for insert to authenticated with check (bucket_id = 'images' and public.is_admin());
drop policy if exists "admin sua anh" on storage.objects;
create policy "admin sua anh" on storage.objects for update to authenticated using (bucket_id = 'images' and public.is_admin());
drop policy if exists "admin xoa anh" on storage.objects;
create policy "admin xoa anh" on storage.objects for delete to authenticated using (bucket_id = 'images' and public.is_admin());

-- ---------- Thêm email admin ----------
-- Bỏ dấu -- ở dòng dưới, thay bằng email bạn đã tạo trong Authentication → Users, rồi Run:
-- insert into public.admins (email) values ('email-cua-ban@gmail.com') on conflict do nothing;
