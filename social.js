// Đăng bài mạng xã hội (Admin → Đăng bài): soạn bài, AI gợi ý nội dung + hashtag, đăng ngay hoặc hẹn giờ lên
// Facebook, Instagram, Threads, Pinterest, TikTok, YouTube.
// Trang này lưu bài vào Supabase (bảng social_posts, social_targets, bucket 'social'); hàm "social" trên máy chủ giữ token và đăng bài.
// Cần chạy supabase/social.sql và tạo hàm social một lần (xem README).
(() => {
const L = () => window.LN;
const C = () => window.Cloud || {};
const PL = {
  facebook: { n: 'Facebook', c: '#1877f2', max: 5000 }, instagram: { n: 'Instagram', c: '#d62976', max: 2200, tags: 5 }, threads: { n: 'Threads', c: '#444', max: 500, tags: 1 },
  tiktok: { n: 'TikTok', c: '#111', max: 2200, tags: 5 }, youtube: { n: 'YouTube', c: '#e00', max: 2500, title: 100 }, pinterest: { n: 'Pinterest', c: '#bd081c', max: 500, title: 100 },
  shopee: { n: 'Shopee Video', c: '#ee4d2d', max: 150, tags: 5, manual: 1 } // không có API cho người chỉ làm affiliate: web soạn sẵn, bạn đăng trong app
};
const KEYS = Object.keys(PL), NET = KEYS.filter(p => !PL[p].manual);
const TABS = [['admin-social', 'Soạn bài'], ['admin-social-posts', 'Lịch và bài đã đăng'], ['admin-social-accounts', 'Kết nối trang']];
const TONES = ['Thân thiện, vui vẻ', 'Sang, tối giản', 'Hài hước, bắt trend', 'Kể chuyện nhẹ nhàng', 'Chốt đơn, khuyến mãi'];
const ST = { cho: ['Chờ đăng', ''], chay: ['Đang đăng', ''], xong: ['Đã đăng', 'paid'], can_app: ['Chờ bạn bấm đăng', ''], loi: ['Lỗi', 'unpaid'] };
const MB = 1048576, MAX_FILE = 49 * MB;
const BUNNY = window.LUCIA_BUNNY || 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/dist/bundles/mediabunny.min.mjs';
const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');

let shop = {}, SQ = { q: '', list: null };
let K = null, accs = null, fails = 0, boards = null, busy = '', cur = 'facebook', pollT = null;
const blank = () => ({ id: null, name: '', media: [], on: null, content: {}, options: { privacy: 'public', board: '', link: '', aff: null, tt: '' }, product: '', note: '', tone: TONES[0], subs: '', hooks: [], by: '', at: '', saved: [] });
let D = blank();

// ---------- tiện ích ----------
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('lucia_social_' + k); localStorage.setItem('lucia_social_' + k, v); } catch (e) { return null; } };
const slots = () => { const a = [...new Set((pref('slots') || '11:30, 19:30, 21:00').match(/\b([01]?\d|2[0-3]):[0-5]\d\b/g) || [])].map(x => x.padStart(5, '0')).sort(); return a.length ? a : ['19:30']; };
const defaultOn = () => { if (!D.on) D.on = NET.filter(p => accs[p].connected); if (!D.on.length && !D.id) D.on = ['facebook', 'instagram']; };
const esc = s => L().esc(s);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const here = h => location.hash === '#' + h;
const tagList = s => String(s || '').split(/[\s,#]+/).map(x => x.trim()).filter(Boolean).filter((x, i, a) => a.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i);
const cont = p => D.content[p] || (D.content[p] = { title: '', text: '', tags: [] });
const full = (p, c) => (c.text || '').trim() + (c.tags && c.tags.length && p !== 'threads' ? '\n\n' + c.tags.map(t => '#' + t).join(' ') : '');
const len = (p, s) => p === 'threads' ? [...s].reduce((a, ch) => a + (/\p{Extended_Pictographic}/u.test(ch) ? new TextEncoder().encode(ch).length : 1), 0) : s.length;
const fmtD = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const when = t => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
const localInput = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
function nice(e) {
  const m = String(e && e.message || e);
  if (/already_running/.test(m)) return 'Bài này đã bắt đầu đăng nên không sửa được nữa';
  if (/social_|PGRST20|does not exist|schema cache|Bucket not found/i.test(m)) return 'Chưa tạo bảng Đăng bài: chạy file supabase/social.sql trên Supabase (xem README)';
  return m.slice(0, 300);
}
async function fn(body) {
  try { return await C().fn('social', body); } catch (e) {
    if (e.status === 404) throw Object.assign(new Error('Chưa cài hàm "social" trên Supabase'), { setup: true });
    if (/failed to fetch|networkerror|load failed/i.test(e.message)) throw Object.assign(new Error('Không gọi được hàm "social". Kiểm tra mạng, hoặc hàm chưa được cài trên Supabase'), { setup: true });
    throw e;
  }
}
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh')); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.src = src; });
const jpeg = (c, q = 0.9) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Không tạo được ảnh')), 'image/jpeg', q));
function canvas(src, w, h, side, pad) { // vẽ lại ảnh, cạnh dài tối đa `side`; pad = tỉ lệ khung muốn thêm viền
  const k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas'), iw = Math.round(w * k), ih = Math.round(h * k);
  c.width = iw; c.height = ih;
  if (pad) { if (iw / ih < pad) c.width = Math.round(ih * pad); else c.height = Math.round(iw / pad); }
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, Math.round((c.width - iw) / 2), Math.round((c.height - ih) / 2), iw, ih);
  return c;
}
async function openVideo(blob) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(blob);
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('Trình duyệt không mở được video này')); });
  if (!isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(ok => { v.ondurationchange = () => isFinite(v.duration) && ok(); setTimeout(ok, 3000); }); }
  return v;
}
async function frameAt(v, t, side) {
  await new Promise(ok => { v.onseeked = ok; v.currentTime = Math.max(0.01, t); setTimeout(ok, 4000); });
  return canvas(v, v.videoWidth, v.videoHeight, side);
}
const closeVideo = v => { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); };

// ---------- ảnh và video ----------
// Các trang cần MP4 (H.264 + AAC) thường. Video từ Studio là MP4 dạng quay trực tiếp hoặc WebM nên phải đóng gói lại, quá 49 MB thì nén bớt.
async function toMp4(file, dur, onProg) {
  const M = await import(BUNNY), input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const video = { codec: 'avc' }, audio = { codec: 'aac' };
  if (file.size > MAX_FILE) {
    const rate = Math.floor(44 * MB * 8 / dur - 130000);
    if (rate < 700000) throw Object.assign(new Error('Video quá dài so với giới hạn 50 MB của Supabase gói miễn phí. Hãy cắt ngắn bớt'), { stop: true });
    video.bitrate = rate; video.forceTranscode = true; audio.bitrate = 128000;
  }
  const conv = await M.Conversion.init({ input, output, video, audio });
  if (!conv.isValid || conv.discardedTracks.some(t => t.track.type === 'video' || t.track.type === 'audio')) throw new Error('Trình duyệt này không chuyển được video sang MP4');
  conv.onProgress = p => onProg(p); await conv.execute();
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}
async function addVideo(file, name) {
  let v = await openVideo(file), dur = v.duration, out = file, warn = '';
  if (!v.videoWidth) { closeVideo(v); throw new Error('Không đọc được hình của video'); }
  try { setBusy('Đang chuẩn bị video...'); out = await toMp4(file, dur, p => setBusy(`Đang chuẩn bị video... ${Math.round(p * 100)}%`)); } catch (e) {
    console.warn(e);
    if (e.stop || file.size > MAX_FILE || !/mp4/.test(file.type)) { closeVideo(v); throw e.stop ? e : new Error('Không chuyển được video sang MP4 dưới 50 MB. Hãy dùng Chrome hoặc Edge bản mới trên máy tính'); }
    warn = 'Chưa chuẩn hoá được video này, có thể một số trang không nhận';
  }
  const c = await frameAt(v, Math.min(1, dur / 3), 1080), cover = await jpeg(c), thumb = canvas(c, c.width, c.height, 160).toDataURL('image/jpeg', 0.7);
  D.media = [{ type: 'video', file: out, cover, thumb, w: v.videoWidth, h: v.videoHeight, dur, size: out.size, warn, url: URL.createObjectURL(out) }];
  closeVideo(v); if (!D.name) D.name = (name || file.name || '').replace(/\.[^.]+$/, '').slice(0, 80);
}
async function addImage(src, pad) {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src), i = await loadImg(url), c = canvas(i, i.naturalWidth || 800, i.naturalHeight || 960, 1440, pad), file = await jpeg(c);
  if (typeof src !== 'string') URL.revokeObjectURL(url);
  return { type: 'image', file, w: c.width, h: c.height, dur: 0, size: file.size, thumb: canvas(c, c.width, c.height, 160).toDataURL('image/jpeg', 0.7), url: URL.createObjectURL(file) };
}
async function addFiles(files) {
  files = [...files]; if (!files.length) return;
  const vids = files.filter(f => /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name)), imgs = files.filter(f => /^image\//.test(f.type));
  if (!vids.length && !imgs.length) return L().toast('Chọn file ảnh hoặc video');
  await guard(async () => {
    if (vids.length) { await addVideo(vids[0]); if (files.length > 1) L().toast('Mỗi bài đăng 1 video, hoặc tối đa 10 ảnh. Đã lấy video đầu tiên'); return; }
    if (D.media[0] && D.media[0].type === 'video') D.media = [];
    const room = 10 - D.media.length; if (imgs.length > room) L().toast('Mỗi bài tối đa 10 ảnh');
    for (const f of imgs.slice(0, room)) { setBusy('Đang xử lý ảnh...'); D.media.push(await addImage(f)); }
  });
}
async function guard(f) { // chạy một việc lâu, khoá nút và báo lỗi
  if (busy) return; busy = 'Đang xử lý...';
  try { await f(); } catch (e) { console.warn(e); L().toast(nice(e)); } finally { busy = ''; if (here('admin-social')) paint(); }
}
function setBusy(m) { busy = m; const el = document.getElementById('sBusy'); if (el) { el.textContent = m; el.hidden = false; } }
const igBad = m => m.type === 'image' && (m.w / m.h < 0.795 || m.w / m.h > 1.92);

// Studio Video gọi hàm này: lấy video đã xuất đưa thẳng vào bài mới
window.socialFromVideo = async id => {
  if (busy) return L().toast('Đang xử lý một file khác, chờ chút nhé');
  const p = (await window.videoExports()).find(x => x.id === id), f = p && await window.videoExportFile(id);
  if (!f) return L().toast('Không tìm thấy video đã xuất');
  if (D.id) D = blank();
  if (location.hash !== '#admin-social') location.hash = 'admin-social';
  await guard(async () => { D.subs = p.subs; D.name = p.name; await addVideo(f, p.name); });
  await autoWrite();
};

// ---------- link Shopee affiliate ----------
// Có App ID + mã bí mật Open API thì tìm ngay trong web; chưa có thì mở trang Shopee Affiliate
// cho bạn tìm, bấm Get Link rồi dán về. Dán link sản phẩm thường thì web tự đổi thành link affiliate bằng Affiliate ID.
const AFF_IN = ['facebook', 'threads', 'youtube', 'instagram']; // ghi link vào nội dung; Pinterest dùng ô link riêng, Shopee Video gắn thẳng sản phẩm, TikTok dùng giỏ hàng TikTok Shop
const NO_TAP = ['instagram']; // link trong bài không bấm được nên chỉ thêm sang trang cá nhân
const ttItem = s => { const u = (s.match(/https:\/\/[^\s"'<>]+/) || [])[0]; return u ? `<a class="lnk" href="${esc(u)}" target="_blank" rel="noopener">Mở sản phẩm gắn giỏ hàng ↗</a>` : `<span class="muted">Gắn giỏ hàng: ${esc(s)}</span>`; };
const affLine = (p, a) => (NO_TAP.includes(p) ? 'Link mua trên Shopee ở trang cá nhân (link tiếp thị liên kết): ' : 'Mua trên Shopee (link tiếp thị liên kết): ') + a.url;
const noAff = (t, a) => a ? String(t || '').split('\n').filter(l => !l.includes(a.url)).join('\n').trimEnd() : String(t || '');
const withAff = (p, t) => { const a = D.options.aff, x = noAff(t, a); return a && x.trim() && AFF_IN.includes(p) ? x + '\n\n' + affLine(p, a) : x; };
function setAff(a) {
  const old = D.options.aff; Object.values(D.content).forEach(c => { c.text = noAff(c.text, old); });
  if (!D.options.link || (old && D.options.link === old.url)) D.options.link = a ? a.url : '';
  D.options.aff = a; Object.keys(D.content).forEach(p => { D.content[p].text = withAff(p, D.content[p].text); });
}
function readShopee(raw) { // nhận link trên thanh địa chỉ, hoặc link affiliate tạo sẵn bên Shopee
  const m = String(raw).match(/https?:\/\/\S+/), bad = m => { throw new Error(m); };
  let u; try { u = new URL(m ? m[0] : 'https://' + String(raw).trim()); } catch (e) { bad('Dán link sản phẩm Shopee vào nhé'); }
  if (u.hostname === 's.shopee.vn' || u.hostname === 'shope.ee') return { url: 'https://' + u.hostname + u.pathname + u.search, name: SQ.q.trim() || 'Sản phẩm Shopee' };
  if (/(^|\.)shp\.ee$/.test(u.hostname)) bad('Link chia sẻ này không đổi được. Mở nó ra rồi chép link trên thanh địa chỉ nhé');
  if (!/^(www\.)?shopee\.vn$/.test(u.hostname)) bad('Đây không phải link Shopee Việt Nam');
  const id = u.pathname.match(/-i\.(\d+)\.(\d+)/) || u.pathname.match(/^\/[\w-]+\/(\d+)\/(\d+)\/?$/); if (!id) bad('Link này không phải trang của một sản phẩm. Mở sản phẩm ra rồi chép link nhé');
  let name = ''; if (/-i\.\d/.test(u.pathname)) try { name = decodeURIComponent(u.pathname.slice(1)).replace(/-i\.\d.*$/, '').replace(/-+/g, ' ').trim(); } catch (e) { /* tên lạ thì dùng chữ đã tìm */ }
  return { page: `https://shopee.vn/product/${id[1]}/${id[2]}`, name: name || SQ.q.trim() || 'Sản phẩm Shopee' };
}
function pasteShopee(raw) {
  let x; try { x = readShopee(raw); } catch (e) { return L().toast(e.message); }
  const done = () => { setAff({ name: x.name.slice(0, 150), url: x.url || `https://s.shopee.vn/an_redir?origin_link=${encodeURIComponent(x.page)}&affiliate_id=${shop.aff_id}` }); L().toast('Đã gắn link Shopee'); if (here('admin-social')) paint(); };
  if (x.url || shop.aff_id) done(); else shopSetup(done);
}
function findShopee(q) {
  SQ.q = q.trim(); if (!SQ.q) return L().toast('Gõ tên sản phẩm trước nhé');
  if (!shop.has_secret) { // trang Shopee Affiliate không nhận tên qua đường dẫn nên chép sẵn để bạn dán
    navigator.clipboard.writeText(SQ.q).then(() => L().toast('Đã chép tên sản phẩm, dán vào ô tìm bên Shopee')).catch(console.warn);
    return void window.open('https://affiliate.shopee.vn/offer/product_offer', '_blank', 'noopener');
  }
  return guard(async () => { setBusy('Đang tìm trên Shopee...'); SQ.list = (await fn({ task: 'shopee_search', q: SQ.q })).items; if (!SQ.list.length) L().toast('Shopee không có sản phẩm affiliate nào khớp, thử tên khác nhé'); });
}
function shopSetup(next) {
  const { $, toast } = L();
  K.modal(`<h2>Cài đặt Shopee Affiliate</h2><p>Affiliate ID giúp web đổi link sản phẩm thường thành link affiliate của bạn. Mở <a class="lnk" href="https://affiliate.shopee.vn/account_setting" target="_blank" rel="noopener">Account Setting trên Shopee Affiliate ↗</a> rồi chép dãy số ở dòng Affiliate ID.</p>
  <form id="fShop"><div class="fg"><label class="fl" style="grid-column:1/-1">Affiliate ID<input name="aff" value="${esc(shop.aff_id || '')}" autocomplete="off" placeholder="vd: 17312345678" required></label>
  <label class="fl">App ID (nếu có)<input name="id" value="${esc(shop.app_id || '')}" autocomplete="off"></label>
  <label class="fl">Mã bí mật của app (nếu có)<input name="secret" type="password" autocomplete="new-password" placeholder="${shop.has_secret ? 'Đã lưu, để trống nếu không đổi' : ''}"></label></div>
  <p class="muted">Có App ID và mã bí mật (Shopee cấp ở mục <a class="lnk" href="https://affiliate.shopee.vn/open_api" target="_blank" rel="noopener">Open API ↗</a>) thì kết quả tìm kiếm hiện ngay trong web, kèm giá và hoa hồng.</p>
  <button class="btn">Lưu</button></form>`);
  $('#fShop').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements, b = e.target.querySelector('.btn'); b.disabled = true;
    try { shop = (await fn({ task: 'shopee_save', aff_id: f.aff.value, app_id: f.id.value, secret: f.secret.value })).shopee; $('#modal').hidden = true; toast('Đã lưu'); if (next) next(); else if (here('admin-social')) paint(); }
    catch (err) { toast(/bad_task/.test(err.message) ? 'Hàm "social" trên Supabase là bản cũ, hãy dán lại bản mới (xem README)' : nice(err)); b.disabled = false; }
  };
}
const vnd = n => Number(n).toLocaleString('vi-VN') + 'đ';
function shopBox() {
  const a = D.options.aff;
  return `<div class="box"><h3>2. Gắn link Shopee (không bắt buộc)</h3>
  ${a ? `<p><b>${esc(a.name)}</b><br><a class="lnk" href="${esc(/^https:\/\//.test(a.url) ? a.url : '#')}" target="_blank" rel="noopener">Mở thử link ↗</a> <button class="lnk" data-a="affdel">Bỏ link</button></p>` : ''}
  <form id="sFind" class="vrow" style="margin:0;align-items:end"><label class="fl" style="flex:1">Tên sản phẩm<input name="q" value="${esc(SQ.q)}" placeholder="vd: túi tote canvas" autocomplete="off"></label><button class="btn sm">Tìm trên Shopee</button></form>
  ${shop.has_secret && SQ.list && SQ.list.length ? `<div class="spick" style="margin-top:12px">${SQ.list.map((x, i) => `<button type="button" data-sp="${i}"><img src="${esc(x.img)}" alt="" referrerpolicy="no-referrer"><b>${esc(x.name.slice(0, 70))}</b><span>${vnd(x.price)}</span><span class="muted">Hoa hồng ${(x.rate * 100).toFixed(1).replace('.0', '')}% · đã bán ${x.sales}</span></button>`).join('')}</div>` : ''}
  <form id="sPaste" class="vrow" style="margin:10px 0 0;align-items:end"><label class="fl" style="flex:1">${shop.has_secret ? 'Hoặc dán link sản phẩm' : 'Bên Shopee: dán tên, bấm Search, chọn Get Link ở sản phẩm ưng ý, rồi dán link vào đây'}<input name="u" placeholder="https://s.shopee.vn/..." autocomplete="off"></label><button class="btn ghost sm">Gắn link</button></form>
  <p style="margin:10px 0 0"><button class="lnk" data-a="shopset">Cài đặt Shopee Affiliate</button></p></div>`;
}

// ---------- kiểm tra trước khi đăng ----------
function issues(p) {
  const c = cont(p), t = full(p, c), m = D.media, v = m[0] && m[0].type === 'video' ? m[0] : null, bad = [], warn = [], a = accs && accs[p];
  if (!a || !a.connected) bad.push('Chưa kết nối');
  else if (a.error) bad.push(a.error + ', hãy kết nối lại');
  if (len(p, t) > PL[p].max) (PL[p].manual ? warn : bad).push(`Nội dung dài quá ${PL[p].max} ký tự`);
  if (PL[p].tags && c.tags.length > PL[p].tags) (p === 'instagram' ? bad : warn).push(p === 'threads' ? 'Threads chỉ gắn hashtag đầu tiên làm chủ đề' : `${PL[p].n} chỉ cho ${PL[p].tags} hashtag`);
  if ((p === 'tiktok' || p === 'youtube' || p === 'shopee') && !v) bad.push('Cần video');
  if ((p === 'instagram' || p === 'pinterest') && !m.length) bad.push('Cần ảnh hoặc video');
  if ((p === 'facebook' || p === 'threads') && !m.length && !t) bad.push('Chưa có nội dung');
  if (p === 'instagram') { if (m.some(igBad)) bad.push('Ảnh quá dọc hoặc quá ngang so với khung Instagram, bấm "Thêm viền"'); if (v && (v.dur < 3 || v.dur > 900)) bad.push('Video phải dài 3 giây đến 15 phút'); }
  if (p === 'threads' && v && v.dur > 300) bad.push('Video dài quá 5 phút');
  if (p === 'tiktok') { if (v && v.dur > 600) bad.push('Video dài quá 10 phút'); if (!(D.options.tt || '').trim()) warn.push('Chưa ghi sản phẩm TikTok Shop để gắn giỏ hàng'); }
  if (p === 'pinterest') { if (!D.options.board) bad.push('Chưa chọn bảng'); if (!c.title.trim()) bad.push('Chưa có tiêu đề'); if (m.length > 5) warn.push('Chỉ lấy 5 ảnh đầu'); if (v && v.dur < 4) bad.push('Video phải dài từ 4 giây'); }
  if (p === 'youtube') { if (!c.title.trim()) bad.push('Chưa có tiêu đề'); if (v && (v.dur > 180 || v.w > v.h)) warn.push('Sẽ là video thường, không phải Shorts'); }
  if (PL[p].title && c.title.length > PL[p].title) bad.push('Tiêu đề dài quá 100 ký tự');
  const a2 = D.options.aff;
  if (p === 'shopee') { if (v && v.dur > 180) warn.push('Video dài quá 3 phút, Shopee có thể không nhận'); if (!a2) warn.push('Chưa chọn sản phẩm ở mục 2 để gắn vào video'); }
  if (a2 && AFF_IN.includes(p) && t && !t.includes(a2.url)) warn.push('Chưa có link Shopee trong bài');
  if (a2 && p === 'youtube' && v && v.dur <= 180 && v.w <= v.h) warn.push('Shorts không bấm được link trong mô tả');
  if (a2 && NO_TAP.includes(p)) warn.push('Link trong bài không bấm được, bạn nhớ dán link Shopee vào trang cá nhân');
  return { bad, warn };
}
const picked = () => KEYS.filter(p => D.on && D.on.includes(p));

// ---------- khung chung ----------
function page(h, title, body) {
  K.badge['admin-social-posts'] = fails;
  K.shell(h, title, body);
  const m = L().$('#modal'); m.onclick = e => { if (e.target === m || e.target.closest('[data-mclose]')) m.hidden = true; };
}
async function loadAccounts(clock) {
  const r = await fn({ task: 'accounts', clock: !!clock }); accs = {}; r.accounts.forEach(a => { accs[a.platform] = a; }); shop = r.shopee || {};
  accs.shopee = { platform: 'shopee', connected: true, name: 'bạn tự đăng trong app' };
  return r;
}
const dot = p => `<i class="sdot" style="background:${PL[p].c}"></i>`;

// ---------- Soạn bài ----------
function paint() {
  const { $, app, toast } = L(), y = scrollY, on = picked(), v = D.media[0] && D.media[0].type === 'video' ? D.media[0] : null;
  if (!on.includes(cur)) cur = on[0] || 'facebook';
  const none = !NET.some(p => accs[p].connected);
  page('admin-social', 'Soạn bài', `
  ${none ? '<div class="box note"><b>Chưa kết nối trang nào.</b> Bạn vẫn soạn và lưu nháp được. Để đăng thật, vào <a class="lnk" href="#admin-social-accounts">Kết nối trang</a>.</div>' : ''}
  <div class="adm-2"><div>
    <div class="box"><h3>1. Ảnh hoặc video</h3>
      ${D.media.length ? `<div class="smed">${D.media.map((m, i) => `<figure>${m.type === 'video' ? `<video src="${m.url}" controls playsinline></video>` : `<img src="${m.url}" alt="Ảnh ${i + 1}">`}
        <figcaption><span class="muted">${m.w}×${m.h}${m.dur ? ' · ' + fmtD(m.dur) : ''} · ${(m.size / MB).toFixed(1)} MB</span>${m.warn ? `<span class="warn">${esc(m.warn)}</span>` : ''}
        ${igBad(m) ? `<button class="lnk" data-pad="${i}">Thêm viền</button>` : ''}${m.type === 'image' && i ? `<button class="lnk" data-left="${i}">← Lên trước</button>` : ''}<button class="lnk" data-del="${i}">Bỏ</button></figcaption></figure>`).join('')}</div>` : ''}
      <p class="muted" id="sBusy" ${busy ? '' : 'hidden'}>${esc(busy)}</p>
      <div class="vrow" style="margin:0"><button class="btn sm" data-a="studio">Lấy video vừa edit</button>
      <label class="btn ghost sm">Tải ảnh, video lên<input type="file" id="sFile" accept="image/*,video/*" multiple hidden></label>
      <button class="btn ghost sm" data-a="prod">Lấy ảnh sản phẩm</button></div>
      <p class="muted">1 video hoặc tối đa 10 ảnh mỗi bài.</p></div>

    ${shopBox()}
    <div class="box"><h3>3. Nhờ AI viết nội dung</h3><div class="fg">
      <label class="fl">Sản phẩm<select data-d="product"><option value="">Không gắn sản phẩm</option>${PRODUCTS.map(p => `<option value="${esc(p.id)}" ${p.id === D.product ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label class="fl">Giọng văn<select data-d="tone">${TONES.map(t => `<option ${t === D.tone ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="fl" style="grid-column:1/-1">Ý bạn muốn nói (không bắt buộc)<textarea data-d="note" rows="2" placeholder="vd: mẫu mới về 3 màu, giảm 10% đến chủ nhật">${esc(D.note)}</textarea></label>
      <label class="fl" style="grid-column:1/-1">Chữ ký cuối bài (nhớ cho lần sau, trừ Threads và Pinterest)<textarea data-pref="sign" rows="2" placeholder="vd: Nhắn tin cho shop hoặc gọi 09xx xxx xxx">${esc(pref('sign') || '')}</textarea></label></div>
      <button class="btn" data-a="ai" style="margin-top:12px" ${busy ? 'disabled' : ''}>${Object.values(D.content).some(c => c.text) ? 'Viết lại nội dung + hashtag' : 'Gợi ý nội dung + hashtag'}</button>
      <p class="muted">AI xem hình, phụ đề và thông tin sản phẩm rồi viết riêng cho từng trang đã chọn. Hashtag do AI chọn theo hiểu biết chung, không phải số liệu trend theo ngày. Bạn đọc lại trước khi đăng nhé.</p>
      ${D.hooks.length ? `<h4>Câu mở đầu khác (bấm để thay vào ${PL[cur].n})</h4><div class="shook">${D.hooks.map((h, i) => `<button data-hook="${i}">${esc(h)}</button>`).join('')}</div>` : ''}</div>
  </div><div>
    <div class="box"><h3>4. Đăng lên đâu</h3><div class="chips">${KEYS.map(p => `<label class="chip"><input type="checkbox" data-pl="${p}" ${on.includes(p) ? 'checked' : ''}>${dot(p)}${PL[p].n}</label>`).join('')}</div>
      ${on.length ? `<div class="tabs adm-tabs" style="margin:16px 0 10px">${on.map(p => `<button data-cur="${p}" class="${p === cur ? 'on' : ''}">${PL[p].n}</button>`).join('')}</div>${editor(cur)}` : '<p class="muted">Chọn ít nhất một trang.</p>'}</div>
    <div class="box"><h3>5. Đăng</h3><div id="sCheck">${check()}</div>
      <label class="fl">Hẹn giờ (bỏ trống để đăng ngay)<input type="datetime-local" data-d="at" value="${esc(D.at)}" min="${localInput(Date.now())}"></label>
      <div class="vrow" style="margin:8px 0 0"><button class="btn ghost sm" data-a="slot">Xếp vào khung giờ trống</button><label class="fl" style="flex:1">Khung giờ của shop<input data-pref="slots" value="${esc(slots().join(', '))}" placeholder="11:30, 19:30, 21:00"></label></div>
      <div class="vrow" style="margin:12px 0 0"><button class="btn" data-a="go" id="sGo" ${busy ? 'disabled' : ''}>${D.at ? 'Hẹn giờ đăng' : 'Đăng ngay'}</button>
      <button class="btn ghost sm" data-a="draft" ${busy ? 'disabled' : ''}>Lưu nháp</button>${D.id || D.media.length ? '<button class="lnk" data-a="new">Soạn bài mới</button>' : ''}</div></div>
  </div></div>`);
  scrollTo(0, y);
  $('#sFile').onchange = e => addFiles(e.target.files);
  $('#sFind').onsubmit = e => { e.preventDefault(); if (!busy) findShopee(e.target.elements.q.value); };
  $('#sPaste').onsubmit = e => { e.preventDefault(); if (!busy) pasteShopee(e.target.elements.u.value); };
  app.oninput = e => {
    if (!here('admin-social')) return; const t = e.target, d = t.dataset;
    if (d.d) D[d.d] = t.value;
    if (d.pref) pref(d.pref, t.value);
    if (d.o) D.options[d.o] = t.value;
    if (d.c) { cont(cur)[d.c] = d.c === 'tags' ? tagList(t.value) : t.value; const n = $('#sCount'); if (n) n.textContent = count(cur); }
    if (d.d === 'at') $('#sGo').textContent = D.at ? 'Hẹn giờ đăng' : 'Đăng ngay';
    if (d.c || d.o) $('#sCheck').innerHTML = check();
  };
  app.onchange = e => {
    const p = e.target.dataset.pl;
    if (p && here('admin-social')) { D.on = e.target.checked ? [...D.on, p] : D.on.filter(x => x !== p); if (e.target.checked) cur = p; paint(); if (p === 'pinterest' && D.on.includes(p)) loadBoards(); }
  };
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.cur) { cur = d.cur; paint(); }
    if (d.copyall) { const c = cont(cur); picked().forEach(p => { if (p !== cur) D.content[p] = { title: cont(p).title || c.title || D.name, text: withAff(p, c.text), tags: c.tags.slice(0, PL[p].tags || 10) }; }); toast('Đã chép sang các trang còn lại'); paint(); }
    if (d.hook != null) { const c = cont(cur), rest = c.text.split('\n').slice(1).join('\n'); c.text = D.hooks[+d.hook] + (rest ? '\n' + rest : ''); paint(); }
    if (busy) return;
    if (d.del) { D.media.splice(+d.del, 1); paint(); }
    if (d.left) { const i = +d.left; [D.media[i - 1], D.media[i]] = [D.media[i], D.media[i - 1]]; paint(); }
    if (d.pad) guard(async () => { const m = D.media[+d.pad]; D.media[+d.pad] = await addImage(m.file, m.w / m.h < 0.8 ? 0.8 : 1.91); });
    if (d.sp) { const x = SQ.list[+d.sp]; setAff({ name: x.name.slice(0, 150), url: x.link }); toast('Đã gắn link Shopee'); paint(); }
    if (d.a === 'affdel') { setAff(null); paint(); } if (d.a === 'shopset') shopSetup(); if (d.a === 'affadd') { const c = cont(cur); c.text = c.text.trim() ? withAff(cur, c.text) : affLine(cur, D.options.aff); paint(); }
    if (d.a === 'studio') pickStudio(); if (d.a === 'prod') pickProduct(); if (d.a === 'ai') writeAI();
    if (d.a === 'slot') guard(async () => { D.at = localInput(await nextSlot()); });
    if (d.a === 'draft') submit(true); if (d.a === 'go') confirmGo(); if (d.a === 'new') { D = blank(); start(); }
  };
}
const count = p => `${len(p, full(p, cont(p)))}/${PL[p].max} ký tự · ${cont(p).tags.length} hashtag`;
function editor(p) {
  const c = cont(p), o = D.options, prod = PRODUCTS.find(x => x.id === D.product);
  return `${PL[p].title ? `<label class="fl">Tiêu đề<input data-c="title" value="${esc(c.title)}" maxlength="100"></label>` : ''}
  <label class="fl" style="margin-top:8px">Nội dung<textarea data-c="text" rows="8">${esc(c.text)}</textarea></label>
  <label class="fl" style="margin-top:8px">${p === 'threads' ? 'Chủ đề (1 hashtag)' : 'Hashtag'}<input data-c="tags" value="${esc(c.tags.map(t => '#' + t).join(' '))}" placeholder="#tuixach #luciannest"></label>
  <p class="muted" id="sCount">${count(p)}</p>
  ${o.aff && AFF_IN.includes(p) && !c.text.includes(o.aff.url) ? '<button class="lnk" data-a="affadd">Chèn link Shopee vào cuối bài này</button>' : ''}
  ${p === 'pinterest' ? `<div class="fg"><label class="fl">Bảng<select data-o="board"><option value="">${boards ? 'Chọn bảng' : 'Đang tải...'}</option>${(boards || []).map(b => `<option value="${esc(b.id)}" ${b.id === o.board ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>
    <label class="fl">Link khi bấm vào ghim<input data-o="link" type="url" value="${esc(o.link)}" placeholder="${esc(prod ? 'link sản phẩm' : 'https://')}"></label></div>` : ''}
  ${p === 'youtube' ? `<label class="fl">Ai xem được<select data-o="privacy">${[['public', 'Công khai'], ['unlisted', 'Ai có link'], ['private', 'Chỉ mình tôi']].map(([k, t]) => `<option value="${k}" ${k === o.privacy ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
  ${p === 'tiktok' ? `<label class="fl" style="margin-top:8px">Sản phẩm TikTok Shop gắn giỏ hàng (link hoặc tên)<input data-o="tt" value="${esc(o.tt || '')}" maxlength="500" placeholder="Dán link sản phẩm trong app TikTok, hoặc ghi tên"></label>` : ''}
  ${p === 'tiktok' ? '<p class="muted">TikTok không cho app riêng của shop tự đăng công khai. Web sẽ gửi video vào Hộp thư trong app TikTok, bạn mở app, dán nội dung, bấm <b>Thêm liên kết → Sản phẩm</b> để gắn giỏ hàng rồi bấm Đăng.</p>' : ''}
  ${p === 'shopee' ? '<p class="muted">Shopee chưa cho tài khoản affiliate tự đăng từ web khác. Tới giờ, bài nằm ở mục <b>Chờ bạn bấm đăng</b>: bạn tải video, chép nội dung rồi đăng trong app Shopee.</p>' : ''}
  ${picked().length > 1 ? '<button class="lnk" data-copyall="1">Dùng nội dung này cho các trang còn lại</button>' : ''}`;
}
function check() {
  const on = picked(); if (!on.length) return '<p class="muted">Chưa chọn trang nào.</p>';
  return `<ul class="schk">${on.map(p => { const { bad, warn } = issues(p); return `<li>${dot(p)}<b>${PL[p].n}</b> <span class="${bad.length ? 'bad' : warn.length ? 'warn' : 'ok'}">${esc([...bad, ...warn].join('. ') || 'Sẵn sàng')}</span></li>`; }).join('')}</ul>`;
}
async function loadBoards() {
  if (boards || !accs.pinterest.connected) return;
  try { boards = (await fn({ task: 'boards' })).boards; if (boards.length === 1 && !D.options.board) D.options.board = boards[0].id; if (!boards.length) L().toast('Pinterest chưa có bảng nào, hãy tạo một bảng trên Pinterest'); }
  catch (e) { boards = null; L().toast('Pinterest: ' + nice(e)); return; }
  if (here('admin-social')) paint();
}
async function pickStudio() {
  const list = window.videoExports ? await window.videoExports() : [];
  K.modal(`<h2>Video đã xuất từ Studio Video</h2>${list.length ? `<div class="spick">${list.map(p => `<button data-vid="${p.id}"><img src="${p.thumb}" alt=""><b>${esc(p.name)}</b><span class="muted">${fmtD(p.dur)} · ${when(p.at)}</span></button>`).join('')}</div>` : '<p>Chưa có video nào được xuất trên trình duyệt này. Vào <a class="lnk" href="#admin-video">Studio Video</a>, mở video, sang tab Xuất video rồi bấm Xuất.</p>'}`);
  L().$('#modal').querySelectorAll('[data-vid]').forEach(b => { b.onclick = () => { L().$('#modal').hidden = true; const p = list.find(x => x.id === b.dataset.vid); guard(async () => { const f = await window.videoExportFile(p.id); if (!f) throw new Error('Không tìm thấy video đã xuất'); D.subs = p.subs; await addVideo(f, p.name); }).then(autoWrite); }; });
}
function pickProduct() {
  const pics = PRODUCTS.flatMap(p => [...new Set([p.img, ...Object.values(p.imgs || {}), ...(p.gallery || [])].filter(Boolean))].map(src => ({ p, src })));
  K.modal(`<h2>Ảnh sản phẩm</h2>${pics.length ? `<p class="muted">Bấm từng ảnh để thêm vào bài.</p><div class="spick">${pics.map((x, i) => `<button data-pic="${i}"><img src="${esc(x.src)}" alt=""><b>${esc(x.p.name)}</b></button>`).join('')}</div>` : '<p>Sản phẩm chưa có ảnh thật. Tải ảnh lên ở mục <a class="lnk" href="#admin-products">Sản phẩm</a> trước nhé.</p>'}`);
  L().$('#modal').querySelectorAll('[data-pic]').forEach(b => { b.onclick = () => { L().$('#modal').hidden = true; const x = pics[+b.dataset.pic]; guard(async () => { if (D.media[0] && D.media[0].type === 'video') D.media = []; if (D.media.length >= 10) throw new Error('Mỗi bài tối đa 10 ảnh'); D.media.push(await addImage(x.src)); if (!D.product) D.product = x.p.id; if (!D.name) D.name = x.p.name; }); }; });
}
async function shots() { // vài hình nhỏ cho AI xem
  const b64 = c => c.toDataURL('image/jpeg', 0.75).split(',')[1], m = D.media[0]; if (!m) return [];
  if (m.type === 'video') { const v = await openVideo(m.file), out = []; for (const k of [0.1, 0.45, 0.8]) out.push(b64(await frameAt(v, m.dur * k, 512))); closeVideo(v); return out; }
  return Promise.all(D.media.slice(0, 4).map(async x => { const i = await loadImg(x.url); return b64(canvas(i, x.w, x.h, 512)); }));
}
// Vừa lấy video từ Studio mà chưa có chữ nào thì AI viết luôn, đỡ một lần bấm
async function autoWrite() {
  if (busy || !D.media.length || Object.values(D.content).some(c => c.text)) return;
  try { if (!accs) await loadAccounts(); defaultOn(); await writeAI(); } catch (e) { console.warn(e); }
}
// Chữ ký của shop (hotline, link...) thêm vào cuối bài AI viết. Threads và Pinterest ngắn nên bỏ qua.
function signed(p, text) {
  const s = (pref('sign') || '').trim();
  return !s || p === 'threads' || p === 'pinterest' || p === 'shopee' || text.includes(s) ? text : text.trim() + '\n\n' + s;
}
// Khung giờ gần nhất của shop mà chưa có bài nào hẹn trong vòng 30 phút
async function nextSlot() {
  const rows = await C().api('/rest/v1/social_posts?select=id,scheduled_at&status=eq.dang&scheduled_at=gte.' + encodeURIComponent(new Date(Date.now() - 1800000).toISOString())) || [];
  const taken = rows.filter(r => r.id !== D.id).map(r => new Date(r.scheduled_at).getTime());
  for (let d = 0; d < 60; d++) for (const s of slots()) {
    const x = new Date(), [h, m] = s.split(':').map(Number); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0);
    const t = x.getTime(); if (t > Date.now() + 600000 && !taken.some(y => Math.abs(y - t) < 1800000)) return t;
  }
  throw new Error('60 ngày tới đã kín các khung giờ, hãy tự chọn giờ');
}
function writeAI() {
  const on = picked(); if (!on.length) return L().toast('Chọn trang muốn đăng trước nhé');
  const p = PRODUCTS.find(x => x.id === D.product);
  const aff = D.options.aff;
  if (!D.media.length && !p && !aff && !D.note.trim()) return L().toast('Thêm ảnh, video, sản phẩm hoặc ghi vài ý để AI có cái mà viết nhé');
  return guard(async () => {
    setBusy('AI đang xem hình và viết nội dung...');
    const info = { shop: SETTINGS.shopName || 'Lucia Nest', giong_van: D.tone, ghi_chu_cua_shop: D.note, phu_de_video: D.subs.slice(0, 3000), loai_bai: D.media[0] ? (D.media[0].type === 'video' ? 'video' : D.media.length + ' ảnh') : 'chỉ chữ' };
    if (p) info.san_pham = { ten: p.name, gia: p.price, gia_goc: p.compare > p.price ? p.compare : undefined, mau: p.colors, size: p.sizes, thuong_hieu: p.brand, mo_ta: p.desc, thong_so: p.specs };
    else if (aff) info.san_pham = { ten: aff.name, noi_ban: 'Shopee' };
    if ((D.options.tt || '').trim()) info.tiktok_co_gio_hang = true;
    let r;
    try { r = await C().fn('ai', { task: 'post', platforms: on, images: await shots(), info }); } catch (e) {
      const m = String(e.message);
      throw new Error(e.status === 404 ? 'Chưa cài hàm "ai" trên Supabase (xem README)' : m.includes('bad_task') ? 'Hàm "ai" trên Supabase là bản cũ. Dán lại bản mới rồi bấm Deploy (xem README)' : m.includes('no_key') ? 'Chưa thêm khoá GEMINI_API_KEY cho hàm "ai"' : /quota|429/i.test(m) ? 'AI đã hết lượt miễn phí lúc này, thử lại sau nhé' : 'AI chưa viết được: ' + m);
    }
    const got = on.filter(x => r.posts && r.posts[x] && r.posts[x].text); if (!got.length) throw new Error('AI chưa trả về nội dung, bấm lại lần nữa nhé');
    got.forEach(x => { const c = r.posts[x]; D.content[x] = { title: (c.title || '').slice(0, 100), text: withAff(x, signed(x, c.text)), tags: tagList(c.tags.join(' ')).slice(0, PL[x].tags || 10) }; });
    D.hooks = r.hooks || []; if (!D.name) D.name = p ? p.name : got.map(x => D.content[x].title).find(Boolean) || D.content[got[0]].text.slice(0, 60);
    L().toast(`${r.by || 'AI'} đã viết xong ${got.length} bài, bạn đọc lại nhé`);
  });
}
async function confirmGo() {
  const on = picked(); if (!on.length) return L().toast('Chọn ít nhất một trang');
  const bad = on.filter(p => issues(p).bad.length); if (bad.length) return L().toast(PL[bad[0]].n + ': ' + issues(bad[0]).bad[0]);
  const t = D.at ? new Date(D.at).getTime() : 0; if (D.at && !(t > Date.now() + 30000)) return L().toast('Giờ hẹn phải sau lúc này ít nhất 1 phút');
  let clock = 'ok'; if (D.at) await guard(async () => { setBusy('Đang kiểm tra đồng hồ hẹn giờ...'); clock = (await loadAccounts(true)).clock || 'ok'; });
  if (!here('admin-social')) return;
  const m = L().$('#modal');
  K.modal(`<h2>${D.at ? 'Hẹn đăng lúc ' + when(t) : 'Đăng ngay?'}</h2><ul class="schk">${on.map(p => `<li>${dot(p)}<b>${PL[p].n}</b> <span class="muted">${esc(accs[p].name)}${p === 'tiktok' ? ' · gửi vào Hộp thư app' : p === 'youtube' && D.options.privacy !== 'public' ? ' · không công khai' : ''}</span></li>`).join('')}</ul>
  ${clock !== 'ok' ? `<p class="bad">${CLOCK[clock]}</p>` : ''}<button class="btn" id="sYes">${D.at ? 'Xác nhận hẹn giờ' : 'Đăng ' + on.length + ' trang'}</button>`);
  L().$('#sYes').onclick = () => { m.hidden = true; submit(false); };
}
async function upload(blob, path, type) {
  const r = await C().raw('/storage/v1/object/social/' + path, { method: 'POST', headers: { 'Content-Type': type, 'x-upsert': 'true' }, body: blob });
  if (!r.ok) { const t = await r.text(); throw new Error(/exceeded|too large/i.test(t) ? 'File lớn hơn 50 MB' : 'Không tải được file lên máy chủ: ' + t.slice(0, 150)); }
}
// Xoá file không còn dùng trên máy chủ; lỗi thì bỏ qua, không chặn việc đăng
async function removeFiles(prefixes) {
  if (!prefixes.length) return;
  try { await C().raw('/storage/v1/object/social', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes }) }); } catch (e) { console.warn(e); }
}
function submit(draft) {
  return guard(async () => {
    const id = D.id || uid(), media = [];
    for (const [i, m] of D.media.entries()) {
      if (!m.path) {
        setBusy(`Đang tải ${m.type === 'video' ? 'video' : 'ảnh ' + (i + 1) + '/' + D.media.length} lên máy chủ...`);
        const base = id + '/' + uid(); await upload(m.file, base + (m.type === 'video' ? '.mp4' : '.jpg'), m.file.type || 'image/jpeg');
        if (m.cover) { await upload(m.cover, base + '-cover.jpg', 'image/jpeg'); m.coverPath = base + '-cover.jpg'; }
        m.path = base + (m.type === 'video' ? '.mp4' : '.jpg');
      }
      media.push({ path: m.path, type: m.type, w: m.w, h: m.h, dur: m.dur, size: m.size, thumb: m.thumb, ...(m.coverPath ? { cover: m.coverPath } : {}) });
    }
    const on = picked(), content = {}; on.forEach(p => { content[p] = cont(p); });
    const p = { id, draft, name: D.name || (on[0] && cont(on[0]).text.slice(0, 60)) || 'Bài chưa đặt tên', content, media, platforms: on, thumb: D.media[0] ? D.media[0].thumb : null, options: { ...D.options, product: D.product, note: D.note, tone: D.tone, subs: D.subs.slice(0, 3000) } };
    if (!draft) p.scheduled_at = D.at ? new Date(D.at).toISOString() : new Date().toISOString();
    setBusy('Đang lưu...'); await C().rpc('social_save', { p }); D.id = id;
    const now = media.flatMap(m => [m.path, m.cover]).filter(Boolean); await removeFiles(D.saved.filter(x => !now.includes(x))); D.saved = now;
    if (draft) return L().toast('Đã lưu nháp');
    if (!D.at) await fn({ task: 'run', post_id: id }).catch(e => { console.warn(e); L().toast('Đã lưu bài. Máy chủ sẽ đăng trong khoảng 1 phút'); });
    else L().toast('Đã hẹn giờ. Bạn tắt máy cũng được, máy chủ sẽ tự đăng');
    D = blank(); location.hash = 'admin-social-posts';
  });
}
async function openPost(p, copy) { // mở lại bài nháp hoặc bài đang hẹn; copy = soạn bài mới từ bài cũ
  D = { ...blank(), id: p.id, name: p.name, on: p.platforms.slice(), content: JSON.parse(JSON.stringify(p.content)), at: p.status === 'dang' && p.scheduled_at ? localInput(p.scheduled_at) : '' };
  const { product = '', note = '', tone = TONES[0], subs = '', ...o } = p.options || {}; Object.assign(D, { product, note, tone, subs }); D.options = { ...blank().options, ...o };
  if (copy) { D.id = null; D.at = ''; } else D.saved = p.media.flatMap(m => [m.path, m.cover]).filter(Boolean);
  const get = async path => { const r = await C().raw('/storage/v1/object/authenticated/social/' + path); if (!r.ok) throw new Error('Không mở lại được file của bài này'); return r.blob(); };
  for (const m of p.purged_at ? [] : p.media) {
    const file = await get(m.path), own = copy ? { path: null, cover: m.cover ? await get(m.cover) : null } : { coverPath: m.cover, cover: null };
    D.media.push({ ...m, ...own, file, url: URL.createObjectURL(file) });
  }
  if (copy && p.purged_at) L().toast('File cũ đã được dọn, bạn thêm lại ảnh hoặc video nhé');
  location.hash = 'admin-social';
}
function start() {
  defaultOn(); paint(); if (D.on.includes('pinterest')) loadBoards();
}

// ---------- Lịch và bài đã đăng ----------
let posts = [];
async function listPage(quiet) {
  const { app, toast } = L();
  posts = await C().api('/rest/v1/social_posts?select=*,social_targets(*)&order=created_at.desc&limit=60') || [];
  fails = posts.reduce((n, p) => n + p.social_targets.filter(t => t.status === 'loi' || t.status === 'can_app').length, 0);
  if (!here('admin-social-posts') || (quiet && !L().$('#modal').hidden)) return;
  const y = scrollY;
  const grp = p => p.status === 'nhap' ? 2 : p.social_targets.some(t => t.status === 'cho' || t.status === 'chay') ? 0 : p.social_targets.some(t => t.status === 'can_app') ? 3 : 1; // 3 = chờ bạn bấm đăng
  const row = p => {
    const ts = p.social_targets.slice().sort((a, b) => KEYS.indexOf(a.platform) - KEYS.indexOf(b.platform)), edit = p.status === 'nhap' || (ts.every(t => t.status === 'cho' && !t.locked_until) && new Date(p.scheduled_at) > new Date());
    return `<div class="box spost"><div class="sth">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : 'Aa'}</div><div><b>${esc(p.name)}</b><br><span class="muted">${p.status === 'nhap' ? 'Nháp · ' + when(p.updated_at) : when(p.scheduled_at)}</span>
      ${p.status === 'nhap' ? '' : `<ul class="schk">${ts.map(t => `<li>${dot(t.platform)}<b>${PL[t.platform].n}</b> <span class="pay-b ${ST[t.status][1]}">${ST[t.status][0]}</span>
        ${t.url ? `<a class="lnk" href="${esc(/^https:\/\//.test(t.url) ? t.url : '#')}" target="_blank" rel="noopener">Xem bài ↗</a>` : ''}${t.status === 'can_app' ? `${t.platform === 'shopee' && !p.purged_at ? `<button class="lnk" data-dl="${p.id}">Tải video</button>` : ''}<button class="lnk" data-copy="${p.id}|${t.platform}">Chép nội dung</button>${t.platform === 'shopee' && p.options.aff ? `<a class="lnk" href="${esc(/^https:\/\//.test(p.options.aff.url) ? p.options.aff.url : '#')}" target="_blank" rel="noopener">Mở sản phẩm cần gắn ↗</a>` : ''}${t.platform === 'tiktok' && p.options.tt ? ttItem(p.options.tt) : ''}<button class="lnk" data-done="${p.id}|${t.platform}">Tôi đã đăng xong</button>` : ''}${t.status === 'loi' && !p.purged_at ? `<button class="lnk" data-retry="${p.id}|${t.platform}">Thử lại</button>` : ''}
        ${t.error ? `<span class="bad">${esc(t.error)}</span>` : t.note ? `<span class="muted">${esc(t.note)}</span>` : ''}</li>`).join('')}</ul>`}
      <div class="vrow" style="margin:8px 0 0">${edit ? `<button class="btn ghost sm" data-edit="${p.id}">Sửa</button>` : grp(p) !== 0 ? `<button class="btn ghost sm" data-dup="${p.id}">Đăng lại bài này</button>` : ''}<button class="lnk" data-rm="${p.id}">${grp(p) === 0 ? 'Huỷ và xoá' : 'Xoá khỏi danh sách'}</button></div></div></div>`;
  };
  page('admin-social-posts', 'Lịch và bài đã đăng', posts.length ? [[3, 'Chờ bạn bấm đăng'], [0, 'Sắp đăng và đang đăng'], [1, 'Đã đăng'], [2, 'Nháp']].map(([g, t]) => { const l = posts.filter(p => grp(p) === g); if (g === 0) l.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)); return l.length ? `<h3>${t}</h3>${l.map(row).join('')}` : ''; }).join('') + '<p class="muted">File ảnh, video được tự dọn khỏi máy chủ 7 ngày sau khi đăng xong (30 ngày nếu còn trang bị lỗi hoặc chờ bạn bấm đăng). Bài trên các trang vẫn giữ nguyên.</p>' : '<p class="muted">Chưa có bài nào. Vào mục Soạn bài để bắt đầu.</p>');
  scrollTo(0, y);
  let armed = '';
  app.oninput = app.onchange = null;
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = posts.find(x => x.id === (d.edit || d.dup || d.rm || d.dl || (d.copy || '').split('|')[0]));
    try {
      if (d.edit) { b.disabled = true; b.textContent = 'Đang mở...'; await openPost(p); }
      if (d.dup) { b.disabled = true; b.textContent = 'Đang mở...'; await openPost(p, true); }
      if (d.copy) { const pl = d.copy.split('|')[1]; await navigator.clipboard.writeText(full(pl, p.content[pl] || { text: '' })); toast('Đã chép nội dung và hashtag'); }
      if (d.dl) {
        b.disabled = true; b.textContent = 'Đang tải...';
        const res = await C().raw('/storage/v1/object/authenticated/social/' + p.media[0].path); if (!res.ok) throw new Error('Không tải được video của bài này');
        const a = document.createElement('a'), url = URL.createObjectURL(await res.blob()); a.href = url; a.download = (p.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'video') + '.mp4'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        b.disabled = false; b.textContent = 'Tải video';
      }
      if (d.done) { const [id, pl] = d.done.split('|'); b.disabled = true; await C().rpc('social_done', { p_post: id, p_platform: pl }); toast('Đã đánh dấu xong'); await listPage(); }
      if (d.retry) { const [id, pl] = d.retry.split('|'); b.disabled = true; await C().rpc('social_retry', { p_post: id, p_platform: pl }); await fn({ task: 'run', post_id: id }).catch(console.warn); await listPage(); }
      if (d.rm) {
        if (armed !== d.rm) { armed = d.rm; b.textContent = 'Bấm lần nữa để xoá (bài đã lên trang vẫn còn)'; clearTimeout(pollT); return; }
        await C().api('/rest/v1/social_posts?id=eq.' + p.id, { method: 'DELETE' });
        const prefixes = p.purged_at ? [] : p.media.flatMap(m => [m.path, m.cover]).filter(Boolean);
        await removeFiles(prefixes);
        if (D.id === p.id) D = blank(); toast('Đã xoá'); await listPage();
      }
    } catch (err) { console.warn(err); toast(nice(err)); b.disabled = false; }
  };
  clearTimeout(pollT);
  if (posts.some(p => p.social_targets.some(t => t.status === 'chay' || (t.status === 'cho' && new Date(t.next_at) < Date.now() + 60000)))) pollT = setTimeout(() => here('admin-social-posts') && listPage(true).catch(console.warn), 5000);
}

// ---------- Kết nối trang ----------
const GUIDE = {
  facebook: { id: 'App ID', sec: 'App Secret', open: 'https://developers.facebook.com/apps/', steps: ['Mở trang Meta for Developers, bấm <b>Create app</b>, chọn phần quản lý Trang (Manage everything on your Page).', 'Trong phần quyền, thêm <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code>. Muốn đăng cả Instagram thì thêm <code>instagram_basic</code>, <code>instagram_content_publish</code>.', 'Vào Facebook Login → Settings, dán link quay lại bên dưới vào ô <b>Valid OAuth Redirect URIs</b>.', 'App settings → Basic: điền link trang Chính sách bảo mật của web, chép App ID và App Secret về đây.', '<b>Chuyển app sang Live.</b> Còn ở Development thì bài đăng chỉ mình bạn thấy.'] },
  instagram: { id: 'Instagram App ID', sec: 'Instagram App Secret', paste: 1, open: 'https://developers.facebook.com/apps/', steps: ['Tài khoản Instagram phải là loại <b>Business hoặc Creator</b> (đổi trong app Instagram → Cài đặt).', '<b>Cách nhanh:</b> vào cài đặt fanpage → Tài khoản đã liên kết, liên kết Instagram này với một fanpage bạn quản lý, rồi bấm <b>Kết nối</b> ở ô Facebook và cho phép cả fanpage đó (chọn từng Trang, đừng chọn “tất cả”, thì fanpage thuộc tài khoản doanh nghiệp mới hiện ra). Sau đó chọn Instagram ở ô này, không cần điền gì thêm.', 'App Meta cần thêm quyền <code>instagram_basic</code> và <code>instagram_content_publish</code>.', 'Cách còn lại: dán link quay lại vào phần Business login settings, chép Instagram App ID và Secret (khác với của Facebook) về đây.'] },
  threads: { id: 'Threads App ID', sec: 'Threads App Secret', paste: 1, open: 'https://developers.facebook.com/apps/', steps: ['Trong app Meta, thêm phần <b>Access the Threads API</b>, bật <code>threads_basic</code> và <code>threads_content_publish</code>.', 'Dán link quay lại vào ô Redirect Callback URLs.', 'App roles → Roles → thêm tài khoản Threads của bạn làm <b>Threads Tester</b>, rồi vào Threads → Cài đặt → Tài khoản → Quyền của trang web để đồng ý.', 'Chép Threads App ID và Threads App Secret (khác với của Facebook) về đây.'] },
  pinterest: { id: 'App ID', sec: 'App secret key', open: 'https://developers.pinterest.com/apps/', steps: ['Dùng tài khoản Pinterest Business, mở trang developers và bấm <b>Connect app</b>, chờ Pinterest duyệt quyền Trial.', 'Thêm link quay lại bên dưới vào mục Redirect URIs.', 'Chép App ID và App secret về đây rồi bấm Kết nối.', '<b>Ở mức Trial, ghim chỉ mình bạn thấy.</b> Muốn công khai: bấm Upgrade, quay màn hình lúc kết nối và đăng thử từ web này rồi gửi Pinterest duyệt mức Standard.'] },
  tiktok: { id: 'Client key', sec: 'Client secret', open: 'https://developers.tiktok.com/apps/', steps: ['Mở TikTok for Developers, tạo app, thêm <b>Login Kit</b> và <b>Content Posting API</b> (quyền <code>video.upload</code>).', 'Tạo <b>Sandbox</b> trong app và thêm tài khoản TikTok của bạn vào Target users, như vậy dùng được mà chưa cần gửi duyệt.', 'Dán link quay lại vào Redirect URI của Login Kit.', 'Chép Client key và Client secret của Sandbox về đây.', 'Video được gửi vào Hộp thư trong app TikTok, bạn bấm đăng ở đó. TikTok chỉ duyệt tự đăng công khai cho app nhiều người dùng, không duyệt app riêng của một shop.'] },
  youtube: { id: 'Client ID', sec: 'Client secret', open: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com', steps: ['Mở Google Cloud, chọn dự án, bật <b>YouTube Data API v3</b>.', 'Google Auth Platform → Audience: chọn External, rồi bấm <b>Publish app</b>. Để ở Testing thì cứ 7 ngày phải kết nối lại.', 'Clients → Create client → <b>Web application</b>, dán link quay lại vào Authorized redirect URIs.', 'Chép Client ID và Client secret về đây.', 'Lúc kết nối Google có thể báo app chưa xác minh: bấm Advanced → Go to..., và tick đủ quyền YouTube.'] }
};
const CLOCK = {
  no_tick: 'Đồng hồ hẹn giờ chưa chạy. Chạy lại file <code>supabase/social.sql</code> trong SQL Editor. Nếu vừa chạy xong thì chờ 1–2 phút rồi tải lại trang.',
  verify_jwt: 'Bài hẹn giờ sẽ không đăng được: vào Supabase → Edge Functions → <b>social</b> → Settings, <b>tắt Verify JWT</b> rồi bấm Save.',
  unreachable: 'Đồng hồ hẹn giờ chưa gọi được hàm <b>social</b>. Tải lại trang sau ít phút, vẫn báo vậy thì Deploy lại hàm.'
};
async function accountsPage() {
  const { app, $, toast } = L(), r = await loadAccounts(true); if (!here('admin-social-accounts')) return;
  page('admin-social-accounts', 'Kết nối trang', `
  ${r.clock && r.clock !== 'ok' ? `<div class="box note"><b class="warn">Cần sửa:</b> ${CLOCK[r.clock]}</div>` : '<p class="muted">Hẹn giờ đang hoạt động.</p>'}
  <div class="sacc">${NET.map(p => { const a = accs[p]; return `<div class="box"><h3>${dot(p)}${PL[p].n}</h3>
    ${a.connected ? `<p>${a.avatar ? `<img src="${esc(a.avatar)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<b>${esc(a.name)}</b> <span class="pay-b ${a.error ? 'unpaid' : 'paid'}">${a.error ? 'Cần kết nối lại' : 'Đã kết nối'}</span></p>` : p === 'facebook' && a.pages && a.pages.length > 1 ? '<p class="warn">Còn 1 bước: chọn fanpage bên dưới</p>' : '<p class="muted">Chưa kết nối</p>'}
    ${p === 'facebook' && a.pages && a.pages.length > 1 ? `<label class="fl">Fanpage<select id="fbPage"><option value="">Chọn fanpage</option>${a.pages.map(x => `<option value="${esc(x.id)}" ${x.id === a.account_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
    ${p === 'instagram' && a.igs && a.igs.length && !(a.connected && a.igs.length === 1 && a.igs[0].id === a.account_id) ? `<label class="fl">Instagram liên kết với fanpage của bạn<select id="igPick"><option value="">Chọn Instagram</option>${a.igs.map(x => `<option value="${esc(x.id)}" ${x.id === a.account_id ? 'selected' : ''}>${esc(x.name)} (${esc(x.page)})</option>`).join('')}</select></label>` : ''}
    <div class="vrow" style="margin:10px 0 0">${a.has_secret ? `<button class="btn sm ${a.connected && !a.error ? 'ghost' : ''}" data-go="${p}">${a.connected ? 'Kết nối lại' : 'Kết nối'}</button>` : ''}<button class="${a.has_secret || a.connected ? 'lnk' : 'btn sm'}" data-set="${p}">${a.has_secret || a.connected ? 'Sửa cài đặt' : 'Cài đặt'}</button>${a.connected ? `<button class="lnk" data-off="${p}">Ngắt</button>` : ''}</div></div>`; }).join('')}
  <div class="box"><h3>${dot('shopee')}Shopee Video</h3><p class="muted">Không cần kết nối. Web soạn sẵn nội dung và nhắc theo lịch, bạn đăng trong app Shopee.</p></div></div>`);
  let armed = '';
  app.oninput = null;
  app.onchange = async e => {
    const ig = e.target.id === 'igPick'; if ((!ig && e.target.id !== 'fbPage') || !e.target.value) return;
    try { await fn({ task: ig ? 'pick_ig' : 'pick_page', platform: ig ? 'instagram' : 'facebook', id: e.target.value }); toast(ig ? 'Đã kết nối Instagram' : 'Đã chọn fanpage'); accountsPage(); } catch (err) { toast(nice(err)); }
  };
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    try {
      if (d.set) setup(d.set);
      if (d.go) { b.disabled = true; await connect(d.go); }
      if (d.off) { if (armed !== d.off) { armed = d.off; b.textContent = 'Bấm lần nữa để ngắt'; return; } await fn({ task: 'disconnect', platform: d.off }); if (d.off === 'pinterest') boards = null; toast('Đã ngắt kết nối'); accountsPage(); }
    } catch (err) { toast(nice(err)); b.disabled = false; }
  };
}
function setup(p) {
  const { $, toast } = L(), g = GUIDE[p], a = accs[p];
  K.modal(`<h2>Cài đặt ${PL[p].n}</h2><ol>${g.steps.map(s => `<li>${s}</li>`).join('')}</ol>
  <p><a class="btn ghost sm" href="${g.open}" target="_blank" rel="noopener">Mở trang tạo app ↗</a></p>
  <label class="fl">Link quay lại (dán vào app)<input id="sRed" readonly value="${esc(REDIRECT)}"></label><button class="lnk" id="sRedC">Sao chép link</button>
  ${g.paste ? '<form id="fTok" class="fl" style="margin:14px 0"><label class="fl">Dán token (nếu có)<input name="token" type="password" autocomplete="off" required></label><button class="btn sm">Kết nối bằng token</button></form>' : ''}
  <form id="fApp"><div class="fg"><label class="fl">${g.id}<input name="id" value="${esc(a.app_id)}" autocomplete="off" required></label>
  <label class="fl">${g.sec}<input name="secret" type="password" autocomplete="new-password" placeholder="${a.has_secret ? 'Đã lưu, để trống nếu không đổi' : ''}" ${a.has_secret ? '' : 'required'}></label></div>
  <button class="btn" style="margin-top:12px">Lưu và kết nối</button></form><p class="muted">Mã bí mật và token chỉ nằm trên máy chủ Supabase, không hiện lại trên web.</p>`);
  $('#sRedC').onclick = () => { $('#sRed').select(); navigator.clipboard.writeText(REDIRECT).then(() => toast('Đã chép link')); };
  const run = (f, job) => { f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.btn'); b.disabled = true; try { await job(); } catch (err) { toast(nice(err)); b.disabled = false; } }; };
  if (g.paste) run($('#fTok'), async () => { await fn({ task: 'paste_token', platform: p, token: $('#fTok').token.value }); $('#modal').hidden = true; toast('Đã kết nối ' + PL[p].n); accountsPage(); });
  run($('#fApp'), async () => { const f = $('#fApp'); await fn({ task: 'save_app', platform: p, id: f.elements.id.value, secret: f.elements.secret.value }); await connect(p); });
}
async function connect(p) {
  const state = `ln.${p}.${uid()}`, { url } = await fn({ task: 'auth_url', platform: p, redirect_uri: REDIRECT, state });
  localStorage.setItem('lucia_social_state', state); location.href = url;
}
// Trang kia đưa người dùng quay lại web kèm ?code=...&state=ln.<trang>.<mã>
let back = null;
{
  const q = new URLSearchParams(location.search), state = q.get('state') || '';
  if (state.startsWith('ln.')) {
    const ok = state === localStorage.getItem('lucia_social_state'); localStorage.removeItem('lucia_social_state');
    back = { p: state.split('.')[1], code: q.get('code'), err: !ok ? 'Phiên kết nối không khớp, hãy bấm Kết nối lại' : q.get('code') ? '' : 'Bạn chưa cho phép kết nối' + (q.get('error_description') ? ': ' + q.get('error_description').slice(0, 150) : '') };
    history.replaceState(null, '', location.pathname + '#admin-social-accounts');
  }
}
async function finishBack() {
  const b = back; back = null; if (!b || !PL[b.p]) return;
  if (b.err) return L().toast(b.err);
  try { await fn({ task: 'auth_finish', platform: b.p, code: b.code, redirect_uri: REDIRECT }); if (b.p === 'pinterest') boards = null; L().toast('Đã kết nối ' + PL[b.p].n); } catch (e) { L().toast(PL[b.p].n + ': ' + nice(e)); }
}

// ---------- điều hướng ----------
window.renderSocial = async (h, kit) => {
  K = kit; clearTimeout(pollT);
  const { app } = L(), title = (TABS.find(t => t[0] === h) || TABS[0])[1], box = m => K.shell(h, title, `<div class="box note">${m}</div>`);
  if (!C().on || !C().api) return box('<b>Cần nối Supabase trước.</b> Đăng bài cần máy chủ để giữ kết nối và hẹn giờ. Điền <code>config.js</code> theo README rồi mở lại trang này.');
  app.oninput = app.onchange = app.onclick = null;
  K.shell(h, title, '<p class="muted">Đang tải...</p>');
  try {
    if (back) await finishBack();
    if (h !== 'admin-social-posts') await C().api('/rest/v1/social_targets?select=post_id&status=in.(loi,can_app)').then(r => { fails = (r || []).length; }).catch(console.warn);
    if (h === 'admin-social-accounts') await accountsPage();
    else if (h === 'admin-social-posts') await listPage();
    else { if (!accs || !D.media.length) await loadAccounts(); if (here('admin-social')) start(); }
  } catch (e) {
    console.warn(e);
    box(e.setup || /social\.sql/.test(nice(e)) ? `<b>${esc(nice(e))}.</b><ol><li>Supabase → SQL Editor: dán file <code>supabase/social.sql</code>, bấm Run.</li><li>Edge Functions → Deploy a new function → Via Editor: đặt tên <code>social</code>, dán file <code>supabase/functions/social/index.ts</code>, bấm Deploy.</li><li>Trong Settings của hàm <code>social</code>, tắt <b>Verify JWT</b>.</li><li>Mở hàm <code>ai</code>, dán lại bản mới, bấm Deploy.</li></ol>` : `<b>Không tải được dữ liệu.</b> ${esc(nice(e))}`);
  }
};
})();
