// Trang quản trị (Admin). Bản chạy thử: dữ liệu lưu trong trình duyệt bằng saveDB() ở data.js.
{
const BANKS = [['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'], ['970407', 'Techcombank'], ['970422', 'MB Bank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'], ['970403', 'Sacombank']];
const REGIONS = { hcm: 'Nội thành TP HCM', mn: 'Miền Nam', mt: 'Miền Trung, Tây Nguyên', hn: 'Hà Nội', mb: 'Miền Bắc' };
const CARRIERS = ['GHN', 'GHTK', 'Viettel Post', 'J&T Express'];
// Menu chia theo cụm: [mã cụm, tên, hình, các mục]. Cài đặt nằm riêng, cụm nào cũng thấy.
const GROUPS = [
  ['sale', 'Bán hàng', '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/>', [['admin', 'Tổng quan'], ['admin-orders', 'Đơn hàng'], ['admin-products', 'Sản phẩm'], ['admin-inventory', 'Kho hàng'], ['admin-channels', 'Kênh bán hàng'], ['admin-coupons', 'Mã giảm giá'], ['admin-reports', 'Báo cáo']]],
  ['video', 'Video', '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-4v10l-6-4"/>', [['admin-viral', 'Chủ đề hot'], ['admin-viral-search', 'Tìm video'], ['admin-viral-lib', 'Kho video'], ['admin-viral-stats', 'Thống kê'], ['admin-video', 'Studio Video']]],
  ['social', 'Đăng bài', '<path d="M4 12 20 4l-5 16-4-6-7-2Z"/><path d="m11 14 9-10"/>', [['admin-social', 'Soạn bài'], ['admin-social-posts', 'Lịch và bài đã đăng'], ['admin-social-accounts', 'Kết nối trang']]],
  ['site', 'Website', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>', [['admin-theme', 'Giao diện'], ['admin-pages', 'Trang nội dung'], ['admin-blog', 'Blog'], ['admin-seo', 'SEO']]]
];
// Web học tiếng Anh riêng trên claude.ai, chỉ mở được bằng tài khoản Claude của chủ shop
const STUDY_URL = 'https://claude.ai/artifact/Rt3RXkssuywnCUjYaWfvu9';
const groupOf = h => GROUPS.find(g => g[3].some(m => m[0] === h));
const badge = {};        // số nhỏ cạnh mục menu, vd badge['admin-orders'] = 3
// Nhớ cụm đang dùng và mục mở gần nhất của từng cụm
const NAV_KEY = 'lucia_admin_nav';
let nav = { g: 'sale', last: {} }, opened = false;
try { const n = JSON.parse(localStorage.getItem(NAV_KEY)); if (n && GROUPS.some(g => g[0] === n.g)) nav = { g: n.g, last: n.last || {} }; } catch (e) {}
const lastIn = g => g[3].some(m => m[0] === nav.last[g[0]]) ? nav.last[g[0]] : g[3][0][0];
let E = null;            // sản phẩm đang sửa
let pBrand = '';
let oTab = 'all', oQ = '', oPay = '', oCh = '', oRec = '', pQ = '', pCat = '';
const sel = new Set();

const L = () => window.LN;
const num = v => Math.max(0, Math.round(+String(v).replace(/[^\d]/g, '') || 0));
const dkey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const commit = msg => { if (saveDB()) L().toast(msg || 'Đã lưu'); else L().toast('Bộ nhớ trình duyệt đã đầy. Hãy dùng ảnh nhỏ hơn hoặc xoá bớt ảnh.'); };
const costOf = p => p.cost || Math.round(p.price * 0.45);
const vkey = (c, s) => c + '|' + s;
const vsku = (p, c, s) => L().vsku(p, c, s);

function shell(active, title, body, actions = '') {
  const { app, S } = L();
  badge['admin-orders'] = S.orders.filter(o => o.status === 0).length;
  const own = groupOf(active);
  if (own) { nav.g = own[0]; nav.last[own[0]] = active; try { localStorage.setItem(NAV_KEY, JSON.stringify(nav)); } catch (e) {} }
  const cur = own || GROUPS.find(g => g[0] === nav.g), num_ = n => n ? ` <i>${n}</i>` : '';
  const item = ([h, t]) => `<a href="#${h}" ${h === active ? 'class="on" aria-current="page"' : ''}>${t}${num_(badge[h])}</a>`;
  app.innerHTML = `<header class="adm-bar"><a class="logo" href="#admin">Lucia<span>Nest</span></a>
    <nav class="adm-grp" aria-label="Cụm quản trị">${GROUPS.map(g => `<a href="#${lastIn(g)}" ${g === cur ? 'class="on" aria-current="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${g[2]}</svg><span>${g[1]}${num_(g[3].reduce((a, m) => a + (badge[m[0]] || 0), 0))}</span></a>`).join('')}</nav></header>
  <div class="adm-w"><aside class="adm-side"><nav aria-label="${cur[1]}">${cur[3].map(item).join('')}</nav>
    <nav class="adm-set" aria-label="Cài đặt"><a href="${STUDY_URL}" target="_blank" rel="noopener noreferrer">Học tiếng Anh ↗</a>${item(['admin-settings', 'Cài đặt'])}</nav>
    <a class="btn ghost" href="#home" style="min-height:40px">Xem cửa hàng ↗</a></aside>
  <section class="adm-main"><div class="adm-top"><h1>${title}</h1><div class="adm-act">${actions}</div></div>${body}</section></div>
  <div class="modal" id="modal" hidden></div>`;
  const on = app.querySelector('.adm-side nav .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; // điện thoại: kéo mục đang mở vào tầm nhìn
  if (window.Cloud && Cloud.side) Cloud.side();
}
function modal(html) { const m = L().$('#modal'); m.innerHTML = `<div class="mbox"><button class="icon mx" data-mclose aria-label="Đóng">✕</button>${html}</div>`; m.hidden = false; }

// ---------- Tổng quan ----------
function dash() {
  const { S, fmt, esc, pbag } = L();
  const rows = lineRows(S.orders.filter(o => o.at >= Date.now() - 30 * 864e5));
  const rev = rows.reduce((a, r) => a + r.rev, 0), profit = rows.reduce((a, r) => a + r.profit, 0);
  const valid = S.orders.filter(o => o.status !== 6);
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
  const byDay = days.map(d => lineRows(valid.filter(o => dkey(o.at) === dkey(d))).reduce((a, r) => a + r.rev, 0)), maxDay = Math.max(1, ...byDay);
  const ship = [['Chờ xử lý', o => o.status <= 1], ['Chờ lấy hàng', o => o.status === 2], ['Đang giao', o => o.status === 3], ['Giao thành công', o => o.status === 4], ['Đang hoàn về', o => o.status === 7], ['Đã nhận hoàn', o => o.status === 5], ['Đã huỷ', o => o.status === 6]];
  const shipC = ship.map(([t, f]) => [t, S.orders.filter(f).length]), maxS = Math.max(1, ...shipC.map(x => x[1]));
  const rc = recon(S.orders);
  const byCh = CHANNELS.map(c => [c.name, rows.filter(r => r.ch === c.id).reduce((a, r) => a + r.rev, 0)]).filter(x => x[1]), maxCh = Math.max(1, ...byCh.map(x => x[1]));
  const st = stockAll(), low = st.filter(x => x.avail <= 3).sort((a, b) => a.avail - b.avail);
  shell('admin', 'Tổng quan', `
  ${S.orders.length ? '' : '<div class="box note">Chưa có đơn hàng nào. Bấm "Tạo đơn mẫu" để xem báo cáo trông thế nào.</div>'}
  <div class="kpis">${[['Doanh thu 30 ngày', fmt(rev), `${new Set(rows.map(r => r.code)).size} đơn`], ['Lợi nhuận 30 ngày', fmt(profit), rev ? Math.round(profit / rev * 100) + '% doanh thu' : '—'], ['Đã đối soát', fmt(rc.done), 'Tiền đã về tài khoản'], ['Chưa đối soát', fmt(rc.wait + rc.transit), `${fmt(rc.wait)} giao xong chờ trả tiền · ${fmt(rc.transit)} đang giao`]].map(([a, b, c]) => `<div><span class="muted">${a}</span><b>${b}</b><span class="muted">${c}</span></div>`).join('')}</div>
  <div class="adm-2"><div class="box"><h3>Doanh thu 14 ngày qua</h3><div class="vbars">${byDay.map((v, i) => `<div title="${days[i].toLocaleDateString('vi-VN')}: ${fmt(v)}"><i style="height:${v / maxDay * 100}%"></i><span>${days[i].getDate()}</span></div>`).join('')}</div></div>
  <div class="box"><h3>Đơn theo trạng thái giao hàng</h3>${shipC.map(([t, n]) => `<div class="hbar"><a href="#admin-orders">${t}</a><div><i style="width:${n / maxS * 100}%"></i></div><b>${n}</b></div>`).join('')}</div></div>
  <div class="adm-2"><div class="box"><h3>Doanh thu theo kênh (30 ngày)</h3>${byCh.length ? byCh.map(([t, v]) => `<div class="hbar"><span>${esc(t)}</span><div><i style="width:${v / maxCh * 100}%"></i></div><b style="min-width:110px">${fmt(v)}</b></div>`).join('') : '<p class="muted">Chưa có doanh thu.</p>'}<a class="lnk" href="#admin-reports">Xem báo cáo chi tiết →</a></div>
  <div class="box"><h3>Sắp hết hàng (${low.length})</h3>${low.slice(0, 6).map(x => `<div class="hbar"><span>${esc(x.p.name)} · ${esc(x.c)} · ${esc(x.s)}</span><span></span><b class="${x.avail ? 'warn' : 'bad'}">${x.avail}</b></div>`).join('') || '<p class="muted">Không có.</p>'}<a class="lnk" href="#admin-inventory">Mở kho hàng →</a></div></div>`,
  `<button class="btn ghost sm" id="mkSample">Tạo đơn mẫu</button>${S.orders.some(o => o.sample) ? '<button class="btn ghost sm" id="rmSample">Xoá đơn mẫu</button>' : ''}`);
  L().app.onclick = e => {
    if (e.target.id === 'mkSample') { makeSamples(24); L().save(); dash(); L().toast('Đã tạo 24 đơn mẫu'); }
    if (e.target.id === 'rmSample') { S.orders.splice(0, S.orders.length, ...S.orders.filter(o => !o.sample)); L().save(); dash(); }
  };
}
// Đơn mẫu để xem báo cáo. Không trừ kho thật.
function makeSamples(n, ch) {
  const S = L().S, names = ['Lan Anh', 'Minh Thư', 'Hồng Nhung', 'Thu Trang', 'Bảo Ngọc', 'Khánh Linh'], provs = ['TP Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Khánh Hòa'];
  const chs = ['web', 'web', 'shopee', 'tiktok', 'facebook', 'shopee', 'offline'], base = S.orders.length;
  for (let k = 0; k < n; k++) {
    const i = base + k, p = PRODUCTS[(i * 7) % PRODUCTS.length], qty = 1 + (i % 3 === 0), at = Date.now() - ((i * 37) % 14) * 864e5 - (i % 24) * 3e6;
    const c = ch || chs[i % chs.length], price = chPrice(p, c), sub = price * qty, ship = c !== 'web' || sub >= SETTINGS.freeShip ? 0 : 30000;
    const st = ch ? 0 : [0, 1, 2, 3, 3, 4, 4, 4, 4, 7, 5, 6][i % 12], mk = ['shopee', 'tiktok', 'lazada'].includes(c);
    const pay = mk ? 'platform' : i % 2 ? 'cod' : 'bank', ps = mk ? 'paid' : pay === 'cod' ? (st === 4 ? 'cod_done' : 'cod') : (st === 0 ? 'unpaid' : 'paid');
    const carrier = mk ? (c === 'shopee' ? 'SPX Express' : 'J&T Express') : ['SPX Express', 'GHN', 'GHTK'][i % 3];
    S.orders.push({ code: (mk ? c.slice(0, 2).toUpperCase() : 'LC') + String(700000 + i * 1337).slice(-6), at, channel: c, items: [{ id: p.id, color: p.colors[0], size: p.sizes[0], qty, price, cogs: defCost(p) * qty }], sub, disc: 0, ship, total: sub + ship, count: qty, pay, payStatus: ps,
      recon: st === 4 && i % 3 ? 'done' : (pay === 'bank' && ps === 'paid' ? 'done' : ''), status: st, sample: true, shipFee: 25000 + (i % 4) * 5000,
      carrier: st >= 2 ? carrier : undefined, tracking: st >= 2 ? CODE_PREFIX[carrier] + (100000000 + i * 7919) : undefined, events: [{ at, text: 'Tạo đơn' }],
      ship_to: { name: names[i % 6], phone: '09' + String(10000000 + i * 7919).slice(-8), prov: provs[i % 5], ward: 'Phường ' + (i % 9 + 1), street: (i + 3) + ' Nguyễn Trãi', note: '' } });
  }
  S.orders.sort((a, b) => b.at - a.at);
}
// Mỗi dòng sản phẩm của đơn thành một dòng báo cáo. Bỏ đơn huỷ và đơn đã hoàn.
function lineRows(orders) {
  return orders.filter(o => ![5, 6, 7].includes(o.status)).flatMap(o => {
    const sub = o.items.reduce((a, l) => a + (l.price || 0) * l.qty, 0) || 1, ch = CHANNELS.find(c => c.id === (o.channel || 'web')) || {};
    const shopShip = o.shipPaid != null ? o.shipPaid : Math.max(0, (o.shipFee || 0) - (o.ship || 0));
    return o.items.map(l => {
      const p = L().byId(l.id) || { name: l.id, cat: '', brand: '', sku: l.id }, share = (l.price || 0) * l.qty / sub;
      const rev = Math.round((l.price || 0) * l.qty - (o.disc || 0) * share), cogs = l.cogs || defCost(p) * l.qty, shipC = Math.round(shopShip * share), fee = Math.round(rev * (ch.fee || 0) / 100);
      const profit = rev - cogs - shipC - fee;
      return { at: o.at, code: o.code, ch: o.channel || 'web', sku: L().vsku(p, l.color, l.size), name: p.name, cat: (CATS.find(c => c.slug === p.cat) || {}).name || '', brand: p.brand, qty: l.qty, rev, cogs, ship: shipC, fee, profit, pct: rev ? Math.round(profit / rev * 1000) / 10 : 0, status: o.status };
    });
  });
}
// Đối soát: tiền đã thực về tài khoản shop hay chưa
function recon(orders) {
  let done = 0, wait = 0, transit = 0;
  orders.filter(o => o.status !== 6).forEach(o => {
    const amt = o.total - (['shopee', 'tiktok', 'lazada'].includes(o.channel) ? Math.round(o.total * ((CHANNELS.find(c => c.id === o.channel) || {}).fee || 0) / 100) : 0);
    if (o.recon === 'done') done += amt;
    else if (o.status === 4) wait += amt;
    else if ([2, 3].includes(o.status) && o.payStatus !== 'unpaid') transit += amt;
  });
  return { done, wait, transit };
}

// ---------- Đơn hàng ----------
const PROV_REGION = Object.fromEntries(PROVINCES);
function addEvent(o, text) { o.events = [{ at: Date.now(), text }, ...(o.events || [])]; }
function setStatus(o, st) {
  const was = o.status;
  if (st === was) return;
  const out = x => x === 5 || x === 6;
  // Huỷ hoặc hoàn trả: nhập lại kho đúng giá vốn đã xuất. Mở lại đơn: xuất kho lần nữa.
  if (!o.sample && out(st) && !out(was)) o.items.forEach(l => { const p = L().byId(l.id); if (p) { invIn(p, vkey(l.color, l.size), l.qty, l.cogs ? l.cogs / l.qty : defCost(p), st === 5 ? 'hoan' : 'huy', o.code); if (st === 5 && o.retBad) { p.stock[vkey(l.color, l.size)] -= l.qty; p.defect = p.defect || {}; p.defect[vkey(l.color, l.size)] = (p.defect[vkey(l.color, l.size)] || 0) + l.qty; INV.ledger.unshift({ at: Date.now(), pid: p.id, key: vkey(l.color, l.size), qty: -l.qty, after: p.stock[vkey(l.color, l.size)], type: 'loi', ref: o.code + ' hàng hoàn lỗi', cost: 0 }); } p.sold = Math.max(0, p.sold - l.qty); } });
  if (!o.sample && !out(st) && out(was)) o.items.forEach(l => { const p = L().byId(l.id); if (p) { l.cogs = invOut(p, vkey(l.color, l.size), l.qty, 'ban', o.code); p.sold += l.qty; } });
  if (st === 4 && o.payStatus === 'cod') o.payStatus = 'cod_done';
  if (st === 5 && o.payStatus === 'cod') o.payStatus = 'refunded';
  o.status = st; addEvent(o, 'Đơn chuyển sang: ' + STATUS_[st]);
  saveDB(); L().save();
}
function slip(o) {
  const { fmt, esc } = L();
  const cod = ['cod'].includes(o.payStatus) ? o.total : 0;
  return `<div class="slip"><div class="row"><b style="font-size:20px">${esc(SETTINGS.shopName)}</b><span>Phiếu giao hàng · <b>${o.code}</b></span></div>
  ${o.tracking ? `<p style="font-size:22px;font-weight:800;letter-spacing:.06em;margin:6px 0">${esc(o.carrier)} · ${esc(o.tracking)}</p>` : ''}
  <p>Người nhận: <b>${esc(o.ship_to.name)}</b> · ${esc(o.ship_to.phone)}<br>Địa chỉ: ${esc(o.ship_to.street)}, ${esc(o.ship_to.ward)}, ${esc(o.ship_to.prov)}${o.ship_to.note ? '<br>Ghi chú: ' + esc(o.ship_to.note) : ''}</p>
  <table class="tb"><tr><th>Sản phẩm</th><th>SL</th><th>Thành tiền</th></tr>${o.items.map(l => { const p = L().byId(l.id); return `<tr><td>${esc(p ? p.name : l.id)} · ${esc(l.color)} · ${esc(l.size)}</td><td>${l.qty}</td><td>${fmt((l.price || (p ? p.price : 0)) * l.qty)}</td></tr>`; }).join('')}</table>
  <p class="row"><span>Phí ship ${fmt(o.ship || 0)}${o.disc ? ` · Giảm ${fmt(o.disc)}` : ''}</span><b>Thu hộ (COD): ${fmt(cod)}</b></p></div>`;
}
const enabledCarriers = () => Object.entries(SETTINGS.carriers).filter(([, c]) => c.on).map(([n]) => n);
const CODE_PREFIX = { 'SPX Express': 'SPXVN', 'GHN': 'GHN', 'GHTK': 'S', 'Viettel Post': 'VTP', 'J&T Express': 'JT' };
const estFee = (o, carrier, weight) => (SHIP_FEE[PROV_REGION[o.ship_to.prov]] || 30000) + Math.max(0, Math.ceil((weight - 500) / 500)) * 5000 + (carrier === 'GHN' ? 0 : carrier === 'GHTK' ? -2000 : 3000);
// Tạo vận đơn. Web thật: backend gọi API tạo đơn của hãng (GHN: /v2/shipping-order/create, GHTK: /services/shipment/order...) bằng token của shop, nhận mã vận đơn về.
function createShipment(o, carrier, opt = {}) {
  o.carrier = carrier; o.tracking = CODE_PREFIX[carrier] + Date.now().toString().slice(-9) + Math.floor(Math.random() * 10);
  o.shipFee = estFee(o, carrier, opt.weight || 500 * o.items.reduce((a, l) => a + l.qty, 0));
  o.shipOpt = { weight: opt.weight || 500, cod: ['cod'].includes(o.payStatus) ? o.total : 0, view: opt.view ?? true, note: opt.note || '' };
  o.shipStep = 0; addEvent(o, `${carrier} đã nhận yêu cầu, chờ lấy hàng`);
  if (o.status < 2) setStatus(o, 2); else { saveDB(); L().save(); }
}
const SHIP_STEPS = ['Shipper đã lấy hàng', 'Hàng đang được vận chuyển', 'Shipper đang giao hàng', 'Giao hàng thành công'];
function shipUpdate(o) {
  if (o.shipStep >= SHIP_STEPS.length) return;
  addEvent(o, SHIP_STEPS[o.shipStep]); o.shipStep++;
  if (o.shipStep === 1 && o.status < 3) setStatus(o, 3);
  else if (o.shipStep === SHIP_STEPS.length) setStatus(o, 4);
  else { saveDB(); L().save(); }
}
function orderModal(o) {
  const { esc, fmt, steps, payBadge, trackHtml } = L();
  const cs = enabledCarriers(), w = 500 * o.items.reduce((a, l) => a + l.qty, 0);
  const cogs = o.items.reduce((a, l) => a + (l.cogs || 0), 0);
  modal(`<h2>Đơn ${o.code}</h2>${steps(o.status)}
  <div class="box"><h3>Thanh toán</h3><p>${esc(PAY_NAME[o.pay] || o.pay)} · ${payBadge(o)}${o.txn ? ` · Mã giao dịch <b>${esc(o.txn)}</b>` : ''}${o.paidAt ? ` · lúc ${new Date(o.paidAt).toLocaleString('vi-VN')}` : ''}</p>
    <div class="adm-act">${o.payStatus === 'unpaid' ? `<button class="btn sm" data-paid="${o.code}">Xác nhận đã nhận tiền</button>` : ''}${o.payStatus === 'cod' ? `<button class="btn ghost sm" data-paid="${o.code}">Đã thu tiền COD</button>` : ''}${o.payStatus === 'paid' && [5, 6].includes(o.status) ? `<button class="btn ghost sm" data-refund="${o.code}">Đánh dấu đã hoàn tiền</button>` : ''}${o.status === 4 && o.recon !== 'done' ? `<button class="btn ghost sm" data-recon="${o.code}">Đánh dấu đã đối soát</button>` : ''}</div>
    <p class="muted">Kênh: <b>${esc(chName(o.channel))}</b> · Đối soát: <b>${o.recon === 'done' ? 'Đã đối soát' : o.status === 4 ? 'Chờ đối soát' : 'Chưa đến lúc'}</b></p>
    ${cogs ? `<p class="muted">Giá vốn theo lô (FIFO): ${fmt(cogs)} · Lãi gộp: ${fmt(o.total - (o.ship || 0) - cogs)}</p>` : ''}</div>
  ${slip(o)}
  ${o.coupon ? `<p>Mã giảm giá: <b>${esc(o.coupon)}</b></p>` : ''}
  ${o.tracking ? `${trackHtml(o)}<div class="adm-act" style="margin-bottom:14px">${o.shipStep < SHIP_STEPS.length && o.status === 3 || o.status === 2 ? `<button class="btn ghost sm" data-shipup="${o.code}">Mô phỏng cập nhật từ ${esc(o.carrier)}</button><button class="btn ghost sm" data-fail="${o.code}">Mô phỏng giao thất bại → hoàn hàng</button>` : ''}<span class="muted">Phí ship hãng tính: ${fmt(o.shipFee || 0)}</span></div>` : ''}
  ${o.status === 7 ? `<div class="box" style="border-color:var(--pink)"><h3>Đơn đang hoàn về</h3><p>Khi nhận được hàng hoàn, kiểm tra rồi bấm xác nhận để cộng lại vào kho.</p><label class="tg"><input type="checkbox" id="retBad"> Hàng hoàn bị lỗi (đưa vào tồn kho lỗi, không bán được)</label><button class="btn" data-retok="${o.code}">Xác nhận đã nhận hàng hoàn</button></div>` : ''}
  ${o.status < 4 ? `<div class="box"><h3>${o.tracking ? 'Tạo lại vận đơn' : 'Tạo vận đơn'}</h3>
    ${cs.length ? `<div class="fg"><label class="fl">Đơn vị vận chuyển<select id="carrier">${cs.map(c => `<option ${c === o.carrier ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="fl">Khối lượng (gram)<input id="sw" type="number" value="${w}" min="100" step="100"></label>
      <label class="fl">Tiền thu hộ (COD)<input value="${fmt(o.payStatus === 'cod' ? o.total : 0)}" readonly></label>
      <label class="fl">Phí dự kiến<input id="sfee" value="${fmt(estFee(o, cs[0], w))}" readonly></label>
      <label class="fl f">Ghi chú cho shipper<input id="snote" value="${esc(o.ship_to.note || '')}" placeholder="VD: gọi trước khi giao"></label>
      <label class="tg f"><input type="checkbox" id="sview" checked> Cho khách xem hàng trước khi nhận</label></div>
      <button class="btn" data-push="${o.code}" style="margin-top:10px">Tạo vận đơn</button>
      <div class="pr" style="margin-top:12px"><input id="mTrack" placeholder="Hoặc dán mã vận đơn đã tạo trên web hãng"><button class="btn ghost sm" data-mtrack="${o.code}">Lưu mã</button></div>
      <p class="muted">Bản xem thử tạo mã giả. Khi có backend và token API của hãng (nhập ở Cài đặt), nút này tạo đơn thật trên hệ thống của hãng, hãng tự cập nhật hành trình về web.</p>`
    : '<p class="muted">Chưa bật đơn vị vận chuyển nào. Vào Cài đặt để bật.</p>'}</div>` : ''}`);
}
function orders() {
  const { S, fmt, esc, norm, payBadge } = L();
  const cnt = st => S.orders.filter(o => o.status === st).length;
  const list = S.orders.filter(o => (oTab === 'all' || o.status === +oTab) && (!oPay || (o.payStatus || 'cod') === oPay) && (!oCh || (o.channel || 'web') === oCh) && (!oRec || (oRec === 'done' ? o.recon === 'done' : o.status === 4 && o.recon !== 'done')) && (!oQ || norm(o.code + ' ' + o.ship_to.name + ' ' + o.ship_to.phone + ' ' + (o.tracking || '')).includes(norm(oQ))));
  shell('admin-orders', 'Đơn hàng', `
  <div class="tabs adm-tabs"><button data-ot="all" class="${oTab === 'all' ? 'on' : ''}">Tất cả (${S.orders.length})</button>${STATUS_.map((t, i) => `<button data-ot="${i}" class="${oTab === String(i) ? 'on' : ''}">${t} (${cnt(i)})</button>`).join('')}</div>
  <div class="bar"><div class="pr" style="flex-wrap:wrap"><input id="oq" placeholder="Tìm mã đơn, tên, SĐT, mã vận đơn" value="${esc(oQ)}" style="max-width:300px">
    <select id="opay" style="width:auto"><option value="">Mọi trạng thái thanh toán</option>${Object.entries(PAY_ST).map(([k, v]) => `<option value="${k}" ${k === oPay ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <select id="och" style="width:auto"><option value="">Mọi kênh</option>${CHANNELS.map(c => `<option value="${c.id}" ${c.id === oCh ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <select id="orec" style="width:auto"><option value="">Đối soát: tất cả</option><option value="wait" ${oRec === 'wait' ? 'selected' : ''}>Chờ đối soát</option><option value="done" ${oRec === 'done' ? 'selected' : ''}>Đã đối soát</option></select></div>
    <div class="adm-act"><span class="muted">${sel.size} đã chọn</span><button class="btn ghost sm" data-bulk="1" ${sel.size ? '' : 'disabled'}>Xác nhận</button><button class="btn ghost sm" data-bulk="ship" ${sel.size && enabledCarriers().length ? '' : 'disabled'}>Tạo vận đơn ${enabledCarriers()[0] || ''}</button><button class="btn ghost sm" data-bulk="slip" ${sel.size ? '' : 'disabled'}>In phiếu giao</button><button class="btn ghost sm" data-bulk="recon" ${sel.size ? '' : 'disabled'}>Đã đối soát</button></div></div>
  ${list.length ? `<div class="scroll"><table class="tb"><tr><th><input type="checkbox" id="selAll" aria-label="Chọn tất cả"></th><th>Mã đơn</th><th>Kênh</th><th>Ngày</th><th>Khách hàng</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th></th></tr>
  ${list.map(o => `<tr><td><input type="checkbox" data-sel="${o.code}" ${sel.has(o.code) ? 'checked' : ''} aria-label="Chọn"></td><td><b>${o.code}</b>${o.sample ? ' <span class="muted">(mẫu)</span>' : ''}</td><td>${esc(chName(o.channel))}</td><td>${new Date(o.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td>
    <td>${esc(o.ship_to.name)}<br><span class="muted">${esc(o.ship_to.phone)} · ${esc(o.ship_to.prov)}</span></td><td><b>${fmt(o.total)}</b></td><td>${esc(PAY_NAME[o.pay] || o.pay)}<br>${payBadge(o)}${o.recon === 'done' ? '<br><span class="muted">đã đối soát</span>' : o.status === 4 ? '<br><span class="warn" style="font-size:12px">chờ đối soát</span>' : ''}</td>
    <td><select data-st="${o.code}" class="st st${o.status}" aria-label="Trạng thái">${STATUS_.map((t, i) => `<option value="${i}" ${i === o.status ? 'selected' : ''}>${t}</option>`).join('')}</select>${o.tracking ? `<br><span class="muted">${esc(o.carrier)}: ${esc(o.tracking)}</span>` : ''}</td>
    <td><button class="lnk" data-od="${o.code}">Chi tiết</button></td></tr>`).join('')}</table></div>` : '<div class="empty"><p>Không có đơn nào ở mục này.</p></div>'}`, '<a class="btn sm" href="#admin-order-new">+ Tạo đơn</a>');
  const app = L().app, find = c => S.orders.find(o => o.code === c), reopen = o => { orders(); orderModal(o); };
  app.oninput = e => { if (e.target.id === 'oq') { oQ = e.target.value; const pos = e.target.selectionStart; orders(); const i = L().$('#oq'); i.focus(); i.setSelectionRange(pos, pos); } };
  app.onchange = e => {
    const t = e.target;
    if (t.dataset.st) { setStatus(find(t.dataset.st), +t.value); L().toast(`Đơn ${t.dataset.st}: ${STATUS_[+t.value]}`); orders(); }
    if (t.dataset.sel) { t.checked ? sel.add(t.dataset.sel) : sel.delete(t.dataset.sel); orders(); }
    if (t.id === 'selAll') { list.forEach(o => t.checked ? sel.add(o.code) : sel.delete(o.code)); orders(); }
    if (t.id === 'opay') { oPay = t.value; orders(); }
    if (t.id === 'och') { oCh = t.value; orders(); }
    if (t.id === 'orec') { oRec = t.value; orders(); }
    if (t.id === 'carrier' || t.id === 'sw') { const o = find(L().$('[data-push]').dataset.push); L().$('#sfee').value = fmt(estFee(o, L().$('#carrier').value, num(L().$('#sw').value))); }
  };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ot) { oTab = b.dataset.ot; orders(); }
    if (b.dataset.bulk === '1') { S.orders.filter(o => sel.has(o.code) && o.status === 0).forEach(o => setStatus(o, 1)); L().toast('Đã xác nhận các đơn đã chọn'); sel.clear(); orders(); }
    if (b.dataset.bulk === 'ship') { const c = enabledCarriers()[0]; let n = 0; S.orders.filter(o => sel.has(o.code) && o.status < 4 && !o.tracking).forEach(o => { createShipment(o, c); n++; }); L().toast(`Đã tạo ${n} vận đơn ${c}`); sel.clear(); orders(); }
    if (b.dataset.bulk === 'slip') modal(`<h2>Phiếu giao hàng (${sel.size})</h2><p class="muted">Trên web thật, nút này mở hộp thoại In. Ở bản xem thử, bạn dùng Ctrl+P (Cmd+P trên Mac) để in.</p>${S.orders.filter(o => sel.has(o.code)).map(slip).join('')}`);
    if (b.dataset.od) orderModal(find(b.dataset.od));
    if (b.dataset.push) { const o = find(b.dataset.push); createShipment(o, L().$('#carrier').value, { weight: num(L().$('#sw').value), note: L().$('#snote').value, view: L().$('#sview').checked }); L().toast(`Đã tạo vận đơn ${o.tracking}`); reopen(o); }
    if (b.dataset.fail) { const o = find(b.dataset.fail); addEvent(o, 'Giao thất bại: khách không nhận hàng'); setStatus(o, 7); addEvent(o, 'Hàng đang được hoàn về shop'); L().save(); reopen(o); }
    if (b.dataset.retok) { const o = find(b.dataset.retok); o.retBad = L().$('#retBad').checked; setStatus(o, 5); addEvent(o, o.retBad ? 'Shop đã nhận hàng hoàn (lỗi)' : 'Shop đã nhận hàng hoàn, đã nhập lại kho'); saveDB(); L().save(); L().toast('Đã nhận hàng hoàn'); reopen(o); }
    if (b.dataset.mtrack) { const o = find(b.dataset.mtrack), v = L().$('#mTrack').value.trim(); if (!v) return L().toast('Dán mã vận đơn'); o.carrier = L().$('#carrier').value; o.tracking = v; o.shipStep = 0; addEvent(o, 'Đã gắn mã vận đơn ' + v); if (o.status < 2) setStatus(o, 2); L().save(); reopen(o); }
    if (b.dataset.recon) { const o = find(b.dataset.recon); o.recon = 'done'; o.reconAt = Date.now(); if (o.payStatus === 'cod') o.payStatus = 'cod_done'; addEvent(o, 'Đã đối soát, tiền đã về tài khoản'); L().save(); reopen(o); }
    if (b.dataset.bulk === 'recon') { let n = 0; S.orders.filter(o => sel.has(o.code) && o.status === 4 && o.recon !== 'done').forEach(o => { o.recon = 'done'; o.reconAt = Date.now(); if (o.payStatus === 'cod') o.payStatus = 'cod_done'; n++; }); L().save(); sel.clear(); L().toast(`Đã đối soát ${n} đơn`); orders(); }
    if (b.dataset.shipup) { const o = find(b.dataset.shipup); shipUpdate(o); reopen(o); }
    if (b.dataset.paid) { const o = find(b.dataset.paid); o.payStatus = o.payStatus === 'cod' ? 'cod_done' : 'paid'; o.paidAt = Date.now(); addEvent(o, 'Đã nhận tiền'); L().save(); reopen(o); }
    if (b.dataset.refund) { const o = find(b.dataset.refund); o.payStatus = 'refunded'; addEvent(o, 'Đã hoàn tiền cho khách'); L().save(); reopen(o); }
    if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
  };
}

// ---------- Sản phẩm ----------
function csvCell(v) { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function parseCSV(t) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const CSV_HEAD = ['sku', 'ten', 'danh_muc', 'thuong_hieu', 'mau', 'size', 'gia_ban', 'gia_goc', 'gia_von', 'ton_kho', 'ma_vach'];
function toCSV() {
  const rows = [CSV_HEAD];
  PRODUCTS.forEach(p => p.colors.forEach(c => p.sizes.forEach(s => rows.push([p.sku, p.name, p.cat, p.brand, c, s, p.price, p.compare || '', costOf(p), p.stock[vkey(c, s)] ?? 0, (p.barcode || {})[vkey(c, s)] || '']))));
  return rows.map(r => r.map(csvCell).join(',')).join('\n');
}
function fromCSV(text) {
  const rows = parseCSV(text.replace(/^﻿/, '')); const head = rows.shift()?.map(h => h.trim());
  if (!head || head[0] !== 'sku') return 'File cần có dòng tiêu đề giống file xuất: ' + CSV_HEAD.join(',');
  const ix = k => head.indexOf(k); let made = 0, upd = 0;
  rows.forEach(r => {
    const g = k => (r[ix(k)] ?? '').trim(); const sku = g('sku'); if (!sku) return;
    let p = PRODUCTS.find(x => x.sku === sku);
    if (!p) { p = blank(); p.sku = sku; p.id = 'n' + Date.now().toString(36) + made; p.colors = []; p.sizes = []; p.stock = {}; PRODUCTS.push(p); made++; } else upd++;
    if (g('ten')) p.name = g('ten');
    if (CATS.some(c => c.slug === g('danh_muc'))) p.cat = g('danh_muc');
    if (g('thuong_hieu')) { p.brand = g('thuong_hieu'); if (!BRANDS.includes(p.brand)) BRANDS.push(p.brand); }
    if (g('gia_ban')) p.price = num(g('gia_ban')); p.compare = num(g('gia_goc')); if (g('gia_von')) p.cost = num(g('gia_von'));
    const c = g('mau'), s = g('size');
    if (c && s) {
      if (!p.colors.includes(c)) p.colors.push(c); if (!COLORS[c]) COLORS[c] = '#d9b99b';
      if (!p.sizes.includes(s)) p.sizes.push(s); if (!(s in SIZE_ADJ)) SIZE_ADJ[s] = 0;
      p.stock[vkey(c, s)] = num(g('ton_kho')); if (g('ma_vach')) (p.barcode = p.barcode || {})[vkey(c, s)] = g('ma_vach');
    }
    finalize(p);
  });
  commit(`Đã nhập: ${made} sản phẩm mới, ${upd} dòng cập nhật`);
  return '';
}
function blank() {
  const cat = CATS[0];
  return { id: '', name: '', cat: cat.slug, shape: cat.shape, slug: '', brand: BRANDS[0], material: MATERIALS[0], price: 0, compare: 0, cost: 0, colors: [Object.keys(COLORS)[0]], sizes: ['Vừa'], sold: 0, age: 0, rating: 5, reviews: 0, flash: false, stock: {}, sku: '', barcode: {}, imgs: {}, img: '',
    desc: '', care: 'Lau bằng khăn mềm hơi ẩm. Tránh nắng gắt và nước. Nhồi giấy bên trong khi cất để giữ form.', specs: { 'Chất liệu': MATERIALS[0], 'Xuất xứ': 'Việt Nam' } };
}
function finalize(p) {
  p.shape = (CATS.find(c => c.slug === p.cat) || CATS[0]).shape;
  p.slug = slugify(p.slugCustom || '') || slugify(p.name) || p.id;
  p.specs = { ...(p.specs || {}), 'Chất liệu': p.material };
  if (!p.sku) p.sku = 'LC-' + p.id.toUpperCase();
  p.colors.forEach(c => p.sizes.forEach(s => { if (p.stock[vkey(c, s)] == null) p.stock[vkey(c, s)] = 0; }));
}
function products() {
  const { fmt, esc, pbag, totalStock, norm, catOf } = L();
  const SA = stockAll(), sums = p => SA.filter(x => x.p === p).reduce((a, x) => ({ total: a.total + x.total, avail: a.avail + x.avail }), { total: 0, avail: 0 });
  const list = PRODUCTS.filter(p => (!pCat || p.cat === pCat) && (!pBrand || p.brand === pBrand) && (!pQ || norm(p.name + ' ' + p.sku).includes(norm(pQ))));
  shell('admin-products', 'Sản phẩm', `${prodTabs('admin-products')}
  <div class="bar"><div class="pr" style="flex-wrap:wrap"><input id="pq" placeholder="Tìm tên hoặc SKU" value="${esc(pQ)}" style="max-width:280px"><select id="pcat" style="width:auto"><option value="">Tất cả danh mục</option>${CATS.map(c => `<option value="${c.slug}" ${c.slug === pCat ? 'selected' : ''}>${c.name}</option>`).join('')}</select><select id="pbr" style="width:auto"><option value="">Tất cả thương hiệu</option>${BRANDS.map(b => `<option ${b === pBrand ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div><span class="muted">${list.length} sản phẩm</span></div>
  <div class="scroll"><table class="tb"><tr><th></th><th>Sản phẩm</th><th>Danh mục</th><th>Giá bán</th><th>Tồn tổng</th><th>Có thể bán</th><th>Đã bán</th><th></th></tr>
  ${list.map(p => { const sm = sums(p), t = sm.avail, low = p.colors.some(c => p.sizes.some(s => (p.stock[vkey(c, s)] ?? 0) <= 3)); return `<tr><td class="th">${pbag(p)}</td><td><a class="lnk" href="#admin-product-${p.id}"><b>${esc(p.name)}</b></a><br><span class="muted">${esc(p.sku)} · ${esc(p.brand)} · ${p.colors.length} màu × ${p.sizes.length} size</span></td>
    <td>${esc(catOf(p)?.name || p.cat)}</td><td><b>${fmt(p.price)}</b>${p.compare ? `<br><s class="muted">${fmt(p.compare)}</s>` : ''}</td><td><b>${sm.total}</b></td><td><b class="${t ? low ? 'warn' : '' : 'bad'}">${t}</b>${low ? '<br><span class="muted">có biến thể sắp hết</span>' : ''}</td><td>${p.sold}</td>
    <td class="nowrap"><a class="lnk" href="#admin-product-${p.id}">Sửa</a> · <button class="lnk" data-dup="${p.id}">Nhân bản</button></td></tr>`; }).join('')}</table></div>`,
  `<a class="btn sm" href="#admin-product-new">+ Thêm sản phẩm</a><button class="btn ghost sm" id="exp">Xuất CSV</button><label class="btn ghost sm">Nhập CSV<input type="file" id="imp" accept=".csv,text/csv" hidden></label>`);
  const app = L().app;
  app.oninput = e => { if (e.target.id === 'pq') { pQ = e.target.value; const pos = e.target.selectionStart; products(); const i = L().$('#pq'); i.focus(); i.setSelectionRange(pos, pos); } };
  app.onchange = e => {
    if (e.target.id === 'pcat') { pCat = e.target.value; products(); }
    if (e.target.id === 'pbr') { pBrand = e.target.value; products(); }
    if (e.target.id === 'imp' && e.target.files[0]) { e.target.files[0].text().then(t => { const err = fromCSV(t); if (err) L().toast(err); products(); }); }
  };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'exp') { modal(`<h2>Xuất sản phẩm (CSV)</h2><p class="muted">Mỗi dòng là một biến thể màu × size. Bấm Sao chép rồi dán vào Excel hoặc Google Sheets. Sửa xong lưu thành .csv và bấm Nhập CSV để cập nhật hàng loạt.</p><textarea id="csvOut" rows="14" readonly>${esc(toCSV())}</textarea><button class="btn" id="cp">Sao chép</button>`); }
    if (b.id === 'cp') { navigator.clipboard.writeText(L().$('#csvOut').value).then(() => L().toast('Đã sao chép'), () => { L().$('#csvOut').select(); L().toast('Hãy bấm Ctrl+C để sao chép'); }); }
    if (b.dataset.dup) { const src = L().byId(b.dataset.dup), p = JSON.parse(JSON.stringify(src)); p.id = 'n' + Date.now().toString(36); p.sku = ''; p.name += ' (bản sao)'; p.sold = 0; Object.keys(p.stock).forEach(k => p.stock[k] = 0); p.defect = {}; p.reviews = 0; finalize(p); PRODUCTS.unshift(p); commit('Đã nhân bản'); location.hash = 'admin-product-' + p.id; }
    if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
  };
}
function resizeImg(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function editor(id) {
  const { fmt, esc, pbag } = L();
  if (!E || E._for !== id) { const src = id === 'new' ? blank() : L().byId(id); if (!src) { location.hash = 'admin-products'; return; } E = JSON.parse(JSON.stringify(src)); E._for = id; E.imgs = E.imgs || {}; E.barcode = E.barcode || {}; E.cost = E.cost || 0; }
  const p = E, off = p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0, margin = p.price ? Math.round((1 - (p.cost || costOf(p)) / p.price) * 100) : 0;
  const inp = (k, label, type = 'text', extra = '') => `<label class="fl">${label}<input data-k="${k}" type="${type}" value="${esc(p[k] ?? '')}" ${extra}></label>`;
  shell('admin-products', id === 'new' ? 'Thêm sản phẩm' : 'Sửa sản phẩm', `
  <p class="crumb" style="padding:0 0 12px"><a href="#admin-products">← Danh sách sản phẩm</a></p>
  <div class="adm-2 wide"><div>
    <div class="box"><h3>Thông tin chung</h3><div class="fg">${inp('name', 'Tên sản phẩm', 'text', 'required class="f"')}
      <label class="fl">Danh mục<select data-k="cat">${CATS.map(c => `<option value="${c.slug}" ${c.slug === p.cat ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
      <label class="fl">Thương hiệu<input data-k="brand" list="brandList" value="${esc(p.brand)}"><datalist id="brandList">${BRANDS.map(b => `<option value="${esc(b)}">`).join('')}</datalist></label>
      <label class="fl">Chất liệu<input data-k="material" list="matList" value="${esc(p.material)}"><datalist id="matList">${MATERIALS.map(b => `<option value="${esc(b)}">`).join('')}</datalist></label>
      ${inp('sku', 'Mã SKU gốc (để trống sẽ tự tạo)')}
      <label class="fl f">Mô tả<textarea data-k="desc" rows="4">${esc(p.desc)}</textarea></label>
      <label class="fl f">Hướng dẫn bảo quản<textarea data-k="care" rows="2">${esc(p.care)}</textarea></label></div>
      <p class="muted">AI viết mô tả sẽ có ở giai đoạn kết nối mạng xã hội.</p></div>
    <div class="box"><h3>Giá</h3><div class="fg three">${inp('price', 'Giá bán (₫)', 'number', 'min="0" step="1000"')}${inp('compare', 'Giá gốc trước giảm (₫)', 'number', 'min="0" step="1000"')}${inp('cost', 'Giá vốn (₫)', 'number', 'min="0" step="1000"')}</div>
      <p class="muted">${off ? `Đang giảm ${off}% · ` : ''}Biên lợi nhuận khoảng ${margin}%${p.cost ? '' : ' (chưa nhập giá vốn, đang tạm tính 45% giá bán)'}. Size Mini rẻ hơn 80.000₫, size Lớn đắt hơn 120.000₫ so với giá bán.</p></div>
    <div class="box"><h3>Giá theo kênh</h3><div class="fg three">${CHANNELS.filter(c => c.on && c.id !== 'web').map(c => `<label class="fl">${esc(c.name)}<input type="number" step="1000" data-chp="${c.id}" value="${(p.chPrice || {})[c.id] || ''}" placeholder="${chPrice(p, c.id)}"></label>`).join('')}</div><p class="muted">Để trống = giá web cộng % của kênh (cài ở Kênh bán hàng). Giá này được đẩy lên sàn khi bật đồng bộ giá.</p></div>
    <div class="box"><h3>Biến thể và tồn kho</h3>
      <h4>Màu sắc</h4><div class="chips">${p.colors.map(c => `<span class="chip cc"><i style="background:${COLORS[c] || '#ccc'}"></i>${esc(c)} <button data-rmc="${esc(c)}" aria-label="Bỏ màu ${esc(c)}">✕</button></span>`).join('')}</div>
      <div class="pr" style="margin-top:10px;flex-wrap:wrap"><select id="addC" style="width:auto"><option value="">+ Thêm màu có sẵn</option>${Object.keys(COLORS).filter(c => !p.colors.includes(c)).map(c => `<option>${esc(c)}</option>`).join('')}</select>
        <input id="newC" placeholder="hoặc tên màu mới" style="max-width:180px"><input id="newHex" type="color" value="#ff6f4e" aria-label="Mã màu" style="width:52px;padding:4px"><button class="btn ghost sm" id="addNew">Thêm</button></div>
      <h4>Kích thước</h4><div class="chips">${Object.keys(SIZE_ADJ).map(s => `<label class="chip"><input type="checkbox" data-size="${esc(s)}" ${p.sizes.includes(s) ? 'checked' : ''}> ${esc(s)}</label>`).join('')}</div>
      <div class="scroll" style="margin-top:14px"><table class="tb"><tr><th>Màu</th><th>Size</th><th>SKU biến thể</th><th>Mã vạch</th><th>Tồn kho</th></tr>
      ${p.colors.flatMap(c => p.sizes.map(s => `<tr><td>${esc(c)}</td><td>${esc(s)}</td><td class="muted">${vsku({ ...p, sku: p.sku || 'LC-' + (p.id || 'MOI').toUpperCase() }, c, s)}</td><td><input data-bc="${esc(vkey(c, s))}" value="${esc(p.barcode[vkey(c, s)] || '')}" placeholder="893..." style="min-width:130px"></td><td><input type="number" min="0" data-stk="${esc(vkey(c, s))}" value="${p.stock[vkey(c, s)] ?? 0}" style="width:90px"></td></tr>`)).join('')}</table></div>
      <p class="muted">Sửa số ở đây sẽ ghi vào lịch sử kho dưới dạng kiểm kê. Nhập hàng mới có giá vốn riêng thì dùng mục <a class="lnk" href="#admin-inventory-in">Kho hàng → Nhập hàng</a>.</p></div>
  </div><div>
    <div class="box"><h3>Hình ảnh</h3><div class="pimg">${pbag(p)}</div>
      <label class="btn ghost sm" style="margin-top:10px">Tải ảnh chính<input type="file" accept="image/*" data-up="" hidden></label>${p.img ? ' <button class="lnk" data-rmimg="">Xoá ảnh</button>' : ''}
      <h4>Ảnh theo màu</h4><div class="cimgs">${p.colors.map(c => `<div><span class="th">${pbag(p, c)}</span><span class="muted">${esc(c)}</span><label class="lnk">Tải ảnh<input type="file" accept="image/*" data-up="${esc(c)}" hidden></label>${p.imgs[c] ? `<button class="lnk" data-rmimg="${esc(c)}">Xoá</button>` : ''}</div>`).join('')}</div>
      <p class="muted">Chưa có ảnh thì web dùng hình minh hoạ. Ảnh được thu nhỏ còn khoảng 900px để web tải nhanh.</p></div>
    <div class="box"><h3>SEO</h3>${seoBox(p.seoTitle || `${p.name || 'Tên sản phẩm'} – ${(CATS.find(c => c.slug === p.cat) || {}).name || ''} ${p.brand}`, p.seoDesc || L().clip(p.desc || '', 160), 'san-pham/' + (p.slugCustom || slugify(p.name || '')))}
      <div class="fg" style="margin-top:12px"><label class="fl f">Tiêu đề SEO <span class="cnt">${(p.seoTitle || '').length}/60</span><input data-k="seoTitle" value="${esc(p.seoTitle || '')}" placeholder="Để trống sẽ tự tạo từ tên sản phẩm"></label>
      <label class="fl f">Mô tả SEO <span class="cnt">${(p.seoDesc || '').length}/160</span><textarea data-k="seoDesc" rows="3" placeholder="Để trống sẽ lấy từ mô tả sản phẩm">${esc(p.seoDesc || '')}</textarea></label>
      <label class="fl f">Đường dẫn (slug)<input data-k="slugCustom" value="${esc(p.slugCustom || '')}" placeholder="${esc(slugify(p.name || ''))}"></label></div>
      ${seoChecks([[(p.seoTitle || p.name || '').length >= 20 && (p.seoTitle || p.name).length <= 65, 'Tiêu đề dài 20–65 ký tự'], [(p.seoDesc || p.desc || '').length >= 70, 'Mô tả có ít nhất 70 ký tự'], [!!(p.img || Object.keys(p.imgs).length), 'Có ảnh thật (Google ưu tiên ảnh sản phẩm thật)'], [(p.desc || '').length >= 150, 'Mô tả sản phẩm dài trên 150 ký tự'], [p.colors.length > 0, 'Ảnh có thẻ alt tự tạo theo tên và màu']])}</div>
    <div class="box"><h3>Hiển thị</h3><label class="tg"><input type="checkbox" data-flag="new" ${p.age <= 10 ? 'checked' : ''}> Gắn nhãn "Mới"</label><label class="tg"><input type="checkbox" data-flag="flash" ${p.flash ? 'checked' : ''}> Đưa vào Flash sale</label></div>
    <div class="box save"><button class="btn" id="saveP" style="width:100%">Lưu sản phẩm</button>${id !== 'new' ? `<a class="btn ghost" href="#p-${p.slug}" style="width:100%;margin-top:8px">Xem trên cửa hàng</a><button class="lnk bad" id="delP" style="margin-top:12px">${E._del ? 'Bấm lần nữa để xoá hẳn' : 'Xoá sản phẩm'}</button>` : ''}</div>
  </div></div>`);
  const app = L().app;
  app.oninput = e => {
    const t = e.target;
    if (t.dataset.k) { p[t.dataset.k] = t.type === 'number' ? num(t.value) : t.value; }
    if (t.dataset.stk) p.stock[t.dataset.stk] = num(t.value);
    if (t.dataset.chp) { p.chPrice = p.chPrice || {}; if (num(t.value)) p.chPrice[t.dataset.chp] = num(t.value); else delete p.chPrice[t.dataset.chp]; }
    if (t.dataset.bc != null) p.barcode[t.dataset.bc] = t.value.trim();
  };
  app.onchange = async e => {
    const t = e.target;
    if (t.dataset.k === 'cat' || t.dataset.k === 'price' || t.dataset.k === 'compare' || t.dataset.k === 'cost') { const y = scrollY; editor(id); scrollTo(0, y); }
    if (t.dataset.size) { p.sizes = t.checked ? Object.keys(SIZE_ADJ).filter(s => p.sizes.includes(s) || s === t.dataset.size) : p.sizes.filter(s => s !== t.dataset.size); if (!p.sizes.length) { p.sizes = [t.dataset.size]; L().toast('Cần ít nhất một size'); } const y = scrollY; editor(id); scrollTo(0, y); }
    if (t.id === 'addC' && t.value) { p.colors.push(t.value); const y = scrollY; editor(id); scrollTo(0, y); }
    if (t.dataset.flag === 'new') p.age = t.checked ? 0 : 30;
    if (t.dataset.flag === 'flash') p.flash = t.checked;
    if (t.dataset.up != null && t.files[0]) {
      try { const url = await resizeImg(t.files[0]); if (t.dataset.up) p.imgs[t.dataset.up] = url; else p.img = url; const y = scrollY; editor(id); scrollTo(0, y); L().toast('Đã tải ảnh, nhớ bấm Lưu'); }
      catch { L().toast('Không đọc được ảnh này'); }
    }
  };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const y = scrollY;
    if (b.dataset.rmc) { if (p.colors.length < 2) return L().toast('Cần ít nhất một màu'); p.colors = p.colors.filter(c => c !== b.dataset.rmc); editor(id); scrollTo(0, y); }
    if (b.id === 'addNew') { const n = L().$('#newC').value.trim(); if (!n) return L().toast('Nhập tên màu mới'); COLORS[n] = L().$('#newHex').value; if (!p.colors.includes(n)) p.colors.push(n); editor(id); scrollTo(0, y); }
    if (b.dataset.rmimg != null) { if (b.dataset.rmimg) delete p.imgs[b.dataset.rmimg]; else p.img = ''; editor(id); scrollTo(0, y); }
    if (b.id === 'saveP') {
      if (!p.name.trim()) return L().toast('Nhập tên sản phẩm');
      if (!p.price) return L().toast('Nhập giá bán');
      if (p.compare && p.compare <= p.price) p.compare = 0;
      if (!BRANDS.includes(p.brand)) BRANDS.push(p.brand);
      if (!MATERIALS.includes(p.material)) MATERIALS.push(p.material);
      const out = JSON.parse(JSON.stringify(p)); delete out._for; delete out._del;
      Object.keys(out.stock).forEach(k => { const [c, s] = k.split('|'); if (!out.colors.includes(c) || !out.sizes.includes(s)) delete out.stock[k]; });
      Object.keys(out.imgs).forEach(c => { if (!out.colors.includes(c)) delete out.imgs[c]; });
      const prev = id === 'new' ? {} : { ...L().byId(id).stock }, want = { ...out.stock };
      if (id === 'new') { out.id = 'n' + Date.now().toString(36); finalize(out); PRODUCTS.unshift(out); }
      else { finalize(out); PRODUCTS[PRODUCTS.findIndex(x => x.id === id)] = out; }
      Object.keys(out.stock).forEach(k => { const d = (want[k] || 0) - (prev[k] || 0); out.stock[k] = prev[k] || 0; if (d > 0) invIn(out, k, d, out.cost || defCost(out), id === 'new' ? 'nhap' : 'dc_tang', id === 'new' ? 'Tồn ban đầu' : 'Sửa sản phẩm'); if (d < 0) invOut(out, k, -d, 'dc_giam', 'Sửa sản phẩm'); });
      E = null; commit('Đã lưu sản phẩm'); location.hash = 'admin-product-' + out.id; if (id !== 'new') editor(out.id);
    }
    if (b.id === 'delP') {
      if (!E._del) { E._del = true; editor(id); scrollTo(0, y); return; }
      PRODUCTS.splice(PRODUCTS.findIndex(x => x.id === id), 1); E = null; commit('Đã xoá sản phẩm'); location.hash = 'admin-products';
    }
  };
}

// ---------- Mã giảm giá ----------
function couponLabel(c) {
  const { fmt } = L();
  const cat = c.cat ? ' cho ' + (CATS.find(x => x.slug === c.cat)?.name || '') : '';
  return (c.type === 'pct' ? `Giảm ${c.value}%${c.max ? ', tối đa ' + fmt(c.max) : ''}` : c.type === 'cash' ? `Giảm ${fmt(c.value)}` : 'Miễn phí vận chuyển') + cat + (c.min ? ` cho đơn từ ${fmt(c.min)}` : '');
}
function coupons() {
  const { esc, fmt } = L();
  shell('admin-coupons', 'Mã giảm giá', `
  <div class="adm-2 wide"><div class="box"><h3>Danh sách mã</h3><div class="scroll"><table class="tb"><tr><th>Mã</th><th>Ưu đãi</th><th>Đã dùng</th><th></th></tr>
  ${Object.entries(COUPONS).map(([k, c]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(c.label)}</td><td>${c.used || 0}${c.limit ? ' / ' + c.limit : ''}</td><td><button class="lnk bad" data-rmcp="${esc(k)}">Xoá</button></td></tr>`).join('')}</table></div></div>
  <form class="box" id="cpForm"><h3>Tạo mã mới</h3><div class="fg">
    <label class="fl f">Mã (khách nhập khi thanh toán)<input name="code" required placeholder="VD: NOEL20" style="text-transform:uppercase"></label>
    <label class="fl">Loại<select name="type"><option value="pct">Giảm theo %</option><option value="cash">Giảm tiền mặt</option><option value="ship">Miễn phí vận chuyển</option></select></label>
    <label class="fl">Giá trị (% hoặc ₫)<input name="value" type="number" min="0"></label>
    <label class="fl">Giảm tối đa (₫, với mã %)<input name="max" type="number" min="0"></label>
    <label class="fl">Đơn tối thiểu (₫)<input name="min" type="number" min="0"></label>
    <label class="fl">Giới hạn lượt dùng<input name="limit" type="number" min="0" placeholder="Để trống = không giới hạn"></label>
    <label class="fl">Áp dụng cho<select name="cat"><option value="">Tất cả sản phẩm</option>${CATS.map(c => `<option value="${c.slug}">${c.name}</option>`).join('')}</select></label></div>
    <button class="btn" style="margin-top:14px">Tạo mã</button><p class="muted">Mã theo hạng thành viên (Bạc, Vàng, Kim Cương) sẽ có khi làm backend tài khoản khách.</p></form></div>`);
  const app = L().app;
  app.onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), code = String(f.get('code')).trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return; const type = f.get('type'), value = num(f.get('value'));
    if (type !== 'ship' && !value) return L().toast('Nhập giá trị giảm');
    if (type === 'pct' && value > 100) return L().toast('Phần trăm tối đa là 100');
    const c = { type, value, max: num(f.get('max')), min: num(f.get('min')), limit: num(f.get('limit')), cat: f.get('cat') || '', used: COUPONS[code]?.used || 0 };
    c.label = couponLabel(c); COUPONS[code] = c; commit('Đã tạo mã ' + code); coupons();
  };
  app.onclick = e => { const b = e.target.closest('[data-rmcp]'); if (b) { delete COUPONS[b.dataset.rmcp]; commit('Đã xoá mã'); coupons(); } };
}

// ---------- Giao diện ----------
function theme() {
  const { esc } = L();
  const shapes = [...new Set(CATS.map(c => c.shape))];
  shell('admin-theme', 'Giao diện', `
  <div class="box"><h3>Màu sắc và thanh thông báo</h3><div class="fg three">
    <label class="fl">Màu chính<input type="color" data-t="main" value="${THEME.main}"></label><label class="fl">Màu nhấn<input type="color" data-t="accent" value="${THEME.accent}"></label><label class="fl">Màu nền phụ<input type="color" data-t="soft" value="${THEME.soft}"></label>
    <label class="fl f">Dòng thông báo trên cùng (để trống để ẩn)<input data-t="promo" value="${esc(THEME.promo)}"></label></div></div>
  <div class="box"><div class="row"><h3>Banner trang chủ</h3><button class="btn ghost sm" id="addS">+ Thêm banner</button></div>
  ${SLIDES.map((s, i) => `<div class="slide-ed"><div class="th" style="background:${s.bg}">${s.img ? L().photo(s.img) : L().bag(s.shape, s.color)}</div><div class="fg">
    <label class="fl">Nhãn nhỏ<input data-s="${i}" data-f="tag" value="${esc(s.tag)}"></label><label class="fl">Tiêu đề<input data-s="${i}" data-f="t" value="${esc(s.t)}"></label>
    <label class="fl f">Mô tả<input data-s="${i}" data-f="d" value="${esc(s.d)}"></label>
    <label class="fl">Link khi bấm<select data-s="${i}" data-f="href">${[['c-new', 'Hàng mới'], ['c-best', 'Bán chạy'], ['c-sale', 'Khuyến mãi'], ['c-all', 'Tất cả'], ...CATS.map(c => ['c-' + c.slug, c.name]), ...PRODUCTS.map(p => ['p-' + p.slug, p.name])].map(([v, t]) => `<option value="${v}" ${v === s.href ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <label class="fl">Màu nền<input type="color" data-s="${i}" data-f="bg" value="${s.bg}"></label>
    <label class="fl">Chữ<select data-s="${i}" data-f="ink"><option value="#fff" ${s.ink === '#fff' ? 'selected' : ''}>Trắng</option><option value="#2b1d16" ${s.ink !== '#fff' ? 'selected' : ''}>Nâu đậm</option></select></label>
    <label class="fl">Hình minh hoạ<select data-s="${i}" data-f="shape">${shapes.map(x => `<option ${x === s.shape ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <div class="slide-act"><label class="lnk">Tải ảnh banner<input type="file" accept="image/*" data-simg="${i}" hidden></label>${s.img ? `<button class="lnk" data-srm="${i}">Bỏ ảnh</button>` : ''}<button class="lnk" data-sup="${i}" ${i ? '' : 'disabled'}>Lên</button><button class="lnk bad" data-sdel="${i}" ${SLIDES.length > 1 ? '' : 'disabled'}>Xoá</button></div></div>`).join('')}</div>
  <p class="muted">Thêm, xoá, đổi tên danh mục ở <a class="lnk" href="#admin-categories">Sản phẩm → Danh mục</a>.</p>
  <button class="btn" id="saveT">Lưu giao diện</button> <a class="btn ghost" href="#home">Xem trang chủ</a>`);
  const app = L().app;
  app.oninput = e => {
    const t = e.target;
    if (t.dataset.t) { THEME[t.dataset.t] = t.value; L().applyTheme(); }
    if (t.dataset.s) SLIDES[+t.dataset.s][t.dataset.f] = t.value;
    if (t.dataset.cat) CATS[+t.dataset.cat].name = t.value;
  };
  app.onchange = async e => {
    const t = e.target, y = scrollY;
    if (['bg', 'shape'].includes(t.dataset.f)) { theme(); scrollTo(0, y); }
    if (t.dataset.simg && t.files[0]) { SLIDES[+t.dataset.simg].img = await resizeImg(t.files[0]); theme(); scrollTo(0, y); }
  };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const y = scrollY;
    if (b.id === 'saveT') commit('Đã lưu giao diện');
    if (b.id === 'addS') { SLIDES.push({ tag: 'Mới', t: 'Tiêu đề banner', d: 'Mô tả ngắn', href: 'c-new', bg: THEME.main, ink: '#fff', shape: 'tote', color: 'Trắng kem' }); theme(); scrollTo(0, y); }
    if (b.dataset.srm) { delete SLIDES[+b.dataset.srm].img; theme(); scrollTo(0, y); }
    if (b.dataset.sup) { const i = +b.dataset.sup; [SLIDES[i - 1], SLIDES[i]] = [SLIDES[i], SLIDES[i - 1]]; theme(); scrollTo(0, y); }
    if (b.dataset.sdel) { SLIDES.splice(+b.dataset.sdel, 1); theme(); scrollTo(0, y); }
  };
}

// ---------- Trang nội dung ----------
function pages() {
  const { esc } = L();
  shell('admin-pages', 'Trang nội dung', `
  ${Object.entries(PAGES).map(([k, [t, body]]) => `<div class="box"><div class="fg"><label class="fl">Tiêu đề<input data-pg="${k}" data-i="0" value="${esc(t)}"></label><label class="fl">Đường dẫn<input value="#page-${k}" readonly></label>
    <label class="fl f">Nội dung<textarea data-pg="${k}" data-i="1" rows="5">${esc(body)}</textarea></label></div>
    <div class="slide-act"><a class="lnk" href="#page-${k}">Xem trang</a><button class="lnk bad" data-pdel="${k}">Xoá trang</button></div></div>`).join('')}
  <form class="box" id="pgForm"><h3>Thêm trang mới</h3><div class="pr"><input name="t" placeholder="VD: Giới thiệu, Hướng dẫn chọn size" required><button class="btn sm">Thêm</button></div></form>
  <button class="btn" id="saveG">Lưu các trang</button>
  <p class="muted">Các trang này tự hiện ở chân trang, mục Hỗ trợ. Blog chuẩn SEO sẽ làm cùng backend để có đường dẫn riêng cho Google.</p>`);
  const app = L().app;
  app.oninput = e => { const t = e.target; if (t.dataset.pg) PAGES[t.dataset.pg][+t.dataset.i] = t.value; };
  app.onsubmit = e => { e.preventDefault(); const t = new FormData(e.target).get('t').trim(); const k = slugify(t); if (!k) return; PAGES[k] = [t, '']; commit('Đã thêm trang'); L().applyTheme(); pages(); };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'saveG') { commit('Đã lưu các trang'); L().applyTheme(); }
    if (b.dataset.pdel) { delete PAGES[b.dataset.pdel]; commit('Đã xoá trang'); L().applyTheme(); pages(); }
  };
}

// ---------- Cài đặt ----------
let resetArm = false;
function settings() {
  const { esc } = L();
  shell('admin-settings', 'Cài đặt', `
  <div class="adm-2"><div class="box"><h3>Tài khoản nhận chuyển khoản (VietQR)</h3><div class="fg">
    <label class="fl f">Ngân hàng<select data-b="bin">${BANKS.map(([b, n]) => `<option value="${b}" ${b === BANK.bin ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="fl">Số tài khoản<input data-b="account" value="${esc(BANK.account)}" inputmode="numeric"></label>
    <label class="fl">Tên chủ tài khoản (không dấu)<input data-b="owner" value="${esc(BANK.owner)}" style="text-transform:uppercase"></label></div>
    <p class="muted">Mã QR ở bước thanh toán sẽ dùng tài khoản này, tự điền số tiền và mã đơn.</p></div>
  <div class="box"><h3>Phí giao hàng</h3><div class="fg"><label class="fl f">Miễn phí giao cho đơn từ (₫)<input type="number" data-fs value="${SETTINGS.freeShip}"></label>
    ${Object.entries(REGIONS).map(([k, n]) => `<label class="fl">${n}<input type="number" data-sh="${k}" value="${SHIP_FEE[k]}"></label>`).join('')}</div>
    <p class="muted">Khi có backend, phí sẽ lấy trực tiếp từ API của GHN hoặc GHTK theo địa chỉ.</p></div></div>
  <div class="box"><h3>Thương hiệu</h3><div class="chips">${BRANDS.map(b => `<span class="chip">${esc(b)} <button data-rmb="${esc(b)}" aria-label="Xoá ${esc(b)}">✕</button></span>`).join('')}</div>
    <div class="pr" style="margin-top:10px"><input id="newB" placeholder="Tên thương hiệu mới" style="max-width:280px"><button class="btn ghost sm" id="addB">Thêm</button></div></div>
  <div class="box"><h3>Đơn vị vận chuyển</h3><div class="fg"><label class="fl f">Địa chỉ lấy hàng của shop<input data-set="pickup" value="${esc(SETTINGS.pickup || '')}" placeholder="Số nhà, đường, phường/xã, tỉnh/thành"></label></div>
    <div class="scroll"><table class="tb"><tr><th>Hãng</th><th>Bật</th><th>Token API</th><th>Shop ID / Mã khách hàng</th><th>Môi trường</th></tr>${Object.entries(SETTINGS.carriers).map(([n, c]) => `<tr><td><b>${n}</b></td><td><input type="checkbox" data-cr="${n}" data-f="on" ${c.on ? 'checked' : ''} aria-label="Bật ${n}"></td><td><input type="password" data-cr="${n}" data-f="token" value="${esc(c.token)}" placeholder="Dán token" autocomplete="off"></td><td><input data-cr="${n}" data-f="shop" value="${esc(c.shop)}"></td><td><select data-cr="${n}" data-f="test" style="width:auto"><option value="1" ${c.test ? 'selected' : ''}>Thử nghiệm</option><option value="0" ${c.test ? '' : 'selected'}>Chạy thật</option></select></td></tr>`).join('')}</table></div>
    <p class="muted">Bản xem thử chưa gửi token đi đâu. Khi làm backend, token sẽ được cất trên máy chủ (không lưu trong trình duyệt) và dùng để tạo vận đơn, tính phí, nhận cập nhật hành trình tự động.</p></div>
  <div class="box"><h3>Tự xác nhận chuyển khoản</h3><label class="tg"><input type="checkbox" data-ab="on" ${SETTINGS.autoBank.on ? 'checked' : ''}> Bật tự xác nhận khi tiền về</label>
    <div class="fg"><label class="fl">Dịch vụ<select data-ab="provider">${['SePay', 'Casso'].map(x => `<option ${x === SETTINGS.autoBank.provider ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label class="fl">API key / Webhook token<input type="password" data-ab="key" value="${esc(SETTINGS.autoBank.key || '')}" autocomplete="off"></label></div>
    <p class="muted">SePay hoặc Casso đọc biến động số dư tài khoản ngân hàng cá nhân của bạn. Khi có khoản tiền đúng số tiền và nội dung là mã đơn, nó báo về web, đơn tự chuyển sang "Đã thanh toán". Không cần giấy phép kinh doanh.</p></div>
  <div class="box"><h3>Cổng thanh toán online (tạm tắt)</h3><div class="chips">${[['momo', 'Ví MoMo'], ['zalopay', 'ZaloPay'], ['vnpay', 'VNPay'], ['card', 'Thẻ quốc tế']].map(([k, n]) => `<label class="chip"><input type="checkbox" data-gw="${k}" ${SETTINGS.gateways[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <p class="muted">MoMo, ZaloPay, VNPay đều cần giấy phép kinh doanh. Bạn đang bán cá nhân nên để tắt. Khi có giấy phép, bật lại ở đây.</p></div>
  <button class="btn" id="saveS">Lưu cài đặt</button>
  <div class="box" style="margin-top:28px"><h3>Dữ liệu</h3><p class="muted">Bản xem thử lưu mọi thay đổi trong trình duyệt này. Máy khác hoặc trình duyệt khác sẽ chưa thấy, cho đến khi có backend.</p>
    <button class="btn ghost sm bad" id="reset">${resetArm ? 'Bấm lần nữa để xác nhận' : 'Khôi phục dữ liệu mẫu ban đầu'}</button></div>`);
  const app = L().app;
  app.oninput = e => {
    const t = e.target;
    if (t.dataset.b) { BANK[t.dataset.b] = t.dataset.b === 'owner' ? t.value.toUpperCase() : t.value.trim(); if (t.dataset.b === 'bin') BANK.bank = BANKS.find(x => x[0] === t.value)[1]; }
    if (t.hasAttribute('data-fs')) SETTINGS.freeShip = num(t.value);
    if (t.dataset.sh) SHIP_FEE[t.dataset.sh] = num(t.value);
    if (t.dataset.set) SETTINGS[t.dataset.set] = t.value;
    if (t.dataset.cr) SETTINGS.carriers[t.dataset.cr][t.dataset.f] = t.dataset.f === 'on' ? t.checked : t.dataset.f === 'test' ? t.value === '1' : t.value.trim();
    if (t.dataset.gw) SETTINGS.gateways[t.dataset.gw] = t.checked;
    if (t.dataset.ab) SETTINGS.autoBank[t.dataset.ab] = t.type === 'checkbox' ? t.checked : t.value.trim();
  };
  app.onchange = app.oninput;
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'saveS') commit('Đã lưu cài đặt');
    if (b.id === 'addB') { const n = L().$('#newB').value.trim(); if (n && !BRANDS.includes(n)) { BRANDS.push(n); commit('Đã thêm thương hiệu'); settings(); } }
    if (b.dataset.rmb) { const n = b.dataset.rmb; if (PRODUCTS.some(p => p.brand === n)) return L().toast('Còn sản phẩm thuộc thương hiệu này, hãy đổi thương hiệu cho chúng trước'); BRANDS.splice(BRANDS.indexOf(n), 1); commit('Đã xoá thương hiệu'); settings(); }
    if (b.id === 'reset') { if (!resetArm) { resetArm = true; settings(); return; } resetDB(); location.hash = 'admin'; location.reload(); }
  };
}

// ---------- SEO helpers ----------
function seoBox(title, desc, path) {
  const { esc, clip } = L();
  return `<div class="serp"><div class="u">${esc(SEO.domain.replace(/^https?:\/\//, ''))} › ${esc(path.replace(/\//g, ' › '))}</div><div class="t">${esc(clip(title + ' | ' + SETTINGS.shopName, 65))}</div><div class="d">${esc(clip(desc || 'Chưa có mô tả.', 160))}</div></div><p class="muted" style="margin:6px 0 0">Xem trước kết quả trên Google</p>`;
}
const seoChecks = list => `<ul class="chk">${list.map(([ok, t]) => `<li class="${ok ? 'y' : 'n'}">${t}</li>`).join('')}</ul>`;
const prodScore = p => [(p.seoTitle || p.name).length <= 65, (p.seoDesc || p.desc || '').length >= 70, !!(p.img || Object.keys(p.imgs || {}).length), (p.desc || '').length >= 150].filter(Boolean).length;

// ---------- Kho hàng ----------
// Tồn tổng = có thể bán + chờ giao (đơn đã đặt, hàng còn trong kho) + đang giao + đang hoàn về + hàng lỗi. "Đang về" là hàng nhà cung cấp chưa giao tới, chưa tính vào tổng.
function stockAll() {
  const S = L().S, by = {};
  const add = (pid, k, f, q) => { const id = pid + '|' + k; by[id] = by[id] || { wait: 0, ship: 0, ret: 0, inc: 0 }; by[id][f] += q; };
  S.orders.filter(o => !o.sample).forEach(o => { const f = o.status <= 2 ? 'wait' : o.status === 3 ? 'ship' : o.status === 7 ? 'ret' : null; if (f) o.items.forEach(l => add(l.id, vkey(l.color, l.size), f, l.qty)); });
  INV.receipts.filter(r => r.status === 'dang_ve').forEach(r => r.lines.forEach(l => add(l.pid, l.key, 'inc', l.qty)));
  return PRODUCTS.flatMap(p => p.colors.flatMap(c => p.sizes.map(s => {
    const k = vkey(c, s), x = by[p.id + '|' + k] || { wait: 0, ship: 0, ret: 0, inc: 0 }, avail = p.stock[k] ?? 0, bad = (p.defect || {})[k] || 0;
    return { p, c, s, k, sku: L().vsku(p, c, s), avail, bad, ...x, total: avail + x.wait + x.ship + x.ret + bad };
  })));
}
const sumStock = p => stockAll().filter(x => x.p === p).reduce((a, x) => ({ total: a.total + x.total, avail: a.avail + x.avail }), { total: 0, avail: 0 });
let RC = null, invQ = '', logP = '', logT = '', invB = '';
const INV_TABS = [['admin-inventory', 'Tồn kho'], ['admin-inventory-in', 'Nhập hàng'], ['admin-inventory-receipts', 'Phiếu nhập'], ['admin-inventory-file', 'Nhập/xuất file'], ['admin-inventory-log', 'Lịch sử kho']];
const invTabs = h => `<div class="tabs adm-tabs">${INV_TABS.map(([k, t]) => `<a class="tabl ${k === h ? 'on' : ''}" href="#${k}">${t}</a>`).join('')}</div>`;
const vname = (p, k) => k.replace('|', ' · ');
const findVar = sku => { for (const p of PRODUCTS) for (const c of p.colors) for (const s of p.sizes) if (L().vsku(p, c, s) === sku.trim().toUpperCase()) return { p, k: vkey(c, s) }; return null; };
function download(name, text) {
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  modal(`<h2>${L().esc(name)}</h2><p class="muted">Nếu file không tự tải về (bản xem thử có thể chặn tải file), bấm Sao chép rồi dán vào Excel hoặc Google Sheets.</p><textarea id="dlOut" rows="12" readonly>${L().esc(text)}</textarea><button class="btn" id="cpDl">Sao chép</button>`);
}
function receive(r) { const n = r.lines.reduce((a, l) => a + l.qty, 0), extra = n ? (r.fee || 0) / n : 0; r.lines.forEach(l => invIn(L().byId(l.pid), l.key, l.qty, l.cost + extra, 'nhap', r.code)); r.status = 'da_nhap'; r.recvAt = Date.now(); }
function inventory(h) {
  const { esc, fmt, norm, pbag } = L();
  const app = L().app;
  if (h === 'admin-inventory') {
    const all = stockAll(), rows = all.filter(r => (!invB || r.p.brand === invB) && (!invQ || norm(r.p.name + ' ' + r.sku + ' ' + r.c).includes(norm(invQ))));
    const S2 = f => rows.reduce((a, r) => a + r[f], 0), val = rows.reduce((a, r) => a + r.avail * lotAvg(r.p, r.k), 0);
    shell('admin-inventory', 'Kho hàng', `${invTabs(h)}
    <div class="kpis six">${[['Tồn tổng', S2('total'), 'hàng shop đang sở hữu'], ['Có thể bán', S2('avail'), fmt(val) + ' giá vốn'], ['Chờ giao', S2('wait'), 'đơn đã đặt, còn trong kho'], ['Đang giao', S2('ship'), 'theo đơn đang giao'], ['Đang hoàn về', S2('ret'), 'theo đơn đang hoàn'], ['Đang về hàng', S2('inc'), 'phiếu nhập chưa tới'], ['Hàng lỗi', S2('bad'), 'bạn tự kiểm kê']].map(([a, b, c]) => `<div><span class="muted">${a}</span><b>${b}</b><span class="muted">${c}</span></div>`).join('')}</div>
    <div class="bar"><div class="pr" style="flex-wrap:wrap"><input id="iq" placeholder="Tìm sản phẩm, SKU, màu" value="${esc(invQ)}" style="max-width:280px"><select id="ib" style="width:auto"><option value="">Mọi thương hiệu</option>${BRANDS.map(b => `<option ${b === invB ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div><a class="btn sm" href="#admin-inventory-in">+ Nhập hàng</a></div>
    <div class="scroll"><table class="tb"><tr><th></th><th>Sản phẩm / SKU</th><th>Tồn tổng</th><th>Có thể bán</th><th>Chờ giao</th><th>Đang giao</th><th>Đang hoàn</th><th>Đang về</th><th>Lỗi</th><th>Giá vốn BQ</th><th></th></tr>
    ${rows.map(r => `<tr><td class="th">${pbag(r.p, r.c)}</td><td>${esc(r.p.name)}<br><span class="muted">${esc(r.c)} · ${esc(r.s)} · ${r.sku}</span></td><td><b>${r.total}</b></td><td><b class="${r.avail ? r.avail <= 3 ? 'warn' : '' : 'bad'}">${r.avail}</b></td><td>${r.wait || ''}</td><td>${r.ship || ''}</td><td>${r.ret || ''}</td><td>${r.inc || ''}</td><td>${r.bad ? `<b class="bad">${r.bad}</b>` : ''}</td><td>${fmt(lotAvg(r.p, r.k))}</td>
      <td class="nowrap"><button class="lnk" data-lots="${r.p.id}|${esc(r.k)}">Lô</button> · <button class="lnk" data-count="${r.p.id}|${esc(r.k)}">Kiểm kê</button></td></tr>`).join('')}</table></div>`);
    app.oninput = e => { if (e.target.id === 'iq') { invQ = e.target.value; const pos = e.target.selectionStart; inventory(h); const i = L().$('#iq'); i.focus(); i.setSelectionRange(pos, pos); } };
    app.onchange = e => { if (e.target.id === 'ib') { invB = e.target.value; inventory(h); } };
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const ref = b.dataset.lots || b.dataset.count || b.dataset.docount;
      const [pid, ...rest] = (ref || '').split('|'), key = rest.join('|'), p = L().byId(pid);
      if (b.dataset.lots) { const ls = INV.lots.filter(l => l.pid === pid && l.key === key).sort((x, y) => y.at - x.at); modal(`<h2>Lô hàng · ${esc(p.name)}</h2><p class="muted">${esc(vname(p, key))} · Bán ra theo nguyên tắc nhập trước xuất trước (FIFO).</p><div class="scroll"><table class="tb"><tr><th>Ngày nhập</th><th>Chứng từ</th><th>SL nhập</th><th>Còn lại</th><th>Giá vốn</th></tr>${ls.map(l => `<tr><td>${new Date(l.at).toLocaleDateString('vi-VN')}</td><td>${esc(l.ref)}</td><td>${l.qty}</td><td><b>${l.left}</b></td><td>${fmt(l.cost)}</td></tr>`).join('') || '<tr><td colspan="5">Chưa có lô nào</td></tr>'}</table></div>`); }
      if (b.dataset.count) modal(`<h2>Kiểm kê · ${esc(p.name)}</h2><p>${esc(vname(p, key))}</p><div class="fg"><label class="fl">Hàng tốt đếm được (hệ thống: ${p.stock[key] ?? 0})<input id="real" type="number" min="0" value="${p.stock[key] ?? 0}"></label><label class="fl">Hàng lỗi đếm được (hệ thống: ${(p.defect || {})[key] || 0})<input id="realBad" type="number" min="0" value="${(p.defect || {})[key] || 0}"></label><label class="fl f">Lý do<input id="why" placeholder="VD: hàng lỗi đường may, thất lạc, đếm lại"></label></div><button class="btn" data-docount="${esc(ref)}" style="margin-top:12px">Cập nhật tồn kho</button><p class="muted">Hàng lỗi không bán được nên không nằm trong "có thể bán".</p>`);
      if (b.dataset.docount) { const n = countSet(p, key, num(L().$('#real').value), num(L().$('#realBad').value), L().$('#why').value.trim() || 'Kiểm kê'); commit(n ? 'Đã cập nhật kiểm kê' : 'Không có chênh lệch'); inventory(h); }
      if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
    };
  }
  if (h === 'admin-inventory-in') {
    RC = RC || { supplier: '', fee: 0, note: '', lines: [], pid: PRODUCTS[0]?.id, status: 'da_nhap' };
    const p = L().byId(RC.pid) || PRODUCTS[0], qty = RC.lines.reduce((a, l) => a + l.qty, 0), val = RC.lines.reduce((a, l) => a + l.qty * l.cost, 0);
    const sups = [...new Set(INV.receipts.map(r => r.supplier).filter(Boolean))];
    shell('admin-inventory', 'Kho hàng', `${invTabs(h)}
    <div class="adm-2 wide"><div><div class="box"><h3>Thêm hàng vào phiếu</h3><div class="fg">
      <label class="fl f">Sản phẩm<select id="rp">${PRODUCTS.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)} (${esc(x.sku)})</option>`).join('')}</select></label>
      <label class="fl">Biến thể<select id="rv">${p.colors.flatMap(c => p.sizes.map(s => `<option value="${esc(vkey(c, s))}">${esc(c)} · ${esc(s)} (có thể bán ${p.stock[vkey(c, s)] ?? 0})</option>`)).join('')}<option value="*">Tất cả biến thể, mỗi loại cùng số lượng</option></select></label>
      <label class="fl">Số lượng<input id="rq" type="number" min="1" value="10"></label>
      <label class="fl">Giá nhập / sản phẩm (₫)<input id="rc" type="number" min="0" step="1000" value="${costOf(p)}"></label>
      <div class="fl" style="align-self:end"><button class="btn ghost" id="addL">Thêm vào phiếu</button></div></div><p class="muted">Có nhiều dòng? Dùng tab "Nhập/xuất file" để nhập phiếu bằng file CSV.</p></div>
    <div class="box"><h3>Phiếu nhập (${RC.lines.length} dòng)</h3>${RC.lines.length ? `<div class="scroll"><table class="tb"><tr><th>Sản phẩm</th><th>Biến thể</th><th>SL</th><th>Giá nhập</th><th>Thành tiền</th><th></th></tr>${RC.lines.map((l, i) => { const x = L().byId(l.pid); return `<tr><td>${esc(x.name)}</td><td>${esc(vname(x, l.key))}</td><td>${l.qty}</td><td>${fmt(l.cost)}</td><td>${fmt(l.qty * l.cost)}</td><td><button class="lnk bad" data-rml="${i}">Xoá</button></td></tr>`; }).join('')}</table></div>` : '<p class="muted">Chưa có dòng nào.</p>'}</div></div>
    <div><div class="box save"><h3>Thông tin phiếu</h3><div class="fg"><label class="fl f">Nhà cung cấp<input id="rs" list="supList" value="${esc(RC.supplier)}" placeholder="VD: Xưởng túi Quảng Châu"><datalist id="supList">${sups.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
      <label class="fl f">Tình trạng<select id="rst"><option value="da_nhap" ${RC.status === 'da_nhap' ? 'selected' : ''}>Hàng đã về kho, nhập ngay</option><option value="dang_ve" ${RC.status === 'dang_ve' ? 'selected' : ''}>Đang về (đã đặt nhà cung cấp)</option></select></label>
      <label class="fl f">Chi phí nhập khác (ship, thuế) (₫)<input id="rf" type="number" min="0" step="1000" value="${RC.fee}"></label>
      <label class="fl f">Ghi chú<input id="rn" value="${esc(RC.note)}"></label></div>
      <p class="row"><span>Tổng số lượng</span><b>${qty}</b></p><p class="row"><span>Tiền hàng</span><b>${fmt(val)}</b></p><p class="row"><span>Chi phí khác</span><b>${fmt(RC.fee)}</b></p><p class="row tot"><span>Tổng</span><span>${fmt(val + RC.fee)}</span></p>
      <p class="muted">Chi phí khác chia đều theo số lượng, cộng vào giá vốn lô này.</p>
      <button class="btn" id="saveR" style="width:100%" ${RC.lines.length ? '' : 'disabled'}>${RC.status === 'dang_ve' ? 'Lưu phiếu đang về' : 'Lưu phiếu và nhập kho'}</button></div></div></div>`);
    app.oninput = e => { const t = e.target; if (t.id === 'rs') RC.supplier = t.value; if (t.id === 'rn') RC.note = t.value; };
    app.onchange = e => { const t = e.target; if (t.id === 'rp') { RC.pid = t.value; inventory(h); } if (t.id === 'rf') { RC.fee = num(t.value); inventory(h); } if (t.id === 'rst') { RC.status = t.value; inventory(h); } };
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'addL') { const q = num(L().$('#rq').value), c = num(L().$('#rc').value), v = L().$('#rv').value; if (!q) return L().toast('Nhập số lượng'); const keys = v === '*' ? p.colors.flatMap(cc => p.sizes.map(s => vkey(cc, s))) : [v]; keys.forEach(k => RC.lines.push({ pid: p.id, key: k, qty: q, cost: c })); inventory(h); }
      if (b.dataset.rml) { RC.lines.splice(+b.dataset.rml, 1); inventory(h); }
      if (b.id === 'saveR') { const r = saveReceipt(RC); RC = null; commit(r.status === 'dang_ve' ? `Đã lưu phiếu ${r.code}, chờ hàng về` : 'Đã nhập kho phiếu ' + r.code); location.hash = 'admin-inventory-receipts'; }
    };
  }
  if (h === 'admin-inventory-receipts') {
    shell('admin-inventory', 'Kho hàng', `${invTabs(h)}
    ${INV.receipts.length ? `<div class="scroll"><table class="tb"><tr><th>Mã phiếu</th><th>Ngày</th><th>Nhà cung cấp</th><th>Số lượng</th><th>Tổng tiền</th><th>Tình trạng</th><th></th></tr>${INV.receipts.map(r => `<tr><td><b>${r.code}</b></td><td>${new Date(r.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(r.supplier || '—')}</td><td>${r.lines.reduce((a, l) => a + l.qty, 0)}</td><td><b>${fmt(r.total)}</b></td>
      <td>${r.status === 'dang_ve' ? `<span class="pay-b">Đang về</span> <button class="lnk" data-recv="${r.code}">Xác nhận đã về</button>` : '<span class="pay-b paid">Đã nhập kho</span>'}</td><td><button class="lnk" data-rc="${r.code}">Chi tiết</button></td></tr>`).join('')}</table></div>` : '<div class="empty"><p>Chưa có phiếu nhập nào.</p><a class="btn" href="#admin-inventory-in">Tạo phiếu nhập</a></div>'}`);
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.recv) { receive(INV.receipts.find(x => x.code === b.dataset.recv)); commit('Đã nhập kho'); inventory(h); }
      if (b.dataset.rc) { const r = INV.receipts.find(x => x.code === b.dataset.rc), extra = (r.fee || 0) / Math.max(1, r.lines.reduce((a, l) => a + l.qty, 0)); modal(`<h2>Phiếu nhập ${r.code}</h2><p>${new Date(r.at).toLocaleString('vi-VN')} · ${esc(r.supplier || 'Không ghi nhà cung cấp')}${r.note ? ' · ' + esc(r.note) : ''}</p><div class="scroll"><table class="tb"><tr><th>Sản phẩm</th><th>Biến thể</th><th>SL</th><th>Giá nhập</th><th>Giá vốn lô (gồm chi phí)</th></tr>${r.lines.map(l => { const x = L().byId(l.pid); return `<tr><td>${esc(x ? x.name : l.pid)}</td><td>${esc(l.key.replace('|', ' · '))}</td><td>${l.qty}</td><td>${fmt(l.cost)}</td><td>${fmt(Math.round(l.cost + extra))}</td></tr>`; }).join('')}</table></div><p class="row tot"><span>Tổng</span><span>${fmt(r.total)}</span></p>`); }
      if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
    };
  }
  if (h === 'admin-inventory-file') {
    shell('admin-inventory', 'Kho hàng', `${invTabs(h)}
    <div class="adm-2"><div class="box"><h3>Xuất tồn kho</h3><p class="muted">File gồm SKU biến thể, tên, màu, size và đủ 7 loại tồn. Dùng luôn file này làm mẫu kiểm kê.</p><button class="btn" id="expInv">Xuất file tồn kho (CSV)</button></div>
    <div class="box"><h3>Kiểm kê bằng file</h3><p class="muted">Cột bắt buộc: <code>sku</code>, <code>co_the_ban</code>. Cột tuỳ chọn: <code>loi</code>. Hệ thống so với số hiện tại và ghi chênh lệch vào lịch sử kho.</p><label class="btn ghost">Chọn file kiểm kê<input type="file" id="impCount" accept=".csv,text/csv" hidden></label></div>
    <div class="box"><h3>Nhập hàng bằng file</h3><p class="muted">Cột: <code>sku</code>, <code>so_luong</code>, <code>gia_nhap</code>. Tuỳ chọn: <code>nha_cung_cap</code>, <code>dang_ve</code> (ghi 1 nếu hàng chưa về). Mỗi file tạo một phiếu nhập.</p>
      <div class="pr"><button class="btn ghost sm" id="tplIn">Tải file mẫu</button><label class="btn ghost sm">Chọn file nhập hàng<input type="file" id="impIn" accept=".csv,text/csv" hidden></label></div></div></div>
    <div id="impRes"></div>`);
    app.onchange = e => {
      const t = e.target; if (!t.files || !t.files[0]) return;
      t.files[0].text().then(txt => {
        const rows = parseCSV(txt.replace(/^﻿/, '')), head = (rows.shift() || []).map(x => x.trim().toLowerCase()), ix = k => head.indexOf(k), bad = [];
        if (ix('sku') < 0) return L().toast('File thiếu cột sku');
        if (t.id === 'impCount') {
          let n = 0; rows.forEach((r, i) => { const v = findVar(r[ix('sku')] || ''); if (!v) return bad.push(i + 2); if (countSet(v.p, v.k, num(r[ix('co_the_ban')]), ix('loi') >= 0 ? num(r[ix('loi')]) : ((v.p.defect || {})[v.k] || 0), 'Kiểm kê bằng file')) n++; });
          commit(`Đã kiểm kê: ${n} biến thể có chênh lệch`);
        } else {
          const R = { supplier: ix('nha_cung_cap') >= 0 ? (rows[0]?.[ix('nha_cung_cap')] || '') : '', fee: 0, note: 'Nhập bằng file', lines: [], status: ix('dang_ve') >= 0 && rows[0]?.[ix('dang_ve')]?.trim() === '1' ? 'dang_ve' : 'da_nhap' };
          rows.forEach((r, i) => { const v = findVar(r[ix('sku')] || ''); if (!v || !num(r[ix('so_luong')])) return bad.push(i + 2); R.lines.push({ pid: v.p.id, key: v.k, qty: num(r[ix('so_luong')]), cost: num(r[ix('gia_nhap')]) }); });
          if (R.lines.length) { const rc = saveReceipt(R); commit(`Đã tạo phiếu ${rc.code} với ${R.lines.length} dòng`); }
        }
        L().$('#impRes').innerHTML = bad.length ? `<div class="box note">Bỏ qua ${bad.length} dòng không khớp SKU hoặc thiếu số lượng: dòng ${bad.slice(0, 20).join(', ')}${bad.length > 20 ? '…' : ''}</div>` : '<div class="box note">Đã xử lý toàn bộ file.</div>';
        t.value = '';
      });
    };
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'expInv') download('ton-kho.csv', [['sku', 'ten', 'mau', 'size', 'ton_tong', 'co_the_ban', 'cho_giao', 'dang_giao', 'dang_hoan', 'dang_ve', 'loi', 'gia_von_bq'], ...stockAll().map(r => [r.sku, r.p.name, r.c, r.s, r.total, r.avail, r.wait, r.ship, r.ret, r.inc, r.bad, lotAvg(r.p, r.k)])].map(r => r.map(csvCell).join(',')).join('\n'));
      if (b.id === 'tplIn') download('mau-nhap-hang.csv', [['sku', 'so_luong', 'gia_nhap', 'nha_cung_cap', 'dang_ve'], ...stockAll().slice(0, 3).map(r => [r.sku, 10, costOf(r.p), 'Xưởng A', 0])].map(r => r.map(csvCell).join(',')).join('\n'));
      if (b.id === 'cpDl') navigator.clipboard.writeText(L().$('#dlOut').value).then(() => L().toast('Đã sao chép'), () => { L().$('#dlOut').select(); L().toast('Bấm Ctrl+C để sao chép'); });
      if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
    };
  }
  if (h === 'admin-inventory-log') {
    const rows = INV.ledger.filter(x => (!logP || x.pid === logP) && (!logT || x.type === logT));
    shell('admin-inventory', 'Kho hàng', `${invTabs(h)}
    <div class="bar"><div class="pr" style="flex-wrap:wrap"><select id="lp" style="width:auto"><option value="">Tất cả sản phẩm</option>${PRODUCTS.map(p => `<option value="${p.id}" ${p.id === logP ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <select id="lt" style="width:auto"><option value="">Mọi loại</option>${Object.entries(INV_TYPE).map(([k, v]) => `<option value="${k}" ${k === logT ? 'selected' : ''}>${v}</option>`).join('')}</select></div><span class="muted">${rows.length} dòng${rows.length > 300 ? ', hiện 300 dòng mới nhất' : ''}</span></div>
    <div class="scroll"><table class="tb"><tr><th>Thời gian</th><th>Sản phẩm</th><th>Biến thể</th><th>Loại</th><th>Thay đổi</th><th>Có thể bán sau</th><th>Giá vốn/sp</th><th>Chứng từ</th></tr>
    ${rows.slice(0, 300).map(x => { const p = L().byId(x.pid); return `<tr><td class="nowrap">${new Date(x.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(p ? p.name : x.pid)}</td><td>${esc(x.key.replace('|', ' · '))}</td><td>${INV_TYPE[x.type] || x.type}</td><td><b class="${x.qty < 0 ? 'bad' : ''}" style="color:${x.qty > 0 ? '#147a50' : ''}">${x.qty > 0 ? '+' : ''}${x.qty}</b></td><td>${x.after}</td><td>${fmt(x.cost)}</td><td>${esc(x.ref)}</td></tr>`; }).join('')}</table></div>`);
    app.onchange = e => { if (e.target.id === 'lp') { logP = e.target.value; inventory(h); } if (e.target.id === 'lt') { logT = e.target.value; inventory(h); } };
  }
}
function saveReceipt(R) {
  const r = { code: 'PN' + String(INV.receipts.length + 1).padStart(4, '0'), at: Date.now(), supplier: R.supplier, note: R.note, fee: R.fee || 0, lines: R.lines, status: R.status || 'da_nhap', total: R.lines.reduce((a, l) => a + l.qty * l.cost, 0) + (R.fee || 0) };
  INV.receipts.unshift(r); if (r.status === 'da_nhap') receive(r);
  return r;
}
// Kiểm kê: đặt lại số hàng tốt và hàng lỗi, ghi chênh lệch vào lịch sử
function countSet(p, key, good, bad, why) {
  p.defect = p.defect || {};
  const dG = good - (p.stock[key] ?? 0), dB = bad - (p.defect[key] || 0);
  if (dG > 0) invIn(p, key, dG, lotAvg(p, key), 'dc_tang', why); if (dG < 0) invOut(p, key, -dG, 'dc_giam', why);
  if (dB) { p.defect[key] = bad; INV.ledger.unshift({ at: Date.now(), pid: p.id, key, qty: dB, after: p.stock[key] ?? 0, type: dB > 0 ? 'loi' : 'loi_huy', ref: why + ' (hàng lỗi ' + bad + ')', cost: lotAvg(p, key) }); }
  return dG || dB;
}

// ---------- Danh mục ----------
function categories() {
  const { esc } = L();
  const shapes = [['tote', 'Túi tote'], ['shoulder', 'Túi đeo vai'], ['handbag', 'Túi xách tay'], ['crossbody', 'Túi đeo chéo'], ['clutch', 'Clutch'], ['backpack', 'Balo'], ['wallet', 'Ví / hộp nhỏ']];
  shell('admin-products', 'Danh mục', `${prodTabs('admin-categories')}
  <div class="adm-2 wide"><div class="box"><div class="scroll"><table class="tb"><tr><th></th><th>Tên danh mục</th><th>Đường dẫn</th><th>Số SP</th><th></th></tr>
  ${CATS.map((c, i) => { const n = PRODUCTS.filter(p => p.cat === c.slug).length; return `<tr><td class="th">${L().bag(c.shape, c.color || '#ff6f4e')}</td><td><input data-cn="${i}" value="${esc(c.name)}"></td><td class="muted">#c-${c.slug}</td><td>${n}</td><td class="nowrap">${i ? `<button class="lnk" data-cup="${i}">Lên</button> · ` : ''}<button class="lnk bad" data-cdel="${i}">Xoá</button></td></tr>`; }).join('')}</table></div>
  <button class="btn" id="saveCat" style="margin-top:12px">Lưu tên danh mục</button></div>
  <form class="box" id="catForm"><h3>Thêm danh mục</h3><div class="fg"><label class="fl f">Tên danh mục<input name="name" required placeholder="VD: Móc khoá, Đồ chơi, Phụ kiện tóc"></label>
    <label class="fl">Hình minh hoạ<select name="shape">${shapes.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><label class="fl">Màu<input type="color" name="color" value="#ff6f4e"></label></div>
    <button class="btn" style="margin-top:12px">Thêm danh mục</button><p class="muted">Danh mục mới tự hiện trên menu, bộ lọc và trang chủ. Hình minh hoạ chỉ dùng khi chưa có ảnh thật.</p></form></div>`);
  const app = L().app;
  app.oninput = e => { const t = e.target; if (t.dataset.cn) CATS[+t.dataset.cn].name = t.value; };
  app.onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), name = f.get('name').trim(); let slug = slugify(name); if (!slug) return; if (CATS.some(c => c.slug === slug)) slug += '-2'; CATS.push({ slug, name, shape: f.get('shape'), color: f.get('color'), intro: '', seoTitle: '', seoDesc: '' }); commit('Đã thêm danh mục ' + name); categories(); };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'saveCat') commit('Đã lưu');
    if (b.dataset.cup) { const i = +b.dataset.cup; [CATS[i - 1], CATS[i]] = [CATS[i], CATS[i - 1]]; commit('Đã đổi thứ tự'); categories(); }
    if (b.dataset.cdel) {
      const i = +b.dataset.cdel, c = CATS[i], n = PRODUCTS.filter(p => p.cat === c.slug).length;
      if (CATS.length < 2) return L().toast('Cần giữ ít nhất một danh mục');
      if (!n) { CATS.splice(i, 1); commit('Đã xoá danh mục'); return categories(); }
      modal(`<h2>Xoá "${esc(c.name)}"</h2><p>Danh mục này còn ${n} sản phẩm. Chuyển chúng sang danh mục nào?</p><select id="moveTo">${CATS.filter(x => x !== c).map(x => `<option value="${x.slug}">${esc(x.name)}</option>`).join('')}</select><button class="btn" data-cdo="${i}" style="margin-top:12px">Chuyển sản phẩm và xoá</button>`);
    }
    if (b.dataset.cdo) { const i = +b.dataset.cdo, from = CATS[i].slug, to = L().$('#moveTo').value; PRODUCTS.filter(p => p.cat === from).forEach(p => { p.cat = to; finalize(p); }); CATS.splice(i, 1); commit('Đã xoá danh mục'); categories(); }
    if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
  };
}
const prodTabs = h => `<div class="tabs adm-tabs">${[['admin-products', 'Sản phẩm'], ['admin-categories', 'Danh mục']].map(([k, t]) => `<a class="tabl ${k === h ? 'on' : ''}" href="#${k}">${t}</a>`).join('')}</div>`;

// ---------- Kênh bán ----------
const CH_REQ = {
  shopee: 'Đăng ký app trên Shopee Open Platform (open.shopee.com), chờ Shopee duyệt, rồi uỷ quyền shop. Cần: Partner ID, Partner Key, Shop ID.',
  tiktok: 'Tạo app trên TikTok Shop Partner Center (partner.tiktokshop.com), chờ duyệt, rồi uỷ quyền shop. Cần: App Key, App Secret.',
  lazada: 'Đăng ký app trên Lazada Open Platform (open.lazada.com). Cần: App Key, App Secret.',
  facebook: 'Facebook không có sàn bán ở Việt Nam để đồng bộ tồn kho. Đơn từ fanpage, Messenger: bạn tạo đơn tay và chọn kênh Facebook. Sau này có thể nối Messenger API để chốt đơn nhanh hơn.',
  offline: 'Bán tại chỗ, qua Zalo, điện thoại: tạo đơn tay và chọn kênh này.',
  web: 'Website của bạn, luôn kết nối.'
};
function channels() {
  const { esc, fmt } = L(), S = L().S;
  shell('admin-channels', 'Kênh bán hàng', `
  <div class="box note">Bản xem thử mô phỏng việc kết nối. Kết nối thật cần backend và app được từng sàn duyệt. Tồn kho đồng bộ là số "có thể bán", nên bán ở kênh nào thì các kênh khác cũng giảm theo.</div>
  <div class="chs">${CHANNELS.map((c, i) => { const n = S.orders.filter(o => (o.channel || 'web') === c.id).length, mk = ['shopee', 'tiktok', 'lazada'].includes(c.id); return `<div class="box ch">
    <div class="row"><h3>${esc(c.name)}</h3>${c.connected ? '<span class="pay-b paid">Đã kết nối</span>' : '<span class="pay-b">Chưa kết nối</span>'}</div>
    <p class="muted">${CH_REQ[c.id] || ''}</p><p>${n} đơn${c.lastSync ? ` · đồng bộ lúc ${new Date(c.lastSync).toLocaleTimeString('vi-VN')}` : ''}</p>
    ${c.id === 'web' ? '' : `<label class="tg"><input type="checkbox" data-ch="${i}" data-f="on" ${c.on ? 'checked' : ''}> Dùng kênh này</label>`}
    ${mk ? `<label class="tg"><input type="checkbox" data-ch="${i}" data-f="syncStock" ${c.syncStock ? 'checked' : ''}> Đồng bộ tồn kho</label><label class="tg"><input type="checkbox" data-ch="${i}" data-f="syncPrice" ${c.syncPrice ? 'checked' : ''}> Đồng bộ giá</label><label class="tg"><input type="checkbox" data-ch="${i}" data-f="pull" ${c.pull ? 'checked' : ''}> Tự kéo đơn về</label>` : ''}
    ${c.id !== 'web' ? `<div class="fg"><label class="fl">Giá kênh = giá web + (%)<input type="number" data-ch="${i}" data-f="markup" value="${c.markup}"></label><label class="fl">Phí sàn / hoa hồng (%)<input type="number" data-ch="${i}" data-f="fee" value="${c.fee}"></label></div>` : ''}
    ${mk ? `<div class="adm-act" style="margin-top:10px">${c.connected ? `<button class="btn sm" data-sync="${i}">Đồng bộ ngay</button><button class="lnk bad" data-disc="${i}">Ngắt kết nối</button>` : `<button class="btn sm" data-conn="${i}">Kết nối (mô phỏng)</button>`}</div>` : ''}</div>`; }).join('')}</div>
  <div class="box"><h3>Giá riêng theo kênh</h3><p class="muted">Mặc định giá kênh = giá web cộng % ở trên, làm tròn nghìn. Muốn đặt giá riêng từng sản phẩm, mở sản phẩm và sửa mục "Giá theo kênh".</p>
  <div class="scroll"><table class="tb"><tr><th>Sản phẩm</th>${CHANNELS.filter(c => c.on).map(c => `<th>${esc(c.name)}</th>`).join('')}</tr>${PRODUCTS.slice(0, 8).map(p => `<tr><td><a class="lnk" href="#admin-product-${p.id}">${esc(p.name)}</a></td>${CHANNELS.filter(c => c.on).map(c => `<td>${fmt(chPrice(p, c.id))}${p.chPrice && p.chPrice[c.id] ? ' <span class="muted">(riêng)</span>' : ''}</td>`).join('')}</tr>`).join('')}</table></div></div>`);
  const app = L().app;
  const set = t => { const c = CHANNELS[+t.dataset.ch]; c[t.dataset.f] = t.type === 'checkbox' ? t.checked : num(t.value); };
  app.onchange = e => { const t = e.target; if (t.dataset.ch) { set(t); commit('Đã lưu'); channels(); } };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.conn) { CHANNELS[+b.dataset.conn].connected = true; commit('Đã kết nối (mô phỏng)'); channels(); }
    if (b.dataset.disc) { CHANNELS[+b.dataset.disc].connected = false; commit('Đã ngắt kết nối'); channels(); }
    if (b.dataset.sync) {
      const c = CHANNELS[+b.dataset.sync]; c.lastSync = Date.now();
      let msg = []; if (c.syncStock) msg.push(`đẩy tồn kho ${PRODUCTS.length} sản phẩm`); if (c.syncPrice) msg.push('đẩy giá kênh');
      if (c.pull) { makeSamples(2, c.id); L().save(); msg.push('kéo 2 đơn mới (mẫu)'); }
      commit('Đã ' + msg.join(', ')); channels();
    }
  };
}

// ---------- Tạo đơn tay ----------
let NO = null;
function newOrder() {
  const { esc, fmt } = L();
  NO = NO || { channel: 'facebook', lines: [], pid: PRODUCTS[0].id, name: '', phone: '', prov: '', ward: '', street: '', note: '', pay: 'cod', ship: 30000, disc: 0 };
  const p = L().byId(NO.pid) || PRODUCTS[0], sub = NO.lines.reduce((a, l) => a + l.price * l.qty, 0), total = Math.max(0, sub - NO.disc + NO.ship);
  shell('admin-orders', 'Tạo đơn hàng', `<p class="crumb" style="padding:0 0 12px"><a href="#admin-orders">← Danh sách đơn</a></p>
  <div class="adm-2 wide"><div><div class="box"><h3>Kênh bán</h3><div class="chips">${CHANNELS.filter(c => c.on).map(c => `<label class="chip"><input type="radio" name="ch" value="${c.id}" ${c.id === NO.channel ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></div>
  <div class="box"><h3>Sản phẩm</h3><div class="fg"><label class="fl f">Sản phẩm<select id="np">${PRODUCTS.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="fl">Biến thể<select id="nv">${p.colors.flatMap(c => p.sizes.map(s => `<option value="${esc(vkey(c, s))}" ${(p.stock[vkey(c, s)] ?? 0) ? '' : 'disabled'}>${esc(c)} · ${esc(s)} (còn ${p.stock[vkey(c, s)] ?? 0})</option>`)).join('')}</select></label>
    <label class="fl">Số lượng<input id="nq" type="number" min="1" value="1"></label><div class="fl" style="align-self:end"><button class="btn ghost" id="nAdd">Thêm (giá ${esc(chName(NO.channel))}: ${fmt(chPrice(p, NO.channel))})</button></div></div>
    ${NO.lines.length ? `<div class="scroll" style="margin-top:12px"><table class="tb"><tr><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th></th></tr>${NO.lines.map((l, i) => `<tr><td>${esc(L().byId(l.id).name)}<br><span class="muted">${esc(l.color)} · ${esc(l.size)}</span></td><td>${l.qty}</td><td><input type="number" data-lp="${i}" value="${l.price}" style="width:120px"></td><td><button class="lnk bad" data-lr="${i}">Xoá</button></td></tr>`).join('')}</table></div>` : ''}</div>
  <div class="box"><h3>Khách hàng</h3><div class="fg"><label class="fl">Tên<input data-n="name" value="${esc(NO.name)}"></label><label class="fl">Số điện thoại<input data-n="phone" value="${esc(NO.phone)}"></label>
    <label class="fl">Tỉnh / Thành<select data-n="prov"><option value="">Chọn</option>${PROVINCES.map(([n]) => `<option ${n === NO.prov ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="fl">Phường / Xã<input data-n="ward" value="${esc(NO.ward)}"></label>
    <label class="fl f">Địa chỉ<input data-n="street" value="${esc(NO.street)}"></label><label class="fl f">Ghi chú<input data-n="note" value="${esc(NO.note)}"></label></div></div></div>
  <div><div class="box save"><h3>Thanh toán</h3><div class="fg"><label class="fl f">Hình thức<select data-n="pay"><option value="cod" ${NO.pay === 'cod' ? 'selected' : ''}>COD</option><option value="bank" ${NO.pay === 'bank' ? 'selected' : ''}>Chuyển khoản (đã nhận)</option><option value="bank_wait" ${NO.pay === 'bank_wait' ? 'selected' : ''}>Chuyển khoản (chưa nhận)</option><option value="platform" ${NO.pay === 'platform' ? 'selected' : ''}>Sàn thu hộ</option></select></label>
    <label class="fl">Phí ship khách trả<input type="number" data-n="ship" value="${NO.ship}"></label><label class="fl">Giảm giá<input type="number" data-n="disc" value="${NO.disc}"></label></div>
    <p class="row"><span>Tiền hàng</span><b>${fmt(sub)}</b></p><p class="row tot"><span>Tổng</span><span>${fmt(total)}</span></p>
    <button class="btn" id="nSave" style="width:100%" ${NO.lines.length ? '' : 'disabled'}>Tạo đơn</button><p class="muted">Tạo đơn sẽ trừ kho ngay theo lô nhập trước.</p></div></div></div>`);
  const app = L().app, again = () => { const y = scrollY; newOrder(); scrollTo(0, y); };
  app.oninput = e => { const t = e.target; if (t.dataset.n) NO[t.dataset.n] = ['ship', 'disc'].includes(t.dataset.n) ? num(t.value) : t.value; if (t.dataset.lp) NO.lines[+t.dataset.lp].price = num(t.value); };
  app.onchange = e => { const t = e.target; if (t.name === 'ch') { NO.channel = t.value; NO.lines.forEach(l => l.price = chPrice(L().byId(l.id), NO.channel)); if (NO.channel !== 'web' && NO.channel !== 'offline' && NO.channel !== 'facebook') NO.pay = 'platform'; again(); } if (t.id === 'np') { NO.pid = t.value; again(); } if (['ship', 'disc', 'pay'].includes(t.dataset.n) || t.dataset.lp) again(); };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'nAdd') { const [color, size] = L().$('#nv').value.split('|'), qty = num(L().$('#nq').value) || 1; if ((p.stock[vkey(color, size)] ?? 0) < qty) return L().toast('Không đủ hàng có thể bán'); NO.lines.push({ id: p.id, color, size, qty, price: chPrice(p, NO.channel) }); again(); }
    if (b.dataset.lr) { NO.lines.splice(+b.dataset.lr, 1); again(); }
    if (b.id === 'nSave') {
      if (!NO.name.trim() || !NO.phone.trim()) return L().toast('Nhập tên và số điện thoại khách');
      const code = (NO.channel === 'web' ? 'LC' : NO.channel.slice(0, 2).toUpperCase()) + Date.now().toString().slice(-6);
      const items = NO.lines.map(l => { const x = L().byId(l.id), cogs = invOut(x, vkey(l.color, l.size), l.qty, 'ban', code); x.sold += l.qty; return { ...l, cogs }; });
      const pay = NO.pay === 'bank_wait' ? 'bank' : NO.pay, ps = NO.pay === 'cod' ? 'cod' : NO.pay === 'bank_wait' ? 'unpaid' : 'paid';
      L().S.orders.unshift({ code, at: Date.now(), channel: NO.channel, items, sub, disc: NO.disc, ship: NO.ship, total, count: items.reduce((a, l) => a + l.qty, 0), pay, payStatus: ps, recon: NO.pay === 'bank' ? 'done' : '', status: 1, manual: true, events: [{ at: Date.now(), text: 'Tạo đơn tay' }], ship_to: { name: NO.name, phone: NO.phone, prov: NO.prov, ward: NO.ward, street: NO.street, note: NO.note } });
      NO = null; saveDB(); L().save(); L().toast('Đã tạo đơn ' + code); location.hash = 'admin-orders';
    }
  };
}

// ---------- Báo cáo ----------
const REP_COLS = [['at', 'Thời gian'], ['code', 'Mã đơn'], ['ch', 'Kênh bán'], ['sku', 'SKU'], ['name', 'Tên sản phẩm'], ['cat', 'Danh mục'], ['brand', 'Thương hiệu'], ['qty', 'SL bán'], ['rev', 'Doanh thu'], ['cogs', 'Giá vốn'], ['ship', 'Phí giao hàng shop trả'], ['fee', 'Phí sàn'], ['cost', 'Tổng chi phí'], ['profit', 'Lợi nhuận'], ['pct', '% lợi nhuận']];
let REP = { from: '', to: '', group: 'none', ch: '', cols: ['at', 'sku', 'cat', 'brand', 'qty', 'rev', 'cost', 'profit', 'pct', 'ch'] };
function reportRows() {
  const from = REP.from ? new Date(REP.from + 'T00:00:00').getTime() : 0, to = REP.to ? new Date(REP.to + 'T23:59:59').getTime() : Infinity;
  let rows = lineRows(L().S.orders.filter(o => o.at >= from && o.at <= to && (!REP.ch || (o.channel || 'web') === REP.ch))).map(r => ({ ...r, cost: r.cogs + r.ship + r.fee }));
  if (REP.group !== 'none') {
    const keyOf = r => REP.group === 'day' ? new Date(r.at).toLocaleDateString('sv') : REP.group === 'month' ? new Date(r.at).toLocaleDateString('sv').slice(0, 7) : r[REP.group];
    const m = new Map();
    rows.forEach(r => { const k = keyOf(r), g = m.get(k) || { at: ['day', 'month'].includes(REP.group) ? k : '', code: '', ch: REP.group === 'ch' ? r.ch : '', sku: REP.group === 'sku' ? r.sku : '', name: REP.group === 'sku' ? r.name : '', cat: REP.group === 'cat' ? r.cat : '', brand: REP.group === 'brand' ? r.brand : '', qty: 0, rev: 0, cogs: 0, ship: 0, fee: 0, cost: 0, profit: 0 }; ['qty', 'rev', 'cogs', 'ship', 'fee', 'cost', 'profit'].forEach(f => g[f] += r[f]); m.set(k, g); });
    rows = [...m.values()].map(g => ({ ...g, pct: g.rev ? Math.round(g.profit / g.rev * 1000) / 10 : 0 }));
  }
  return rows;
}
const cellOf = (r, k) => k === 'at' ? (typeof r.at === 'number' ? new Date(r.at).toLocaleString('vi-VN') : r.at) : k === 'ch' ? (r.ch ? chName(r.ch) : '') : r[k];
function reports() {
  const { esc, fmt } = L();
  const all = lineRows(L().S.orders), rows = reportRows(), tot = f => rows.reduce((a, r) => a + (r[f] || 0), 0);
  const groupBy = (f, lab) => { const m = {}; all.forEach(r => { const k = lab ? lab(r[f]) : r[f]; m[k] = m[k] || { rev: 0, profit: 0 }; m[k].rev += r.rev; m[k].profit += r.profit; }); return Object.entries(m).sort((a, b) => b[1].rev - a[1].rev); };
  const bars = (title, list) => { const mx = Math.max(1, ...list.map(x => x[1].rev)); return `<div class="box"><h3>${title}</h3>${list.slice(0, 6).map(([k, v]) => `<div class="hbar"><span>${esc(k || '—')}</span><div><i style="width:${v.rev / mx * 100}%"></i></div><b style="min-width:120px">${fmt(v.rev)}<br><span class="muted" style="font-weight:400">lãi ${v.rev ? Math.round(v.profit / v.rev * 100) : 0}%</span></b></div>`).join('') || '<p class="muted">Chưa có dữ liệu.</p>'}</div>`; };
  const money = ['rev', 'cogs', 'ship', 'fee', 'cost', 'profit'];
  shell('admin-reports', 'Báo cáo', `
  <div class="kpis">${[['Doanh thu', fmt(all.reduce((a, r) => a + r.rev, 0))], ['Giá vốn', fmt(all.reduce((a, r) => a + r.cogs, 0))], ['Phí giao + phí sàn', fmt(all.reduce((a, r) => a + r.ship + r.fee, 0))], ['Lợi nhuận', fmt(all.reduce((a, r) => a + r.profit, 0))]].map(([a, b]) => `<div><span class="muted">${a}</span><b>${b}</b><span class="muted">toàn bộ đơn hợp lệ</span></div>`).join('')}</div>
  <div class="adm-2">${bars('Theo kênh bán', groupBy('ch', chName))}${bars('Theo danh mục', groupBy('cat'))}</div>
  <div class="adm-2">${bars('Theo thương hiệu', groupBy('brand'))}${bars('Sản phẩm bán chạy', groupBy('name'))}</div>
  <div class="box"><h3>Xuất báo cáo doanh thu</h3><div class="fg four"><label class="fl">Từ ngày<input type="date" data-r="from" value="${REP.from}"></label><label class="fl">Đến ngày<input type="date" data-r="to" value="${REP.to}"></label>
    <label class="fl">Gộp theo<select data-r="group">${[['none', 'Từng dòng sản phẩm'], ['day', 'Ngày'], ['month', 'Tháng'], ['sku', 'SKU'], ['cat', 'Danh mục'], ['brand', 'Thương hiệu'], ['ch', 'Kênh bán']].map(([v, t]) => `<option value="${v}" ${v === REP.group ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="fl">Kênh<select data-r="ch"><option value="">Tất cả kênh</option>${CHANNELS.map(c => `<option value="${c.id}" ${c.id === REP.ch ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
    <h4>Chọn cột</h4><div class="chips">${REP_COLS.map(([k, t]) => `<label class="chip"><input type="checkbox" data-col="${k}" ${REP.cols.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
    <div class="scroll" style="margin-top:14px;max-height:420px"><table class="tb"><tr>${REP.cols.map(k => `<th>${REP_COLS.find(c => c[0] === k)[1]}</th>`).join('')}</tr>${rows.slice(0, 100).map(r => `<tr>${REP.cols.map(k => `<td>${money.includes(k) ? fmt(r[k] || 0) : k === 'pct' ? r.pct + '%' : esc(cellOf(r, k) ?? '')}</td>`).join('')}</tr>`).join('')}
    <tr>${REP.cols.map((k, i) => `<td><b>${i === 0 ? 'Tổng' : money.includes(k) ? fmt(tot(k)) : k === 'qty' ? tot('qty') : k === 'pct' ? (tot('rev') ? Math.round(tot('profit') / tot('rev') * 1000) / 10 : 0) + '%' : ''}</b></td>`).join('')}</tr></table></div>
    <p class="muted">${rows.length} dòng${rows.length > 100 ? ', bảng hiện 100 dòng đầu, file xuất có đủ' : ''}. Không tính đơn huỷ, đơn hoàn. Phí giao hàng shop trả = phí hãng tính trừ phần khách trả.</p>
    <button class="btn" id="expRep">Xuất file Excel (CSV)</button></div>
  ${trafficBox()}`);
  const app = L().app;
  app.onchange = e => { const t = e.target; if (t.dataset.r) { REP[t.dataset.r] = t.value; reports(); } if (t.dataset.col) { REP.cols = REP_COLS.map(c => c[0]).filter(k => k === t.dataset.col ? t.checked : REP.cols.includes(k)); reports(); } };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'expRep') download(`bao-cao-doanh-thu${REP.from ? '-' + REP.from : ''}${REP.to ? '-' + REP.to : ''}.csv`, [REP.cols.map(k => REP_COLS.find(c => c[0] === k)[1]), ...rows.map(r => REP.cols.map(k => cellOf(r, k) ?? ''))].map(r => r.map(csvCell).join(',')).join('\n'));
    if (b.id === 'cpDl') navigator.clipboard.writeText(L().$('#dlOut').value).then(() => L().toast('Đã sao chép'), () => { L().$('#dlOut').select(); L().toast('Bấm Ctrl+C để sao chép'); });
    if (b.id === 'saveTr') { SETTINGS.ga4 = L().$('#ga4').value.trim(); SETTINGS.gsc = L().$('#gsc').value.trim(); commit('Đã lưu'); }
    if (b.hasAttribute('data-mclose')) L().$('#modal').hidden = true;
  };
}
// Lưu lượng truy cập: dữ liệu thật đến từ Google Analytics 4 (nguồn, trang) và Google Search Console (từ khoá). Bảng dưới là dữ liệu mẫu.
function trafficBox() {
  const { esc } = L();
  const src = [['Google tìm kiếm', 4120], ['Facebook', 2380], ['Truy cập trực tiếp', 1460], ['TikTok', 980], ['Zalo', 410]], pages = [['Trang chủ', 3900], ['Túi đeo chéo', 1850], ['Túi đeo chéo Mini Pop', 1210], ['Blog: 5 cách phối túi đeo chéo', 760], ['Khuyến mãi', 690]], kw = [['túi đeo chéo nữ', 820, 18, 6.2], ['túi xách nữ màu cam', 410, 33, 4.1], ['túi tote đi học', 300, 21, 8.5], ['lucia nest', 260, 42, 1.0], ['cách phối túi đeo chéo', 190, 15, 5.3]];
  const mx = a => Math.max(...a.map(x => x[1]));
  return `<div class="box"><div class="row"><h3>Lưu lượng truy cập website</h3><span class="pay-b">Dữ liệu mẫu</span></div>
  <div class="adm-2"><div><h4>Nguồn truy cập (30 ngày)</h4>${src.map(([k, v]) => `<div class="hbar"><span>${k}</span><div><i style="width:${v / mx(src) * 100}%"></i></div><b>${v}</b></div>`).join('')}
  <h4>Trang được xem nhiều</h4>${pages.map(([k, v]) => `<div class="hbar"><span>${k}</span><div><i style="width:${v / mx(pages) * 100}%"></i></div><b>${v}</b></div>`).join('')}</div>
  <div><h4>Từ khoá trên Google</h4><table class="tb"><tr><th>Từ khoá</th><th>Lượt bấm</th><th>CTR</th><th>Vị trí</th></tr>${kw.map(([k, c, ctr, pos]) => `<tr><td>${k}</td><td>${c}</td><td>${ctr}%</td><td>${pos}</td></tr>`).join('')}</table>
  <h4>Kết nối dữ liệu thật</h4><div class="fg"><label class="fl f">Google Analytics 4 · Measurement ID<input id="ga4" value="${esc(SETTINGS.ga4 || '')}" placeholder="G-XXXXXXXXXX"></label><label class="fl f">Google Search Console · tên miền đã xác minh<input id="gsc" value="${esc(SETTINGS.gsc || '')}" placeholder="ten-mien-cua-ban.vn"></label></div>
  <button class="btn ghost sm" id="saveTr" style="margin-top:10px">Lưu</button>
  <p class="muted">GA4 cho biết khách đến từ đâu, xem trang nào. Search Console cho biết khách gõ từ khoá gì trên Google. Có Measurement ID, web tự gắn mã GA4 khi chạy trên tên miền thật. Bảng số liệu sẽ lấy qua API của Google khi làm backend.</p></div></div></div>`;
}

// ---------- Blog ----------
let BE = null;
function blogList() {
  const { esc, postCover } = L();
  shell('admin-blog', 'Blog', `<div class="scroll"><table class="tb"><tr><th></th><th>Bài viết</th><th>Ngày</th><th>Trạng thái</th><th></th></tr>
  ${[...BLOG].sort((a, b) => b.at.localeCompare(a.at)).map(b => `<tr><td class="th">${postCover(b)}</td><td><a class="lnk" href="#admin-blog-${b.id}"><b>${esc(b.title)}</b></a><br><span class="muted">${esc(b.tags.join(', '))}</span></td><td>${b.at}</td><td>${b.published ? '<span class="pay-b paid">Đã đăng</span>' : '<span class="pay-b">Bản nháp</span>'}</td><td class="nowrap"><a class="lnk" href="#admin-blog-${b.id}">Sửa</a>${b.published ? ` · <a class="lnk" href="#blog-${b.slug}">Xem</a>` : ''}</td></tr>`).join('')}</table></div>`,
  '<a class="btn sm" href="#admin-blog-new">+ Viết bài mới</a>');
}
function blogEditor(id) {
  const { esc, postCover, clip } = L();
  if (!BE || BE._for !== id) { const src = id === 'new' ? { id: '', slug: '', title: '', tags: [], at: new Date().toLocaleDateString('sv'), author: SETTINGS.shopName, published: false, cover: { shape: 'tote', color: 'Cam san hô' }, products: [], excerpt: '', body: '## Tiêu đề mục\nNội dung đoạn văn.' } : BLOG.find(b => b.id === id); if (!src) { location.hash = 'admin-blog'; return; } BE = JSON.parse(JSON.stringify(src)); BE._for = id; }
  const b = BE, shapes = [...new Set(CATS.map(c => c.shape))];
  shell('admin-blog', id === 'new' ? 'Viết bài mới' : 'Sửa bài viết', `<p class="crumb" style="padding:0 0 12px"><a href="#admin-blog">← Danh sách bài viết</a></p>
  <div class="adm-2 wide"><div><div class="box"><div class="fg">
    <label class="fl f">Tiêu đề<input data-b="title" value="${esc(b.title)}"></label>
    <label class="fl f">Tóm tắt (hiện ở danh sách và đầu bài)<textarea data-b="excerpt" rows="2">${esc(b.excerpt)}</textarea></label>
    <label class="fl f">Nội dung<textarea data-b="body" rows="16">${esc(b.body)}</textarea></label></div>
    <p class="muted">Viết mỗi đoạn cách nhau một dòng trống. Dòng bắt đầu bằng "## " là tiêu đề mục (thẻ H2, tốt cho SEO).</p></div>
    <div class="box"><h3>Sản phẩm gắn trong bài</h3><div class="chips">${PRODUCTS.map(p => `<label class="chip"><input type="checkbox" data-bp="${p.id}" ${b.products.includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}</div></div></div>
  <div><div class="box"><h3>Ảnh bìa</h3><div class="pimg" style="aspect-ratio:4/3">${postCover(b, 1)}</div>
    <div class="fg" style="margin-top:10px"><label class="fl">Hình minh hoạ<select data-cv="shape">${shapes.map(s => `<option ${s === b.cover.shape ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="fl">Màu<select data-cv="color">${Object.keys(COLORS).map(c => `<option ${c === b.cover.color ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
    <label class="btn ghost sm" style="margin-top:10px">Tải ảnh bìa<input type="file" accept="image/*" id="bimg" hidden></label>${b.img ? ' <button class="lnk" id="brm">Bỏ ảnh</button>' : ''}</div>
    <div class="box"><h3>Thông tin</h3><div class="fg"><label class="fl">Ngày đăng<input type="date" data-b="at" value="${b.at}"></label><label class="fl">Chủ đề (cách nhau dấu phẩy)<input data-b="tags" value="${esc(b.tags.join(', '))}"></label>
      <label class="tg f"><input type="checkbox" data-b="published" ${b.published ? 'checked' : ''}> Đăng công khai</label></div></div>
    <div class="box"><h3>SEO</h3>${seoBox(b.seoTitle || b.title || 'Tiêu đề bài viết', b.seoDesc || clip(b.excerpt, 160), 'blog/' + (b.slug || slugify(b.title)))}
      <div class="fg" style="margin-top:12px"><label class="fl f">Tiêu đề SEO<input data-b="seoTitle" value="${esc(b.seoTitle || '')}" placeholder="Để trống sẽ dùng tiêu đề bài"></label><label class="fl f">Mô tả SEO<textarea data-b="seoDesc" rows="2" placeholder="Để trống sẽ dùng tóm tắt">${esc(b.seoDesc || '')}</textarea></label><label class="fl f">Đường dẫn<input data-b="slug" value="${esc(b.slug)}" placeholder="${esc(slugify(b.title))}"></label></div>
      ${seoChecks([[b.title.length >= 20 && b.title.length <= 70, 'Tiêu đề 20–70 ký tự'], [(b.seoDesc || b.excerpt).length >= 70, 'Mô tả từ 70 ký tự'], [(b.body.match(/^## /gm) || []).length >= 2, 'Có ít nhất 2 tiêu đề mục (H2)'], [b.body.length >= 600, 'Bài dài trên 600 ký tự'], [b.products.length > 0, 'Có gắn sản phẩm để dẫn khách đi mua']])}</div>
    <div class="box save"><button class="btn" id="saveB" style="width:100%">Lưu bài viết</button>${id !== 'new' ? `<button class="lnk bad" id="delB" style="margin-top:12px">${b._del ? 'Bấm lần nữa để xoá hẳn' : 'Xoá bài viết'}</button>` : ''}</div></div></div>`);
  const app = L().app, again = () => { const y = scrollY; blogEditor(id); scrollTo(0, y); };
  app.oninput = e => { const t = e.target; if (t.dataset.b && t.type !== 'checkbox') b[t.dataset.b] = t.dataset.b === 'tags' ? t.value.split(',').map(s => s.trim()).filter(Boolean) : t.value; };
  app.onchange = async e => {
    const t = e.target;
    if (t.dataset.b === 'published') b.published = t.checked;
    if (t.dataset.bp) b.products = t.checked ? [...b.products, t.dataset.bp] : b.products.filter(x => x !== t.dataset.bp);
    if (t.dataset.cv) { b.cover[t.dataset.cv] = t.value; again(); }
    if (t.id === 'bimg' && t.files[0]) { b.img = await resizeImg(t.files[0]); again(); }
  };
  app.onclick = e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.id === 'brm') { delete b.img; again(); }
    if (x.id === 'saveB') {
      if (!b.title.trim()) return L().toast('Nhập tiêu đề');
      b.slug = slugify(b.slug || b.title);
      if (BLOG.some(o => o.slug === b.slug && o.id !== b.id)) b.slug += '-' + Date.now().toString(36).slice(-4);
      const out = JSON.parse(JSON.stringify(b)); delete out._for; delete out._del;
      if (id === 'new') { out.id = 'b' + Date.now().toString(36); BLOG.unshift(out); } else BLOG[BLOG.findIndex(o => o.id === id)] = out;
      BE = null; commit('Đã lưu bài viết'); if (id === 'new') location.hash = 'admin-blog-' + out.id; else blogEditor(id);
    }
    if (x.id === 'delB') { if (!b._del) { b._del = true; again(); return; } BLOG.splice(BLOG.findIndex(o => o.id === id), 1); BE = null; commit('Đã xoá bài viết'); location.hash = 'admin-blog'; }
  };
}

// ---------- SEO ----------
function seoPage() {
  const { esc, cleanPath } = L();
  const D = SEO.domain.replace(/\/$/, ''), urls = ['home', ...CATS.map(c => 'c-' + c.slug), ...PRODUCTS.map(p => 'p-' + p.slug), ...Object.keys(PAGES).map(k => 'page-' + k), 'blog', ...BLOG.filter(b => b.published).map(b => 'blog-' + b.slug)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${D}${cleanPath(u)}</loc></url>`).join('\n')}\n</urlset>`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /thanh-toan\nDisallow: /tai-khoan\nSitemap: ${D}/sitemap.xml`;
  shell('admin-seo', 'SEO', `
  <div class="adm-2"><div class="box"><h3>Toàn trang</h3><div class="fg"><label class="fl f">Tên miền (khi mua xong thì điền vào)<input data-g="domain" value="${esc(SEO.domain)}"></label>
    <label class="fl f">Tiêu đề trang chủ <span class="cnt">${SEO.siteTitle.length}/60</span><input data-g="siteTitle" value="${esc(SEO.siteTitle)}"></label>
    <label class="fl f">Mô tả trang chủ <span class="cnt">${SEO.siteDesc.length}/160</span><textarea data-g="siteDesc" rows="3">${esc(SEO.siteDesc)}</textarea></label></div></div>
  <div class="box"><h3>Xem trước trên Google</h3>${seoBox(SEO.siteTitle.replace(' | ' + SETTINGS.shopName, ''), SEO.siteDesc, '')}
    <h4>Web đã tự làm</h4>${seoChecks([[1, 'Tiêu đề và mô tả riêng cho từng trang'], [1, 'Thẻ Open Graph khi chia sẻ lên Facebook, Zalo'], [1, 'Dữ liệu có cấu trúc: Product (giá, tồn kho, sao đánh giá), BreadcrumbList, BlogPosting, Organization'], [1, 'Thẻ canonical chống trùng lặp, noindex cho giỏ hàng và thanh toán'], [1, 'Ảnh có mô tả (alt) theo tên sản phẩm và màu'], [1, 'Mỗi trang một thẻ H1, bài blog có H2']])}
    <h4>Cần làm ở giai đoạn backend</h4>${seoChecks([[0, 'Đường dẫn sạch như /san-pham/ten-tui (bản thử đang dùng #)'], [0, 'Render sẵn trên máy chủ để Google đọc nhanh'], [0, 'Gửi sitemap lên Google Search Console']])}</div></div>
  <div class="box"><h3>Danh mục</h3><p class="muted">Đoạn giới thiệu hiện ngay dưới tên danh mục, giúp Google hiểu trang này bán gì.</p>
  ${CATS.map((c, i) => `<div class="slide-ed" style="grid-template-columns:160px minmax(0,1fr)"><b>${esc(c.name)}<br><span class="muted">${esc(cleanPath('c-' + c.slug))}</span></b><div class="fg"><label class="fl f">Đoạn giới thiệu<textarea data-ci="${i}" data-f="intro" rows="2">${esc(c.intro || '')}</textarea></label><label class="fl">Tiêu đề SEO<input data-ci="${i}" data-f="seoTitle" value="${esc(c.seoTitle || '')}" placeholder="${esc(c.name)} chính hãng, giá tốt"></label><label class="fl">Mô tả SEO<input data-ci="${i}" data-f="seoDesc" value="${esc(c.seoDesc || '')}" placeholder="Để trống sẽ dùng đoạn giới thiệu"></label></div></div>`).join('')}</div>
  <div class="box"><h3>Trang nội dung</h3>${Object.entries(PAGES).map(([k, pg]) => `<div class="slide-ed" style="grid-template-columns:160px minmax(0,1fr)"><b>${esc(pg[0])}<br><span class="muted">${esc(cleanPath('page-' + k))}</span></b><div class="fg"><label class="fl">Tiêu đề SEO<input data-pk="${k}" data-i="2" value="${esc(pg[2] || '')}" placeholder="${esc(pg[0])}"></label><label class="fl">Mô tả SEO<input data-pk="${k}" data-i="3" value="${esc(pg[3] || '')}" placeholder="Để trống sẽ lấy từ nội dung"></label></div></div>`).join('')}</div>
  <div class="box"><h3>Sản phẩm cần bổ sung SEO</h3><div class="scroll"><table class="tb"><tr><th>Sản phẩm</th><th>Điểm</th><th></th></tr>${[...PRODUCTS].sort((a, b) => prodScore(a) - prodScore(b)).slice(0, 10).map(p => `<tr><td>${esc(p.name)}</td><td><b class="${prodScore(p) < 3 ? 'warn' : ''}">${prodScore(p)}/4</b></td><td><a class="lnk" href="#admin-product-${p.id}">Sửa SEO</a></td></tr>`).join('')}</table></div></div>
  <button class="btn" id="saveSeo">Lưu SEO</button>
  <div class="adm-2" style="margin-top:20px"><div class="box"><h3>sitemap.xml</h3><textarea rows="8" readonly id="sm">${esc(sitemap)}</textarea><button class="btn ghost sm" data-copy="sm">Sao chép</button></div><div class="box"><h3>robots.txt</h3><textarea rows="8" readonly id="rb">${esc(robots)}</textarea><button class="btn ghost sm" data-copy="rb">Sao chép</button></div></div>`);
  const app = L().app;
  app.oninput = e => { const t = e.target; if (t.dataset.g) SEO[t.dataset.g] = t.value; if (t.dataset.ci) CATS[+t.dataset.ci][t.dataset.f] = t.value; if (t.dataset.pk) PAGES[t.dataset.pk][+t.dataset.i] = t.value; };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'saveSeo') { commit('Đã lưu SEO'); seoPage(); }
    if (b.dataset.copy) navigator.clipboard.writeText(L().$('#' + b.dataset.copy).value).then(() => L().toast('Đã sao chép'), () => { L().$('#' + b.dataset.copy).select(); L().toast('Bấm Ctrl+C để sao chép'); });
  };
}

// Video, Đăng bài tải dữ liệu xong mới vẽ. Nếu lúc đó người dùng đã sang mục khác thì bỏ, không vẽ đè lên mục mới.
const STALE = new Error('Đã chuyển sang mục khác');
function run(render, h, exact) {
  const draw = (active, ...rest) => { if (location.hash.slice(1) !== h || (exact && active !== h)) throw STALE; shell(active, ...rest); };
  Promise.resolve(render(h, { shell: draw, modal, badge })).catch(e => { if (e !== STALE) throw e; });
}
let STATUS_;
window.renderAdmin = h => {
  STATUS_ = L().STATUS;
  // Lần đầu mở #admin: vào lại cụm dùng lần trước
  if (!opened && h === 'admin' && nav.g !== 'sale') { h = lastIn(GROUPS.find(g => g[0] === nav.g)); history.replaceState(null, '', '#' + h); }
  opened = true;
  if (h !== 'admin-settings') resetArm = false;
  if (h === 'admin') dash();
  else if (h === 'admin-orders') orders();
  else if (h === 'admin-products') { E = null; products(); }
  else if (h.startsWith('admin-product-')) editor(h.slice(14));
  else if (h === 'admin-coupons') coupons();
  else if (h === 'admin-theme') theme();
  else if (h === 'admin-pages') pages();
  else if (h === 'admin-settings') settings();
  else if (h.startsWith('admin-inventory')) inventory(h);
  else if (h === 'admin-categories') categories();
  else if (h === 'admin-channels') channels();
  else if (h === 'admin-reports') reports();
  else if (h === 'admin-order-new') newOrder();
  else if (h === 'admin-blog') { BE = null; blogList(); }
  else if (h.startsWith('admin-blog-')) blogEditor(h.slice(11));
  else if (h === 'admin-seo') seoPage();
  else if (h.startsWith('admin-viral') && window.renderViral) run(window.renderViral, h, true);
  else if (h.startsWith('admin-social') && window.renderSocial) run(window.renderSocial, h, true);
  else if (h.startsWith('admin-video') && window.renderVideo) run(window.renderVideo, h);
  else dash();
  document.title = 'Quản trị · Lucia Nest';
};
}
