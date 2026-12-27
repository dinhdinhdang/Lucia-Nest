"use strict";
/* ---------- tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const ymd = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const daysTo = s => { const [y, m, d] = s.split("-"), n = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
const FACE = {}, face = m => FACE[m] ||= `url("data:image/svg+xml,${encodeURIComponent(cat.face(m))}")`;
let toastT; const toast = (m, mood = /^(Đã|Xong|Mini soạn xong)/.test(m) ? "happy" : /^(Chưa|Không|Mic|Mạng|Đang hết|Nội dung|Đây không)/.test(m) ? "cry" : "smug") => { const t = $("#toast"); t.style.backgroundImage = face(mood); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3800); };
const PLAY = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 .5 9.5 5 2 9.5z"/></svg>';

/* ---------- lưu tiến độ trong trình duyệt: mỗi khóa {v, t} ---------- */
const KEY = "el-v1"; let S = {};
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
const get = (k, d) => S[k] && S[k].v != null ? S[k].v : d;
function put(k, v) { S[k] = { v, t: Date.now() }; local(); }
function local() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
const bump = (n = 1) => put("day:" + ymd(), get("day:" + ymd(), 0) + n);
const streak = () => { let n = 0, i = get("day:" + ymd()) ? 0 : -1; while (get("day:" + addDays(i))) { n++; i--; } return n; };

/* ---------- nội dung ---------- */
const nm = s => String(s);
const L = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const LONG = LESSONS;
const SK = { nghe: "Nghe", noi: "Nói", viet: "Viết" };
const skills = l => Object.keys(SK).filter(k => k === "noi" || (k === "nghe" ? l.lines.length : l.lines.length || l.write));
const done = (l, s) => get("done:" + l.id + ":" + s);
function markDone(l, s) { if (!done(l, s)) { put("done:" + l.id + ":" + s, 1); toast("Xong phần " + SK[s] + " của bài này."); } }
const speaker = (l, w) => w === "B" ? "Bạn" : "Đối phương";
const homeOf = () => ["hoc", "Tất cả bài"], getL = id => L[id];
const clip = (x, n = 600) => (typeof x === "string" ? x : "").trim().slice(0, n);

/* ---------- so khớp câu ---------- */
const ONE = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TEN = ",,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety".split(",");
function words(n) {
  if (n < 20) return ONE[n]; if (n < 100) return TEN[n / 10 | 0] + (n % 10 ? " " + ONE[n % 10] : "");
  if (n < 1000) return ONE[n / 100 | 0] + " hundred" + (n % 100 ? " " + words(n % 100) : "");
  for (const [v, w] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]]) if (n >= v) return words(Math.floor(n / v)) + " " + w + (n % v ? " " + words(n % v) : "");
}
function toks(s) {
  s = String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/(\d),(?=\d{3})/g, "$1").replace(/%/g, " percent ")
    .replace(/(?<![a-z\d.])(\d{1,12})(?:\.(\d+))?(?![a-z\d])/g, (_, a, b) => " " + words(+a) + (b ? " point " + [...b].map(c => ONE[c]).join(" ") : "") + " ")
    .replace(/\bcan't\b|\bcannot\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not").replace(/\blet's\b/g, "let us")
    .replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ll\b/g, " will").replace(/'ve\b/g, " have").replace(/'d\b/g, " would").replace(/\b(that|it|here|what|there|he|she|how|who)'s\b/g, "$1 is")
    .replace(/\bok\b/g, "okay").replace(/[^a-z0-9' ]+/g, " ").replace(/'/g, "");
  return s.split(/\s+/).filter(w => w && w !== "and");
}
function compare(target, said) {
  const disp = target.split(/\s+/).map(w => ({ w, n: 0, ok: 0 })), T = [];
  disp.forEach((d, i) => toks(d.w).forEach(t => { T.push([t, i]); d.n++; }));
  const A = toks(said), n = T.length, m = A.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = T[i][0] === A[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (T[i][0] === A[j]) { disp[T[i][1]].ok++; i++; j++; } else D[i + 1][j] >= D[i][j + 1] ? i++ : j++;
  return { miss: disp.filter(d => d.ok < d.n).map(d => d.w.replace(/^\W+|\W+$/g, "")), hits: disp.filter(d => d.n && d.ok === d.n).map(d => d.w.replace(/^\W+|\W+$/g, "")), pct: n ? Math.round(100 * D[0][0] / n) : 0, html: disp.map(d => `<span class="${d.ok === d.n ? "hit" : "miss"}">${esc(d.w)}</span>`).join(" ") };
}

/* ---------- giọng đọc ---------- */
let turn = 0, cutAt = 0, utter = null;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const here = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const rate = () => +get("rate", 0.85);
function coneOn(b) { $$(".cone").forEach(c => c.classList.toggle("play", b)); document.body.classList.toggle("talking", b); }
/* Giọng thu sẵn (thư mục a/, thu bằng Kokoro-82M, giấy phép Apache 2.0) phát qua thẻ audio, nên không phụ thuộc giọng của máy.
   Câu nào không có file thì mới dùng giọng của máy. SND là danh sách mã file công khai, SND_MY là file nằm trong gói bài riêng. */
const sndKey = s => {
  s = String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9%$']+/g, " ").trim(); let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x5bd1e995) >>> 0; b = (b ^ b >>> 13) >>> 0; }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0").slice(0, 4);
};
const sndHas = new Set((window.SND || "").match(/.{12}/g) || []), sndUrl = {}, AU = new Audio(); let auEnd = null, sndLog = [];
AU.preload = "auto"; AU.setAttribute("playsinline", "");
const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
const note = t => { sndLog.push(t); if (sndLog.length > 6) sndLog.shift(); const e = $("#sndlog"); if (e) e.textContent = sndLog.join("\n"); };
function sndSrc(text) {
  const k = sndKey(text), my = window.SND_MY?.[k];
  if (my) return sndUrl[k] ||= URL.createObjectURL(new Blob([Uint8Array.from(atob(my), c => c.charCodeAt(0))], { type: "audio/mpeg" }));
  return sndHas.has(k) ? "a/" + k + ".mp3" : null;
}
/* true: đọc xong, false: bị ngắt, null: file không phát được */
function fileSpeak(src, r) {
  return new Promise(res => {
    let last = -1, still = 0; const watch = setInterval(() => { if (AU.currentTime === last) { if (++still > 15) fin(null, "file đứng im"); } else { last = AU.currentTime; still = 0; } }, 500);
    const fin = (v, why) => { if (auEnd !== fin) return; auEnd = null; clearInterval(watch); AU.onended = AU.onerror = null; if (v !== false) note(v ? `File thu sẵn: phát xong ${AU.currentTime.toFixed(1)} giây` : "File thu sẵn: lỗi " + why); else AU.pause(); if (v === null) AU.pause(); res(v); };
    auEnd = fin; AU.onended = () => fin(true); AU.onerror = () => fin(null, "tải file, mã " + (AU.error?.code || "?"));
    AU.src = src; AU.defaultPlaybackRate = AU.playbackRate = r; AU.preservesPitch = true; AU.volume = 1; AU.muted = false;
    AU.play()?.catch(e => fin(null, e.name));
  });
}
function stopVoice() { turn++; auEnd?.(false); try { if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); cutAt = Date.now(); } } catch { } session("auto"); coneOn(false); }
async function speak(text, who = "B", r = rate(), only) {
  stopVoice(); const me = turn; text = nm(text); coneOn(true); let ok = null; session("playback");
  lastSaid = [text, who, r]; const src = only === "may" ? null : sndSrc(text);
  if (src) ok = await fileSpeak(src, r);
  if (ok === null && me === turn && only !== "file") { ok = await deviceSpeak(text, who, r, me); if (me === turn) note(ok ? "Giọng của máy: báo đã đọc xong" : "Giọng của máy: không đọc được"); }
  if (me === turn) { coneOn(false); if (!ok) (IOS ? hearBar("no") : toast("Chưa phát được tiếng. Kiểm tra âm lượng, hoặc mở trang bằng Chrome.")); }
  if (ok && me === turn) askHear();
  return !!ok && me === turn;
}
function deviceSpeak(text, who, r, me) {
  return new Promise(res => {
    if (!window.speechSynthesis) return res(false);
    const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices().filter(v => /^en[-_](US|GB)/i.test(v.lang)).sort((a, b) => /natural|online|google|siri|premium|enhanced/i.test(b.name) - /natural|online|google|siri|premium|enhanced/i.test(a.name) || /US/i.test(b.lang) - /US/i.test(a.lang));
    u.lang = "en-US"; u.rate = r; utter = u;
    /* iPhone liệt kê cả giọng chưa tải về, chọn trúng là im; nên chỉ dùng giọng cơ bản hoặc để máy tự chọn */
    if (IOS) { const base = ["Samantha", "Daniel", "Karen"].map(n => speechSynthesis.getVoices().find(v => v.name === n && v.localService)).filter(Boolean); if (base.length) u.voice = base[{ B: 0, A: 1, S: 2 }[who] % base.length || 0]; }
    else if (vs.length) u.voice = vs[{ B: 0, A: 1, S: 2 }[who] % vs.length || 0];
    let started = false, t0 = 0; const t1 = setTimeout(() => started || fin(false), 4000), t2 = setTimeout(() => fin(true), 4000 + text.length * 140 / r);
    const fin = v => { clearTimeout(t1); clearTimeout(t2); res(v && me === turn); };
    u.onstart = () => { started = true; t0 = Date.now(); }; u.onerror = () => fin(false);
    /* đọc xong quá nhanh nghĩa là máy bỏ qua, không phát ra tiếng */
    u.onend = () => fin(!(IOS && text.length > 12 && Date.now() - t0 < 150));
    /* Safari bỏ câu mới nếu đọc ngay sau khi hủy câu cũ */
    const go = () => { if (me !== turn) return fin(false); try { speechSynthesis.resume(); } catch { } speechSynthesis.speak(u); };
    Date.now() - cutAt < 120 ? setTimeout(go, 120) : go();
  });
}

/* ---------- kiểm tra tiếng ----------
   Trang không biết loa có kêu thật không, nên trên iPhone hỏi một lần rồi nhớ theo máy. */
let lastSaid = null;
function askHear() { if (IOS && !here("el-hear") && !$("#hear")) hearBar("ask"); }
function hearBar(m) {
  let b = $("#hear"); if (!b) { b = document.createElement("div"); b.id = "hear"; b.setAttribute("role", "status"); document.body.append(b); }
  b.innerHTML = m === "ask" ? `<p>Bạn có nghe tiếng không?</p><div class="row"><button class="hot" data-a="hearY">Có nghe</button><button data-a="hearN">Không nghe</button></div>`
    : `<p><b>Thử tiếng</b></p><p class="small">Bấm từng nút và nghe thử. Trong lúc đọc, bấm nút tăng âm lượng của máy.</p><div class="row"><button class="hot" data-a="sndT" data-v="file">Thử giọng thu sẵn</button><button data-a="sndT" data-v="may">Thử giọng của máy</button></div>
    <pre id="sndlog" class="small" style="white-space:pre-wrap;margin:0;font:inherit;font-size:14px"></pre><details><summary>Cả hai đều im?</summary><ol>${IOS ? "<li>Tắt chế độ im lặng của iPhone: gạt nút bên trái máy, hoặc bấm hình cái chuông trong Trung tâm điều khiển.</li>" : ""}<li>Tắt Bluetooth, vì tiếng có thể đang phát ra tai nghe hay loa khác.</li><li>Mở trang bằng Safari hoặc Chrome, đừng mở trong Zalo hay Facebook.</li><li>Chụp màn hình khung này rồi gửi trong chat với Claude.</li></ol></details><div class="row"><button data-a="hearY">Đóng</button></div>`;
  const l = $("#sndlog"); if (l) l.textContent = sndLog.join("\n") || "Chưa thử lần nào.";
}
const again = () => { const [t, w, r] = lastSaid || ["Can you hear me now?", "B", rate()]; speak(t, w, r); };

/* ---------- mic: chữ và thu âm ---------- */
let dict = null, hear = null, rec = null;
/* nhận giọng nói của trình duyệt (Chrome, Edge, Safari) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function browserDict() {
  let on = {}, r = null, stopped = null;
  return {
    onPartial: f => on.p = f, onFinal: f => on.f = f, onState: f => on.s = f,
    start: () => new Promise((ok, no) => {
      let last = "", err = ""; r = new SR(); r.lang = "en-US"; r.interimResults = true; r.continuous = !/Android/i.test(navigator.userAgent);
      r.onstart = () => ok();
      r.onresult = e => { last = [...e.results].map(x => x[0].transcript).join(" ").trim(); on.p?.({ text: last }); };
      r.onerror = e => { err = e.error; };
      r.onend = () => { r = null; if (/not-allowed|service-not/.test(err)) no({ code: "not_granted" }); else if (/audio-capture|network|language/.test(err)) { toast(err === "network" ? "Mạng yếu nên máy chưa nghe được." : "Không tìm thấy mic."); no({ code: err, told: 1 }); } if (last) on.f?.({ text: last }); stopped?.(); stopped = null; on.s?.({ state: "idle" }); };
      try { r.start(); } catch (e) { r = null; no(e); }
    }),
    stop: () => new Promise(ok => { if (!r) return ok(); stopped = ok; r.stop(); setTimeout(ok, 1500); })
  };
}
function setupDict(d) {
  dict = d; document.body.classList.add("has-dict");
  d.onPartial(({ text }) => hear && (hear.el.value = (hear.base + " " + text).trim()));
  d.onFinal(({ text }) => { if (hear) { hear.base = (hear.base + " " + text).trim(); hear.el.value = hear.base; hear.el.dispatchEvent(new Event("input", { bubbles: true })); } });
  d.onState(({ state }) => { const h = hear; if (state === "listening" || !h || h.stopping) return; h.btn.textContent = "Nói bằng mic"; hear = null; if (h.el.isConnected && h.el.value.trim()) A[h.btn.dataset.then]?.(); });
}
function listen(btn) {
  if (hear) {
    const h = hear; if (h.stopping) return; h.stopping = true; h.btn.textContent = "Đang ghi nốt…";
    dict.stop().catch(() => { }).then(() => { if (hear === h) hear = null; h.btn.textContent = "Nói bằng mic"; if (h.el.isConnected && h.el.value.trim()) A[h.btn.dataset.then]?.(); }); return;
  }
  stopAuto(); stopVoice(); const el = $("#" + btn.dataset.for); const p = dict.start();
  hear = { el, btn, base: btn.dataset.add ? el.value.trim() : "" }; if (!btn.dataset.add) el.value = ""; btn.textContent = "Tui nói xong";
  p.catch(e => { hear = null; btn.textContent = "Nói bằng mic"; if (e?.code === "not_granted") document.body.classList.remove("has-dict"); if (!e?.told) toast("Mic chưa dùng được. Bạn gõ, hoặc dùng mic trên bàn phím điện thoại."); });
}
async function record(btn) {
  if (rec) { rec.stop(); return; }
  stopAuto(); stopVoice();
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = []; rec = new MediaRecorder(st);
    rec.ondataavailable = e => parts.push(e.data);
    rec.onstop = () => { st.getTracks().forEach(t => t.stop()); const box = $("#recbox"); if (box) { const a = document.createElement("audio"); a.controls = true; a.src = URL.createObjectURL(new Blob(parts, { type: rec.mimeType })); box.replaceChildren(a); a.play().catch(() => { }); } rec = null; if (btn.isConnected) btn.textContent = "Thu lại"; };
    rec.start(); btn.textContent = "Dừng thu";
  } catch { rec = null; document.body.classList.remove("has-rec"); toast("Không mở được mic ở đây. Thử mở trang bằng Chrome."); }
}

/* ---------- điều hướng ---------- */
const route = () => decodeURIComponent(location.hash.slice(1)) || "hoc";
let ui = {}, auto = 0;
const stopAuto = () => { auto++; $$(".js-auto").forEach(b => b.textContent = "Chạy cả bài"); };
function leave() { stopAuto(); stopVoice(); clearInterval(ui.tick); if (rec) try { rec.stop(); } catch { } if (hear) { hear.stopping = true; hear = null; dict.stop().catch(() => { }); } }
/* thanh tab dài thì cuộn tới tab đang chọn */
function showTab() { $$(".tabs").forEach(t => { const o = $(".on", t); if (o) t.scrollLeft = o.offsetLeft - t.offsetLeft - 40; }); }
function render() {
  const r = route(), m = r.match(/^bai-(\w+)-(nghe|noi|viet)(-vong|-vai)?$/), main = $("#main"), les = m && getL(m[1]); let on = r;
  if (les) { on = "hoc"; if (m[3]) ui.m ??= m[3].slice(1); main.innerHTML = lesson(les, m[2]); }
  else if (r === "tu-dien") main.innerHTML = dictV(); else if (r === "luyen-noi") main.innerHTML = speakV();
  else if (r === "the" || r === "the-loi") { on = "the"; if (r === "the-loi") ui.k ??= "err"; main.innerHTML = cards(); }
  else { on = "hoc"; main.innerHTML = ({ khung: khungV, "phan-biet": pairV, tuan: tuanV, "lo-trinh": pathV, "trinh-do": levelV }[r] || home)(); }
  showTab(); navOn(on);
}
function navOn(on) {
  $$("nav a").forEach(a => { const y = a.hash === "#" + on; a.classList.toggle("on", y); y ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
}
addEventListener("hashchange", () => { leave(); ui = {}; render(); scrollTo(0, 0); });

/* ---------- trang chủ ---------- */
const ICON = {
  mau: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 14h22v20H5z" fill="#7cc8f7"/><path d="M27 20h7l5 6v8H27z" fill="#fff"/><circle cx="13" cy="35" r="4" fill="#fff"/><circle cx="32" cy="35" r="4" fill="#fff"/><path d="M16 14v7"/></svg>'],
  camp: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 20h30v19H7z" fill="#7cc8f7"/><path d="M4 13h36v7H4zM22 13v26"/><path d="M22 13q-11 0-9-6t9 6q-2-12 7-7t-7 7"/></svg>'],
  live: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="12" y="4" width="20" height="36" rx="5" fill="#7cc8f7"/><path d="M19 17v10l8-5z" fill="#fff"/><path d="M20 35h4M6 14q-4 8 0 16M38 14q4 8 0 16"/></svg>'],
  brand: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 18l9-8 8 4 8-4 9 8-6 14-11 6-11-6z" fill="#7cc8f7"/><path d="M22 14l-6 8q4 4 8 0l9 10"/></svg>'],
  ops: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 14 22 6l16 8v17l-16 8-16-8z" fill="#7cc8f7"/><path d="m6 14 16 8 16-8M22 22v17M14 10l16 8v6"/></svg>'],
  crea: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M22 6C11 6 5 14 5 22s7 16 16 16c5 0 4-4 3-6s0-5 4-5h5c4 0 6-3 6-7C39 12 32 6 22 6z" fill="#7cc8f7"/><circle cx="14" cy="19" r="2.500" fill="#fff"/><circle cx="21" cy="13" r="2.500" fill="#fff"/><circle cx="30" cy="16" r="2.500" fill="#fff"/></svg>'],
  data: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 6v32h32"/><path d="M12 26h6v12h-6zM21 18h6v20h-6zM30 10h6v28h-6z" fill="#7cc8f7"/></svg>'],
  team: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="22" cy="13" r="7" fill="#7cc8f7"/><path d="M8 38q0-14 14-14t14 14z" fill="#7cc8f7"/><path d="m17 32 4 4 7-8"/></svg>'],
  chat: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 8h32v21H22l-9 8v-8H6z" fill="#7cc8f7"/><path d="M13 16h18M13 22h11"/></svg>'],
  daily: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 16h24v11q0 10-12 10T8 27z" fill="#7cc8f7"/><path d="M32 19h3q5 0 4 5t-7 5M15 11q-3-3 0-6M23 11q-3-3 0-6"/></svg>'],
  trip: ['sky', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="6" y="14" width="32" height="24" rx="5" fill="#7cc8f7"/><path d="M16 14V9q0-3 3-3h6q3 0 3 3v5M14 14v24M30 14v24"/></svg>'],
  ecom: ['mint', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 15h28l-3 24H11z" fill="#7cc8f7"/><path d="M15 19v-7q7-11 14 0v7"/><path d="M17 29q5 5 10 0"/></svg>'],
  sale: ['sun', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 8h15l18 18-14 14L6 22z" fill="#fff"/><circle cx="14" cy="16" r="3" fill="#7cc8f7"/><path d="m20 27 7-7"/></svg>'],
  mkt: ['lav', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 18h8L34 8v28L16 26H8z" fill="#7cc8f7"/><path d="M13 26l3 11h6l-3-10M39 17q3 5 0 10"/></svg>'],
  work: ['peach', '<svg viewBox="0 0 44 44" fill="none" stroke="#14304d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 8h26v17H17l-7 7v-7H5z" fill="#7cc8f7"/><path d="M35 17h4v16h-4v6l-7-6h-9v-4"/><path d="M13 16.500h.1M18 16.500h.1M23 16.500h.1" stroke-width="4"/></svg>']
};
const judge = p => p >= 95 ? ["ok", "Khớp gần hết luôn. Duyệt!"] : p >= 80 ? ["smug", "Cũng được đó. Còn chút xíu nữa thôi."] : p >= 50 ? ["shock", "Ủa, câu này lạ à nha. Nghe mẫu rồi thử lại."] : ["cry", "Trớt quớt rồi. Nghe chậm một lần rồi thử lại nha."];
const miniSay = (t, mood = "idle") => `<div class="say">${cat.face(mood)}<div class="bub">${t}</div></div>`;
const skillBtns = l => `<div class="sk">${skills(l).map(s => `<a class="btn ${done(l, s) ? "done" : ""}" href="#bai-${l.id}-${s}">${SK[s]}${done(l, s) ? " ✓" : ""}</a>`).join("")}</div>`;
/* dấu Mới, Đã sửa: bài có add hoặc upd (năm-tháng-ngày); mở bài thì ghi lại mốc đã xem, sửa lần nữa với ngày mới thì dấu hiện lại */
const stampOf = l => [l.add, l.upd].filter(Boolean).sort().at(-1) || "";
const markOf = l => { const s = stampOf(l), seen = get("seen:" + l.id, ""); return !s || seen >= s ? "" : l.upd && (seen || skills(l).some(k => done(l, k)) || !l.add) ? "Đã sửa" : "Mới"; };
const badge = l => { const m = markOf(l); return m ? ` <i class="mk ${m === "Mới" ? "" : "up"}">${m}</i>` : ""; };
function newsV() {
  const a = PATH_L.filter(markOf).sort((x, y) => stampOf(y).localeCompare(stampOf(x))); if (!a.length) return "";
  return `<div class="card stackv" style="grid-column:1/-1"><h2>Bài mới và bài vừa sửa</h2><div class="news">${a.slice(0, 8).map(l => `<div>${slimRow(l)}${l.note && l.upd ? `<p class="soft small">${esc(l.note)}</p>` : ""}</div>`).join("")}</div></div>`;
}
const lesRow = l => `<div class="les"><div><h3>${esc(l.title)}${badge(l)}</h3><p class="soft small">${esc(nm(l.scene))}</p></div>${skillBtns(l)}</div>`;
const nextOf = arr => { for (const l of arr) for (const s of skills(l)) if (!done(l, s)) return [l, s]; return [arr[0], skills(arr[0])[0]]; };
const cone = (a, extra = "") => `<button class="cone" data-a="${a}" ${extra} aria-label="Nghe">${PLAY}</button>`;
function home() {
  const [l, s] = nextOf(PATH_L), ln = l.lines.find(x => x[0] === "B"), n = get("day:" + ymd(), 0), k = streak();
  return `<div class="band"><section class="wrap wide hero"><div class="say1"><p>${n >= 20 ? "Chăm dữ vậy, Mini mê rồi đó." : n ? "Mini đọc mẫu, bạn nhại theo nhé." : "Mini chờ nãy giờ, bạn học chưa?"} Bài kế tiếp: ${esc(l.title)}</p>
  <h1 class="big">${cone("say", `data-t="${esc(ln[1])}"`)}${esc(ln[1])}</h1><p>${esc(ln[2])}</p>
  <div class="foot"><a class="btn hot" href="#bai-${l.id}-${s}">Học phần ${SK[s]}</a><span class="pill">Hôm nay ${n} lượt luyện${k > 1 ? `, ${k} ngày liên tục` : ""}</span></div></div>
  <div class="side">${cat(n >= 20 ? "love" : n ? "happy" : "idle", n ? "mic" : "")}<a class="strip" href="#lo-trinh"><span>Lộ trình học</span><b>Tuần ${weekNow() + 1}</b><span>Xem tuần này</span></a></div></section></div>
  <section class="wrap wide grid">${newsV()}${pathCard()}${TOPICS.map(([id, t]) => `<div class="card topic"><h2 style="background:var(--${ICON[id][0]})">${ICON[id][1]}${esc(t)}</h2><div>${LONG.filter(x => x.topic === id).map(lesRow).join("")}</div></div>`).join("")}${moreHome()}</section>
  <section class="wrap wide" style="padding-top:0"><details class="card"><summary>Cài đặt giọng đọc và màu lông Mini</summary><div class="row">
  <button data-a="hearHelp">Thử tiếng</button>${rateSel()}<label for="coat">Mini</label><select id="coat" data-c="coat3">${[["tam", "Tam thể"], ["trang", "Trắng, kính râm"], ["cam", "Mướp cam"], ["den", "Mèo đen"]].map(([v, t]) => `<option value="${v}" ${get("coat3", "tam") === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
  <p class="soft small" style="margin-top:10px">Trang đọc bằng giọng thu sẵn. Câu bạn tự thêm thì dùng giọng của máy.</p></details></section>`;
}
const rateSel = () => `<select id="rate" data-c="rate" aria-label="Tốc độ đọc">${[[.7, "Chậm 0.7"], [.85, "Vừa 0.85"], [1, "Thật 1.0"], [1.15, "Nhanh 1.15"]].map(([v, t]) => `<option value="${v}" ${v === rate() ? "selected" : ""}>${t}</option>`).join("")}</select>`;

/* ---------- bài học ---------- */
function lesson(l, s) {
  if (!skills(l).includes(s)) s = "noi";
  const st = stampOf(l); if (st && get("seen:" + l.id, "") < st) put("seen:" + l.id, st);
  ui.l = l; ui.s = s; ui.i ??= Math.min(get("pos:" + l.id + s, 0), Math.max(0, l.lines.length - 1));
  return `<section class="wrap stackv" style="max-width:860px"><a class="small" href="#${homeOf(l)[0]}">${homeOf(l)[1]}</a><h1 style="font-size:clamp(28px,5vw,42px)">${esc(l.title)}</h1>${miniSay(esc(nm(l.scene)), s === "nghe" ? "listen" : "idle")}${l.upd && l.note ? `<p class="small"><i class="mk up" style="margin:0 8px 0 0">Đã sửa ${dm(l.upd)}</i>${esc(l.note)}</p>` : ""}
  <div class="tabs">${skills(l).map(k => `<a class="btn ${k === s ? "on" : ""}" href="#bai-${l.id}-${k}">${SK[k]}</a>`).join("")}</div>
  <div id="pane" class="stackv">${{ nghe: ngheV, noi: noiV, viet: vietV }[s](l)}</div></section>`;
}
const pane = () => { const f = { nghe: ngheV, noi: noiV, viet: vietV }[ui.s]; $("#pane").innerHTML = f(ui.l); showTab(); };
const go = i => { ui.i = i; ui.rv = 0; put("pos:" + ui.l.id + ui.s, i); ui.said = ""; };
const nextSkill = () => { const a = skills(ui.l), k = a[a.indexOf(ui.s) + 1]; return k ? `<a class="btn hot" href="#bai-${ui.l.id}-${k}">Qua phần ${SK[k]}</a>` : `<a class="btn hot" href="#${homeOf(ui.l)[0]}">Chọn bài khác</a>`; };
const finish = t => `<div class="card end">${cat(["ok", "love", "laugh", "smug"][ui.l.title.length % 4])}<div class="stackv"><h2>${t}</h2><p>${["Mini duyệt.", "Giỏi vậy ai chịu nổi.", "Dễ ợt, cười xỉu.", "Bài này đâu có làm khó được mình."][ui.l.title.length % 4]}</p><div class="row">${nextSkill()}<button data-a="again">Làm lại</button></div></div></div>`;

/* Nghe */
function gaps(en) {
  const w = en.split(/\s+/), c = w.map((x, i) => [i, x.replace(/[^a-z]/gi, "").length, x]).filter(x => x[1] >= 4 && /^["“]?[a-z]+[.,?!"”]*$/.test(x[2])).sort((a, b) => b[1] - a[1] || a[0] - b[0]), out = [];
  for (const x of c) if (out.length < Math.max(1, Math.min(4, Math.round(w.length / 4))) && !out.some(i => Math.abs(i - x[0]) < 2)) out.push(x[0]);
  return new Set(out);
}
function ngheV(l) {
  if (ui.i >= l.lines.length) return finish("Nghe xong cả bài");
  const [who, en0, vi] = l.lines[ui.i], en = nm(en0), full = get("full"), g = gaps(en);
  return `<div class="tabs"><button data-a="full" data-v="" class="${full ? "" : "on"}">Điền từ thiếu</button><button data-a="full" data-v="1" class="${full ? "on" : ""}">Chép cả câu</button></div>
  <div class="bar"><i style="width:${100 * ui.i / l.lines.length}%"></i></div>
  <div class="card stackv"><div class="row">${cone("say", `data-t="${esc(en0)}" data-w="${who}"`)}<div class="stackv" style="gap:8px"><p>Câu ${ui.i + 1} trên ${l.lines.length}, ${esc(speaker(l, who))} nói</p><div class="row"><button data-a="say" data-t="${esc(en0)}" data-w="${who}" data-r="0.7">Nghe chậm</button>${IOS ? `<button data-a="hearHelp">Không nghe tiếng?</button>` : ""}${rateSel()}</div></div></div>
  ${full || !g.size ? `<label for="dic">Gõ lại câu bạn nghe được</label><textarea id="dic" data-enter="check" autocapitalize="off" spellcheck="false" style="min-height:80px"></textarea>`
      : `<p class="en">${en.split(/\s+/).map((w, i) => { if (!g.has(i)) return esc(w); const [, a, b, c] = w.match(/^(\W*)(.*?)(\W*)$/); return `${esc(a)}<input class="gap" id="g${i}" data-w="${esc(b)}" data-enter="check" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Từ thiếu" style="width:${b.length + 3}ch">${esc(c)}`; }).join(" ")}</p>`}
  <div class="row"><button class="hot" data-a="check">Kiểm tra</button><button data-a="hint">Gợi ý</button><button data-a="reveal">Xem đáp án</button></div><div id="out" class="res" hidden></div></div>`;
}
function showLine(html) { const [, en, vi] = ui.l.lines[ui.i], o = $("#out"); o.hidden = false; o.innerHTML = html + `<p class="en" style="font-size:20px">${esc(nm(en))}</p><p class="soft">${esc(nm(vi))}</p><div class="row"><button class="hot" data-a="nextL">Câu tiếp</button></div>`; }

/* Nói */
function noiV(l) {
  const modes = [...(l.lines.length ? [["nhai", "Nhại theo"], ["vai", l.lines.some(x => x[0] !== "B") ? "Đóng vai" : "Nói không nhìn"]] : []), ...(l.qa.length ? [["hoi", "Trả lời câu hỏi"]] : []), ...(vongUnits(l).length ? [["vong", "Nói 3 vòng"]] : [])];
  ui.m ??= modes[0][0]; if (ui.i >= l.lines.length) ui.i = 0;
  return `<div class="tabs">${modes.map(([k, t]) => `<button data-a="mode" data-v="${k}" class="${ui.m === k ? "on" : ""}">${t}</button>`).join("")}</div>` + { nhai: nhaiV, vai: vaiV, hoi: hoiV, vong: vongV }[ui.m](l);
}
const sayBox = (id, label) => `<label for="${id}">${label}</label><textarea id="${id}" autocapitalize="off" style="min-height:76px">${esc(ui.said || "")}</textarea><p class="small soft no-dict">Trên điện thoại, bấm vào ô rồi dùng mic của bàn phím để nói.</p>`;
const micBtns = id => `<button class="need-dict" data-a="mic" data-for="${id}" data-then="${id === "said" && ui.m === "nhai" ? "score" : ""}">Nói bằng mic</button><button class="need-rec" data-a="rec">Thu âm nghe lại</button>`;
function nhaiV(l) {
  const [, en] = l.lines[ui.i];
  return `<p>Nghe một câu, nhại lại ngay theo nhịp và ngữ điệu. Bấm Chạy cả bài thì trang tự chừa khoảng trống cho bạn nói.</p>
  <div class="row"><label class="ck"><input type="checkbox" id="hEn" data-c="hEn" ${get("hEn") ? "checked" : ""}>Che tiếng Anh</label><label class="ck"><input type="checkbox" id="hVi" data-c="hVi" ${get("hVi") ? "checked" : ""}>Che tiếng Việt</label><label class="ck"><input type="checkbox" id="soi" data-c="soi" ${get("soi", 1) ? "checked" : ""}>Soi âm cuối</label></div>${get("soi", 1) ? `<p class="small soft">Phần <mark>tô xanh</mark> là âm cuối người Việt hay bỏ. Mini đoán theo cách viết nên đôi khi lệch, cứ nghe mẫu cho chắc.</p>` : ""}
  <ol class="tr ${get("hEn") ? "noen" : ""} ${get("hVi") ? "novi" : ""}">${l.lines.map((x, i) => `<li><button data-a="pick" data-i="${i}" class="${i === ui.i ? "on" : ""}"><span class="small soft">${esc(speaker(l, x[0]))}</span><b class="e">${fin(nm(x[1]))}</b><span class="v soft">${esc(nm(x[2]))}</span></button></li>`).join("")}</ol>
  <div class="dock">${cone("cur")}<button data-a="step" data-d="-1">Trước</button><button data-a="step" data-d="1">Sau</button><button class="hot js-auto" data-a="auto">Chạy cả bài</button><select id="loop" data-c="loop" aria-label="Số lần lặp mỗi câu">${[1, 2, 3].map(n => `<option value="${n}" ${+get("loop", 1) === n ? "selected" : ""}>Lặp ${n}</option>`).join("")}</select>${rateSel()}<span id="cue"></span></div>
  <div class="card stackv"><h3>Kiểm tra câu đang chọn</h3><p class="en" style="font-size:20px" id="curEn">${fin(nm(en))}</p><div id="finbox" class="stackv" style="gap:8px">${finBox(nm(en))}</div>${sayBox("said", "Bạn nói, máy ghi ra chữ")}<div class="row">${micBtns("said")}<button data-a="score">So với câu mẫu</button></div><div id="recbox"></div><div id="out" class="res" hidden></div><p class="small soft">Phần so chỉ cho biết máy nghe ra từ nào, chưa phải chấm phát âm chuẩn.</p></div>
  <div class="row"><button data-a="doneSk">Nhại xong cả bài</button>${nextSkill()}</div>`;
}
function moveLine(i) { go(i); $$(".tr button").forEach((b, k) => { b.classList.toggle("on", k === i); $(".e", b).classList.remove("show"); }); const c = $("#curEn"); if (c) { c.innerHTML = fin(nm(ui.l.lines[i][1])); $("#finbox").innerHTML = finBox(nm(ui.l.lines[i][1])); } const s = $("#said"); if (s) s.value = ""; const o = $("#out"); if (o) o.hidden = true; $("#recbox")?.replaceChildren(); $$(".tr button")[i]?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
async function runAuto() {
  stopAuto(); const me = auto, l = ui.l; $(".js-auto").textContent = "Dừng";
  for (let i = ui.i; i < l.lines.length; i++) {
    moveLine(i);
    for (let n = 0; n < +get("loop", 1); n++) {
      const t0 = Date.now(); $("#cue").textContent = "Nghe"; const ok = await speak(l.lines[i][1], l.lines[i][0]);
      if (me !== auto) return; if (!ok) { stopAuto(); return; }
      $("#cue").textContent = "Tới lượt bạn"; await wait(Math.max(1500, (Date.now() - t0) * 1.15)); if (me !== auto) return;
    } bump();
  }
  $("#cue").textContent = ""; go(0); stopAuto(); markDone(l, "noi");
}
function vaiV(l) {
  if (ui.v == null) return `<div class="card stackv"><p>${l.lines.some(x => x[0] !== "B") ? "Trang đọc câu của đối phương. Tới lượt bạn thì chỉ hiện ý tiếng Việt, bạn nói tiếng Anh thành tiếng." : "Trang chỉ hiện ý tiếng Việt. Bạn nói thành tiếng Anh rồi mở câu mẫu để so."}</p><div class="row"><button class="hot" data-a="vai0">Bắt đầu</button></div></div>`;
  if (ui.v >= l.lines.length) return finish("Xong một lượt");
  return `<div class="chat">${l.lines.slice(0, ui.v + 1).map((x, i) => { const me = x[0] === "B", cur = i === ui.v; return `<div class="msg ${me ? "me" : ""}"><span class="small">${esc(speaker(l, x[0]))}</span>\n${me && cur && !ui.open ? esc(nm(x[2])) : esc(nm(x[1]))}</div>`; }).join("")}</div>
  <div class="card stackv">${l.lines[ui.v][0] === "B" ? `${sayBox("said", "Nói thành tiếng. Muốn máy so thì ghi vào đây")}<div class="row"><button class="hot" data-a="vaiN">Nói xong, tiếp</button><button data-a="vaiO">Xem câu mẫu</button>${micBtns("said")}</div><div id="recbox"></div><div id="out" class="res" hidden></div>` : `<div class="row"><button class="hot" data-a="vaiN">Tiếp</button><button data-a="say" data-t="${esc(l.lines[ui.v][1])}" data-w="${l.lines[ui.v][0]}">Nghe lại</button></div>`}</div>`;
}
function vaiStep(n) { ui.v = n; ui.open = false; ui.said = ""; pane(); const l = ui.l, x = l.lines[n]; if (!x) { markDone(l, "noi"); return; } $("#pane .card").scrollIntoView({ block: "end" }); if (x[0] !== "B") speak(x[1], x[0]).then(ok => { if (ok && ui.l === l && ui.v === n && ui.m === "vai") vaiStep(n + 1); }); }
function hoiV(l) {
  ui.q ??= 0; if (ui.q >= l.qa.length) return finish("Trả lời hết câu hỏi rồi");
  const [q, , hint] = l.qa[ui.q];
  return `<div class="bar"><i style="width:${100 * ui.q / l.qa.length}%"></i></div><div class="card stackv"><div class="row">${cone("ask")}<div class="timer" id="time" aria-label="Giây còn lại">30</div><p class="soft">Bấm loa để nghe câu hỏi. Nghe xong đồng hồ chạy.</p></div>
  <details><summary>Hiện chữ câu hỏi</summary><p class="en" style="font-size:20px">${esc(nm(q))}</p><p class="soft">Gợi ý: ${esc(hint)}</p></details>${sayBox("said", "Câu trả lời của bạn")}
  <div class="row">${micBtns("said")}<button data-a="openA">Mở đáp án mẫu</button><button data-a="quick" data-for="said">Dò lỗi nhanh</button></div><div id="recbox"></div><div id="ai"></div><div id="out" class="res" hidden></div>
  <div class="row"><button class="hot" data-a="nextQ">Câu tiếp</button><button data-a="rndQ">Bốc ngẫu nhiên</button></div></div>`;
}
function startTimer() { clearInterval(ui.tick); let n = 30; const u = ui; u.tick = setInterval(() => { const t = $("#time"); if (!t || ui !== u) return clearInterval(u.tick); t.textContent = --n; if (!n) { clearInterval(u.tick); toast("Hết 30 giây. Mở đáp án mẫu để so nhé.", "shock"); } }, 1000); }

/* Viết */
function vietV(l) {
  const tr = l.lines.map((x, i) => [i, x]).filter(x => x[1][0] === "B" && x[1][1].length < 130).slice(0, 5), w = l.write;
  return (w ? `<div class="card stackv"><h2>${esc(w.kind)}</h2><p>${esc(nm(w.ask))}</p><textarea id="draft" data-c="draft:${l.id}" aria-label="Bài viết" style="min-height:200px" spellcheck="true">${esc(get("draft:" + l.id, ""))}</textarea>
  <div>${w.check.map((c, i) => `<label class="ck"><input type="checkbox" id="wc${i}">${esc(c)}</label>`).join("")}</div>
  <div class="row"><button class="hot" data-a="quick" data-for="draft">Dò lỗi nhanh</button><button data-a="openW">Xem bài mẫu</button><button data-a="copyW">Chép bài của tui</button></div><div id="ai"></div><div id="out" class="res" hidden></div></div>` : "") +
    (tr.length ? `<div class="card stackv"><h2>Viết lại câu bằng tiếng Anh</h2><p class="soft">Đọc ý tiếng Việt, viết tiếng Anh, rồi so với câu mẫu. Viết cách khác vẫn có thể đúng.</p>${tr.map(([i, x]) => `<div class="stackv" style="gap:8px"><label for="t${i}">${esc(nm(x[2]))}</label><input id="t${i}" data-tr="${i}" data-enter="trn" autocapitalize="off" autocomplete="off"><div id="to${i}"></div></div>`).join("")}<div class="row"><button class="${w ? "" : "hot"}" data-a="trn">So các câu đã viết</button></div></div>` : "") + `<div class="row">${nextSkill()}</div>`;
}

/* ---------- thẻ ôn ---------- */
function deck(k) {
  const v = (id, x) => ({ id, vi: x[2], en: x[0], st: x[1] }), s = (l, x, i) => ({ id: "l:" + l.id + ":" + i, vi: nm(x[2]), en: nm(x[1]) });
  const lines = l => l.lines.map((x, i) => x[0] === "B" && x[1].length < 150 ? s(l, x, i) : null).filter(Boolean);
  if (k === "err") return errDeck();
  if (k === "mine") return Object.keys(S).filter(x => x.startsWith("mine:") && S[x].v).sort().map(x => ({ id: x, mine: 1, ...S[x].v }));
  return PATH_L.flatMap(l => [...l.voc.map((x, i) => v("v:" + l.id + ":" + i, x)), ...lines(l)]);
}
function queue(k, extra = 0) {
  const t = ymd(), all = deck(k), due = all.filter(c => { const x = get("card:" + c.id); return x && x.d <= t; }), seen = get("new:" + k + ":" + t, 0);
  return [...due, ...all.filter(c => !get("card:" + c.id)).slice(0, Math.max(0, 15 - seen) + extra)];
}
function cards() {
  ui.k ??= get("deck") || "long"; ui.qu ??= queue(ui.k); const c = ui.qu[0], all = deck(ui.k), kn = all.filter(x => (get("card:" + x.id)?.b || 0) >= 2).length;
  return `<section class="wrap stackv" style="max-width:760px"><h1>Thẻ ôn</h1><div class="tabs">${[["long", "Đi làm hằng ngày"], ["mine", "Câu của tui"], ["err", "Sổ lỗi"]].map(([k, t]) => `<button data-a="deck" data-v="${k}" class="${ui.k === k ? "on" : ""}">${t}</button>`).join("")}</div>
  ${c ? `<div><div class="peek">${cat.face(ui.flip ? "shock" : ui.g === 0 ? "cry" : ui.g === 2 ? "ok" : "smug")}</div><div class="card stackv" style="position:relative;min-height:300px;align-content:space-between"><p class="soft small">Còn ${ui.qu.length} thẻ trong lượt này</p>${c.err ? errFront(c) : `<p class="en">${esc(c.vi)}</p>`}${ui.flip ? `<div class="res">${c.err ? errBack(c) : `<p class="en hit">${esc(c.en)}</p>`}${c.st ? `<p class="soft">Nhấn âm: ${esc(c.st)}</p>` : ""}<div class="row"><button data-a="say" data-t="${esc(c.en)}">Nghe</button>${c.mine || c.err ? `<button data-a="delM">Xóa thẻ</button>` : ""}</div>${c.mine ? noteV(freeNote(c.en)) : ""}</div><div class="row"><button data-a="grade" data-g="0">Chưa nhớ</button><button data-a="grade" data-g="1">Nhớ chậm</button><button class="hot" data-a="grade" data-g="2">Nhớ rồi</button></div>` : `<div class="row"><button class="hot" data-a="flip">${c.err ? "So với câu đúng" : "Nói thành tiếng rồi lật thẻ"}</button></div>`}</div></div>`
      : `<div class="card end">${cat(all.length ? "sleep" : "smug", all.length ? "" : "boba")}<div class="stackv"><h2>${all.length ? "Hôm nay ôn đủ rồi" : ui.k === "err" ? "Chưa có lỗi nào" : "Chưa có câu nào"}</h2><p>${all.length ? "Thẻ chưa nhớ sẽ quay lại sớm, thẻ đã thuộc giãn ra 1, 3, 7, 14 rồi 30 ngày." : ui.k === "err" ? "Bấm Dò lỗi nhanh khi viết hoặc trả lời câu hỏi, câu sai sẽ tự vào đây." : "Gặp câu hay trong email hay buổi họp, bạn thêm vào ô bên dưới để ôn."}</p>${all.some(x => !get("card:" + x.id)) ? `<div class="row"><button class="hot" data-a="more">Học thêm 10 thẻ mới</button></div>` : ""}</div></div>`}
  ${all.length ? `<p class="soft">Đã thuộc ${kn} trên ${all.length} thẻ</p>` : ""}
  <details class="card" ${ui.k === "mine" ? "open" : ""}><summary>Thêm câu của tui</summary><div class="stackv"><label>Tiếng Việt<input id="mv" maxlength="300"></label><label>Tiếng Anh<input id="me" maxlength="300" data-enter="addM"></label><div class="row"><button data-a="addM">Thêm thẻ</button></div></div></details></section>`;
}

/* ---------- luyện nói ---------- */
const weak = () => Object.keys(S).filter(k => k.startsWith("weak:") && S[k].v > 0).sort((a, b) => S[b].v - S[a].v).slice(0, 10).map(k => k.slice(5));
function track(r) { r.miss.forEach(w => { if (/^[a-z]{3,}$/i.test(w)) { const k = "weak:" + w.toLowerCase(); put(k, get(k, 0) + 1); } }); r.hits.forEach(w => { const k = "weak:" + w.toLowerCase(); if (get(k, 0) > 0) put(k, get(k) - 1); }); }
const tipBtn = r => r.miss.length ? `${freeTips(r.miss.slice(0, 5))}<div class="row">${r.miss.slice(0, 5).map(w => `<button data-a="say" data-t="${esc(w)}" data-r="0.7">Nghe “${esc(w)}”</button>`).join("")}</div>` : "";
const drillV = () => `<div class="card stackv"><div class="row" style="justify-content:space-between"><h2>Nói lại câu này</h2><button data-a="drillX">Đóng</button></div><p class="en">${esc(ui.dr)}</p><div class="row"><button data-a="say" data-t="${esc(ui.dr)}">Nghe</button><button data-a="say" data-t="${esc(ui.dr)}" data-r="0.7">Nghe chậm</button></div>
  <label for="dsaid">Bạn nói, máy ghi ra chữ</label><textarea id="dsaid" style="min-height:70px" autocapitalize="off"></textarea><p class="small soft no-dict">Bấm vào ô rồi dùng mic của bàn phím để nói.</p><div class="row"><button class="hot need-dict" data-a="mic" data-for="dsaid" data-then="drillC">Nói bằng mic</button><button class="need-rec" data-a="rec">Thu âm nghe lại</button><button data-a="drillC">So với câu mẫu</button></div><div id="recbox"></div><div id="dout" class="res" hidden></div></div>`;
const bank = ls => ls.flatMap(l => l.qa.map((q, i) => ({ i, q: q[0], a: q[1], h: q[2], l })));
const freeRoles = () => { const ls = PATH_L.filter(l => l.lines.some(x => x[0] !== "B") && l.lines.some(x => x[0] === "B")), i = Math.max(0, ls.findIndex(l => !done(l, "noi"))); return ls.slice(i, i + 5).map(l => `<a class="slim" href="#bai-${l.id}-noi-vai"><span>${esc(l.title)}</span><b class="soft">Đóng vai</b></a>`).join(""); };
function qBox() {
  const all = bank(PATH_L), x = ui.lq == null ? null : all[ui.lq];
  if (!x) return `<h2>Bốc câu hỏi bất ngờ</h2><p class="soft">Máy đọc một trong ${all.length} câu, bạn nói to trong 60 giây rồi mở câu mẫu để so.</p><div class="row"><button class="hot" data-a="lqGo">Bốc một câu</button></div>`;
  return `<h2>Bốc câu hỏi bất ngờ</h2><p class="en">${esc(x.q)}</p><p class="timer" id="lqt" role="timer">${ui.lshow ? "" : "1:00"}</p>${ui.lshow ? `<div class="res"><p class="en hit">${esc(x.a)}</p><p class="soft small">${esc(x.h)}. Thay bằng chuyện thật của bạn.</p><div class="row"><button data-a="say" data-t="${esc(x.a)}">Nghe câu mẫu</button><a class="btn" href="#bai-${x.l.id}-noi">Mở bài này</a></div>${selfV("q", x.l.id, x.i)}</div>` : ""}
  <div class="row"><button data-a="say" data-t="${esc(x.q)}">Nghe lại câu hỏi</button>${ui.lshow ? "" : `<button data-a="lqShow">Mở câu mẫu</button>`}<button class="hot" data-a="lqGo">Câu khác</button></div>`;
}
function speakV() {
  const w = weak();
  return `<div class="band"><section class="wrap wide top"><div class="stackv" style="padding-bottom:24px"><h1>Luyện nói</h1><p style="max-width:62ch">Máy đọc câu của đối phương, bạn nói câu của mình rồi mở câu mẫu để so.</p><p class="soft small no-dict" style="max-width:70ch">Trình duyệt này chưa hỗ trợ ghi lời nói ra chữ. Bạn dùng mic của bàn phím, hoặc mở trang bằng Chrome.</p><p class="soft small need-dict" style="max-width:70ch">Máy chỉ báo được từ nào bị nghe nhầm, chưa chấm được ngữ điệu hay giọng. Khi bấm mic, trình duyệt có thể gửi tiếng nói tới dịch vụ nhận giọng nói của hãng làm trình duyệt.</p></div>${cat("listen", "mic")}</section></div>
  <section class="wrap"><div class="grid g2" style="margin-bottom:28px"><div class="card stackv" id="lq" style="align-content:start">${qBox()}</div><div class="card stackv" style="align-content:start"><h2>Đóng vai</h2><div>${freeRoles()}</div></div></div>${w.length ? `<h2 style="margin-bottom:12px">Từ máy hay nghe nhầm của bạn</h2><div class="row">${w.map(x => `<button data-a="drill" data-t="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}<div id="drill" style="margin-top:16px"></div></section>`;
}

/* ---------- hành động ---------- */
const A = {
  hearY: () => { here("el-hear", "1"); $("#hear")?.remove(); },
  hearN: () => { stopAuto(); stopVoice(); hearBar("no"); },
  sndT: b => { stopAuto(); speak("Can you hear me now?", "B", 1, b.dataset.v); },
  hearAgain: () => again(), hearHelp: () => { stopAuto(); stopVoice(); hearBar("no"); },
  say: b => { stopAuto(); if (b.classList.contains("play")) return stopVoice(); speak(b.dataset.t, b.dataset.w || "B", b.dataset.r ? +b.dataset.r : rate()); },
  full: b => { put("full", b.dataset.v ? 1 : 0); pane(); },
  check: () => {
    const en = nm(ui.l.lines[ui.i][1]), t = $("#dic");
    if (t) { if (!t.value.trim()) return toast("Bấm loa nghe, rồi gõ câu bạn nghe được."); const r = compare(en, t.value); if (!ui.rv) logOnce("n", ui.i, r.pct); showLine(miniSay(judge(r.pct)[1], judge(r.pct)[0]) + `<p>Đúng ${r.pct}% số từ. Từ gạch chân là chỗ thiếu hoặc sai.</p><p class="en">${r.html}</p>`); bump(); return; }
    const gs = $$(".gap"); let ok = 0; gs.forEach(g => { const y = toks(g.value).join() === toks(g.dataset.w).join(); g.classList.toggle("ok", y); g.classList.toggle("no", !y); ok += y; });
    if (!ui.rv) logOnce("n", ui.i, 100 * ok / gs.length);
    if (ok === gs.length) { bump(); showLine(miniSay("Đúng hết. Tai này xịn!", "ok")); } else toast(`Đúng ${ok} trên ${gs.length} từ. Nghe lại rồi sửa ô màu hồng.`);
  },
  hint: () => { const t = $("#dic"); if (t) { t.placeholder = nm(ui.l.lines[ui.i][1]).split(/\s+/).map(w => w[0] + "…").join(" "); t.value || t.focus(); } else { const g = $$(".gap").find(g => toks(g.value).join() !== toks(g.dataset.w).join()); if (g) { g.value = g.dataset.w.slice(0, 2); g.focus(); } } },
  reveal: () => { ui.rv = 1; logOnce("n", ui.i, 0); $$(".gap").forEach(g => g.value = g.dataset.w); showLine(""); },
  nextL: () => { stopVoice(); const n = ui.i + 1; if (n >= ui.l.lines.length) { put("pos:" + ui.l.id + ui.s, 0); ui.i = n; markDone(ui.l, "nghe"); pane(); } else { go(n); pane(); speak(ui.l.lines[n][1], ui.l.lines[n][0]); } },
  again: () => { ui.lg = {}; ui.rv = 0; ui.i = 0; ui.v = null; ui.q = 0; ui.said = ""; pane(); },
  mode: b => { leave(); ui.m = b.dataset.v; ui.v = null; ui.vr = ui.run = 0; ui.said = ""; pane(); },
  pick: b => { stopAuto(); const i = +b.dataset.i; if (i === ui.i) $(".e", b).classList.add("show"); else moveLine(i); speak(ui.l.lines[i][1], ui.l.lines[i][0]); },
  cur: b => { if (b.classList.contains("play")) { stopAuto(); return stopVoice(); } stopAuto(); speak(ui.l.lines[ui.i][1], ui.l.lines[ui.i][0]); },
  step: b => { stopAuto(); const i = Math.max(0, Math.min(ui.l.lines.length - 1, ui.i + +b.dataset.d)); moveLine(i); speak(ui.l.lines[i][1], ui.l.lines[i][0]); },
  auto: b => { if (b.textContent === "Dừng") { stopAuto(); stopVoice(); $("#cue").textContent = ""; } else runAuto(); },
  score: () => { const v = $("#said").value; if (!v.trim()) return toast("Nói hoặc gõ câu đó vào ô trước."); const r = compare(nm(ui.l.lines[ui.i][1]), v), o = $("#out"); logR(ui.l.id, "s", ui.i, r.pct); o.hidden = false; o.innerHTML = miniSay(judge(r.pct)[1], judge(r.pct)[0]) + `<p>Máy nghe ra ${r.pct}% số từ.${r.miss.length ? " Từ gạch chân là từ máy nghe ra khác." : ""}</p><p class="en">${r.html}</p>${tipBtn(r, nm(ui.l.lines[ui.i][1]), v)}`; track(r); bump(); },
  doneSk: () => { markDone(ui.l, "noi"); bump(); },
  vai0: () => vaiStep(0),
  vaiN: () => { stopVoice(); if (hear) dict.stop().catch(() => { }); bump(); vaiStep(ui.v + 1); },
  vaiO: () => { const v = $("#said").value, en = nm(ui.l.lines[ui.v][1]), o = $("#out"); o.hidden = false; const r = v.trim() && compare(en, v); if (r) logOnce("t", ui.v, r.pct); o.innerHTML = r ? `<p class="en">${r.html}</p><p class="soft small">Khớp ${r.pct}%. Nói cách khác mà vẫn đúng ý thì tự chấm bên dưới.</p>` : `<p class="en">${esc(en)}</p>`; o.innerHTML += selfV("t", ui.l.id, ui.v); speak(en); },
  mic: b => dict && listen(b), rec: b => record(b),
  ask: b => { if (b.classList.contains("play")) return stopVoice(); clearInterval(ui.tick); $("#time").textContent = 30; const u = ui, q = ui.q; speak(ui.l.qa[q][0], "A").then(ok => ok && ui === u && ui.q === q && ui.m === "hoi" && startTimer()); },
  openA: () => { clearInterval(ui.tick); const a = nm(ui.l.qa[ui.q][1]), o = $("#out"); o.hidden = false; o.innerHTML = `<p class="en" style="font-size:20px">${esc(a)}</p><div class="row"><button data-a="say" data-t="${esc(a)}">Nghe mẫu</button></div>${selfV("q", ui.l.id, ui.q)}`; },
  nextQ: () => { leave(); bump(); ui.q++; ui.said = ""; if (ui.q >= ui.l.qa.length) markDone(ui.l, "noi"); pane(); },
  rndQ: () => { leave(); const n = ui.l.qa.length; if (n > 1) ui.q = (ui.q + 1 + Math.floor(Math.random() * (n - 1))) % n; ui.said = ""; pane(); },
  openW: () => { const o = $("#out"); o.hidden = false; o.innerHTML = `<h3>Bài mẫu</h3><p class="sample">${esc(nm(ui.l.write.sample))}</p>`; if ($("#draft").value.trim().length > 40) { markDone(ui.l, "viet"); bump(); } },
  copyW: () => navigator.clipboard.writeText($("#draft").value).then(() => toast("Đã chép."), () => { $("#draft").select(); toast("Bôi đen rồi, bạn bấm chép giúp nhé."); }),
  trn: () => { let n = 0; $$("[data-tr]").forEach(e => { if (!e.value.trim()) return; n++; const r = compare(nm(ui.l.lines[e.dataset.tr][1]), e.value); logOnce("t", e.dataset.tr, r.pct); $("#to" + e.dataset.tr).innerHTML = `<p>${r.html}</p>`; }); if (!n) return toast("Viết ít nhất một câu đã."); bump(n); if (!ui.l.write && n === $$("[data-tr]").length) markDone(ui.l, "viet"); },
  deck: b => { put("deck", b.dataset.v); stopVoice(); ui = { k: b.dataset.v }; render(); },
  flip: () => { if ($("#efix")) ui.fix = $("#efix").value; ui.flip = 1; const t = ui.qu[0].en; render(); speak(t); },
  grade: b => {
    const g = ui.g = +b.dataset.g, c = ui.qu.shift(), o = get("card:" + c.id); stopVoice(); ui.flip = 0; ui.fix = "";
    if (!o) { const k = "new:" + ui.k + ":" + ymd(); put(k, get(k, 0) + 1); }
    let box = g === 2 ? Math.min(5, (o?.b || 0) + 1) : g === 1 ? Math.max(1, o?.b || 0) : 0, d = [0, 1, 3, 7, 14, 30][box];
    put("card:" + c.id, { b: box, d: addDays(d) }); const lm = c.id.match(/^[lv]:(\w+):/); if (lm && L[lm[1]]) snap(L[lm[1]]); if (!g) ui.qu.splice(3, 0, c); bump(); render();
  },
  more: () => { ui.qu = queue(ui.k, 10); render(); },
  addM: () => { const vi = $("#mv").value.trim(), en = $("#me").value.trim(); if (!vi || !en) return toast("Điền cả tiếng Việt và tiếng Anh nhé."); put("mine:" + Date.now(), { vi, en }); ui = { k: "mine" }; put("deck", "mine"); render(); toast("Đã thêm thẻ."); },
  delM: () => { const c = ui.qu.shift(), old = S[c.id].v, k = ui.k; ui.fix = ""; put(c.id, null); ui.flip = 0; render(); const t = $("#toast"); toast("Đã xóa thẻ. "); const u = document.createElement("button"); u.textContent = "Hoàn tác"; u.onclick = () => { put(c.id, old); ui = { k }; render(); t.hidden = true; }; t.append(u); },
  drill: b => { stopVoice(); ui.dr = b.dataset.t; const d = $("#drill"); d.innerHTML = drillV(); d.scrollIntoView({ block: "center" }); speak(ui.dr); },
  drillX: () => { stopVoice(); ui.dr = null; $("#drill").innerHTML = ""; },
  drillC: () => { const v = $("#dsaid").value; if (!v.trim()) return toast("Nói hoặc gõ câu đó vào ô trước."); const r = compare(ui.dr, v), o = $("#dout"); track(r); bump(); o.hidden = false; o.innerHTML = miniSay(judge(r.pct)[1], judge(r.pct)[0]) + `<p>Máy nghe ra ${r.pct}% số từ. ${r.miss.length ? "Từ gạch chân là từ máy nghe ra khác." : "Máy nghe ra đủ hết."}</p><p class="en">${r.html}</p>${tipBtn(r, ui.dr, v)}`; },
  keep: b => { put("mine:" + Date.now(), { vi: b.dataset.vi || "Nói lại câu này bằng tiếng Anh", en: b.dataset.t }); b.disabled = true; b.textContent = "Đã lưu vào Câu của tui"; }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a]?.(b); });
document.addEventListener("keydown", e => { const a = e.target.dataset?.enter; if (a && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); A[a](); } });
document.addEventListener("input", e => { const c = e.target.dataset?.c; if (e.target.id === "said") ui.said = e.target.value; if (c?.startsWith("draft:")) put(c, e.target.value); });
document.addEventListener("change", e => {
  const x = e.target, c = x.dataset?.c; if (!c || c.startsWith("draft:")) return;
  put(c, x.type === "checkbox" ? (x.checked ? 1 : 0) : x.value.trim());
  if (c === "hEn") $(".tr").classList.toggle("noen", x.checked); if (c === "hVi") $(".tr").classList.toggle("novi", x.checked);
});

