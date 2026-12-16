{
// ---------- tiện ích ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const fmt = n => n.toLocaleString('vi-VN') + '₫';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
const vsku = (p, c, s) => `${p.sku}-${slugify(c).toUpperCase()}-${slugify(s).toUpperCase()}`;
const byId = id => PRODUCTS.find(p => p.id === id);
const bySlug = s => PRODUCTS.find(p => p.slug === s);
const catOf = p => CATS.find(c => c.slug === p.cat);
const vPrice = (p, size) => p.price + (SIZE_ADJ[size] || 0);
const vCompare = (p, size) => p.compare ? p.compare + (SIZE_ADJ[size] || 0) : 0;
const off = p => p.compare ? Math.round((1 - p.price / p.compare) * 100) : 0;
const stockOf = (p, c, s) => p.stock[c + '|' + s] ?? 0;
const totalStock = p => Object.values(p.stock).reduce((a, b) => a + b, 0);
const stars = r => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));

function applyTheme() {
  const r = document.documentElement.style;
  r.setProperty('--pink', THEME.main); r.setProperty('--pinkd', mix(THEME.main, '#000000', .14)); r.setProperty('--cara', THEME.accent); r.setProperty('--sun', THEME.soft);
  $('.promo').textContent = THEME.promo; $('.promo').hidden = !THEME.promo;
  $('#ftPages').innerHTML = Object.entries(PAGES).map(([k, v]) => `<a href="#page-${k}">${esc(v[0])}</a>`).join('') + '<a href="#account">Tra cứu đơn hàng</a>';
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('lumi_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lumi_' + k, JSON.stringify(v)); } catch {} }
};
const S = {
  cart: store.get('cart', []), wish: store.get('wish', []), coupon: store.get('coupon', ''),
  orders: store.get('orders', []), user: store.get('user', null), addr: store.get('addr', []),
  q: '', filters: {}, sort: 'pop'
};
const save = () => { ['cart', 'wish', 'coupon', 'orders', 'user', 'addr'].forEach(k => store.set(k, S[k])); if (window.Cloud && Cloud.admin && location.hash.startsWith('#admin')) Cloud.dirty(); };

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

// ---------- hình túi minh hoạ (SVG). Khi có ảnh thật từ Admin sẽ thay bằng <img> ----------
function mix(hex, to, a) {
  const h = x => parseInt(x, 16), c = [1, 3, 5].map(i => h(hex.slice(i, i + 2))), t = [1, 3, 5].map(i => h(to.slice(i, i + 2)));
  return '#' + c.map((v, i) => Math.round(v + (t[i] - v) * a).toString(16).padStart(2, '0')).join('');
}
const GOLD = '#e8b931';
function shape(type, c) {
  const d = mix(c, '#000000', .28), hl = '<path d="M100 250 L92 380" stroke="#fff" stroke-opacity=".28" stroke-width="10" stroke-linecap="round"/>';
  switch (type) {
    case 'tote': return `<path d="M150 205C150 95 250 95 250 205" fill="none" stroke="${d}" stroke-width="14" stroke-linecap="round"/><path d="M80 200H320L338 410Q340 425 325 425H75Q60 425 62 410Z" fill="${c}"/><path d="M80 200H320L322 226H78Z" fill="${d}" opacity=".45"/><rect x="184" y="250" width="32" height="20" rx="4" fill="${GOLD}"/>${hl}`;
    case 'shoulder': return `<path d="M112 235C118 70 282 70 288 235" fill="none" stroke="${d}" stroke-width="11" stroke-linecap="round"/><circle cx="112" cy="232" r="9" fill="none" stroke="${GOLD}" stroke-width="5"/><circle cx="288" cy="232" r="9" fill="none" stroke="${GOLD}" stroke-width="5"/><path d="M70 235Q200 210 330 235Q345 335 270 408Q200 442 130 408Q55 335 70 235Z" fill="${c}"/><path d="M88 256Q200 236 312 256" stroke="${d}" stroke-width="4" fill="none" opacity=".55"/>${hl}`;
    case 'handbag': return `<path d="M155 205C155 135 245 135 245 205" fill="none" stroke="${d}" stroke-width="16" stroke-linecap="round"/><rect x="85" y="200" width="230" height="205" rx="22" fill="${c}"/><path d="M85 222Q85 200 107 200H293Q315 200 315 222V285Q200 318 85 285Z" fill="${d}" opacity=".35"/><rect x="184" y="282" width="32" height="26" rx="7" fill="${GOLD}"/>${hl}`;
    case 'crossbody': return `<path d="M122 250Q200 10 278 250" fill="none" stroke="${d}" stroke-width="7"/><rect x="110" y="238" width="180" height="150" rx="28" fill="${c}"/><path d="M110 266Q110 238 138 238H262Q290 238 290 266V304Q200 336 110 304Z" fill="${d}" opacity=".35"/><circle cx="200" cy="312" r="10" fill="${GOLD}"/>`;
    case 'clutch': return `<path d="M82 222Q70 120 200 112Q330 120 318 222" fill="none" stroke="${GOLD}" stroke-width="5" stroke-dasharray="10 6"/><rect x="65" y="215" width="270" height="155" rx="16" fill="${c}"/><path d="M65 228Q65 215 80 215H320Q335 215 335 228L200 310Z" fill="${d}" opacity=".4"/><circle cx="200" cy="304" r="11" fill="${GOLD}"/>`;
    case 'backpack': return `<path d="M176 165C176 115 224 115 224 165" fill="none" stroke="${d}" stroke-width="12"/><path d="M122 200Q92 300 122 400M278 200Q308 300 278 400" fill="none" stroke="${d}" stroke-width="14" stroke-linecap="round"/><rect x="115" y="150" width="170" height="265" rx="70" fill="${c}"/><path d="M135 222Q200 190 265 222" stroke="${d}" stroke-width="5" fill="none"/><rect x="145" y="292" width="110" height="94" rx="24" fill="${d}" opacity=".35"/><rect x="190" y="300" width="20" height="8" rx="3" fill="${GOLD}"/>`;
    default: return `<rect x="90" y="235" width="220" height="135" rx="18" fill="${c}"/><rect x="102" y="247" width="196" height="111" rx="12" fill="none" stroke="${d}" stroke-width="2" stroke-dasharray="6 5"/><rect x="246" y="276" width="80" height="44" rx="14" fill="${d}" opacity=".55"/><circle cx="300" cy="298" r="8" fill="${GOLD}"/>`;
  }
}
function bag(type, color, view = 0, cls = '', label = '') {
  const c = COLORS[color] || color, bg = mix(c, '#ffffff', .84), bg2 = mix(c, '#ffffff', .7);
  const shadow = '<ellipse cx="200" cy="436" rx="140" ry="13" fill="#000" opacity=".09"/>';
  let inner;
  if (view === 1) inner = `<rect width="400" height="480" fill="#fdf0e2"/><circle cx="300" cy="140" r="120" fill="${bg2}"/><circle cx="70" cy="420" r="60" fill="#f2d3ad"/>${shadow}<g transform="rotate(-9 200 300)">${shape(type, c)}</g>`;
  else if (view === 2) inner = `<rect width="400" height="480" fill="${bg2}"/><g transform="translate(-200 -330) scale(2)">${shape(type, c)}</g>`;
  else inner = `<rect width="400" height="480" fill="${bg}"/>${shadow}<g class="${cls}">${shape(type, c)}</g>`;
  return `<svg viewBox="0 0 400 480" role="img" aria-label="${esc(label || color)}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
}
function photo(src, view = 0, cls = '', label = '') {
  const im = `<image href="${src}" width="400" height="480" preserveAspectRatio="xMidYMid slice"/>`;
  const g = view === 1 ? `<g transform="translate(-20 -24) scale(1.1)">${im}</g>` : view === 2 ? `<g transform="translate(-200 -240) scale(2)">${im}</g>` : `<g class="${cls}">${im}</g>`;
  return `<svg viewBox="0 0 400 480" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid slice"><rect width="400" height="480" fill="#f6ede4"/>${g}</svg>`;
}
const pimg = (p, color) => (p.imgs && p.imgs[color || p.colors[0]]) || p.img || '';
const pbag = (p, color, view, cls) => { const c = color || p.colors[0], src = pimg(p, c), lb = p.name + ' màu ' + c; return src ? photo(src, view, cls, lb) : bag(p.shape, c, view, cls, lb); };

// ---------- thẻ sản phẩm ----------
function badges(p) {
  let b = '';
  if (p.age <= 10) b += '<span class="badge n">Mới</span>';
  if (p.compare) b += `<span class="badge s">-${off(p)}%</span>`;
  if (p.sold >= 800) b += '<span class="badge">Bán chạy</span>';
  if (!totalStock(p)) b += '<span class="badge">Hết hàng</span>';
  return `<div class="badges">${b}</div>`;
}
const heartSvg = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/></svg>';
function card(p, extra = '') {
  const on = S.wish.includes(p.id);
  return `<div class="card" data-id="${p.id}">
    <a class="im" href="#p-${p.slug}">${badges(p)}<span class="a">${pbag(p)}</span><span class="b">${pbag(p, null, 1)}</span></a>
    <button class="heart ${on ? 'on' : ''}" data-wish="${p.id}" aria-label="Yêu thích">${heartSvg}</button>
    <div class="sw">${p.colors.map((c, i) => `<button class="${i ? '' : 'on'}" style="background:${COLORS[c]}" data-swatch="${esc(c)}" aria-label="${esc(c)}" title="${esc(c)}"></button>`).join('')}</div>
    <a class="nm" href="#p-${p.slug}">${esc(p.name)}</a>
    <div class="price"><b>${fmt(p.price)}</b>${p.compare ? `<s>${fmt(p.compare)}</s>` : ''}</div>
    <div class="muted"><span class="stars">${stars(p.rating)}</span> ${p.rating} · Đã bán ${p.sold}</div>${extra}
  </div>`;
}

// ---------- header: mega menu, menu mobile ----------
const NAV = [['Hàng mới', 'c-new'], ['Túi xách', 'c-all', 'bags'], ['Thương hiệu', 'brands', 'brands'], ['Bán chạy', 'c-best'], ['Khuyến mãi', 'c-sale', '', 'hot'], ['Blog', 'blog']];
$('#nav').innerHTML = NAV.map(([t, h, m, cls]) => `<a href="#${h}" ${m ? `data-mega="${m}"` : ''} class="${cls || ''}">${t}</a>`).join('');
const brandCount = b => PRODUCTS.filter(p => p.brand === b).length;
const MEGA = {
  bags: () => `<div class="wrap">
  <div><h4>Theo kiểu dáng</h4>${CATS.slice(0, 4).map(c => `<a href="#c-${c.slug}">${c.name}</a>`).join('')}</div>
  <div><h4>Đi tiệc &amp; đi học</h4>${CATS.slice(4).map(c => `<a href="#c-${c.slug}">${c.name}</a>`).join('')}</div>
  <div><h4>Bộ sưu tập</h4><a href="#c-new">Hàng mới về</a><a href="#c-best">Bán chạy nhất</a><a href="#c-sale">Đang giảm giá</a><a href="#c-all">Xem tất cả</a></div>
  <a class="feat" href="#c-new"><span><b>Bộ sưu tập Kẹo ngọt</b><br>Màu sắc rực rỡ cho mùa lễ hội</span>${bag('handbag', 'Cam san hô')}</a></div>`,
  brands: () => `<div class="wrap">
  <div><h4>Thương hiệu</h4>${BRANDS.slice(0, 2).map(b => `<a href="#c-brand-${slugify(b)}">${b} <span class="muted">(${brandCount(b)})</span></a>`).join('')}</div>
  <div><h4>&nbsp;</h4>${BRANDS.slice(2).map(b => `<a href="#c-brand-${slugify(b)}">${b} <span class="muted">(${brandCount(b)})</span></a>`).join('')}</div>
  <div><h4>Khám phá</h4><a href="#brands">Tất cả thương hiệu</a></div>
  <a class="feat" href="#c-brand-lucia-nest"><span><b>Lucia Nest</b><br>Thiết kế riêng của shop</span>${bag('tote', 'Cam san hô')}</a></div>`
};
const mega = $('#mega');
let megaT;
$('#nav').addEventListener('mouseover', e => { const m = e.target.closest('[data-mega]'); if (m) { clearTimeout(megaT); if (mega.dataset.k !== m.dataset.mega) { mega.innerHTML = MEGA[m.dataset.mega](); mega.dataset.k = m.dataset.mega; } mega.hidden = false; } else if (e.target.closest('a')) mega.hidden = true; });
$('#nav').addEventListener('mouseleave', () => megaT = setTimeout(() => mega.hidden = true, 200));
mega.addEventListener('mouseenter', () => clearTimeout(megaT));
mega.addEventListener('mouseleave', () => mega.hidden = true);
mega.addEventListener('click', () => mega.hidden = true);

function openDrawer(id) { $('#scrim').hidden = false; $('#' + id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeDrawers() { $('#scrim').hidden = true; $$('.drawer').forEach(d => d.hidden = true); document.body.style.overflow = ''; $('.flt')?.classList.remove('open'); }
$('#scrim').onclick = closeDrawers;
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawers(); $('#ac').hidden = true; } });
$('#mnav').innerHTML = `<div class="dh"><h3>Danh mục</h3><button class="icon" data-close aria-label="Đóng">✕</button></div>
  <div class="db mn"><a href="#c-new">Hàng mới về</a>
  <details open><summary>Túi xách</summary>${CATS.map(c => `<a href="#c-${c.slug}">${c.name}</a>`).join('')}</details>
  <details><summary>Thương hiệu</summary>${BRANDS.map(b => `<a href="#c-brand-${slugify(b)}">${b}</a>`).join('')}<a href="#brands">Tất cả thương hiệu</a></details>
  <a href="#c-best">Bán chạy</a><a href="#c-sale" style="color:var(--pink)">Khuyến mãi</a><a href="#blog">Blog</a><a href="#account">Tài khoản</a><a href="#wishlist">Yêu thích</a></div>`;
$('#menuBtn').onclick = () => openDrawer('mnav');
$('#mnav').addEventListener('click', e => { if (e.target.closest('a,[data-close]')) closeDrawers(); });

// ---------- tìm kiếm gợi ý ----------
const q = $('#q'), ac = $('#ac');
function searchP(text) { const t = norm(text.trim()); if (!t) return []; return PRODUCTS.filter(p => norm(p.name + ' ' + catOf(p).name + ' ' + p.colors.join(' ') + ' ' + p.brand).includes(t)); }
function hilite(name, t) { const i = norm(name).indexOf(norm(t.trim())); return i < 0 ? esc(name) : esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + t.trim().length)) + '</mark>' + esc(name.slice(i + t.trim().length)); }
let acSel = -1;
q.addEventListener('input', () => {
  const r = searchP(q.value); acSel = -1;
  if (!q.value.trim()) { ac.hidden = true; return; }
  ac.innerHTML = r.length ? r.slice(0, 6).map(p => `<a href="#p-${p.slug}"><span class="th">${pbag(p)}</span><span><b>${hilite(p.name, q.value)}</b><span class="price"><b>${fmt(p.price)}</b>${p.compare ? `<s>${fmt(p.compare)}</s>` : ''}</span></span></a>`).join('') + `<a class="all" href="#search">Xem tất cả ${r.length} kết quả</a>`
    : '<p class="muted" style="padding:10px">Không tìm thấy sản phẩm phù hợp. Thử "tote", "hồng", "clutch".</p>';
  ac.hidden = false;
});
q.addEventListener('keydown', e => {
  const items = $$('a', ac);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); acSel = (acSel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.classList.toggle('sel', i === acSel)); }
  if (e.key === 'Enter') { e.preventDefault(); if (acSel >= 0 && items[acSel]) location.hash = items[acSel].getAttribute('href'); else goSearch(); }
});
function goSearch() { S.q = q.value.trim(); ac.hidden = true; location.hash === '#search' ? route() : location.hash = 'search'; }
ac.addEventListener('click', e => { const a = e.target.closest('a'); if (a?.classList.contains('all')) { e.preventDefault(); goSearch(); } else ac.hidden = true; });
document.addEventListener('click', e => { if (!e.target.closest('#searchBox')) ac.hidden = true; });

// ---------- giỏ hàng ----------
const cartKey = l => l.id + '|' + l.color + '|' + l.size;
function addToCart(id, color, size, qty = 1) {
  const p = byId(id), max = stockOf(p, color, size);
  if (!max) return toast('Biến thể này đã hết hàng');
  const l = S.cart.find(x => cartKey(x) === id + '|' + color + '|' + size);
  if (l) l.qty = Math.min(max, l.qty + qty); else S.cart.push({ id, color, size, qty: Math.min(max, qty) });
  save(); renderCart(); openDrawer('cart');
}
function calc(prov) {
  const sub = S.cart.reduce((a, l) => a + vPrice(byId(l.id), l.size) * l.qty, 0);
  const cp = COUPONS[S.coupon];
  let disc = 0, ship = prov ? SHIP_FEE[prov] : 0, note = '';
  if (sub >= SETTINGS.freeShip) ship = 0;
  if (cp && cp.limit && (cp.used || 0) >= cp.limit) note = 'Mã đã hết lượt dùng';
  else if (cp) {
    const base = cp.cat ? S.cart.filter(l => byId(l.id).cat === cp.cat).reduce((a, l) => a + vPrice(byId(l.id), l.size) * l.qty, 0) : sub;
    if (cp.cat && !base) note = 'Mã chỉ áp dụng cho ' + (CATS.find(x => x.slug === cp.cat)?.name || 'một danh mục');
    else if (cp.type === 'pct') disc = Math.min(cp.max || 1e12, Math.round(base * cp.value / 100));
    if (cp.type === 'cash' && !note) { if (sub >= (cp.min || 0)) disc = Math.min(cp.value, base); else note = `Mã cần đơn từ ${fmt(cp.min)}`; }
    if (cp.type === 'ship') ship = 0;
  }
  return { sub, disc, ship, total: Math.max(0, sub - disc + ship), note, count: S.cart.reduce((a, l) => a + l.qty, 0) };
}
function updateBadges() {
  const n = S.cart.reduce((a, l) => a + l.qty, 0), w = S.wish.length;
  $('#cartCount').hidden = !n; $('#cartCount').textContent = n;
  $('#wlCount').hidden = !w; $('#wlCount').textContent = w;
}
function couponBox() {
  const c = calc();
  return `<form class="coupon" data-coupon><input name="code" placeholder="Mã giảm giá (thử LUCIA10)" value="${esc(S.coupon)}" aria-label="Mã giảm giá"><button>Áp dụng</button></form>
  ${S.coupon ? `<div class="muted">${COUPONS[S.coupon] ? `✓ ${COUPONS[S.coupon].label}${c.note ? ' · ' + c.note : ''}` : 'Mã không hợp lệ'} · <button class="rm" data-uncoupon>Bỏ mã</button></div>` : '<div class="muted">Mã mẫu: LUCIA10, GIAM50K, FREESHIP</div>'}`;
}
function renderCart() {
  updateBadges();
  const c = calc(), left = SETTINGS.freeShip - c.sub;
  $('#cart').innerHTML = `<div class="dh"><h3>Giỏ hàng (${c.count})</h3><button class="icon" data-close aria-label="Đóng">✕</button></div>
  <div class="db">${S.cart.length ? `<div class="ship-bar">${left > 0 ? `Mua thêm <b>${fmt(left)}</b> để được miễn phí giao hàng` : '🎉 Đơn hàng của bạn được miễn phí giao hàng'}<div><i style="width:${Math.min(100, c.sub / SETTINGS.freeShip * 100)}%"></i></div></div>` +
    S.cart.map((l, i) => { const p = byId(l.id); return `<div class="ci"><a class="th" href="#p-${p.slug}">${pbag(p, l.color)}</a><div><b>${esc(p.name)}</b><span class="muted">${esc(l.color)} · ${esc(l.size)}</span>
      <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Giảm">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Tăng">+</button></div></div>
      <div style="text-align:right"><b>${fmt(vPrice(p, l.size) * l.qty)}</b><button class="rm" data-rm="${i}">Xoá</button></div></div>`; }).join('')
    : `<div class="empty"><p>Giỏ hàng đang trống</p><a class="btn" href="#c-all" data-close>Mua sắm ngay</a></div>`}</div>
  ${S.cart.length ? `<div class="df">${couponBox()}
    <div class="row"><span>Tạm tính</span><span>${fmt(c.sub)}</span></div>${c.disc ? `<div class="row"><span>Giảm giá</span><span>−${fmt(c.disc)}</span></div>` : ''}
    <div class="row tot"><span>Tổng</span><span>${fmt(c.sub - c.disc)}</span></div><div class="muted">Phí giao hàng tính ở bước thanh toán</div>
    <a class="btn" href="#checkout" data-close>Thanh toán</a></div>` : ''}`;
}
function cartClicks(e) {
  const t = e.target;
  if (t.closest('[data-close]')) return closeDrawers();
  if (t.dataset.q) { const l = S.cart[+t.dataset.q], max = stockOf(byId(l.id), l.color, l.size); l.qty += +t.dataset.d; if (l.qty > max) { l.qty = max; toast(`Chỉ còn ${max} sản phẩm`); } if (l.qty < 1) S.cart.splice(+t.dataset.q, 1); }
  else if (t.dataset.rm) S.cart.splice(+t.dataset.rm, 1);
  else if (t.hasAttribute('data-uncoupon')) S.coupon = '';
  else return;
  save(); renderCart(); if (location.hash === '#checkout') renderCheckout();
}
$('#cart').addEventListener('click', cartClicks);
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.matches('[data-coupon]')) { e.preventDefault(); S.coupon = f.code.value.trim().toUpperCase(); save(); renderCart(); if (location.hash === '#checkout') renderCheckout(); toast(COUPONS[S.coupon] ? 'Đã áp dụng mã giảm giá' : 'Mã không hợp lệ'); }
});
$('#cartBtn').onclick = () => { renderCart(); openDrawer('cart'); };

// ---------- click chung: yêu thích, đổi màu trên thẻ ----------
document.addEventListener('click', e => {
  const w = e.target.closest('[data-wish]');
  if (w) { const id = w.dataset.wish; S.wish = S.wish.includes(id) ? S.wish.filter(x => x !== id) : [...S.wish, id]; save(); updateBadges(); $$(`[data-wish="${id}"]`).forEach(b => b.classList.toggle('on', S.wish.includes(id))); toast(S.wish.includes(id) ? 'Đã thêm vào Yêu thích' : 'Đã bỏ khỏi Yêu thích'); if (location.hash === '#wishlist') route(); return; }
  const sw = e.target.closest('.card [data-swatch]');
  if (sw) { const cd = sw.closest('.card'), p = byId(cd.dataset.id); $('.a', cd).innerHTML = pbag(p, sw.dataset.swatch); $('.b', cd).innerHTML = pbag(p, sw.dataset.swatch, 1); $$('[data-swatch]', cd).forEach(b => b.classList.toggle('on', b === sw)); }
});

// ---------- trang chủ ----------
function endOfDay() { const d = new Date(); d.setHours(23, 59, 59, 999); return d; }
let cdTimer;
function tick() { const el = $('#cd'); if (!el) return clearInterval(cdTimer); let s = Math.max(0, Math.floor((endOfDay() - new Date()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s %= 60; el.innerHTML = `Kết thúc sau <span>${String(h).padStart(2, '0')}</span>:<span>${String(m).padStart(2, '0')}</span>:<span>${String(s).padStart(2, '0')}</span>`; }
function flashBar(p) { const total = 30, sold = 12 + (p.sold % 15); return `<div class="fbar"><i style="width:${sold / total * 100}%"></i><span>Đã bán ${sold}/${total}</span></div>`; }

function renderHome() {
  const tabs = { new: ['Sản phẩm mới', [...PRODUCTS].sort((a, b) => a.age - b.age)], best: ['Bán chạy', [...PRODUCTS].sort((a, b) => b.sold - a.sold)], sale: ['Khuyến mãi', PRODUCTS.filter(p => p.compare)] };
  app.innerHTML = `
  <section class="hero"><div class="slides" id="slides">${SLIDES.map(s => `<div class="slide" style="background:${s.bg};color:${s.ink}"><div class="tx"><span class="tag">${s.tag}</span><h1>${s.t}</h1><p>${s.d}</p><a class="btn ${s.ink === '#fff' ? 'sun' : 'alt'}" href="#${s.href}">Mua ngay</a></div><div class="pic" style="background:${mix(COLORS[s.color] || '#f6ede4', '#ffffff', .84)}">${s.img ? photo(s.img) : bag(s.shape, s.color, 0)}</div></div>`).join('')}</div>
    <button class="arr p" data-sl="-1" aria-label="Trước">‹</button><button class="arr n" data-sl="1" aria-label="Sau">›</button>
    <div class="dots">${SLIDES.map((_, i) => `<button data-dot="${i}" class="${i ? '' : 'on'}" aria-label="Banner ${i + 1}"></button>`).join('')}</div></section>
  <section class="blk"><div class="wrap"><div class="blk-h"><h2>Danh mục nổi bật</h2><a href="#c-all">Xem tất cả →</a></div>
    <div class="cats">${CATS.map(c => `<a class="cat" href="#c-${c.slug}"><div class="th">${bag(c.shape, c.color)}</div>${c.name}</a>`).join('')}</div></div></section>
  <section class="blk flash"><div class="wrap"><div class="blk-h"><h2>⚡ Flash sale hôm nay</h2><div class="cd" id="cd"></div></div>
    <div class="grid">${PRODUCTS.filter(p => p.flash).slice(0, 4).map(p => card(p, flashBar(p))).join('')}</div></div></section>
  <section class="blk"><div class="wrap"><div class="blk-h"><div class="tabs" id="htabs">${Object.entries(tabs).map(([k, [t]], i) => `<button data-tab="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div><a id="tabAll" href="#c-new">Xem tất cả →</a></div>
    <div class="grid" id="tabGrid">${tabs.new[1].slice(0, 8).map(p => card(p)).join('')}</div></div></section>
  <section class="band"><div class="wrap"><div><h2>Ưu đãi thành viên</h2><p>Tích điểm mỗi đơn hàng, lên hạng Bạc, Vàng, Kim Cương để nhận giảm giá riêng và quà sinh nhật.</p><a class="btn sun" href="#account">Đăng ký thành viên</a></div><div>${bag('tote', 'Trắng kem', 1)}</div></div></section>
  <section class="blk"><div class="wrap usp">${[['Giao nhanh toàn quốc', 'Miễn phí từ 799.000₫'], ['Đổi trả 7 ngày', 'Đổi size, đổi màu miễn phí'], ['Kiểm tra trước khi nhận', 'Thanh toán COD an toàn'], ['Thanh toán linh hoạt', 'VietQR, MoMo, ZaloPay, VNPay, thẻ']].map(([a, b]) => `<div><b>${a}</b><span class="muted">${b}</span></div>`).join('')}</div></section>`;
  setMeta({ ld: [{ '@context': 'https://schema.org', '@type': 'Organization', name: SETTINGS.shopName, url: SEO.domain, telephone: SETTINGS.hotline }, { '@context': 'https://schema.org', '@type': 'WebSite', name: SETTINGS.shopName, url: SEO.domain, potentialAction: { '@type': 'SearchAction', target: SEO.domain + '/tim-kiem?q={search_term_string}', 'query-input': 'required name=search_term_string' } }] });
  tick(); clearInterval(cdTimer); cdTimer = setInterval(tick, 1000);
  const sl = $('#slides'); let idx = 0;
  const go = i => { idx = (i + SLIDES.length) % SLIDES.length; sl.scrollTo({ left: idx * sl.clientWidth, behavior: 'smooth' }); };
  sl.addEventListener('scroll', () => { idx = Math.round(sl.scrollLeft / sl.clientWidth); $$('[data-dot]').forEach((d, i) => d.classList.toggle('on', i === idx)); }, { passive: true });
  $$('[data-sl]').forEach(b => b.onclick = () => go(idx + +b.dataset.sl));
  $$('[data-dot]').forEach(b => b.onclick = () => go(+b.dataset.dot));
  const auto = setInterval(() => { if (!document.body.contains(sl)) return clearInterval(auto); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) go(idx + 1); }, 6000);
  $('#htabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; $$('#htabs button').forEach(x => x.classList.toggle('on', x === b)); $('#tabGrid').innerHTML = tabs[b.dataset.tab][1].slice(0, 8).map(p => card(p)).join(''); $('#tabAll').href = '#c-' + b.dataset.tab; };
}

// ---------- danh mục + bộ lọc ----------
const PRICE_RANGES = [['Dưới 500.000₫', 0, 499999], ['500.000₫ – 1.000.000₫', 500000, 1000000], ['1.000.000₫ – 1.500.000₫', 1000001, 1500000], ['Trên 1.500.000₫', 1500001, 1e9]];
function renderCollection(key) {
  let base = PRODUCTS, title = 'Tất cả túi xách';
  const cat = CATS.find(c => c.slug === key);
  if (cat) { base = PRODUCTS.filter(p => p.cat === key); title = cat.name; }
  if (key === 'new') { base = PRODUCTS.filter(p => p.age <= 15); title = 'Hàng mới về'; }
  if (key === 'best') { base = PRODUCTS.filter(p => p.sold >= 500); title = 'Bán chạy nhất'; }
  if (key === 'sale') { base = PRODUCTS.filter(p => p.compare); title = 'Khuyến mãi'; }
  if (key === 'search') { base = searchP(S.q); title = `Kết quả cho "${S.q}"`; }
  const brandKey = key.startsWith('brand-') && BRANDS.find(b => slugify(b) === key.slice(6));
  if (brandKey) { base = PRODUCTS.filter(p => p.brand === brandKey); title = brandKey; }
  const F = S.filters;
  const groups = { price: PRICE_RANGES.map(r => r[0]), brand: BRANDS, size: ['Mini', 'Vừa', 'Lớn', 'Một size'], material: MATERIALS };
  const has = (g, v) => (F[g] || []).includes(v);
  const list = base.filter(p =>
    (!F.price?.length || F.price.some(n => { const r = PRICE_RANGES.find(x => x[0] === n); return p.price >= r[1] && p.price <= r[2]; })) &&
    (!F.brand?.length || F.brand.includes(p.brand)) &&
    (!F.size?.length || p.sizes.some(s => F.size.includes(s))) &&
    (!F.material?.length || F.material.includes(p.material)) &&
    (!F.color?.length || p.colors.some(c => F.color.includes(c))) &&
    (!F.instock || totalStock(p) > 0));
  const sorters = { pop: (a, b) => b.sold * b.rating - a.sold * a.rating, new: (a, b) => a.age - b.age, asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, best: (a, b) => b.sold - a.sold };
  list.sort(sorters[S.sort]);
  const chipsArr = Object.entries(F).flatMap(([g, v]) => g === 'instock' ? (v ? [[g, 'Còn hàng']] : []) : v.map(x => [g, x]));
  const box = (g, label, labels) => `<h4>${label}</h4>${labels.map(v => `<label><input type="checkbox" data-f="${g}" value="${esc(v)}" ${has(g, v) ? 'checked' : ''}>${esc(v)}</label>`).join('')}`;
  app.innerHTML = `<div class="wrap"><div class="crumb"><a href="#home">Trang chủ</a> / ${brandKey ? '<a href="#brands">Thương hiệu</a> / ' : ''}${esc(title)}</div><h1 style="font-size:clamp(28px,4vw,40px)">${esc(title)}</h1>${cat && cat.intro ? `<p class="intro">${esc(cat.intro)}</p>` : ''}
  <div class="col"><aside class="flt" id="flt"><div class="row only-m" style="align-items:center"><h3 style="margin:0">Bộ lọc</h3><button class="icon" data-closef aria-label="Đóng">✕</button></div>
    ${key === 'search' || cat ? '' : `<h4>Kiểu dáng</h4>${CATS.map(c => `<a href="#c-${c.slug}" style="display:block;padding:5px 0">${c.name}</a>`).join('')}`}
    ${box('price', 'Khoảng giá', groups.price)}
    ${brandKey ? '' : box('brand', 'Thương hiệu', groups.brand)}
    <h4>Màu sắc</h4><div class="sw">${Object.keys(COLORS).map(c => `<button data-fc="${esc(c)}" class="${has('color', c) ? 'on' : ''}" style="background:${COLORS[c]}" title="${esc(c)}" aria-label="${esc(c)}"></button>`).join('')}</div>
    ${box('size', 'Kích thước', groups.size)}${box('material', 'Chất liệu', groups.material)}
    <h4>Tình trạng</h4><label><input type="checkbox" data-fi ${F.instock ? 'checked' : ''}>Chỉ hiện hàng còn</label>
    <button class="btn only-m" data-closef style="width:100%;margin-top:18px">Xem ${list.length} sản phẩm</button></aside>
  <div><div class="bar"><span class="muted">${list.length} sản phẩm</span><button class="btn ghost filt-btn" id="openF" style="min-height:44px">Bộ lọc${chipsArr.length ? ` (${chipsArr.length})` : ''}</button>
    <select id="sort" aria-label="Sắp xếp">${[['pop', 'Nổi bật'], ['new', 'Mới nhất'], ['best', 'Bán chạy nhất'], ['asc', 'Giá tăng dần'], ['desc', 'Giá giảm dần']].map(([v, t]) => `<option value="${v}" ${S.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    ${chipsArr.length ? `<div class="chips" style="margin-bottom:16px">${chipsArr.map(([g, v]) => `<button class="chip" data-chip="${g}" data-v="${esc(v)}">${esc(v)} ✕</button>`).join('')}<button class="chip" data-clear>Xoá tất cả</button></div>` : ''}
    ${list.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(200px,45%),1fr))">${list.map(p => card(p)).join('')}</div>` : '<div class="empty"><p>Không có sản phẩm nào khớp bộ lọc.</p><button class="btn" data-clear>Xoá bộ lọc</button></div>'}
  </div></div></div>`;
  const crumbs = [['Trang chủ', 'home'], ...(brandKey ? [['Thương hiệu', 'brands']] : []), [title, 'c-' + key]];
  if (key !== 'search') setMeta({ title: (cat?.seoTitle || title + ' chính hãng, giá tốt') + ' | ' + SETTINGS.shopName, desc: cat?.seoDesc || clip(cat?.intro || `${title} tại ${SETTINGS.shopName}: ${list.length} mẫu, nhiều màu sắc, giao nhanh toàn quốc, đổi trả 7 ngày.`, 160),
    ld: [crumbLD(crumbs), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.slice(0, 20).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SEO.domain + cleanPath('p-' + p.slug), name: p.name })) }] });
  const rerender = () => { const open = $('#flt').classList.contains('open'), y = scrollY; renderCollection(key); if (open) $('#flt').classList.add('open'); scrollTo(0, y); };
  app.onchange = e => {
    const t = e.target;
    if (t.dataset.f) { const g = t.dataset.f; F[g] = F[g] || []; F[g] = t.checked ? [...F[g], t.value] : F[g].filter(x => x !== t.value); rerender(); }
    if (t.hasAttribute('data-fi')) { F.instock = t.checked; rerender(); }
    if (t.id === 'sort') { S.sort = t.value; rerender(); }
  };
  app.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.fc) { const c = t.dataset.fc; F.color = F.color || []; F.color = F.color.includes(c) ? F.color.filter(x => x !== c) : [...F.color, c]; rerender(); }
    if (t.dataset.chip) { const g = t.dataset.chip; if (g === 'instock') F.instock = false; else F[g] = F[g].filter(x => x !== t.dataset.v); rerender(); }
    if (t.hasAttribute('data-clear')) { S.filters = {}; renderCollection(key); }
    if (t.id === 'openF') $('#flt').classList.add('open');
    if (t.hasAttribute('data-closef')) $('#flt').classList.remove('open');
  };
}

// ---------- chi tiết sản phẩm ----------
const REVIEWERS = [['Ngọc Anh', 5, 'Túi màu lên ngoài đẹp hơn ảnh, da mềm, đường may chắc. Sẽ ủng hộ shop tiếp.'], ['Thu Hà', 5, 'Giao nhanh, đóng gói cẩn thận có túi vải. Size vừa đựng được ipad mini.'], ['Minh Thư', 4, 'Màu xinh, khoá hơi cứng lúc đầu nhưng dùng vài hôm là ổn.']];
function renderPDP(slug) {
  const p = bySlug(slug); if (!p) return render404();
  let color = p.colors[0], size = p.sizes.find(s => stockOf(p, color, s) > 0) || p.sizes[0], view = 0, qty = 1;
  const related = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).concat(PRODUCTS.filter(x => x.cat !== p.cat && Math.abs(x.price - p.price) < 300000)).slice(0, 4);
  const dist = [72, 18, 6, 3, 1];
  app.innerHTML = `<div class="wrap"><div class="crumb"><a href="#home">Trang chủ</a> / <a href="#c-${p.cat}">${catOf(p).name}</a> / ${esc(p.name)}</div>
  <div class="pdp"><div class="gal"><div class="thumbs" id="thumbs"></div><div class="main" id="main"></div></div>
  <div class="info"><div class="muted"><a href="#c-brand-${slugify(p.brand)}" style="color:var(--pinkd);font-weight:700">${esc(p.brand)}</a> · SKU <span id="sku"></span></div><h1>${esc(p.name)}</h1>
    <div class="muted"><span class="stars">${stars(p.rating)}</span> ${p.rating} (${p.reviews} đánh giá) · Đã bán ${p.sold}</div>
    <div class="price" id="price" style="margin:14px 0"></div>
    <div class="opt"><h4>Màu sắc: <span id="cname"></span></h4><div class="sw" id="colors">${p.colors.map(c => `<button data-c="${esc(c)}" style="background:${COLORS[c]}" title="${esc(c)}" aria-label="${esc(c)}"></button>`).join('')}</div></div>
    <div class="opt"><h4>Kích thước</h4><div class="sizes" id="sizes"></div></div>
    <p class="stock" id="stock"></p>
    <div class="buy"><div class="qty"><button data-qd="-1" aria-label="Giảm">−</button><span id="qty">1</span><button data-qd="1" aria-label="Tăng">+</button></div>
      <button class="btn" id="add">Thêm vào giỏ</button><button class="heart ${S.wish.includes(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-label="Yêu thích">${heartSvg}</button></div>
    <button class="btn alt" id="buyNow" style="width:100%;margin-top:10px">Mua ngay</button>
    <div class="perks"><span>🚚 Miễn phí giao hàng cho đơn từ 799.000₫</span><span>↺ Đổi trả miễn phí trong 7 ngày</span><span>✓ Được kiểm tra hàng trước khi thanh toán</span></div>
    <div class="ptabs" id="ptabs"><button class="on" data-pt="0">Mô tả</button><button data-pt="1">Thông số</button><button data-pt="2">Hướng dẫn bảo quản</button></div>
    <div class="ptab" id="ptab"></div></div></div>
  <section class="blk" style="padding-top:20px"><h2>Đánh giá từ người mua</h2><p class="muted">Đánh giá bên dưới là dữ liệu mẫu để xem giao diện.</p>
    <div class="rv"><div class="rv-sum"><div class="big">${p.rating}</div><div class="stars">${stars(p.rating)}</div><p class="muted">${p.reviews} đánh giá</p>${dist.map((v, i) => `<div class="rbar"><span>${5 - i}★</span><div><i style="width:${v}%"></i></div><span>${v}%</span></div>`).join('')}</div>
    <div>${REVIEWERS.map(([n, r, t], i) => `<div class="rev"><b>${n}</b> <span class="stars">${stars(r)}</span><div class="muted">Phân loại: ${esc(p.colors[i % p.colors.length])} · ${esc(p.sizes[0])}</div><p style="margin:6px 0">${t}</p>${i < 2 ? `<div class="ph"><span>${pbag(p, p.colors[i % p.colors.length], 1)}</span><span>${pbag(p, p.colors[i % p.colors.length], 2)}</span></div>` : ''}</div>`).join('')}</div></div></section>
  <section class="blk" style="padding-top:0"><div class="blk-h"><h2>Có thể bạn cũng thích</h2></div><div class="grid">${related.map(x => card(x)).join('')}</div></section></div>`;
  setMeta({ title: (p.seoTitle || `${p.name} – ${catOf(p).name} ${p.brand}`) + ' | ' + SETTINGS.shopName, desc: p.seoDesc || clip(p.desc, 160), type: 'product',
    ld: [{ '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.desc, brand: { '@type': 'Brand', name: p.brand }, category: catOf(p).name, color: p.colors.join(', '), material: p.material,
      offers: { '@type': 'Offer', priceCurrency: 'VND', price: p.price, availability: 'https://schema.org/' + (totalStock(p) ? 'InStock' : 'OutOfStock'), url: SEO.domain + cleanPath('p-' + p.slug) },
      aggregateRating: p.reviews ? { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews } : undefined }, crumbLD([['Trang chủ', 'home'], [catOf(p).name, 'c-' + p.cat], [p.name, 'p-' + p.slug]])] });
  const tabsTxt = [`<p>${esc(p.desc)}</p>`, `<table>${Object.entries(p.specs).map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}<tr><td>SKU</td><td>${p.sku}</td></tr></table>`, `<p>${esc(p.care)}</p>`];
  const main = $('#main');
  function draw() {
    const st = stockOf(p, color, size);
    $('#thumbs').innerHTML = [0, 1, 2, 3].map(v => `<button data-v="${v}" class="${v === view ? 'on' : ''}" aria-label="${v === 3 ? 'Video' : 'Ảnh ' + (v + 1)}">${pbag(p, color, v === 3 ? 0 : v)}${v === 3 ? '<span class="play">▶</span>' : ''}</button>`).join('');
    main.innerHTML = (view === 3 ? pbag(p, color, 0, 'sway') : pbag(p, color, view)) + `<span class="hint">${view === 3 ? 'Video sản phẩm (mô phỏng)' : 'Rê chuột để phóng to'}</span>`;
    $('#cname').textContent = color;
    $$('#colors button').forEach(b => b.classList.toggle('on', b.dataset.c === color));
    $('#sizes').innerHTML = p.sizes.map(s => `<button data-s="${esc(s)}" class="${s === size ? 'on' : ''} ${stockOf(p, color, s) ? '' : 'out'}">${esc(s)}</button>`).join('');
    const pr = vPrice(p, size), cp = vCompare(p, size);
    $('#price').innerHTML = `<b>${fmt(pr)}</b>${cp ? `<s>${fmt(cp)}</s><span class="off">-${Math.round((1 - pr / cp) * 100)}%</span>` : ''}`;
    $('#sku').textContent = vsku(p, color, size);
    const s = $('#stock'); s.className = 'stock ' + (st === 0 ? 'no' : st <= 3 ? 'low' : 'ok'); s.textContent = st === 0 ? 'Hết hàng với màu và size này' : st <= 3 ? `Sắp hết, chỉ còn ${st} sản phẩm` : `Còn hàng (${st} sản phẩm)`;
    qty = Math.max(1, Math.min(qty, st || 1)); $('#qty').textContent = qty;
    $('#add').disabled = $('#buyNow').disabled = !st;
  }
  draw(); $('#ptab').innerHTML = tabsTxt[0];
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { color = b.dataset.c; if (!stockOf(p, color, size)) size = p.sizes.find(s => stockOf(p, color, s)) || size; draw(); }
    else if (b.dataset.s) { size = b.dataset.s; draw(); }
    else if (b.dataset.v) { view = +b.dataset.v; draw(); }
    else if (b.dataset.qd) { qty = Math.max(1, Math.min(stockOf(p, color, size), qty + +b.dataset.qd)); $('#qty').textContent = qty; }
    else if (b.dataset.pt) { $$('#ptabs button').forEach(x => x.classList.toggle('on', x === b)); $('#ptab').innerHTML = tabsTxt[+b.dataset.pt]; }
    else if (b.id === 'add') addToCart(p.id, color, size, qty);
    else if (b.id === 'buyNow') { addToCart(p.id, color, size, qty); closeDrawers(); location.hash = 'checkout'; }
  };
  app.onchange = null;
  main.onmousemove = e => { if (view === 3) return; const r = main.getBoundingClientRect(); main.classList.add('z'); $('svg', main).style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; };
  main.onmouseleave = () => main.classList.remove('z');
}

// ---------- thanh toán ----------
function tlv(id, v) { return id + String(v.length).padStart(2, '0') + v; }
function crc16(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
function vietQR(amount, memo) {
  const acc = tlv('00', 'A000000727') + tlv('01', tlv('00', BANK.bin) + tlv('01', BANK.account)) + tlv('02', 'QRIBFTTA');
  const p = tlv('00', '01') + tlv('01', '12') + tlv('38', acc) + tlv('53', '704') + tlv('54', String(amount)) + tlv('58', 'VN') + tlv('62', tlv('08', memo)) + '6304';
  const qr = qrcode(0, 'M'); qr.addData(p + crc16(p)); qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
const PAYS = [['cod', 'Thanh toán khi nhận hàng (COD)', 'Kiểm tra hàng rồi trả tiền cho shipper'], ['bank', 'Chuyển khoản ngân hàng (VietQR)', 'Quét mã bằng app ngân hàng, tự điền số tiền và nội dung'], ['momo', 'Ví MoMo', 'Chuyển sang cổng MoMo để thanh toán'], ['zalopay', 'ZaloPay', 'Chuyển sang cổng ZaloPay để thanh toán'], ['vnpay', 'VNPay QR', 'Quét mã VNPay bằng app ngân hàng'], ['card', 'Thẻ Visa / Mastercard / JCB', 'Thanh toán thẻ qua cổng bảo mật']];
const activePays = () => PAYS.filter(([v]) => v === 'cod' || v === 'bank' || SETTINGS.gateways[v]);
const payBadge = o => `<span class="pay-b ${o.payStatus || 'cod'}">${PAY_ST[o.payStatus || (o.pay === 'cod' ? 'cod' : 'unpaid')]}</span>`;
const CO = store.get('co', { name: '', phone: '', email: '', prov: '', ward: '', street: '', note: '', pay: 'cod' });
function renderCheckout() {
  if (!S.cart.length) { app.innerHTML = `<div class="wrap"><div class="empty" style="margin:40px 0"><h2>Giỏ hàng đang trống</h2><a class="btn" href="#c-all">Tiếp tục mua sắm</a></div></div>`; return; }
  const prov = PROVINCES.find(x => x[0] === CO.prov)?.[1], c = calc(prov);
  const fld = (k, label, type = 'text', cls = '', req = true) => `<label class="fl ${cls}">${label}<input name="${k}" type="${type}" value="${esc(CO[k])}" ${req ? 'required' : ''}></label>`;
  app.innerHTML = `<div class="wrap"><div class="crumb"><a href="#home">Trang chủ</a> / Thanh toán</div><h1 style="font-size:clamp(28px,4vw,40px)">Thanh toán</h1>
  <div class="co"><form id="coForm">
    ${S.user ? '' : `<div class="box" style="background:var(--soft);border:0">Bạn có thể đặt hàng không cần tài khoản. <a href="#account" style="color:var(--pink);font-weight:700">Đăng nhập</a> để tích điểm.</div>`}
    <div class="box"><h3>1. Thông tin giao hàng</h3><div class="fg">
      ${fld('name', 'Họ và tên')}${fld('phone', 'Số điện thoại', 'tel')}${fld('email', 'Email (nhận hoá đơn)', 'email', 'f', false)}
      <label class="fl">Tỉnh / Thành phố<select name="prov" required><option value="">Chọn tỉnh, thành</option>${PROVINCES.map(([n]) => `<option ${n === CO.prov ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${fld('ward', 'Phường / Xã')}${fld('street', 'Số nhà, tên đường', 'text', 'f')}
      <label class="fl f">Ghi chú<textarea name="note" rows="2">${esc(CO.note)}</textarea></label></div>
      <p class="muted">Địa chỉ theo đơn vị hành chính mới (tỉnh → phường/xã).</p></div>
    <div class="box"><h3>2. Vận chuyển</h3>${prov ? `<div class="pm"><label><input type="radio" checked> <span><b>Giao hàng tiêu chuẩn</b> · ${c.ship ? fmt(c.ship) : 'Miễn phí'}<small>Dự kiến ${prov === 'hcm' ? '1–2' : '2–5'} ngày</small></span></label></div>` : '<p class="muted">Chọn tỉnh, thành để xem phí giao hàng.</p>'}</div>
    <div class="box"><h3>3. Thanh toán</h3><div class="pm">${activePays().map(([v, t, d]) => `<label><input type="radio" name="pay" value="${v}" ${CO.pay === v ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div></div>
  </form>
  <aside class="sum"><h3 style="margin:0">Đơn hàng (${c.count})</h3>
    ${S.cart.map(l => { const p = byId(l.id); return `<div class="ci" style="grid-template-columns:56px 1fr auto"><span class="th">${pbag(p, l.color)}</span><div><b>${esc(p.name)}</b><span class="muted">${esc(l.color)} · ${esc(l.size)} · x${l.qty}</span></div><b>${fmt(vPrice(p, l.size) * l.qty)}</b></div>`; }).join('')}
    ${couponBox()}
    <div class="row"><span>Tạm tính</span><span>${fmt(c.sub)}</span></div>${c.disc ? `<div class="row"><span>Giảm giá</span><span>−${fmt(c.disc)}</span></div>` : ''}
    <div class="row"><span>Phí giao hàng</span><span>${prov ? (c.ship ? fmt(c.ship) : 'Miễn phí') : '—'}</span></div>
    <div class="row tot"><span>Tổng cộng</span><span style="color:var(--pink)">${fmt(c.total)}</span></div>
    <button class="btn" form="coForm" style="width:100%">Đặt hàng</button>${window.Cloud && Cloud.on ? '' : '<span class="muted">Đây là bản chạy thử, không có giao dịch thật.</span>'}</aside></div></div>`;
  const f = $('#coForm');
  f.onchange = e => { const fd = new FormData(f); Object.keys(CO).forEach(k => { if (fd.has(k)) CO[k] = fd.get(k); }); store.set('co', CO); if (['prov', 'pay'].includes(e.target.name)) { const y = scrollY; renderCheckout(); scrollTo(0, y); } };
  f.onsubmit = e => {
    e.preventDefault();
    if (!/^0\d{9}$/.test(CO.phone.replace(/\s/g, ''))) return toast('Số điện thoại cần 10 số, bắt đầu bằng 0');
    if (window.Cloud && Cloud.on) return placeCloud(c);
    const code = 'LC' + Date.now().toString().slice(-6);
    for (const l of S.cart) { const p = byId(l.id), k = l.color + '|' + l.size; if ((p.stock[k] || 0) < l.qty) return toast(`${p.name} (${l.color}, ${l.size}) chỉ còn ${p.stock[k] || 0}`); }
    const items = S.cart.map(l => { const p = byId(l.id); const cogs = invOut(p, l.color + '|' + l.size, l.qty, 'ban', code); p.sold += l.qty; return { ...l, price: vPrice(p, l.size), cogs }; });
    if (COUPONS[S.coupon] && !c.note) COUPONS[S.coupon].used = (COUPONS[S.coupon].used || 0) + 1;
    saveDB();
    S.orders.unshift({ coupon: c.note ? '' : S.coupon, code, at: Date.now(), items, ...c, pay: CO.pay, channel: 'web', payStatus: CO.pay === 'cod' ? 'cod' : 'unpaid', ship_to: { ...CO }, status: 0 });
    if (!S.addr.some(a => a.street === CO.street && a.ward === CO.ward)) S.addr.push({ name: CO.name, phone: CO.phone, prov: CO.prov, ward: CO.ward, street: CO.street });
    S.cart = []; S.coupon = ''; save(); updateBadges(); location.hash = (['cod', 'bank'].includes(CO.pay) ? 'order-' : 'pay-') + code;
  };
  $('.sum').onclick = cartClicks;
}
// Đặt đơn lên máy chủ: máy chủ kiểm tra tồn kho, tính lại tiền và tạo mã đơn
async function placeCloud(c) {
  const b = $('.sum button[form="coForm"]'); if (b.disabled) return; b.disabled = true; b.textContent = 'Đang gửi đơn...';
  try {
    const o = await Cloud.placeOrder({ coupon: c.note ? '' : S.coupon, items: S.cart.map(l => ({ id: l.id, color: l.color, size: l.size, qty: l.qty })), pay: CO.pay, ship_to: { ...CO } });
    S.orders.unshift(o);
    S.cart.forEach(l => { const p = byId(l.id), k = l.color + '|' + l.size; if (p) p.stock[k] = Math.max(0, (p.stock[k] || 0) - l.qty); });
    if (!S.addr.some(a => a.street === CO.street && a.ward === CO.ward)) S.addr.push({ name: CO.name, phone: CO.phone, prov: CO.prov, ward: CO.ward, street: CO.street });
    if (o.total !== c.total) toast('Tổng tiền đã được cập nhật theo giá mới nhất');
    S.cart = []; S.coupon = ''; save(); updateBadges(); location.hash = (['cod', 'bank'].includes(o.pay) ? 'order-' : 'pay-') + o.code;
  } catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Đặt hàng'; }
}
// Lấy trạng thái mới nhất của đơn từ máy chủ rồi vẽ lại trang nếu có thay đổi
const refreshMine = again => { if (window.Cloud && Cloud.on && Cloud.refreshMine) Cloud.refreshMine(S).then(ch => { if (ch) { save(); again(); } }); };
const STATUS = ['Chờ xác nhận', 'Đã xác nhận', 'Đang đóng gói', 'Đang giao hàng', 'Hoàn thành', 'Đã nhận hàng hoàn', 'Đã huỷ', 'Đang hoàn về'];
const steps = s => s > 4 ? `<p class="stock no">${STATUS[s]}</p>` : `<div class="steps">${STATUS.slice(0, 5).map((t, i) => `<div class="${i <= s ? 'on' : ''}">${t}</div>`).join('')}</div>`;
function trackHtml(o) {
  if (!o.tracking) return '';
  return `<div class="box"><h3>Vận chuyển: ${esc(o.carrier)} · <span style="color:var(--pinkd)">${esc(o.tracking)}</span></h3><ol class="trk">${(o.events || []).map(e => `<li><b>${esc(e.text)}</b><span class="muted">${new Date(e.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</span></li>`).join('')}</ol></div>`;
}
function renderOrder(code, again) {
  const o = S.orders.find(x => x.code === code); if (!o) return render404();
  if (!again) refreshMine(() => location.hash === '#order-' + code && renderOrder(code, true));
  const unpaidOnline = o.payStatus === 'unpaid' && o.pay !== 'bank';
  app.innerHTML = `<div class="wrap page" style="max-width:820px;padding-top:30px"><h1>${o.payStatus === 'paid' ? 'Thanh toán thành công!' : 'Cảm ơn bạn đã đặt hàng!'}</h1><p>Mã đơn <b>${o.code}</b> · Tổng <b style="color:var(--pink)">${fmt(o.total)}</b> · ${esc(PAY_NAME[o.pay])} ${payBadge(o)}<br>Giao đến ${esc(o.ship_to.street)}, ${esc(o.ship_to.ward)}, ${esc(o.ship_to.prov)}</p>
  ${o.pay === 'bank' && o.payStatus === 'unpaid' ? `<div class="qrw">${vietQR(o.total, o.code)}<div><h3>Quét mã để chuyển khoản</h3><p>Ngân hàng: <b>${esc(BANK.bank)}</b><br>Số tài khoản: <b>${esc(BANK.account)}</b><br>Chủ tài khoản: <b>${esc(BANK.owner)}</b><br>Số tiền: <b>${fmt(o.total)}</b><br>Nội dung: <b>${o.code}</b></p><p class="muted">${SETTINGS.autoBank.on ? 'Chuyển khoản đúng số tiền và nội dung, đơn sẽ tự chuyển sang Đã thanh toán sau vài giây.' : 'Shop sẽ xác nhận khi nhận được tiền.'}</p>${SETTINGS.autoBank.on && !(window.Cloud && Cloud.on) ? `<button class="btn ghost sm" data-bankin="${o.code}">Bản thử: mô phỏng ngân hàng báo tiền về</button>` : ''}</div></div>` : ''}
  ${unpaidOnline ? `<div class="box" style="background:var(--soft);border:0"><b>Đơn chưa được thanh toán.</b> <a class="btn sm" href="#pay-${o.code}">Thanh toán lại</a> <button class="btn ghost sm" data-tocod="${o.code}">Đổi sang COD</button></div>` : ''}
  ${o.pay === 'cod' ? '<div class="box" style="background:var(--soft);border:0">Bạn sẽ thanh toán khi nhận hàng. Shop sẽ gọi xác nhận trong 30 phút (giờ hành chính).</div>' : ''}
  <h3 style="margin-top:28px">Trạng thái đơn hàng</h3>${steps(o.status)}${trackHtml(o)}
  <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="#c-all">Tiếp tục mua sắm</a><a class="btn ghost" href="#account">Xem đơn của tôi</a></div></div>`;
  app.onclick = e => { const b = e.target.closest('[data-tocod]'); if (b) { o.pay = 'cod'; o.payStatus = 'cod'; save(); renderOrder(code); } if (e.target.closest('[data-bankin]')) { o.payStatus = 'paid'; o.paidAt = Date.now(); o.recon = 'done'; o.txn = (SETTINGS.autoBank.provider || 'SePay').toUpperCase() + Date.now().toString().slice(-8); o.events = [{ at: Date.now(), text: 'Ngân hàng báo đã nhận ' + fmt(o.total) }, ...(o.events || [])]; save(); renderOrder(code); toast('Đã nhận tiền, đơn chuyển sang Đã thanh toán'); } };
}
// Cổng thanh toán mô phỏng. Khi có backend: chuyển hướng sang trang của MoMo/ZaloPay/VNPay, cổng gọi lại (IPN) về máy chủ để đánh dấu đã thanh toán.
function renderPay(code) {
  const o = S.orders.find(x => x.code === code); if (!o) return render404();
  if (o.payStatus === 'paid') { location.hash = 'order-' + code; return; }
  app.innerHTML = `<div class="wrap" style="max-width:520px;padding:40px 16px 70px"><div class="gw"><p class="muted">Cổng thanh toán (mô phỏng)</p><h2>${esc(PAY_NAME[o.pay])}</h2>
    <div class="row"><span>Đơn hàng</span><b>${o.code}</b></div><div class="row"><span>Người bán</span><b>${esc(SETTINGS.shopName)}</b></div><div class="row tot"><span>Số tiền</span><span>${fmt(o.total)}</span></div>
    <p class="muted">Đây là màn hình giả lập. Web thật sẽ mở trang hoặc app của ${esc(PAY_NAME[o.pay])} để khách xác nhận.</p>
    <button class="btn" data-pay="ok" style="width:100%">Thanh toán thành công</button><button class="btn ghost" data-pay="fail" style="width:100%;margin-top:8px">Huỷ thanh toán</button></div></div>`;
  app.onclick = e => {
    const b = e.target.closest('[data-pay]'); if (!b) return;
    if (b.dataset.pay === 'ok') { o.payStatus = 'paid'; o.paidAt = Date.now(); o.txn = o.pay.toUpperCase() + Date.now().toString().slice(-8); }
    save(); location.hash = 'order-' + code;
  };
}

// ---------- tài khoản ----------
function renderAccount(tab = 'orders', again) {
  if (!again && tab === 'orders') refreshMine(() => location.hash === '#account' && renderAccount(tab, true));
  if (!S.user) {
    app.innerHTML = `<div class="wrap"><form class="login" id="login"><h1 style="font-size:34px">Đăng nhập</h1><p class="muted">Tích điểm, theo dõi đơn hàng và lưu sổ địa chỉ.</p>
      <label class="fl">Email hoặc số điện thoại<input name="id" required></label>
      <label class="fl">Mật khẩu hoặc mã OTP<input name="pw" type="password" required></label>
      <button class="btn">Đăng nhập</button><div class="soc"><button type="button" data-soc>Google</button><button type="button" data-soc>Facebook</button></div>
      <p class="muted">Bản chạy thử: nhập bất kỳ để vào. Đăng nhập Google, Facebook và OTP sẽ kết nối khi làm backend.</p></form></div>`;
    $('#login').onsubmit = e => { e.preventDefault(); S.user = { id: e.target.id.value, points: 120 }; save(); renderAccount(); };
    app.onclick = e => { if (e.target.closest('[data-soc]')) toast('Đăng nhập mạng xã hội sẽ kết nối ở giai đoạn backend'); };
    return;
  }
  const spent = S.orders.reduce((a, o) => a + o.total, 0), tier = spent >= 10e6 ? 'Kim Cương' : spent >= 3e6 ? 'Vàng' : 'Bạc';
  const body = {
    orders: S.orders.length ? S.orders.map(o => `<div class="ord"><div class="row"><b>Đơn ${o.code}</b><span class="muted">${new Date(o.at).toLocaleDateString('vi-VN')}</span></div><div class="muted">${o.items.length} sản phẩm · ${fmt(o.total)} · ${esc(PAY_NAME[o.pay] || o.pay)} ${payBadge(o)}</div>${steps(o.status)}${trackHtml(o)}<a class="lnk" href="#order-${o.code}">Xem chi tiết đơn</a></div>`).join('') : '<div class="empty"><p>Bạn chưa có đơn hàng nào.</p><a class="btn" href="#c-all">Mua sắm ngay</a></div>',
    addr: S.addr.length ? S.addr.map(a => `<div class="ord"><b>${esc(a.name)}</b> · ${esc(a.phone)}<div class="muted">${esc(a.street)}, ${esc(a.ward)}, ${esc(a.prov)}</div></div>`).join('') : '<p class="muted">Địa chỉ sẽ tự lưu sau lần đặt hàng đầu tiên.</p>'
  };
  app.innerHTML = `<div class="wrap"><div class="crumb"><a href="#home">Trang chủ</a> / Tài khoản</div><div class="acc"><nav>
    <div class="box" style="background:var(--sun);border:0;color:#2b1d16"><b>${esc(S.user.id)}</b><br>Hạng ${tier} · ${S.user.points + Math.floor(spent / 10000)} điểm</div>
    <a href="#account" class="${tab === 'orders' ? 'on' : ''}">Đơn hàng của tôi</a><a href="#account-addr" class="${tab === 'addr' ? 'on' : ''}">Sổ địa chỉ</a><a href="#wishlist">Yêu thích</a><a href="#home" data-logout>Đăng xuất</a></nav>
    <div><h2>${tab === 'orders' ? 'Đơn hàng của tôi' : 'Sổ địa chỉ'}</h2>${body[tab]}</div></div></div>`;
  app.onclick = e => {
    const a = e.target.closest('[data-adv]'); if (a) { const o = S.orders.find(x => x.code === a.dataset.adv); o.status++; save(); renderAccount(tab); }
    if (e.target.closest('[data-logout]')) { S.user = null; save(); }
  };
}
function renderWish() {
  const list = S.wish.map(byId).filter(Boolean);
  app.innerHTML = `<div class="wrap" style="padding-bottom:60px"><div class="crumb"><a href="#home">Trang chủ</a> / Yêu thích</div><h1 style="font-size:clamp(28px,4vw,40px)">Danh sách yêu thích</h1>
  ${list.length ? `<div class="grid">${list.map(p => card(p)).join('')}</div>` : '<div class="empty"><p>Bấm ♡ trên sản phẩm để lưu lại đây.</p><a class="btn" href="#c-all">Khám phá</a></div>'}</div>`;
}
function renderBrands() {
  app.innerHTML = `<div class="wrap" style="padding-bottom:60px"><div class="crumb"><a href="#home">Trang chủ</a> / Thương hiệu</div><h1 style="font-size:clamp(28px,4vw,40px)">Thương hiệu</h1><p class="muted">Tên thương hiệu là dữ liệu mẫu.</p>
  <div class="grid">${BRANDS.map(b => { const p = PRODUCTS.find(x => x.brand === b); return `<a class="card" href="#c-brand-${slugify(b)}"><span class="im">${pbag(p, null, 1)}</span><b style="font-size:20px">${b}</b><span class="muted">${brandCount(b)} sản phẩm</span></a>`; }).join('')}</div></div>`;
}
function renderPage(k) {
  const pg = PAGES[k]; if (!pg) return render404();
  app.innerHTML = `<div class="wrap page"><div class="crumb"><a href="#home">Trang chủ</a> / ${esc(pg[0])}</div><article class="article" style="margin:0"><h1>${esc(pg[0])}</h1>${mdLite(pg[1])}</article></div>`;
  setMeta({ title: (pg[2] || pg[0]) + ' | ' + SETTINGS.shopName, desc: pg[3] || clip(pg[1].replace(/##\s*/g, ''), 160), ld: [crumbLD([['Trang chủ', 'home'], [pg[0], 'page-' + k]])] });
}
function render404() { app.innerHTML = `<div class="wrap"><div class="empty" style="margin:40px 0"><h2>Không tìm thấy trang</h2><a class="btn" href="#home">Về trang chủ</a></div></div>`; }

// ---------- SEO: tiêu đề, mô tả, Open Graph, dữ liệu có cấu trúc (schema.org) ----------
// Web thật (giai đoạn backend) sẽ dùng đường dẫn sạch như /san-pham/ten-tui và render sẵn trên máy chủ để Google đọc được.
const cleanPath = h => h === 'home' ? '/' : h.startsWith('p-') ? '/san-pham/' + h.slice(2) : h.startsWith('c-brand-') ? '/thuong-hieu/' + h.slice(8) : h.startsWith('c-') ? '/danh-muc/' + h.slice(2) : h.startsWith('blog-') ? '/blog/' + h.slice(5) : h.startsWith('page-') ? '/trang/' + h.slice(5) : '/' + h;
function metaTag(attr, key, val) { let m = document.head.querySelector(`meta[${attr}="${key}"]`); if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); } m.setAttribute('content', val); }
function setMeta({ title, desc, type = 'website', ld = [], noindex = false } = {}) {
  const h = location.hash.slice(1) || 'home', url = SEO.domain.replace(/\/$/, '') + cleanPath(h);
  document.title = title || SEO.siteTitle;
  metaTag('name', 'description', desc || SEO.siteDesc);
  metaTag('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
  metaTag('property', 'og:title', title || SEO.siteTitle); metaTag('property', 'og:description', desc || SEO.siteDesc); metaTag('property', 'og:type', type); metaTag('property', 'og:url', url); metaTag('property', 'og:site_name', SETTINGS.shopName);
  let can = document.head.querySelector('link[rel=canonical]'); if (!can) { can = document.createElement('link'); can.rel = 'canonical'; document.head.appendChild(can); } can.href = url;
  let s = document.getElementById('ld'); if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld'; document.head.appendChild(s); }
  s.textContent = JSON.stringify(ld.length ? ld : [{ '@context': 'https://schema.org', '@type': 'Organization', name: SETTINGS.shopName, url: SEO.domain }]);
}
const crumbLD = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SEO.domain + cleanPath(h) })) });
const clip = (s, n) => s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;

// ---------- Blog ----------
const postCover = (b, view = 0) => b.img ? photo(b.img, view, '', b.title) : bag(b.cover.shape, b.cover.color, view, '', b.title);
const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });
function mdLite(t) { return t.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.startsWith('## ') ? `<h2>${esc(l.slice(3))}</h2>` : l.trim() ? `<p>${esc(l)}</p>` : '').join('')).join(''); }
const pubPosts = () => BLOG.filter(b => b.published).sort((a, b) => b.at.localeCompare(a.at));
const postCard = b => `<a class="post" href="#blog-${b.slug}"><span class="im">${postCover(b, 1)}</span><span class="muted">${esc(b.tags.join(', '))} · ${fmtDate(b.at)}</span><b>${esc(b.title)}</b><span>${esc(b.excerpt)}</span></a>`;
function renderBlog() {
  const list = pubPosts();
  app.innerHTML = `<div class="wrap" style="padding-bottom:60px"><div class="crumb"><a href="#home">Trang chủ</a> / Blog</div><h1 style="font-size:clamp(28px,4vw,44px)">Blog Lucia Nest</h1><p class="intro">Mẹo phối đồ, bảo quản túi và câu chuyện thời trang mỗi tuần.</p>
  ${list.length ? `<div class="posts">${list.map(postCard).join('')}</div>` : '<div class="empty"><p>Chưa có bài viết.</p></div>'}</div>`;
  setMeta({ title: 'Blog phối đồ, mẹo chọn túi xách | ' + SETTINGS.shopName, desc: 'Mẹo phối đồ với túi xách, cách bảo quản túi da và hướng dẫn chọn size túi từ ' + SETTINGS.shopName + '.', ld: [crumbLD([['Trang chủ', 'home'], ['Blog', 'blog']])] });
}
function renderPost(slug) {
  const b = BLOG.find(x => x.slug === slug && x.published); if (!b) return render404();
  const prods = (b.products || []).map(byId).filter(Boolean), more = pubPosts().filter(x => x !== b).slice(0, 3);
  app.innerHTML = `<div class="wrap"><div class="crumb"><a href="#home">Trang chủ</a> / <a href="#blog">Blog</a> / ${esc(b.title)}</div>
  <article class="article"><span class="muted">${esc(b.tags.join(', '))} · ${fmtDate(b.at)} · ${esc(b.author)}</span><h1>${esc(b.title)}</h1><p class="lead">${esc(b.excerpt)}</p>
  <div class="cover">${postCover(b, 1)}</div>${mdLite(b.body)}</article>
  ${prods.length ? `<section class="blk" style="padding-bottom:10px"><div class="blk-h"><h2>Sản phẩm trong bài</h2></div><div class="grid">${prods.map(p => card(p)).join('')}</div></section>` : ''}
  ${more.length ? `<section class="blk"><div class="blk-h"><h2>Bài viết khác</h2><a href="#blog">Xem tất cả →</a></div><div class="posts">${more.map(postCard).join('')}</div></section>` : ''}</div>`;
  setMeta({ title: (b.seoTitle || b.title) + ' | ' + SETTINGS.shopName, desc: b.seoDesc || clip(b.excerpt, 160), type: 'article',
    ld: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: b.title, description: b.seoDesc || b.excerpt, datePublished: b.at, author: { '@type': 'Organization', name: b.author }, publisher: { '@type': 'Organization', name: SETTINGS.shopName }, mainEntityOfPage: SEO.domain + cleanPath('blog-' + b.slug) }, crumbLD([['Trang chủ', 'home'], ['Blog', 'blog'], [b.title, 'blog-' + b.slug]])] });
}

// ---------- điều hướng ----------
let lastKey = '';
function route() {
  const h = location.hash.slice(1) || 'home';
  app.onclick = app.onchange = app.oninput = app.onsubmit = null; mega.hidden = true; mega.dataset.k = ''; closeDrawers();
  document.body.classList.toggle('adm', h.startsWith('admin'));
  if (h.startsWith('admin')) { window.renderAdmin(h); scrollTo(0, 0); return; }
  setMeta({ noindex: ['checkout', 'account', 'account-addr', 'wishlist'].includes(h) || /^(order|pay)-/.test(h) || h === 'search' });
  const colKey = h.startsWith('c-') ? h.slice(2) : h === 'search' ? 'search' : null;
  if (colKey && colKey !== lastKey) S.filters = {};
  lastKey = colKey || '';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + h));
  if (h === 'home') renderHome();
  else if (colKey) renderCollection(colKey);
  else if (h.startsWith('p-')) renderPDP(h.slice(2));
  else if (h === 'checkout') renderCheckout();
  else if (h.startsWith('order-')) renderOrder(h.slice(6));
  else if (h.startsWith('pay-')) renderPay(h.slice(4));
  else if (h === 'blog') renderBlog();
  else if (h.startsWith('blog-')) renderPost(h.slice(5));
  else if (h === 'account') renderAccount('orders');
  else if (h === 'account-addr') renderAccount('addr');
  else if (h === 'wishlist') renderWish();
  else if (h === 'brands') renderBrands();
  else if (h.startsWith('page-')) renderPage(h.slice(5));
  else render404();
  if (window.gtag) gtag('event', 'page_view', { page_path: cleanPath(h), page_title: document.title });
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
window.LN = { vsku,  setMeta, cleanPath, clip, postCover, mdLite, payBadge, trackHtml, $, $$, app, fmt, esc, norm, byId, catOf, stars, totalStock, toast, mix, bag, pbag, photo, pimg, save, S, route, applyTheme, STATUS, steps, store };
$('#nl').onsubmit = e => { e.preventDefault(); e.target.reset(); toast('Cảm ơn bạn đã đăng ký nhận ưu đãi!'); };
(window.Cloud ? Cloud.ready : Promise.resolve()).then(() => {
  if (SETTINGS.ga4 && /^G-[A-Z0-9]+$/.test(SETTINGS.ga4)) { const g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + SETTINGS.ga4; document.head.appendChild(g); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', SETTINGS.ga4); }
  applyTheme(); renderCart(); route();
});
}
