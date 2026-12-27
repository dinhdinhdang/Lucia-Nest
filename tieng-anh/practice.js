"use strict";
/* ---------- soi âm cuối ----------
   Đoán theo chính tả: tô phụ âm cuối mà người Việt hay bỏ. Bỏ qua m, n, ng, r vì ít khi rớt. */
const FIN_SKIP = new Set("the maybe recipe though through although high weigh debut buffet ballet hour league debris via s".split(" "));
const FIN_IRREG = { of: "f", talk: "k", walk: "k", half: "lf", should: "d", could: "d", would: "d", enough: "gh", laugh: "gh", tough: "gh", rough: "gh", debt: "t", doubt: "t", island: "d" };
/* trả về [đầu, cuối] của phần cần đọc rõ trong từ, hoặc null */
function finalOf(word) {
  const m = word.match(/^([^A-Za-z]*)([A-Za-z]+(?:['’][A-Za-z]+)?)([^A-Za-z]*)$/); if (!m || /\d/.test(word)) return null;
  const at = m[1].length, raw = m[2], w = raw.toLowerCase().replace("’", "'"); if (raw.length > 1 && raw === raw.toUpperCase()) return null;
  const end = at + w.length, cut = n => n > 0 ? [end - n, end] : null;
  if (FIN_SKIP.has(w)) return null; if (FIN_IRREG[w]) return cut(FIN_IRREG[w].length);
  if (w.includes("'")) { const s = w.split("'")[1]; return /^(s|d|t|ve|ll)$/.test(s) ? cut(s.length) : null; }
  if (/que$/.test(w)) return cut(3); if (/ght$/.test(w)) return cut(1); if (/gh$/.test(w)) return null; if (/(gn|mb)$/.test(w)) return null;
  const V = /[aeiouy]/, C = "(?:th|sh|ch|ph|[bcdfgklpqstvxz])+", tail = (s, extra) => { const x = s.match(new RegExp(C + "$")); let n = x ? x[0].length : 0; if (n && /ng$/.test(s)) n = extra === "e" ? n : 0; return n; };
  if (/es$/.test(w) && w.length > 3) { const s = w.slice(0, -2); if (/(s|z|x|ch|sh|c|g)$/.test(s) || !V.test(s)) return cut(1); const n = tail(s, "e"); return cut(n ? n + 2 : 1); }
  if (/ed$/.test(w) && w.length > 3) { const s = w.slice(0, -2); if (/[td]$/.test(s) || !V.test(s)) return cut(1); const n = tail(s, "e"); return cut(n ? n + 2 : 1); }
  if (/e$/.test(w)) { const s = w.slice(0, -1); if (!V.test(s)) return null; const n = tail(s, "e"); return n ? cut(n + 1) : null; }
  if (/ngs$/.test(w)) return cut(1);
  return cut(tail(w));
}
const fin = t => get("soi", 1) ? String(t).split(/(\s+)/).map(w => { const r = finalOf(w); return r ? esc(w.slice(0, r[0])) + `<mark>${esc(w.slice(r[0], r[1]))}</mark>` + esc(w.slice(r[1])) : esc(w); }).join("") : esc(t);
const finBox = t => {
  if (!get("soi", 1)) return ""; const seen = new Set(), ws = t.split(/\s+/).filter(w => { const k = w.toLowerCase().replace(/[^a-z']/g, ""); return finalOf(w) && k.length > 2 && !/^(and|this|that|it's|let's|that's|with|have|just|what|has|was)$/.test(k) && !seen.has(k) && seen.add(k); }).slice(0, 6);
  return ws.length ? `<p class="small soft">Thu âm rồi nghe lại, xem mình có đọc ra phần tô xanh của các từ này không. Bấm từng từ để nghe mẫu:</p><div class="row">${ws.map(w => { const c = w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ""); return `<button data-a="say" data-t="${esc(c)}" data-r="0.7"><span>${fin(c)}</span></button>`; }).join("")}</div>` : "";
};

/* ---------- nói 3 vòng: cùng nội dung, đồng hồ ngắn dần ---------- */
const NO_WHOLE = /^c1$/;
function vongUnits(l) {
  const mine = l.lines.filter(x => x[0] === "B"), talk = mine.length === l.lines.length;
  return [...(mine.length > 2 && !NO_WHOLE.test(l.id) ? [{ k: "all", t: talk ? "Cả bài" : "Mọi ý của bạn trong bài", cues: mine.map(x => x[2]), en: mine.map(x => x[1]), s: [60, 45, 30] }] : []),
    ...l.qa.map((q, i) => ({ k: "q" + i, t: "Câu hỏi " + (i + 1), q: q[0], cues: [q[2]], en: [q[1]], s: [45, 30, 20] }))];
}
const mmss = n => (n / 60 | 0) + ":" + String(n % 60).padStart(2, "0");
const vongU = () => vongUnits(ui.l)[ui.vu || 0];
function vongV(l) {
  const us = vongUnits(l), u = us[ui.vu ||= 0], r = ui.vr ||= 0, end = r > 2;
  const pick = us.length > 1 ? `<div class="row"><label for="vu">Nội dung</label><select id="vu">${us.map((x, i) => `<option value="${i}" ${i === ui.vu ? "selected" : ""}>${esc(x.t)}${get("v3:" + l.id + ":" + x.k) ? " ✓" : ""}</option>`).join("")}</select></div>` : "";
  const cues = `<ul class="cues">${u.cues.map(c => `<li>${esc(nm(c))}</li>`).join("")}</ul>`;
  return `<p>Nói cùng một nội dung 3 lần, mỗi lần ngắn hơn. Vòng sau cứ giữ đủ ý và bớt ngập ngừng. Không cần đúng từng chữ như câu mẫu.</p>${pick}
  <div class="card stackv"><div class="rounds">${u.s.map((s, i) => `<span class="${i < r ? "ok" : i === r ? "now" : ""}">Vòng ${i + 1}<b>${mmss(s)}</b></span>`).join("")}</div>
  ${u.q ? `<div class="row" style="flex-wrap:nowrap">${cone("say", `data-t="${esc(u.q)}" data-w="A"`)}<p class="en" style="font-size:20px">${esc(nm(u.q))}</p></div>` : ""}
  ${end ? miniSay("Đủ 3 vòng rồi. Vòng cuối trôi hơn vòng đầu đúng không?", "love") : `<div class="timer" id="vt" role="timer">${mmss(u.s[r])}</div>`}
  ${end ? "" : r === 0 ? `<div><h3>${u.q ? "Gợi ý" : "Các ý cần nói"}</h3>${cues}</div>` : `<details><summary>${u.q ? "Mở gợi ý" : "Quên ý thì mở ra xem"}</summary>${cues}</details>`}
  <div class="row">${end ? `<button class="hot" data-a="vAgain">Làm lại 3 vòng</button>${ui.vu < us.length - 1 ? `<button data-a="vNext">Nội dung tiếp</button>` : ""}` : ui.run ? `<button class="hot" data-a="vStop">Nói xong vòng ${r + 1}</button>` : `<button class="hot" data-a="vGo">Bắt đầu vòng ${r + 1}</button>`}${end ? "" : `<button class="need-rec" data-a="rec">Thu âm nghe lại</button>`}</div><div id="recbox"></div>
  ${ui.run ? "" : `<details><summary>Xem câu mẫu trước khi nói tiếp</summary><div class="stackv">${u.en.map(e => `<div class="row" style="flex-wrap:nowrap;align-items:start"><p style="flex:1">${esc(nm(e))}</p><button data-a="say" data-t="${esc(e)}">Nghe</button></div>`).join("")}</div></details>`}</div>
  <div class="row">${nextSkill()}</div>`;
}
const cutRec = () => { if (rec) try { rec.stop(); } catch { } };
function vongEnd(late) {
  clearInterval(ui.tick); ui.run = 0; ui.vr++; const u = vongU(); bump();
  if (ui.vr > 2) { put("v3:" + ui.l.id + ":" + u.k, get("v3:" + ui.l.id + ":" + u.k, 0) + 1); markDone(ui.l, "noi"); }
  cutRec(); pane(); if (late && ui.vr < 3) toast("Hết giờ vòng này. Xem lại câu mẫu một chút rồi nói vòng tiếp nhé.", "shock");
}
Object.assign(A, {
  vGo: () => {
    stopVoice(); cutRec(); clearInterval(ui.tick); ui.run = 1; pane(); const me = ui, t0 = Date.now(), n = vongU().s[ui.vr];
    me.tick = setInterval(() => { const t = $("#vt"); if (!t || ui !== me || !me.run) return clearInterval(me.tick); const left = Math.max(0, n - Math.floor((Date.now() - t0) / 1000)); t.textContent = mmss(left); t.classList.toggle("low", left <= 10); if (!left) vongEnd(true); }, 250);
  },
  vStop: () => vongEnd(), vAgain: () => { ui.vr = 0; pane(); }, vNext: () => { ui.vu++; ui.vr = 0; pane(); }
});
document.addEventListener("change", e => {
  const x = e.target;
  if (x.id === "vu") { leave(); ui.vu = +x.value; ui.vr = 0; ui.run = 0; pane(); }
  if (x.id === "soi" && ui.m === "nhai") { stopAuto(); stopVoice(); pane(); }
  if (x.id === "coat") { setCoat(); render(); }
});
function setCoat() { cat.coat = get("coat3", "tam"); for (const k in FACE) delete FACE[k]; document.documentElement.style.setProperty("--face", face("idle")); }

/* ---------- sổ lỗi: gom lỗi từ góp ý đã có, mỗi câu sai một thẻ ---------- */
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
function saveErrs(text, fixes) {
  const sents = String(text).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean), by = new Map(); let n = 0;
  for (const f of Array.isArray(fixes) ? fixes : []) {
    const from = clip(f?.from, 300), to = clip(f?.to, 300); if (!from || from.toLowerCase() === to.toLowerCase()) continue;
    const re = new RegExp((/^\w/.test(from) ? "\\b" : "") + from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (/\w$/.test(from) ? "\\b" : ""), "i");
    let s = sents.find(x => x.length <= 400 && re.test(x)); if (!s) { if (!/\s/.test(from) || !to) continue; s = from; }
    const g = by.get(s) || { s, r: s, f: [] }; if (!re.test(g.r)) continue;
    g.r = g.r.replace(re, () => to).replace(/\s+([,.!?])/g, "$1").replace(/ {2,}/g, " ").trim(); g.f.push({ from, to, why: clip(f.why, 400) }); by.set(s, g);
  }
  for (const g of by.values()) { const k = "err:" + hash(g.s.toLowerCase()); if (k in S || !g.r || g.r === g.s) continue; put(k, { ...g, at: ymd() }); n++; }
  return n;
}
const errKeys = () => Object.keys(S).filter(k => k.startsWith("err:") && S[k].v);
const errDeck = () => errKeys().sort((a, b) => S[a].t - S[b].t).map(id => ({ id, err: 1, vi: "", en: S[id].v.r, ...S[id].v }));
const markFrom = c => { let h = esc(c.s); for (const f of c.f) h = h.replace(esc(f.from), x => `<span class="miss">${x}</span>`); return h; };
const errFront = c => `<h3>Câu này sai chỗ nào?</h3><p class="en">${esc(c.s)}</p>${ui.flip ? "" : `<label for="efix">Bạn sửa lại</label><textarea id="efix" data-enter="flip" autocapitalize="off" style="min-height:76px">${esc(ui.fix || "")}</textarea>`}`;
const errBack = c => `${ui.fix?.trim() ? `<p>Bạn sửa: ${esc(ui.fix)}</p>${toks(ui.fix).join() === toks(c.r).join() ? "<p class=\"hit\"><b>Đúng rồi.</b></p>" : "<p class=\"soft\">Khác câu dưới chưa chắc đã sai, so lại chỗ gạch chân nhé.</p>"}` : ""}<p>${markFrom(c)}</p><p class="en hit">${esc(c.r)}</p><ul>${c.f.map(f => `<li><span class="miss">${esc(f.from)}</span> ${f.to ? `thành <span class="hit">${esc(f.to)}</span>` : "thì bỏ đi"}. ${esc(f.why)}</li>`).join("")}</ul>`;
const errNote = n => n ? `<p class="small"><a href="#the-loi">Đã đưa ${n} câu vào Sổ lỗi</a></p>` : "";

/* ---------- khung câu thay ruột ---------- */
window.FRAMES = [
  ["Could we _ by _?", "Xin một việc kèm hạn", [["Nhập hàng lại trước thứ Sáu", "restock", "Friday"], ["Chốt giá trước cuối tháng", "agree on the price", "the end of the month"], ["Nhận hàng mẫu trước mùng 10", "get the samples", "the tenth"], ["Duyệt video trước trưa mai", "approve the video", "noon tomorrow"]]],
  ["If you _, we can _.", "Xin và đưa lại một thứ", [["Hãng giảm 5%, bên mình đặt 500 cái", "give us five percent off", "order five hundred units"], ["Sàn chịu voucher, bên mình giảm giá", "cover the voucher", "lower the price"], ["Bạn giao sớm, bên mình trả tiền trong tuần", "deliver early", "pay this week"], ["Bạn gửi mẫu mới, bên mình test trong 2 tuần", "send us the new model", "test it for two weeks"]]],
  ["Sales were up _, mainly thanks to _.", "Báo tăng và lý do", [["Tăng 12%, nhờ đợt sale lương về", "twelve percent", "the payday sale"], ["Tăng 8%, nhờ livestream", "eight percent", "our livestreams"], ["Tăng 20%, nhờ video của creator", "twenty percent", "creator videos"], ["Tăng 5%, nhờ voucher mới", "five percent", "the new voucher"]]],
  ["_ dropped by _ because _.", "Báo giảm và lý do", [["Lượt truy cập giảm 10% vì cắt quảng cáo", "Traffic", "ten percent", "we cut our ads"], ["Đơn giảm 15% vì hết hàng", "Orders", "fifteen percent", "we ran out of stock"], ["Tỷ lệ chuyển đổi giảm 1% vì giá tăng", "The conversion rate", "one percent", "the price went up"], ["Doanh số tai nghe giảm 30% vì có hãng mới", "Earbud sales", "thirty percent", "a new brand came in"]]],
  ["We're running low on _, so we need to _.", "Báo sắp hết và việc cần làm", [["Loa bán chạy, phải nhập thêm tuần này", "our best seller", "restock this week"], ["Hộp quà, phải đổi quà tặng", "gift boxes", "change the free gift"], ["Ngân sách, phải tạm dừng một quảng cáo", "budget", "pause one ad"], ["Hàng mẫu, phải chọn ít creator hơn", "samples", "pick fewer creators"]]],
  ["We'd like to focus on _ because _.", "Nêu ưu tiên", [["Loa chống nước, vì đánh giá tốt nhất", "the waterproof speaker", "it has the best reviews"], ["Video ngắn, vì rẻ hơn banner", "short videos", "they cost less than banners"], ["Khách cũ, vì họ mua nhiều hơn", "returning customers", "they buy more"], ["Shopee, vì còn dư địa tăng", "Shopee", "there is still room to grow"]]],
  ["Let me check I understand. You mean _, right?", "Kiểm tra mình hiểu đúng", [["Hạn chót là thứ Sáu", "the deadline is Friday"], ["Giá chưa gồm phí ship", "the price doesn't include shipping"], ["Hàng về tháng Năm", "the stock arrives in May"], ["Sàn chịu một nửa voucher", "the platform covers half of the voucher"]]],
  ["I'm afraid we can't _, but we can _.", "Từ chối rồi mở hướng khác", [["Không giảm giá được, tặng quà được", "lower the price", "add a free gift"], ["Không giao tuần này, thứ Hai giao được", "ship this week", "ship on Monday"], ["Không gửi số lợi nhuận, nói xu hướng được", "share our profit", "share the overall trend"], ["Không dời ngày ra mắt, làm gọn lại được", "move the launch date", "make it smaller"]]],
  ["What do you think about _ instead of _?", "Gợi ý thay đổi", [["Tặng quà thay vì giảm giá", "a free gift", "a discount"], ["Livestream buổi tối thay vì buổi trưa", "an evening livestream", "a lunchtime one"], ["Ba creator nhỏ thay vì một người lớn", "three small creators", "one big one"], ["Họp online thay vì gặp trực tiếp", "an online call", "a meeting in person"]]],
  ["I'll _ and get back to you by _.", "Hứa việc kèm ngày trả lời", [["Hỏi sếp, trả lời trước thứ Hai", "check with my manager", "Monday"], ["Xem lại tồn kho, trả lời trước 5 giờ", "check the stock", "five o'clock"], ["Đọc lại hợp đồng, trả lời trước thứ Tư", "review the contract", "Wednesday"], ["Hỏi kho, trả lời trước sáng mai", "ask the warehouse", "tomorrow morning"]]]
];
const fill = (f, a, mark) => { let i = 0; return f.split("_").map(esc).join("\0").replace(/\0/g, () => mark ? `<span class="hit">${esc(a[i++])}</span>` : esc(a[i++])); };
const plain = (f, a) => { let i = 0; return f.replace(/_/g, () => a[i++]); };
function khungV() {
  const fi = ui.fi ??= get("khung", 0) % FRAMES.length, k = ui.ki ||= 0, [f, use, rows] = FRAMES[fi], end = k >= rows.length, [vi, ...a] = rows[Math.min(k, rows.length - 1)];
  return `<section class="wrap stackv" style="max-width:760px"><a class="small" href="#hoc">Luyện tập</a><h1>Khung câu thay ruột</h1><p>Giữ nguyên khung, đổi phần trống theo tình huống rồi nói liền thành tiếng.</p>
  <div class="row"><label for="fsel">Khung</label><select id="fsel" style="max-width:100%">${FRAMES.map((x, i) => `<option value="${i}" ${i === fi ? "selected" : ""}>${esc(x[1])}</option>`).join("")}</select></div>
  <div class="bar"><i style="width:${100 * k / rows.length}%"></i></div>
  <div class="card stackv"><p class="en">${esc(f).replace(/_/g, '<span class="slot"></span>')}</p>${end ? `${miniSay("Xong khung này. Giờ nghĩ một việc thật của bạn rồi đổi ruột thêm lần nữa nhé.", "ok")}<div class="row"><button class="hot" data-a="khF">Khung tiếp</button><button data-a="khR">Làm lại</button></div>`
      : `<h3>${esc(vi)}</h3>${ui.kopen ? `<div class="res"><p class="en" style="font-size:22px">${fill(f, a, 1)}</p>${ui.ksaid ? `<p class="soft">Bạn nói: ${esc(ui.ksaid)}</p>` : ""}<div class="row"><button data-a="say" data-t="${esc(plain(f, a))}">Nghe</button><button data-a="keep" data-t="${esc(plain(f, a))}" data-vi="${esc(vi)}">Lưu thẻ</button><button class="hot" data-a="khN">Tình huống tiếp</button></div></div>`
        : `<label for="ksay">Nói thành tiếng. Muốn so chữ thì nói hoặc gõ vào đây</label><textarea id="ksay" data-enter="khO" autocapitalize="off" style="min-height:64px"></textarea><div class="row"><button class="hot" data-a="khO">Nói xong, xem câu mẫu</button><button class="need-dict" data-a="mic" data-for="ksay" data-then="khO">Nói bằng mic</button></div>`}`}</div></section>`;
}
Object.assign(A, {
  khO: () => { ui.ksaid = $("#ksay")?.value.trim() || ""; ui.kopen = 1; const [f, , rows] = FRAMES[ui.fi], t = plain(f, rows[ui.ki].slice(1)); leave(); bump(); render(); speak(t); },
  khN: () => { stopVoice(); ui.ki++; ui.kopen = 0; if (ui.ki >= FRAMES[ui.fi][2].length) put("khung", (ui.fi + 1) % FRAMES.length); render(); },
  khR: () => { ui.ki = 0; ui.kopen = 0; render(); }, khF: () => { ui = { fi: (ui.fi + 1) % FRAMES.length }; render(); }
});
document.addEventListener("change", e => { if (e.target.id === "fsel") { leave(); ui = { fi: +e.target.value }; render(); } });

/* ---------- nghe phân biệt âm ---------- */
window.PAIRS = [
  ["price", "giá", "prize", "giải thưởng"], ["rice", "gạo", "rise", "tăng"], ["cap", "nón", "cab", "taxi"], ["back", "phía sau", "bag", "cái túi"], ["seat", "chỗ ngồi", "seed", "hạt giống"], ["cost", "chi phí", "cause", "nguyên nhân"], ["stock", "tồn kho", "stop", "dừng"], ["right", "đúng", "rise", "tăng"], ["plan", "kế hoạch", "plant", "cây, nhà máy"], ["six", "số sáu", "sick", "bệnh"], ["much", "nhiều", "march", "tháng Ba"], ["cart", "giỏ hàng", "card", "thẻ"],
  ["fifteen", "15", "fifty", "50"], ["thirteen", "13", "thirty", "30"], ["fourteen", "14", "forty", "40"], ["sixteen", "16", "sixty", "60"], ["eighteen", "18", "eighty", "80"], ["nineteen", "19", "ninety", "90"],
  ["ship", "giao hàng", "sheep", "con cừu"], ["cheap", "rẻ", "chip", "con chip"], ["sale", "đợt giảm giá", "sell", "bán"], ["test", "thử", "taste", "nếm"], ["full", "đầy", "fool", "kẻ ngốc"], ["work", "làm việc", "walk", "đi bộ"],
  ["three", "số ba", "tree", "cái cây"], ["think", "nghĩ", "sink", "bồn rửa"], ["van", "xe tải nhỏ", "fan", "quạt, người hâm mộ"], ["share", "chia sẻ", "chair", "cái ghế"], ["jeep", "xe jeep", "cheap", "rẻ"], ["right", "đúng", "light", "nhẹ, đèn"]
];
const pk = p => "ph:" + p[0] + "-" + p[2], any = a => a[Math.random() * a.length | 0];
function pairSet() { const s = PAIRS.map(p => [p, get(pk(p), 0)]).filter(x => x[1] > -9).map(([p, n]) => [p, n + Math.random() * 2]).sort((a, b) => a[1] - b[1]).slice(0, 10).map(x => x[0]); return s.map(p => ({ p, a: Math.random() < .5 ? 0 : 2, w: any(["B", "A", "S"]) })); }
function pairV() {
  const q = ui.pq ||= pairSet(), i = ui.pi ||= 0, x = q[i], off = PAIRS.filter(p => get(pk(p), 0) <= -9).length;
  const head = `<section class="wrap stackv" style="max-width:760px"><a class="small" href="#hoc">Luyện tập</a><h1>Nghe phân biệt âm</h1>`;
  const back = off ? `<div class="row"><button data-a="prB">Đưa lại ${off} cặp đã bỏ</button></div>` : "";
  if (!x) return head + `<div class="card end">${cat(!q.length ? "smug" : ui.pn >= 8 ? "ok" : ui.pn >= 5 ? "smug" : "shock")}<div class="stackv"><h2>${q.length ? `Đúng ${ui.pn || 0} trên ${q.length} cặp` : "Bạn đã bỏ hết các cặp"}</h2><p>${q.length ? "Cặp nghe sai sẽ quay lại trước ở lượt sau." : "Đưa lại để luyện tiếp nhé."}</p>${q.length ? `<div class="row"><button class="hot" data-a="prR">Lượt mới</button></div>` : ""}${back}</div></div></section>`;
  const done = ui.pa != null, btn = k => `<button class="pair ${done ? (k === x.a ? "yes" : k === ui.pa ? "no" : "") : ""}" data-a="prA" data-k="${k}" ${done ? "disabled" : ""}><b>${x.p[k]}</b><span>${x.p[k + 1]}</span></button>`;
  return head + `<p>Nghe rồi chọn đúng từ. Mỗi câu đổi một giọng.</p><div class="bar"><i style="width:${100 * i / q.length}%"></i></div>
  <div class="card stackv"><div class="row">${cone("prP")}<p>${done ? ui.pa === x.a ? "<b class=\"hit\">Đúng rồi.</b>" : `Chưa đúng, từ vừa đọc là <b class="hit">${x.p[x.a]}</b>.` : "Bấm loa để nghe"}</p></div><div class="pairs">${btn(0)}${btn(2)}</div>
  ${done ? `<div class="res"><div class="row"><button data-a="prS" data-k="0">Nghe ${x.p[0]}</button><button data-a="prS" data-k="2">Nghe ${x.p[2]}</button><button class="hot" data-a="prN">Cặp tiếp</button></div><div class="row"><button class="small" data-a="prX">Hai từ nghe y nhau, bỏ cặp này</button></div></div>` : ""}</div>${back}</section>`;
}
const playPair = (k = ui.pq[ui.pi].a) => { const x = ui.pq[ui.pi]; return speak(x.p[k], x.w, Math.max(.85, rate())); };
Object.assign(A, {
  prP: b => { if (b.classList.contains("play")) return stopVoice(); ui.ph = 1; playPair(); }, prS: b => playPair(+b.dataset.k),
  prA: b => { if (!ui.ph) return toast("Bấm loa nghe trước đã.", "smug"); const x = ui.pq[ui.pi], ok = +b.dataset.k === x.a; ui.pa = +b.dataset.k; if (ok) ui.pn = (ui.pn || 0) + 1; put(pk(x.p), Math.max(-3, Math.min(5, get(pk(x.p), 0) + (ok ? 1 : -2)))); bump(); render(); },
  prN: () => { stopVoice(); ui.pi++; ui.pa = null; ui.ph = 0; render(); if (ui.pq[ui.pi]) { ui.ph = 1; playPair(); } },
  prX: () => { put(pk(ui.pq[ui.pi].p), -9); toast("Đã bỏ cặp này."); A.prN(); }, prR: () => { ui = {}; render(); },
  prB: () => { PAIRS.forEach(p => get(pk(p), 0) <= -9 && put(pk(p), 0)); ui = {}; render(); toast("Đã đưa lại các cặp."); }
});

/* ---------- nhiệm vụ tuần: mỗi tuần một việc thật ---------- */
window.TASKS = [
  ["e1", "Báo cáo doanh số tuần bằng tiếng Anh", "Gửi sếp hoặc đồng nghiệp 3 câu báo số tuần này, hoặc tự đọc to báo cáo thật của mình."],
  ["w3", "Nhắc một việc bên kia còn nợ", "Gửi một tin nhắc việc bằng tiếng Anh cho đối tác, có việc và có hạn."],
  ["m1", "Gửi brief cho một creator", "Viết brief tiếng Anh cho một sản phẩm đang bán, gồm thông điệp và hạn nộp."],
  ["s2", "Xin giá tốt hơn", "Dùng một câu If you …, we can … trong lần trao đổi giá sắp tới."],
  ["w1", "Hỏi lại trong một cuộc họp", "Trong cuộc họp tới, hỏi lại ít nhất một lần bằng câu đã học."],
  ["m2", "Giải thích số quảng cáo", "Tóm tắt kết quả quảng cáo tuần này bằng 4 câu tiếng Anh."],
  ["e2", "Hỏi điều kiện một campaign", "Hỏi sàn hoặc đối tác về điều kiện và hạn đăng ký bằng tiếng Anh."],
  ["s3", "Hỏi tình trạng một đơn hàng", "Gửi một tin hỏi ngày giao, kèm mã đơn và việc bạn cần."],
  ["w2", "Báo một tin không vui", "Báo một việc bị trễ, kèm lý do và ngày mới."],
  ["s1", "Giới thiệu sản phẩm trong 1 phút", "Chọn một sản phẩm thật, nói cho đồng nghiệp nghe hoặc thu âm lại."],
  ["m3", "Đề xuất một ý tưởng chiến dịch", "Viết 4 câu đề xuất rồi gửi cho team."],
  ["e3", "Trả lời một khách nước ngoài", "Trả lời một tin nhắn hoặc đánh giá bằng tiếng Anh, có cách xử lý rõ."]
];
function week() {
  const d = new Date(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7), n = Math.max(0, Math.round((mon - new Date(2026, 11, 28)) / 6048e5));
  const i = (n + get("wkoff:" + n, 0)) % TASKS.length, t = TASKS[i], k = "wk:" + n + ":" + t[0];
  return { n, t, l: L[t[0]], k, done: [0, 1, 2, 3, 4].filter(x => get(k + ":" + x)).length };
}
function tuanV() {
  const { n, t, l, k, done: dn } = week(), st = [["Nghe mẫu", "-nghe"], ["Nhại theo cả bài", "-noi"], ["Nói 3 vòng", "-noi-vong"], [l.write ? "Viết: " + l.write.kind : "Viết", "-viet"]];
  return `<section class="wrap stackv" style="max-width:760px"><a class="small" href="#hoc">Luyện tập</a><h1>Nhiệm vụ tuần</h1>
  <div class="card stackv"><h2>${esc(t[1])}</h2><div class="bar" role="img" aria-label="Đã xong ${dn} trên 5 bước"><i style="width:${dn * 20}%"></i></div>
  <div>${st.map(([x, h], i) => `<div class="step"><label class="ck"><input type="checkbox" data-c="${k}:${i}" class="wks" ${get(k + ":" + i) ? "checked" : ""}><span>${i + 1}. ${esc(x)}</span></label><a class="btn" href="#bai-${l.id}${h}">Mở bài</a></div>`).join("")}
  <div class="step"><label class="ck"><input type="checkbox" data-c="${k}:4" class="wks" ${get(k + ":4") ? "checked" : ""}><span>5. Dùng ở chỗ làm: ${esc(t[2])}</span></label></div></div>
  <label for="wkn">Ghi lại câu bạn đã dùng, hoặc chỗ còn bí</label><textarea id="wkn" data-c="draft:${k}">${esc(get("draft:" + k, ""))}</textarea>
  ${dn === 5 ? miniSay("Đủ 5 bước rồi. Tuần sau có việc mới nha.", "love") : ""}
  <div class="row"><button data-a="wkX" data-n="${n}">Đổi nhiệm vụ khác</button></div></div></section>`;
}
A.wkX = b => { const k = "wkoff:" + b.dataset.n; put(k, get(k, 0) + 1); render(); };
document.addEventListener("change", e => { if (e.target.classList.contains("wks")) { bump(); render(); } });

/* ---------- lối vào trên trang Luyện tập ---------- */
function moreHome() {
  const w = week(), e = errKeys().length, row = (t, s, h, b) => `<div class="les"><div><h3>${t}</h3><p class="soft small">${s}</p></div><div><a class="btn" href="#${h}">${b}</a></div></div>`;
  return `<div class="card topic"><h2>${cat.face("ok").replace("<svg", '<svg style="width:52px"')}Luyện thêm</h2><div>${row("Nhiệm vụ tuần", `${esc(w.t[1])}, xong ${w.done} trên 5 bước`, "tuan", "Mở")}${row("Khung câu thay ruột", "Giữ khung, đổi phần trống theo tình huống", "khung", "Luyện")}${row("Nghe phân biệt âm", "Price hay prize, fifteen hay fifty", "phan-biet", "Luyện")}${row("Sổ lỗi", e ? `${e} câu từng sai, tự sửa lại` : "Câu dò ra lỗi sẽ tự vào đây", "the-loi", "Mở")}</div></div>`;
}
