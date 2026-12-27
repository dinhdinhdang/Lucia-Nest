"use strict";
/* ---------- lộ trình 14 tuần ---------- */
const PATH_L = PATH.flatMap(p => p[1]).map(id => L[id]).filter(Boolean);
const tally = arr => { const a = arr.flatMap(l => skills(l).map(s => done(l, s))); return [a.filter(Boolean).length, a.length]; };
const barV = ([n, all], unit = "phần") => `<div class="bar" role="img" aria-label="Đã xong ${n} trên ${all} ${unit}"><i style="width:${all ? 100 * n / all : 0}%"></i></div>`;
/* tuần 1 tính từ thứ Hai của tuần mở trang lần đầu */
const monday = () => { const d = new Date(); return addDays(-((d.getDay() + 6) % 7)); };
if (!get("start")) put("start", monday());
const weekNow = () => Math.max(0, Math.min(PATH.length - 1, Math.floor(-daysTo(get("start")) / 7)));
const dm = (d, plus = 0) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + plus); return x.getDate() + "/" + (x.getMonth() + 1); };
const nextHref = arr => { const [l, s] = nextOf(arr); return `#bai-${l.id}-${s}`; };
/* một dòng gọn: bấm là vào thẳng phần chưa xong */
const slimRow = l => { const [n, all] = tally([l]); return `<a class="slim" href="${nextHref([l])}"><span>${esc(l.title)}${badge(l)}</span><b class="${n === all ? "hit" : "soft"}">${n === all ? "Xong ✓" : n + "/" + all}</b></a>`; };
const weekCard = (p, i, now) => `<div class="card wk ${i === now ? "now" : ""}"><p class="soft small">Tuần ${i + 1}, ${dm(get("start"), 7 * i)} tới ${dm(get("start"), 7 * i + 6)}${i === now ? " <b class=\"here\">Tuần này</b>" : ""}</p><h3>${esc(p[0])}</h3><div>${p[1].map(x => slimRow(L[x])).join("")}</div></div>`;

function pathCard() {
  const w = weekNow();
  return `<div class="card topic pathc"><h2>${cat.face("happy").replace("<svg", '<svg style="width:52px"')}Lộ trình học</h2><div><div class="les"><div><h3>Tuần ${w + 1}: ${esc(PATH[w][0])}</h3><p class="soft small">Mỗi ngày 1 tới 2 phần, khoảng 20 phút.</p></div></div>
  ${PATH[w][1].map(x => slimRow(L[x])).join("")}${readyV("path")}<div class="row" style="padding:14px 0 18px"><a class="btn hot" href="#lo-trinh">Xem lộ trình</a><a class="btn" href="#trinh-do">Bạn dùng được tới đâu</a></div></div></div>`;
}
function pathV() {
  const w = weekNow(), t = tally(PATH_L);
  return `<div class="band"><section class="wrap wide top tuck"><div class="stackv" style="padding-bottom:24px"><h1>Lộ trình học</h1><p style="max-width:62ch">Mỗi ngày 1 tới 2 phần, khoảng 20 phút. Trễ tuần nào thì học tiếp từ chỗ dừng, không cần học bù gấp.</p>${barV(t)}
  <div class="row"><a class="btn hot" href="${nextHref(PATH_L)}">Học tiếp</a><span class="soft small">Đã xong ${t[0]} trên ${t[1]} phần</span></div>${readyV("path")}</div>${cat("smug", "sign", "Tuần " + (w + 1))}</section></div>
  <section class="wrap wide"><div class="grid">${PATH.map((p, i) => weekCard(p, i, w)).join("")}</div>
  <div class="card stackv" style="margin-top:28px"><h2>Mỗi tuần học kiểu này là đủ</h2><ul class="plain"><li><b>Đầu tuần:</b> nghe hết các bài của tuần.</li><li><b>Giữa tuần:</b> nhại theo, rồi trả lời câu hỏi trong 30 giây.</li><li><b>Cuối tuần:</b> viết, ôn thẻ, và dùng ít nhất một câu ở chỗ làm.</li></ul></div></section>`;
}
A.lqGo = () => {
  clearInterval(ui.tick); stopVoice(); const all = bank(PATH_L); let n; do n = Math.random() * all.length | 0; while (n === ui.lq); ui.lq = n; ui.lshow = 0; $("#lq").innerHTML = qBox(); speak(all[n].q, "A"); bump();
  const end = Date.now() + 6e4; ui.tick = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1e3)), e = $("#lqt"); if (!e || !s) { clearInterval(ui.tick); if (e) e.textContent = "Hết giờ, mở câu mẫu để so."; return; } e.textContent = s === 60 ? "1:00" : "0:" + String(s).padStart(2, "0"); }, 250);
};
A.lqShow = () => { clearInterval(ui.tick); ui.lshow = 1; $("#lq").innerHTML = qBox(); };
