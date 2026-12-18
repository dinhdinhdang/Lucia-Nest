// Video viral (Admin → Video viral): bảng hot, tìm video viral, kho video, thống kê của Douyin / RedNote.
// Trang này chỉ tạo "lệnh" vào Supabase (bảng viral_jobs). Máy thu thập (thư mục viral-worker, chạy trên máy tính
// có trình duyệt đã đăng nhập Douyin/RedNote) nhận lệnh, lấy dữ liệu rồi ghi lại vào viral_videos / viral_hot.
// Video tải về nằm ở Storage bucket 'viral' và mở thẳng được trong Studio Video.
// Cần chạy supabase/viral.sql một lần (xem README).
(() => {
const L = () => window.LN;
const C = () => window.Cloud || {};
const PL = { douyin: 'Douyin', xhs: 'RedNote' };
const TABS = [['admin-viral', 'Chủ đề hot'], ['admin-viral-search', 'Tìm video'], ['admin-viral-lib', 'Kho video'], ['admin-viral-stats', 'Thống kê']];
const SUGGEST = [['Túi xách nữ', '女包'], ['Túi da', '真皮包'], ['Túi đeo chéo', '斜挎包'], ['Ví', '钱包'], ['Balo', '双肩包'], ['Phụ kiện', '配饰'], ['Mở hộp', '开箱'], ['Phối đồ', '穿搭'], ['Đồ cute', '可爱'], ['Quà tặng', '礼物']];
const SORTS = [['likes', 'Lượt thích'], ['engagement', 'Tương tác'], ['comments', 'Bình luận'], ['shares', 'Chia sẻ'], ['collects', 'Lượt lưu'], ['posted_at', 'Mới đăng'], ['first_seen', 'Mới lưu']];
const JOBN = { login: 'Mở đăng nhập', hot: 'Lấy bảng hot', search: 'Tìm video', download: 'Tải video' };
const JST = { cho: ['Chờ máy thu thập', ''], chay: ['Đang chạy', ''], xong: ['Xong', 'paid'], loi: ['Lỗi', 'unpaid'] };
const COLS = 'id,platform,post_id,keywords,title,title_vi,author,likes,comments,shares,collects,engagement,posted_at,duration,cover,url,tags,is_video,file_path,file_size,file_info,local_file,first_seen';

let K = null, plat = 'douyin', worker = null, jobs = [], jobTimer = null, after = {};
const F = { keyword: '', platform: '', q: '', min: 0, days: 0, video: 1, sort: 'likes', dl: 0 };
let vids = [], stats = null;

const n = v => { v = +v || 0; return v >= 1e8 ? (v / 1e8).toFixed(1).replace('.0', '') + ' tỷ' : v >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '') + 'tr' : v >= 1e4 ? Math.round(v / 1e3) + 'k' : v >= 1e3 ? (v / 1e3).toFixed(1).replace('.0', '') + 'k' : String(v); };
const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 60 ? 'vừa xong' : s < 3600 ? Math.round(s / 60) + ' phút trước' : s < 86400 ? Math.round(s / 3600) + ' giờ trước' : new Date(t).toLocaleDateString('vi-VN'); };
const dur = s => s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '';
const enc = encodeURIComponent;
const isOnline = () => worker && Date.now() - new Date(worker.seen_at) < 75000;
const pgArr = s => '{"' + String(s).replace(/["\\]/g, '') + '"}';

// ---------- lệnh cho máy thu thập ----------
async function job(kind, params, then) {
  const { toast } = L();
  const r = await C().api('/rest/v1/viral_jobs', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ kind, params }) });
  const j = r && r[0]; if (!j) throw new Error('Không tạo được lệnh');
  if (then) after[j.id] = then;
  jobs.unshift(j); paintJobs(); watchJobs();
  if (!isOnline()) toast('Đã gửi lệnh. Máy thu thập đang tắt: bật chay.bat trên máy tính để chạy');
  else toast('Đã gửi lệnh cho máy thu thập');
  return j;
}
async function loadJobs() {
  const [js, w] = await Promise.all([
    C().api('/rest/v1/viral_jobs?select=*&order=id.desc&limit=8'),
    C().api('/rest/v1/viral_worker?select=*&id=eq.main')
  ]);
  const prev = new Map(jobs.map(j => [j.id, j.status]));
  jobs = js || []; worker = (w || [])[0] || null;
  jobs.forEach(j => {
    const was = prev.get(j.id);
    if (was && was !== j.status && (j.status === 'xong' || j.status === 'loi')) done(j);
  });
}
function done(j) {
  const { toast } = L(), fn = after[j.id]; delete after[j.id];
  if (j.status === 'loi') { toast(`${JOBN[j.kind]} lỗi: ${j.error || ''}`.slice(0, 160)); return; }
  const r = j.result || {};
  if (j.kind === 'search') toast(`Tìm "${j.params.keyword}": ${r.found} bài, ${r.new} bài mới`);
  if (j.kind === 'hot') toast(`Đã lấy bảng hot ${PL[j.params.platform]}: ${r.count} chủ đề`);
  if (j.kind === 'download') toast(r.uploaded ? 'Đã tải video xong' : r.too_big ? 'Video lớn hơn 50 MB: chỉ lưu trên máy tính chạy công cụ' : 'Đã tải video về máy tính');
  if (fn) fn(j); else if (location.hash.startsWith('#admin-viral')) refresh();
}
function watchJobs() {
  if (jobTimer) return;
  jobTimer = setInterval(async () => {
    if (!location.hash.startsWith('#admin-viral') && !Object.keys(after).length) { clearInterval(jobTimer); jobTimer = null; return; }
    try { await loadJobs(); paintJobs(); } catch (e) { console.warn(e); }
    if (!jobs.some(j => j.status === 'cho' || j.status === 'chay') && !Object.keys(after).length && !location.hash.startsWith('#admin-viral')) { clearInterval(jobTimer); jobTimer = null; }
  }, 3000);
}
function paintJobs() {
  const el = document.getElementById('vjobs'); if (!el) return;
  const { esc } = L(), on = isOnline();
  el.innerHTML = `<div class="vw-st ${on ? 'on' : ''}"><b>${on ? '● Máy thu thập đang bật' : '○ Máy thu thập đang tắt'}</b>
    <span class="muted">${worker ? (on ? (worker.info && worker.info.busy ? 'đang ' + esc(JOBN[worker.info.busy] || worker.info.busy).toLowerCase() : 'đang chờ lệnh') : 'lần cuối ' + ago(worker.seen_at)) : 'chưa từng kết nối'}</span>
    <button class="lnk" id="vLogin">Mở cửa sổ đăng nhập Douyin/RedNote</button> <button class="lnk" id="vHelp">Cách bật</button></div>
    ${jobs.length ? `<ul class="vjl">${jobs.slice(0, 5).map(j => `<li><span class="pay-b ${JST[j.status][1]}">${JST[j.status][0]}</span> ${JOBN[j.kind]}${j.params.keyword ? ' «' + esc(j.params.keyword) + '»' : j.params.platform ? ' ' + PL[j.params.platform] : ''}
      <span class="muted">${ago(j.created_at)}</span>${j.status === 'loi' ? `<span class="bad"> ${esc((j.error || '').slice(0, 140))}</span>` : ''}${j.status === 'cho' ? ` <button class="lnk" data-cancel="${j.id}">Huỷ</button>` : ''}</li>`).join('')}</ul>` : ''}`;
}
function help() {
  K.modal(`<h2>Bật máy thu thập</h2>
  <p>Douyin và RedNote chặn máy chủ nước ngoài, nên phần lấy dữ liệu chạy trên máy tính của bạn, bằng trình duyệt Edge/Chrome thật đã đăng nhập. Trang này chỉ gửi lệnh và hiển thị kết quả.</p>
  <ol><li>Tải thư mục <b>viral-worker</b> trong kho code (cùng chỗ với <code>config.js</code>) về máy Windows.</li>
  <li>Bấm đúp <b>cai-dat.bat</b> (lần đầu, chờ đến khi hiện "Xong!").</li>
  <li>Bấm đúp <b>bat-tu-dong.bat</b>, nhập email và mật khẩu admin của web (chỉ hỏi lần đầu). Từ giờ máy thu thập chạy ngầm, không có cửa sổ, và tự bật mỗi khi mở máy. Muốn tắt: <b>tat-tu-dong.bat</b>. Muốn chạy có cửa sổ để xem đang làm gì: đóng chế độ ngầm rồi mở <b>chay.bat</b>.</li>
  <li>Quay lại đây bấm <b>Mở cửa sổ đăng nhập</b>, quét QR Douyin và RedNote bằng app điện thoại. Đăng nhập được giữ cho các lần sau.</li></ol>
  <p class="muted">Đã bật tự chạy mà ở đây vẫn báo "đang tắt": máy tính đang tắt/ngủ, hoặc phiên đăng nhập admin hết hạn. Bấm <b>xem-nhat-ky.bat</b> để xem lỗi, hết hạn thì bấm lại <b>bat-tu-dong.bat</b>.</p>
  <p class="muted">Giữ cửa sổ trình duyệt của công cụ mở khi đang tìm hoặc tải. Nếu trang hỏi captcha, giải trong cửa sổ đó, công cụ chờ tối đa 60 giây. Mỗi lần tìm cách nhau ít nhất 30 giây để tránh bị khoá tài khoản.</p>`);
}

// ---------- khung chung ----------
function page(h, title, body) {
  const { $ } = L();
  K.shell('admin-viral', 'Video viral', `<div id="vjobs" class="box vjobs"></div>
  <div class="tabs adm-tabs">${TABS.map(([k, t]) => `<a class="tabl ${k === h ? 'on' : ''}" href="#${k}">${t}</a>`).join('')}</div>${body}`);
  paintJobs();
  const m = $('#modal'); if (m) m.onclick = e => { if (e.target === m || e.target.closest('[data-mclose]')) m.hidden = true; };
  $('#vjobs').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.id === 'vLogin') await job('login', {});
      if (b.id === 'vHelp') help();
      if (b.dataset.cancel) { await C().api('/rest/v1/viral_jobs?id=eq.' + b.dataset.cancel + '&status=eq.cho', { method: 'DELETE' }); await loadJobs(); paintJobs(); }
    } catch (err) { L().toast(nice(err)); }
  };
  return $;
}
function nice(e) {
  const m = String(e && e.message || e);
  if (/viral_|PGRST20[25]|does not exist|schema cache/.test(m)) return 'Chưa tạo bảng Video viral: chạy file supabase/viral.sql trên Supabase (xem README)';
  return m.slice(0, 200);
}
function refresh() { window.renderViral(location.hash.slice(1), K); }

// ---------- Chủ đề hot ----------
async function hot() {
  const { esc, toast } = L();
  const rows = await C().api(`/rest/v1/viral_hot?select=*&platform=eq.${plat}&order=captured_at.desc&limit=2`);
  const cur = rows[0], prev = rows[1], prevRank = new Map(((prev && prev.items) || []).map(i => [i.word, i.rank]));
  const items = (cur && cur.items) || [];
  const $ = page('admin-viral', 'Chủ đề hot', `
  <div class="vrow"><div class="tabs adm-tabs" style="margin:0">${Object.entries(PL).map(([k, t]) => `<button data-plat="${k}" class="${k === plat ? 'on' : ''}">${t}</button>`).join('')}</div>
  <button class="btn sm" id="hotNew">Lấy bảng hot mới</button>${items.length ? `<button class="btn ghost sm" id="hotVi">Dịch sang tiếng Việt</button>` : ''}
  <span class="muted">${cur ? 'Cập nhật ' + ago(cur.captured_at) : 'Chưa có dữ liệu'}</span></div>
  ${items.length ? `<div class="scroll box" style="padding:0"><table class="tb"><tr><th>#</th><th>Chủ đề</th><th>Độ hot</th><th>Đổi hạng</th><th></th></tr>
  ${items.map(i => { const p = prevRank.get(i.word), d = p ? p - i.rank : null; return `<tr><td><b>${i.rank}</b></td>
    <td><b>${esc(i.word)}</b>${i.label ? ` <span class="pay-b">${esc(i.label)}</span>` : ''}${i.vi ? `<br><span class="muted">${esc(i.vi)}</span>` : ''}</td>
    <td class="nowrap">${i.hot ? n(i.hot) : ''}${i.videos ? `<br><span class="muted">${n(i.videos)} video</span>` : ''}</td>
    <td class="nowrap">${!prev ? '' : d === null ? '<span class="pay-b">Mới</span>' : d > 0 ? `<span style="color:#147a50">↑${d}</span>` : d < 0 ? `<span class="bad">↓${-d}</span>` : '–'}</td>
    <td class="nowrap"><button class="lnk" data-find="${esc(i.word)}">Lấy video viral →</button></td></tr>`; }).join('')}</table></div>`
  : `<p class="muted">Bấm "Lấy bảng hot mới" để máy thu thập lấy bảng hot search (热搜) của ${PL[plat]}.</p>`}`);
  L().app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.plat) { plat = b.dataset.plat; hot(); }
      if (b.id === 'hotNew') await job('hot', { platform: plat });
      if (b.dataset.find) await job('search', { platform: plat, keyword: b.dataset.find, limit: 60 });
      if (b.id === 'hotVi') {
        b.disabled = true; b.textContent = 'Đang dịch...';
        const vi = await translate(items.map(i => i.word), 'Đây là các từ khoá đang hot trên mạng xã hội Trung Quốc. Dịch ngắn gọn, giữ nghĩa.');
        items.forEach((i, k) => { if (vi[k]) i.vi = vi[k]; });
        await C().api('/rest/v1/viral_hot?id=eq.' + cur.id, { method: 'PATCH', body: JSON.stringify({ items }) });
        hot();
      }
    } catch (err) { toast(nice(err)); b.disabled = false; }
  };
}
async function translate(lines, note) {
  if (!C().fn) throw new Error('AI chỉ chạy khi web đã nối Supabase');
  try { const r = await C().fn('ai', { task: 'translate', lines, note }); return (r && r.vi) || []; }
  catch (e) { throw new Error(e.status === 404 ? 'Chưa cài hàm AI trên Supabase (xem README phần Studio Video)' : String(e.message).includes('no_key') ? 'Chưa thêm khoá GEMINI_API_KEY hoặc ANTHROPIC_API_KEY cho hàm AI' : 'AI lỗi: ' + e.message); }
}

// ---------- Tìm video ----------
async function search() {
  const { esc, toast } = L();
  stats = await C().rpc('viral_stats', { p_platform: '' });
  const $ = page('admin-viral-search', 'Tìm video', `
  <div class="box"><h3>Tìm video viral theo từ khoá</h3>
  <p class="muted">Gõ từ khoá tiếng Trung (Douyin/RedNote tìm bằng tiếng Trung). Chưa biết chữ Trung thì bấm một gợi ý, hoặc <a class="lnk" href="https://translate.google.com/?sl=vi&tl=zh-CN" target="_blank" rel="noopener">dịch tiếng Việt sang tiếng Trung ↗</a>.</p>
  <form id="sForm" class="fg"><label class="fl">Nền tảng<select name="platform">${Object.entries(PL).map(([k, t]) => `<option value="${k}" ${k === plat ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="fl">Số bài cần lấy<select name="limit">${[30, 60, 100, 200].map(x => `<option ${x === 60 ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
  <label class="fl" style="grid-column:1/-1">Từ khoá<input name="keyword" required placeholder="vd 女包"></label>
  <button class="btn" style="grid-column:1/-1">Tìm và lưu vào kho</button></form>
  <h4>Gợi ý chủ đề</h4><div class="chips">${SUGGEST.map(([vi, zh]) => `<button class="chip" type="button" data-kw="${zh}">${vi} · ${zh}</button>`).join('')}</div></div>
  ${stats.topics.length ? `<div class="box"><h3>Chủ đề đã tìm</h3><div class="scroll"><table class="tb"><tr><th>Chủ đề</th><th>Nền tảng</th><th>Số video</th><th>Tổng thích</th><th></th></tr>
  ${stats.topics.map(t => `<tr><td><b>${esc(t.keyword)}</b></td><td>${PL[t.platform]}</td><td>${t.count}</td><td>${n(t.likes)}</td>
  <td class="nowrap"><button class="lnk" data-see="${esc(t.keyword)}" data-p="${t.platform}">Xem</button> · <button class="lnk" data-again="${esc(t.keyword)}" data-p="${t.platform}">Tìm lại</button></td></tr>`).join('')}</table></div></div>` : ''}`);
  const f = $('#sForm');
  f.onsubmit = async e => {
    e.preventDefault();
    try { plat = f.platform.value; await job('search', { platform: f.platform.value, keyword: f.keyword.value.trim(), limit: +f.limit.value }); f.keyword.value = ''; } catch (err) { toast(nice(err)); }
  };
  L().app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.kw) { f.keyword.value = b.dataset.kw; f.keyword.focus(); }
    if (b.dataset.see) { Object.assign(F, { keyword: b.dataset.see, platform: b.dataset.p }); location.hash = 'admin-viral-lib'; }
    if (b.dataset.again) { try { await job('search', { platform: b.dataset.p, keyword: b.dataset.again, limit: 60 }); } catch (err) { toast(nice(err)); } }
  };
}

// ---------- Kho video ----------
function libQuery() {
  const q = [`select=${COLS}`, 'limit=300'];
  if (F.keyword) q.push('keywords=cs.' + enc(pgArr(F.keyword)));
  if (F.platform) q.push('platform=eq.' + F.platform);
  if (F.min) q.push('likes=gte.' + F.min);
  if (F.video) q.push('is_video=is.true');
  if (F.dl) q.push('or=(file_path.not.is.null,local_file.not.is.null)');
  if (F.days) q.push('posted_at=gte.' + new Date(Date.now() - F.days * 864e5).toISOString());
  if (F.q) { const s = F.q.replace(/[",()*\\]/g, ' ').trim(); if (s) q.push((F.dl ? 'and=(or(' : 'or=(') + ['title', 'title_vi', 'author'].map(c => `${c}.ilike.*${enc(s)}*`).join(',') + (F.dl ? '))' : ')')); }
  q.push('order=' + (F.sort === 'posted_at' ? 'posted_at.desc.nullslast' : F.sort + '.desc'));
  return q.join('&');
}
async function lib() {
  const { esc, toast } = L();
  const [rows, st] = await Promise.all([C().api('/rest/v1/viral_videos?' + libQuery()), C().rpc('viral_stats', { p_platform: '' })]);
  vids = rows || []; stats = st;
  const topics = [...new Set(st.topics.map(t => t.keyword))];
  const $ = page('admin-viral-lib', 'Kho video', `
  <form id="lf" class="box vfil">
  <label class="fl">Chủ đề<select name="keyword"><option value="">Tất cả</option>${topics.map(t => `<option ${t === F.keyword ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
  <label class="fl">Nền tảng<select name="platform"><option value="">Cả hai</option>${Object.entries(PL).map(([k, t]) => `<option value="${k}" ${k === F.platform ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="fl">Thích tối thiểu<select name="min">${[0, 1e3, 1e4, 5e4, 1e5, 5e5, 1e6].map(x => `<option value="${x}" ${x === F.min ? 'selected' : ''}>${x ? n(x) : 'Không lọc'}</option>`).join('')}</select></label>
  <label class="fl">Đăng trong<select name="days">${[[0, 'Mọi lúc'], [1, '24 giờ'], [7, '7 ngày'], [30, '30 ngày'], [90, '90 ngày']].map(([v, t]) => `<option value="${v}" ${v === F.days ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="fl">Sắp xếp<select name="sort">${SORTS.map(([k, t]) => `<option value="${k}" ${k === F.sort ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="fl">Tìm trong tiêu đề<input name="q" value="${esc(F.q)}" placeholder="chữ Trung, Việt hoặc tên tác giả"></label>
  <label class="chip"><input type="checkbox" name="video" ${F.video ? 'checked' : ''}> Chỉ video</label>
  <label class="chip"><input type="checkbox" name="dl" ${F.dl ? 'checked' : ''}> Đã tải</label>
  </form>
  ${F.days ? '<p class="muted">RedNote thường không cho biết ngày đăng nên bài RedNote bị ẩn khi lọc theo ngày.</p>' : ''}
  <div class="vrow"><b>${vids.length}${vids.length === 300 ? '+' : ''} bài</b>
  ${vids.some(v => !v.title_vi && v.title) ? '<button class="btn ghost sm" id="libVi">Dịch tiêu đề sang tiếng Việt</button>' : ''}
  ${F.keyword ? `<button class="lnk bad" id="forget">Xoá chủ đề «${esc(F.keyword)}» khỏi kho</button>` : ''}</div>
  ${vids.length ? `<div class="vgrid">${vids.map(card).join('')}</div>` : '<p class="muted">Chưa có video. Vào tab "Tìm video" hoặc "Chủ đề hot" để lấy video.</p>'}`);
  const lf = $('#lf');
  lf.onchange = lf.onsubmit = e => {
    if (e.type === 'submit') e.preventDefault();
    Object.assign(F, { keyword: lf.keyword.value, platform: lf.platform.value, min: +lf.min.value, days: +lf.days.value, sort: lf.sort.value, q: lf.q.value, video: lf.video.checked ? 1 : 0, dl: lf.dl.checked ? 1 : 0 });
    lib().catch(err => toast(nice(err)));
  };
  let armed = null;
  L().app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const v = b.dataset.id && vids.find(x => x.id === b.dataset.id);
    try {
      if (b.dataset.get && v) { b.disabled = true; b.textContent = 'Đã gửi lệnh tải...'; await job('download', { id: v.id, prefer_h264: true }, b.dataset.get === 'edit' ? j => toStudio(j) : null); }
      if (b.dataset.edit && v) await openStudio(v, b);
      if (b.dataset.save && v) { b.disabled = true; const f = await fileOf(v); dl(f); b.disabled = false; }
      if (b.dataset.rm && v) {
        if (armed !== v.id) { armed = v.id; b.textContent = 'Bấm lần nữa để xoá'; return; }
        if (v.file_path) await rmFiles([v.file_path]);
        await C().api('/rest/v1/viral_videos?id=eq.' + enc(v.id), { method: 'DELETE' }); toast('Đã xoá video khỏi kho'); lib();
      }
      if (b.dataset.rmf && v) { await rmFiles([v.file_path]); await C().api('/rest/v1/viral_videos?id=eq.' + enc(v.id), { method: 'PATCH', body: JSON.stringify({ file_path: null }) }); toast('Đã xoá file trên máy chủ'); lib(); }
      if (b.id === 'forget') {
        if (armed !== 'forget') { armed = 'forget'; b.textContent = 'Bấm lần nữa để xoá chủ đề'; return; }
        const files = await C().rpc('viral_forget', { p_keyword: F.keyword }); if (files && files.length) await rmFiles(files);
        toast('Đã xoá chủ đề'); F.keyword = ''; lib();
      }
      if (b.id === 'libVi') {
        b.disabled = true; b.textContent = 'Đang dịch...';
        const todo = vids.filter(x => !x.title_vi && x.title).slice(0, 60);
        const vi = await translate(todo.map(x => x.title.slice(0, 300)), 'Đây là tiêu đề video trên Douyin/RedNote. Dịch tự nhiên, ngắn gọn, giữ hashtag.');
        await C().rpc('viral_set_vi', { p: todo.map((x, i) => ({ id: x.id, vi: vi[i] || '' })).filter(x => x.vi) });
        lib();
      }
    } catch (err) { toast(nice(err)); b.disabled = false; }
  };
}
function card(v) {
  const { esc } = L(), fi = v.file_info || {};
  const busy = jobs.some(j => j.kind === 'download' && j.params.id === v.id && (j.status === 'cho' || j.status === 'chay'));
  return `<div class="vcard"><a class="vcov" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">
    ${v.cover ? `<img src="${esc(v.cover)}" referrerpolicy="no-referrer" loading="lazy" alt="" onerror="this.remove()">` : ''}
    <span class="vpl ${v.platform}">${PL[v.platform]}</span>${v.duration ? `<span class="vdur">${dur(v.duration)}</span>` : ''}${!v.is_video ? '<span class="vdur">Ảnh</span>' : ''}</a>
  <div class="vbody"><p class="vtt" title="${esc(v.title)}">${esc(v.title || '(không có tiêu đề)')}</p>${v.title_vi ? `<p class="vtt vi">${esc(v.title_vi)}</p>` : ''}
  <p class="muted vau">${esc(v.author)}${v.posted_at ? ' · ' + new Date(v.posted_at).toLocaleDateString('vi-VN') : ''}</p>
  <p class="vnum"><span title="Lượt thích">♥ ${n(v.likes)}</span><span title="Bình luận">💬 ${n(v.comments)}</span><span title="Chia sẻ">↗ ${n(v.shares)}</span><span title="Lượt lưu">★ ${n(v.collects)}</span></p>
  <div class="vact">${!v.is_video ? '' : v.file_path ? `<button class="btn sm" data-edit="1" data-id="${esc(v.id)}">Sửa trong Studio Video</button>
    <span><button class="lnk" data-save="1" data-id="${esc(v.id)}">Lưu về máy</button> · <button class="lnk" data-rmf="1" data-id="${esc(v.id)}">Xoá file</button></span>
    <span class="muted">${fi.height ? fi.height + 'p · ' : ''}${fi.origin ? 'file gốc · ' : ''}${fi.h265 ? 'H.265 · ' : ''}${((v.file_size || 0) / 1048576).toFixed(1)} MB</span>`
    : busy ? '<span class="muted">Đang tải video...</span>'
    : `<button class="btn sm" data-get="edit" data-id="${esc(v.id)}">Tải và sửa trong Studio</button><button class="lnk" data-get="1" data-id="${esc(v.id)}">Chỉ tải về</button>
    ${v.local_file ? `<span class="muted" title="${esc(v.local_file)}">Đã có trên máy thu thập (file lớn hơn 50 MB)</span>` : ''}`}
    <button class="lnk muted" data-rm="1" data-id="${esc(v.id)}">Xoá khỏi kho</button></div></div></div>`;
}
async function fileOf(v) {
  const r = await C().raw('/storage/v1/object/authenticated/viral/' + v.file_path);
  if (!r.ok) throw new Error('Không lấy được file video (' + r.status + ')');
  const name = (v.title_vi || v.title || v.post_id).replace(/[\\/:*?"<>|#\r\n]+/g, ' ').trim().slice(0, 60) || v.post_id;
  return new File([await r.blob()], name + '.mp4', { type: 'video/mp4' });
}
function dl(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function openStudio(v, b) {
  if (!window.videoAddFile) throw new Error('Chưa có Studio Video');
  if (b) { b.disabled = true; b.textContent = 'Đang mở Studio...'; }
  L().toast('Đang chuyển video sang Studio Video...');
  await window.videoAddFile(await fileOf(v));
}
// Lệnh "Tải và sửa trong Studio" xong: tự mở video trong Studio Video
async function toStudio(j) {
  const { toast } = L();
  if (!j.result || !j.result.uploaded) { toast(j.result && j.result.too_big ? 'Video lớn hơn 50 MB nên chưa đưa lên web được. Mở file trên máy tính rồi tải vào Studio Video' : 'Video chưa được đưa lên web'); if (location.hash.startsWith('#admin-viral')) refresh(); return; }
  try {
    const rows = await C().api('/rest/v1/viral_videos?select=' + COLS + '&id=eq.' + enc(j.params.id));
    if (rows && rows[0]) await openStudio(rows[0]);
  } catch (e) { toast(nice(e)); }
}
async function rmFiles(paths) {
  const r = await C().raw('/storage/v1/object/viral', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths.filter(Boolean) }) });
  if (!r.ok) throw new Error('Không xoá được file (' + r.status + ')');
}

// ---------- Thống kê ----------
let sPlat = '';
async function statsPage() {
  const { esc } = L();
  stats = await C().rpc('viral_stats', { p_platform: sPlat });
  page('admin-viral-stats', 'Thống kê', `
  <div class="tabs adm-tabs">${[['', 'Cả hai'], ...Object.entries(PL)].map(([k, t]) => `<button data-sp="${k}" class="${k === sPlat ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div class="kpis"><div><span class="muted">Video trong kho</span><b>${n(stats.total)}</b></div><div><span class="muted">Chủ đề</span><b>${stats.topics.length}</b></div>
  <div><span class="muted">Đã tải lên web</span><b>${stats.downloaded}</b></div><div><span class="muted">Dung lượng đang dùng</span><b>${stats.stored_mb} MB</b><span class="muted">gói miễn phí: 1.000 MB</span></div></div>
  <div><div class="box"><h3>So sánh chủ đề</h3>${stats.topics.length ? `<div class="scroll"><table class="tb"><tr><th>Chủ đề</th><th>Nền tảng</th><th>Video</th><th>Tổng thích</th><th>TB mỗi video</th><th>Cao nhất</th><th>Bình luận</th><th>Chia sẻ</th></tr>
  ${stats.topics.map(t => `<tr><td><button class="lnk" data-see="${esc(t.keyword)}" data-p="${t.platform}">${esc(t.keyword)}</button></td><td>${PL[t.platform]}</td><td>${t.count}</td><td><b>${n(t.likes)}</b></td><td>${n(t.avg)}</td><td>${n(t.top)}</td><td>${n(t.comments)}</td><td>${n(t.shares)}</td></tr>`).join('')}</table></div>` : '<p class="muted">Chưa có dữ liệu.</p>'}</div>
  <div class="box"><h3>Hashtag nổi bật</h3><p class="muted">Xếp theo tổng lượt thích của các video gắn hashtag đó.</p>
  ${stats.tags.length ? `<ol class="vtags">${stats.tags.map(t => `<li><b>#${esc(t.tag)}</b><span>${n(t.likes)}</span></li>`).join('')}</ol>` : '<p class="muted">Chưa có hashtag.</p>'}</div></div>`);
  L().app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sp != null) { sPlat = b.dataset.sp; statsPage(); }
    if (b.dataset.see) { Object.assign(F, { keyword: b.dataset.see, platform: b.dataset.p }); location.hash = 'admin-viral-lib'; }
  };
}

// ---------- điều hướng ----------
window.renderViral = async (h, kit) => {
  K = kit;
  const { app, esc } = L();
  if (!C().on || !C().api) {
    K.shell('admin-viral', 'Video viral', `<div class="box note"><b>Cần nối Supabase trước.</b> Video viral lấy dữ liệu qua một máy thu thập chạy trên máy tính của bạn và lưu vào Supabase. Điền <code>config.js</code> và chạy <code>supabase/viral.sql</code> theo README rồi mở lại trang này.</div>`);
    return;
  }
  app.innerHTML = '<div class="wrap" style="padding:80px 16px;text-align:center"><p class="muted">Đang tải...</p></div>';
  try {
    await loadJobs(); watchJobs();
    if (h === 'admin-viral-search') await search();
    else if (h === 'admin-viral-lib') await lib();
    else if (h === 'admin-viral-stats') await statsPage();
    else await hot();
  } catch (e) {
    console.warn(e);
    K.shell('admin-viral', 'Video viral', `<div class="box note"><b>Không tải được dữ liệu.</b> ${esc(nice(e))}</div>`);
  }
};
})();
