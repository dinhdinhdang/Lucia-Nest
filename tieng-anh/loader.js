"use strict";
/* ---------- nạp trang ----------
   Bài học công khai nằm trong các file .js bên dưới. Người dùng có thể mở thêm một gói bài riêng từ file trên máy mình:
   gói chỉ lưu trong trình duyệt này, và chỉ được chạy khi mã băm khớp danh sách PACKS. */
const PACKS = ["0e7c7cc508dcd1b5cb077b249ffa639140271aba619ca1f70d04fbc4cba54f1b"];
const PUBLIC = ["data.js", "data-more.js", "app.js", "practice.js", "path.js", "level.js", "free.js", "dict-view.js", "boot.js"];
const Store = {
  open: () => new Promise((ok, no) => { const r = indexedDB.open("ta-goi", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async run(mode, f) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction("kv", mode), q = f(t.objectStore("kv")); t.oncomplete = () => { db.close(); ok(q.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); },
  get() { return this.run("readonly", s => s.get("pack")); }, set(v) { return this.run("readwrite", s => s.put(v, "pack")); }, del() { return this.run("readwrite", s => s.delete("pack")); }
};
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const addScript = (src, text) => new Promise((ok, no) => { const s = document.createElement("script"); if (text != null) { s.textContent = text; document.body.append(s); return ok(); } s.src = src; s.async = false; s.onload = ok; s.onerror = () => no(new Error(src)); document.body.append(s); });

/* tiến độ: gộp theo khóa, bản mới hơn thắng. Chữ có dấu < chỉ nhận ở các mục người học tự ghi, vì trang luôn thoát ký tự ở đó */
const PKEY = "el-v1", FREE_TEXT = /^(mine:|err:|draft:|dict:|gen:)/;
function mergeItems(items) {
  let cur = {}; try { cur = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { }
  let n = 0;
  for (const [k, x] of Object.entries(items || {})) {
    if (!x || !Number.isFinite(x.t) || !/^[\w:.' -]{1,120}$/.test(k) || k === "pin" || (!FREE_TEXT.test(k) && /[<>"&]/.test(typeof x.v === "string" ? x.v : JSON.stringify(x.v ?? null).replace(/"/g, "")))) continue;
    if (!cur[k] || x.t > cur[k].t) { cur[k] = { v: x.v, t: x.t }; n++; }
  }
  localStorage.setItem(PKEY, JSON.stringify(cur)); return n;
}
const say = t => { document.querySelector("#mymsg").textContent = t; };
async function openFile(f) {
  let j; try { j = JSON.parse(await f.text()); } catch { return say("File này không đúng. Chọn lại file tải từ trang học của bạn."); }
  if (j?.app !== "tieng-anh") return say("File này không phải của trang học.");
  let got = "";
  try {
    if (typeof j.pack === "string") { if (!PACKS.includes(await sha(j.pack))) return say("Gói bài trong file là bản cũ hoặc đã bị sửa. Tải lại file mới nhé."); await Store.set(j.pack); got = "gói bài riêng"; }
    if (j.items) { const n = mergeItems(j.items); got += (got ? " và " : "") + n + " mục tiến độ"; }
  } catch (e) { console.warn(e); return say("Trình duyệt không cho lưu. Tắt chế độ ẩn danh rồi thử lại."); }
  say("Đã nhận " + (got || "file, nhưng không có gì mới") + ". Đang mở lại trang…"); setTimeout(() => location.reload(), 900);
}
function backup() {
  let items = {}; try { items = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { }
  delete items.pin; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "tieng-anh", items })], { type: "application/json" })); a.download = "tien-do-tieng-anh.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
document.querySelector("#myfile").addEventListener("change", e => { const f = e.target.files[0]; if (f) openFile(f); e.target.value = ""; });
document.querySelector("#mysave").addEventListener("click", backup);
document.querySelector("#mydel").addEventListener("click", async () => { await Store.del(); location.reload(); });
(async () => {
  let pack = null;
  try { const p = await Store.get(); if (p) { if (PACKS.includes(await sha(p))) pack = JSON.parse(p); else say("Gói bài riêng trên máy này đã cũ. Mở lại file mới để dùng tiếp."); } } catch (e) { console.warn(e); }
  if (pack) {
    document.querySelector("nav").innerHTML = pack.nav; document.documentElement.classList.add("rieng"); document.querySelector("#mydel").hidden = false;
    for (const t of pack.js) await addScript(null, t);
  } else for (const f of PUBLIC) await addScript(f);
})();
