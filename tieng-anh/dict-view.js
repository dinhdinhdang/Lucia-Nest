"use strict";
/* ---------- tab Từ điển ----------
   Thứ tự: danh sách dựng sẵn, rồi WordNet (wn/<chữ đầu>.js, chỉ tải chữ cần). */
window.WN ||= {}; const wnP = {};
const loadWN = c => WN[c] ? Promise.resolve(WN[c]) : wnP[c] ||= new Promise((ok, no) => { const s = document.createElement("script"), t = setTimeout(() => s.onerror(), 20000); s.src = "wn/" + c + ".js"; s.onload = () => { clearTimeout(t); WN[c] ? ok(WN[c]) : s.onerror(); }; s.onerror = () => { clearTimeout(t); delete wnP[c]; s.remove(); no(new Error("wn")); }; document.head.append(s); });
const cleanQ = s => String(s).normalize("NFC").trim().toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").replace(/\s+/g, " ").slice(0, 60);
const plainVi = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const DK = Object.keys(DICT).sort();
/* câu trong bài học có chứa từ này */
function sentOf(w) {
  const re = new RegExp("\\b" + w.replace(/[^a-z' -]/g, "").slice(0, Math.max(3, w.length - (/(e|y)$/.test(w) ? 1 : 0))) + (/(e|y)$/.test(w) ? "(?:e|y|es|ed|ing|ies|ied|er)?" : "(?:s|es|ed|ing|er)?") + "\\b", "i"), out = [];
  for (const l of PATH_L) { const x = l.lines.find(x => re.test(x[1])); if (x) { out.push([nm(x[1]), nm(x[2]), "Bài: " + l.title, l.id]); if (out.length > 1) break; } }
  return out.slice(0, 2);
}
const lessonVoc = w => { for (const l of PATH_L) { const v = l.voc.find(v => v[0].toLowerCase() === w); if (v) return v; } return null; };
function near(q, keys) {
  const d = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } pp = p; p = c; } return p[b.length]; };
  const max = q.length > 4 ? 2 : 1; return keys.filter(k => !k.includes(" ")).map(k => [k, d(q, k)]).filter(x => x[1] <= max).sort((a, b) => a[1] - b[1] || !!DICT[b[0]] - !!DICT[a[0]] || a[0].length - b[0].length).slice(0, 6).map(x => x[0]);
}
async function lookup(raw) {
  const q = cleanQ(raw); if (!q) return { none: 1, q };
  if (/[^a-z' -]/.test(q)) return { vi: DK.filter(k => DICT[k].vi.toLowerCase().includes(q)).slice(0, 12), q };
  const bs = q.includes(" ") ? [q, ...bases(q.split(" ")[0]).map(b => [b, ...q.split(" ").slice(1)].join(" "))] : bases(q);
  for (const b of bs) if (Object.hasOwn(DICT, b)) return { q, w: b, d: DICT[b] };
  let wn, off = 0; try { wn = await loadWN(q[0]); } catch { off = 1; }
  if (wn) for (const b of bs) { const m = b[0] === q[0] ? wn : await loadWN(b[0]).catch(() => ({})); if (Object.hasOwn(m, b)) return { q, w: b, wn: m[b] }; }
  const vi = DK.filter(k => plainVi(DICT[k].vi).split(/[^a-z]+/).join(" ").includes(q)).slice(0, 8);
  return { q, none: 1, off, vi, near: near(q, [...new Set([...DK.filter(k => k[0] === q[0]), ...Object.keys(wn || {})])]) };
}
const wBtns = a => `<div class="row">${a.map(k => `<button data-a="dq" data-t="${esc(k)}">${esc(k)}</button>`).join("")}</div>`;
const exRow = (t, en, vi) => `<div class="way"><p><span class="soft small">${esc(t)}</span><br><b>${esc(en)}</b>${vi ? `<br><span class="soft small">${esc(vi)}</span>` : ""}</p><div class="row"><button data-a="say" data-t="${esc(en)}">Nghe</button></div></div>`;
const POS = { noun: "danh từ", verb: "động từ", adjective: "tính từ", adverb: "trạng từ", phrase: "cụm từ", preposition: "giới từ", conjunction: "liên từ" };
function entryV(r) {
  if (r.vi && !r.none) return r.vi.length ? `<p>Từ tiếng Anh có nghĩa gần “${esc(r.q)}”:</p>${wBtns(r.vi)}` : `<p>Chưa tìm thấy từ tiếng Anh cho “${esc(r.q)}” trong danh sách dựng sẵn. Bạn thử gõ từ ngắn hơn.</p>`;
  if (r.none) return `<p>${r.off ? "Chưa tải được phần từ điển lớn. Kiểm tra mạng rồi tra lại." : `Không thấy từ “${esc(r.q)}”.`}</p>${r.near?.length ? `<p>Có phải bạn muốn tra:</p>${wBtns(r.near)}` : ""}${r.vi?.length ? `<p>Hoặc từ có nghĩa tiếng Việt gần giống:</p>${wBtns(r.vi)}` : ""}`;
  const v = lessonVoc(r.w), st = r.d?.st || v?.[1], vi = r.d?.vi || v?.[2] || "", def = r.d?.def || r.wn[0][1];
  const head = `<div class="row" style="justify-content:space-between"><div><h2 class="dw">${esc(r.w)}</h2><p class="soft">${r.d ? esc(r.d.pos) + (POS[r.d.pos] ? ` (${POS[r.d.pos]})` : "") : ""}${st ? `${r.d ? ", " : ""}nhấn ${esc(st)}` : ""}</p></div><div class="row">${cone("say", `data-t="${esc(r.w)}"`)}<button data-a="say" data-t="${esc(r.w)}" data-r="0.7">Nghe chậm</button></div></div>${r.w !== r.q ? `<p class="soft small">Bạn gõ “${esc(r.q)}”, từ gốc là “${esc(r.w)}”.</p>` : ""}`;
  const s = sentOf(r.w), sv = s.map(x => exRow(x[2], x[0], x[1])).join("");
  const body = r.d ? `<p class="def">${esc(r.d.def)}</p>${exRow("Everyday", r.d.ex)}${exRow("At work", r.d.job)}${sv ? `<details><summary>Gặp trong bài của bạn</summary>${sv}</details>` : ""}`
    : `<ol class="wn">${r.wn.map(x => `<li><p class="def">${esc(x[1])}</p><p class="soft small">${esc(x[0])} (${POS[x[0]]})${x[3] ? `. Gần nghĩa: ${esc(x[3])}` : ""}</p>${x[2] ? exRow("Example", x[2][0].toUpperCase() + x[2].slice(1)) : ""}</li>`).join("")}</ol>${sv ? `<h3>Trong công việc</h3>${sv}` : ""}`;
  return `${head}${body}${vi ? `<details><summary>Xem nghĩa tiếng Việt</summary><p>${esc(vi)}</p></details>` : ""}<div class="row"><button data-a="keep" data-t="${esc(r.w)}" data-vi="${esc((vi ? vi + ". " : "") + def)}">Lưu vào thẻ ôn</button></div>
  <p class="soft small">${r.wn ? `Nghĩa lấy từ WordNet của Đại học Princeton nên có thể hơi khó đọc. <a href="wn/LICENSE.txt" target="_blank" rel="noopener">Điều khoản</a>` : ""}</p>`;
}
function dictV() {
  const h = get("dhist", []), seed = +ymd().replace(/-/g, ""), day = Array.from({ length: 6 }, (_, i) => DK[(seed * 7 + i * 97) % DK.length]);
  return `<div class="band"><section class="wrap top tuck"><div class="stackv" style="padding-bottom:24px"><h1>Từ điển</h1><p>Gõ từ tiếng Anh, xem giải thích bằng tiếng Anh dễ hiểu kèm ví dụ.</p>
  <div class="row"><input id="dq" data-enter="dGo" aria-label="Từ cần tra" placeholder="Ví dụ: refund" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="60" style="flex:1 1 200px;font-size:21px" value="${esc(ui.dq || "")}"><button class="hot" data-a="dGo">Tra từ</button></div><div id="dsug" class="row"></div></div>${cat("think", "book")}</section></div>
  <section class="wrap stackv" style="max-width:860px"><div class="card stackv" id="dout2" ${ui.dr2 ? "" : "hidden"}>${ui.dr2 ? entryV(ui.dr2) : ""}</div>
  ${h.length ? `<div class="stackv" style="gap:10px"><h3>Vừa tra</h3>${wBtns(h.slice(0, 10))}</div>` : ""}<div class="stackv" style="gap:10px"><h3>6 từ cho hôm nay</h3>${wBtns(day)}</div></section>`;
}
async function dGo(t) {
  const u = ui, r = await lookup(t); if (ui !== u || route() !== "tu-dien") return; if (!r.q) return toast("Gõ một từ tiếng Anh đã."); ui.dq = t; ui.dr2 = r;
  if (r.w) { put("dhist", [r.w, ...get("dhist", []).filter(x => x !== r.w)].slice(0, 12)); bump(); }
  render(); innerWidth < 760 ? $("#dout2").scrollIntoView() : scrollTo(0, 0);
}
Object.assign(A, {
  dGo: () => dGo($("#dq").value), dq: b => dGo(b.dataset.t)
});
document.addEventListener("input", e => {
  if (e.target.id !== "dq") return; const q = cleanQ(e.target.value), a = q.length > 1 ? [...DK.filter(k => k.startsWith(q)), ...(/^[a-z]/.test(q) ? Object.keys(WN[q[0]] || {}).filter(k => k.startsWith(q) && !DICT[k] && !k.includes(" ")).slice(0, 6) : [])].slice(0, 6) : [];
  $("#dsug").innerHTML = a.map(k => `<button data-a="dq" data-t="${esc(k)}">${esc(k)}</button>`).join(""); if (/^[a-z]/.test(q)) loadWN(q[0]).catch(() => { });
});
