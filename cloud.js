// ---------- Máy chủ Supabase: dữ liệu thật + đăng nhập Admin ----------
// Chỉ chạy khi config.js đã điền supabaseUrl và supabaseAnonKey. Để trống thì web chạy như bản thử.
// Cần chạy supabase/schema.sql trên Supabase trước (xem README).
(() => {
  const cfg = window.LUCIA_CONFIG || {};
  const URL_ = (cfg.supabaseUrl || '').replace(/\/+$/, ''), KEY = cfg.supabaseAnonKey || '';
  const SES_KEY = 'lucia_session';
  const ERR = {
    shop_not_ready: 'Cửa hàng đang cập nhật, bạn thử lại sau ít phút nhé',
    bad_phone: 'Số điện thoại cần 10 số, bắt đầu bằng 0',
    bad_address: 'Bạn điền đủ họ tên và địa chỉ giúp shop nhé',
    bad_province: 'Bạn chọn tỉnh, thành giúp shop nhé',
    bad_pay: 'Phương thức thanh toán không hợp lệ',
    bad_items: 'Giỏ hàng trống hoặc quá nhiều món',
    bad_qty: 'Số lượng không hợp lệ',
    no_product: 'Có sản phẩm trong giỏ không còn bán, bạn xoá khỏi giỏ giúp shop nhé',
    too_many_pending: 'Số điện thoại này đang có 5 đơn chờ xác nhận. Shop sẽ gọi bạn sớm',
    too_large: 'Đơn hàng quá lớn'
  };

  const Cloud = window.Cloud = {
    on: !!(URL_ && KEY), admin: null, adminLoaded: false, reserved: [],
    ready: Promise.resolve(), dirty() {}, placeOrder: null, refreshMine: null
  };
  if (!Cloud.on) return;

  // ---------- gọi API ----------
  let ses = null;
  try { ses = JSON.parse(localStorage.getItem(SES_KEY)); } catch (e) {}
  const setSes = s => { ses = s; try { s ? localStorage.setItem(SES_KEY, JSON.stringify(s)) : localStorage.removeItem(SES_KEY); } catch (e) {} };
  async function auth(grant, body) {
    const r = await fetch(`${URL_}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.msg || j.message || 'Đăng nhập không được');
    setSes({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), email: j.user && j.user.email });
  }
  async function token() {
    if (!ses) return KEY;
    if (ses.expires_at - 60 < Date.now() / 1000) {
      try { await auth('refresh_token', { refresh_token: ses.refresh_token }); } catch (e) { setSes(null); Cloud.admin = null; return KEY; }
    }
    return ses.access_token;
  }
  async function api(path, opt = {}) {
    // Khoá publishable (sb_publishable_...) chỉ gửi ở apikey; Authorization chỉ dùng cho phiên đăng nhập admin
    const t = await token(), auth_ = t !== KEY ? { Authorization: 'Bearer ' + t } : {};
    const r = await fetch(URL_ + path, { ...opt, headers: { apikey: KEY, ...auth_, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) { const e = new Error((j && (j.message || j.error)) || txt || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  const rpc = (fn, args) => api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args || {}) });
  const nice = e => { const m = String(e && e.message || e); const k = Object.keys(ERR).find(x => m.includes(x)); if (k) return ERR[k]; if (m.includes('out_of_stock:')) return m.split('out_of_stock:')[1]; return 'Mất kết nối máy chủ, bạn thử lại nhé'; };
  const toast = m => window.LN ? LN.toast(m) : console.warn(m);

  // ---------- tách dữ liệu công khai / riêng tư ----------
  // Riêng tư (chỉ admin đọc được): kho hàng (giá vốn, lịch sử) và token API hãng vận chuyển, cổng tự xác nhận chuyển khoản.
  function split() {
    const d = JSON.parse(JSON.stringify(dbSnapshot()));
    const priv = { inv: d.inv, carriers: {}, autoBankKey: (d.settings.autoBank || {}).key || '' };
    delete d.inv;
    Object.entries(d.settings.carriers || {}).forEach(([n, c]) => { priv.carriers[n] = { token: c.token || '', shop: c.shop || '' }; c.token = ''; });
    if (d.settings.autoBank) d.settings.autoBank.key = '';
    return { pub: d, priv };
  }
  function merge(pub, priv) {
    const d = JSON.parse(JSON.stringify(pub || {}));
    if (priv) {
      if (priv.inv) d.inv = priv.inv;
      if (d.settings && priv.carriers) Object.entries(priv.carriers).forEach(([n, c]) => { if (d.settings.carriers && d.settings.carriers[n]) Object.assign(d.settings.carriers[n], c); });
      if (d.settings && d.settings.autoBank) d.settings.autoBank.key = priv.autoBankKey || '';
    }
    return d;
  }
  // Web hiển thị tồn kho = tồn kho - hàng đang giữ cho đơn mới chưa xử lý
  function applyReserved() {
    Cloud.reserved.forEach(r => { const p = PRODUCTS.find(x => x.id === r.pid); if (p && p.stock[r.key] != null) p.stock[r.key] = Math.max(0, p.stock[r.key] - r.qty); });
  }

  // ---------- tải dữ liệu khi mở web ----------
  Cloud.ready = (async () => {
    try {
      const [rows, res] = await Promise.all([api('/rest/v1/shop_state?select=id,data&id=eq.public'), rpc('reserved_stock')]);
      const pub = rows && rows[0] && rows[0].data;
      if (pub && pub.products) { applyDB(pub); Cloud.reserved = res || []; applyReserved(); }
    } catch (e) { console.warn('Không tải được dữ liệu máy chủ', e); setTimeout(() => toast('Không kết nối được máy chủ, đang hiển thị dữ liệu tạm'), 500); }
    if (ses) { try { Cloud.admin = (await rpc('is_admin')) ? ses.email : null; } catch (e) { Cloud.admin = null; } }
  })();

  // ---------- khách đặt hàng / tra đơn ----------
  Cloud.placeOrder = async o => {
    try { return await rpc('place_order', { o }); } catch (e) { throw new Error(nice(e)); }
  };
  let lastRefresh = 0;
  // Cập nhật trạng thái các đơn khách đã đặt trên máy này. Trả về true nếu có gì thay đổi.
  Cloud.refreshMine = async S => {
    if (Cloud.admin || Date.now() - lastRefresh < 20000) return false;
    lastRefresh = Date.now();
    let changed = false;
    await Promise.all(S.orders.slice(0, 20).map(async (o, i) => {
      if (!o.pending) return;
      try {
        const n = await rpc('track_order', { p_code: o.code, p_phone: (o.ship_to || {}).phone || '' });
        if (n && JSON.stringify(n) !== JSON.stringify(o)) { S.orders[i] = n; changed = true; }
      } catch (e) {}
    }));
    return changed;
  };

  // ---------- admin: tải, lưu, đơn mới ----------
  let known = new Map(), timer = null, syncing = null, again = false;
  const remember = () => { known = new Map(LN.S.orders.map(o => [o.code, JSON.stringify(o)])); };
  const byAt = (a, b) => (b.at || 0) - (a.at || 0);

  async function fetchOrders(onlyNew) {
    const rows = await api('/rest/v1/orders?select=data' + (onlyNew ? '&processed=eq.false' : '') + '&order=created_at.desc&limit=5000');
    return (rows || []).map(r => r.data);
  }
  Cloud.adminLoad = async () => {
    const [state, orders] = await Promise.all([api('/rest/v1/shop_state?select=id,data'), fetchOrders(false)]);
    const pub = (state.find(r => r.id === 'public') || {}).data, priv = (state.find(r => r.id === 'private') || {}).data;
    const seed = !(pub && pub.products);
    if (!seed) applyDB(merge(pub, priv)); // dữ liệu gốc trên máy chủ (chưa trừ hàng đang giữ)
    Cloud.reserved = [];
    const S = LN.S;
    S.orders.splice(0, S.orders.length, ...orders.sort(byAt));
    remember();
    S.orders.forEach(invTakeOrder);
    Cloud.adminLoaded = true;
    if (seed) toast('Lần đầu kết nối: đang đưa dữ liệu cửa hàng lên máy chủ');
    if (seed || S.orders.some(o => known.get(o.code) !== JSON.stringify(o))) await sync(true);
    LN.store.set('orders', S.orders);
  };

  // Ảnh admin tải lên (dạng data:image) được đưa lên Supabase Storage, dữ liệu chỉ giữ đường link.
  async function uploadImages() {
    const jobs = [];
    const walk = (obj, depth) => {
      if (!obj || typeof obj !== 'object' || depth > 6) return;
      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (typeof v === 'string' && v.startsWith('data:image/')) jobs.push([obj, k, v]);
        else if (v && typeof v === 'object') walk(v, depth + 1);
      }
    };
    [PRODUCTS, SLIDES, BLOG, THEME, PAGES, SEO, CATS].forEach(x => walk(x, 0));
    for (const [obj, k, v] of jobs) {
      const m = v.match(/^data:(image\/[a-z+]+);base64,(.*)$/); if (!m) continue;
      const bin = atob(m[2]), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const ext = (m[1].split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
      const name = `p/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const r = await fetch(`${URL_}/storage/v1/object/images/${name}`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + await token(), 'Content-Type': m[1], 'x-upsert': 'true' }, body: buf });
      if (!r.ok) throw new Error('Không tải được ảnh lên (' + r.status + ')');
      if (obj[k] === v) obj[k] = `${URL_}/storage/v1/object/public/images/${name}`;
    }
  }

  async function sync(all) {
    if (!Cloud.admin || !Cloud.adminLoaded) return;
    if (syncing) { again = true; return syncing; }
    syncing = (async () => {
      try {
        await uploadImages();
        const { pub, priv } = split(), S = LN.S;
        const upd = S.orders.filter(o => all || known.get(o.code) !== JSON.stringify(o));
        const cur = new Set(S.orders.map(o => o.code)), del = [...known.keys()].filter(c => !cur.has(c));
        await rpc('admin_sync', { pub, priv, upd, del });
        remember(); setBadge('');
        try { localStorage.setItem(DB_KEY, JSON.stringify(dbSnapshot())); } catch (e) {}
      } catch (e) {
        console.warn(e); setBadge('Chưa lưu được lên máy chủ');
        toast(e.status === 401 || e.status === 403 ? 'Phiên đăng nhập hết hạn, hãy đăng nhập lại' : 'Chưa lưu được lên máy chủ: ' + (e.message || e));
        if (e.status === 401) { setSes(null); Cloud.admin = null; }
      } finally { syncing = null; if (again) { again = false; sync(); } }
    })();
    return syncing;
  }
  // Gọi Supabase Edge Function (vd 'ai': dịch phụ đề, đọc chữ trên video). Chỉ dùng khi admin đã đăng nhập.
  Cloud.fn = async (name, body) => {
    if (!Cloud.admin) throw new Error('not_admin');
    return api('/functions/v1/' + name, { method: 'POST', body: JSON.stringify(body || {}) });
  };
  // Dùng chung cho các trang Admin khác (vd Video viral): gọi REST/RPC và tải file Storage có đăng nhập.
  Cloud.api = api; Cloud.rpc = rpc;
  Cloud.raw = async (path, opt = {}) => fetch(URL_ + path, { ...opt, headers: { apikey: KEY, Authorization: 'Bearer ' + await token(), ...(opt.headers || {}) } });
  Cloud.dirty = () => { if (!Cloud.admin || !Cloud.adminLoaded) return; setBadge('Đang lưu...'); clearTimeout(timer); timer = setTimeout(() => { timer = null; sync(); }, 700); };
  Cloud.sync = sync;
  addEventListener('beforeunload', e => { if (timer || syncing) { e.preventDefault(); e.returnValue = ''; } });

  // Mỗi phút kiểm tra đơn mới khi đang ở trang quản trị
  setInterval(async () => {
    if (!Cloud.admin || !Cloud.adminLoaded || !location.hash.startsWith('#admin') || document.hidden) return;
    try {
      const S = LN.S, fresh = (await fetchOrders(true)).filter(o => !S.orders.some(x => x.code === o.code));
      if (!fresh.length) return;
      fresh.forEach(o => { invTakeOrder(o); S.orders.push(o); });
      S.orders.sort(byAt); LN.store.set('orders', S.orders);
      await sync();
      toast(`Có ${fresh.length} đơn mới`);
      if (['#admin', '#admin-orders'].includes(location.hash) && document.getElementById('modal')?.hidden !== false) LN.route();
    } catch (e) { console.warn(e); }
  }, 60000);

  // ---------- màn hình đăng nhập admin ----------
  function setBadge(t) { const b = document.getElementById('cloudBadge'); if (b) b.textContent = t; }
  function loginForm(msg) {
    const { app, esc } = LN;
    app.innerHTML = `<div class="wrap" style="max-width:420px;padding:60px 16px 80px"><div class="box"><h2 style="margin-top:0">Đăng nhập quản trị</h2>
      ${msg ? `<p class="stock no">${esc(msg)}</p>` : ''}
      <form id="admLogin" class="fg" style="grid-template-columns:1fr"><label class="fl">Email<input name="email" type="email" required autocomplete="username"></label>
      <label class="fl">Mật khẩu<input name="pw" type="password" required autocomplete="current-password"></label>
      <button class="btn" style="width:100%">Đăng nhập</button></form>
      <p class="muted">Tài khoản admin tạo trong Supabase → Authentication → Users, và email phải có trong bảng admins.</p></div></div>`;
    app.onsubmit = async e => {
      e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; b.textContent = 'Đang đăng nhập...';
      try {
        await auth('password', { email: f.email.value.trim(), password: f.pw.value });
        if (!(await rpc('is_admin'))) { setSes(null); return loginForm('Tài khoản này chưa có quyền quản trị.'); }
        Cloud.admin = ses.email; LN.route();
      } catch (err) { loginForm(/invalid/i.test(err.message) ? 'Sai email hoặc mật khẩu.' : err.message); }
    };
  }
  async function logout() {
    try { await fetch(`${URL_}/auth/v1/logout`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + ses.access_token } }); } catch (e) {}
    setSes(null); Cloud.admin = null; Cloud.adminLoaded = false;
    LN.S.orders.splice(0); LN.store.set('orders', []);
    location.hash = 'home'; location.reload();
  }

  // Nút đăng xuất ở menu trái; khung quản trị gọi lại mỗi lần vẽ
  Cloud.side = () => {
    const side = document.querySelector('.adm-side');
    if (side && !side.querySelector('#cloudOut')) side.insertAdjacentHTML('beforeend', `<span class="muted" id="cloudBadge" style="font-size:12px"></span><button class="btn ghost" id="cloudOut" style="min-height:36px">Đăng xuất</button><span class="muted" style="font-size:12px">${LN.esc(Cloud.admin)}</span>`);
    const out = document.getElementById('cloudOut'); if (out) out.onclick = logout;
  };

  // Bọc trang quản trị: phải đăng nhập, tải dữ liệu gốc từ máy chủ trước khi hiển thị
  const renderAdmin = window.renderAdmin;
  window.renderAdmin = h => {
    if (!Cloud.admin) return loginForm();
    if (!Cloud.adminLoaded) {
      LN.app.innerHTML = '<div class="wrap" style="padding:80px 16px;text-align:center"><p class="muted">Đang tải dữ liệu cửa hàng...</p></div>';
      Cloud.adminLoad().then(() => LN.route()).catch(e => { console.warn(e); loginForm(e.status === 401 ? 'Phiên đăng nhập hết hạn, hãy đăng nhập lại.' : 'Không tải được dữ liệu: ' + e.message); if (e.status === 401) { setSes(null); Cloud.admin = null; } });
      return;
    }
    renderAdmin(h);
  };
})();
