"use strict";
/* ---------- dùng được tới đâu ----------
   Tính từ kết quả bài tập, không quy ra chứng chỉ. Câu chưa làm tính là 0, bài chỉ mở xem không được cộng.
   res:<bài> = { n: nghe, s: nói theo mẫu, t: tự nói hoặc viết lại, q: trả lời câu hỏi }, mỗi loại { số câu: [phần trăm, ngày] }, giữ lần gần nhất. */
const SITS = [
  ["bao", "Báo cáo số liệu cho sếp", ["e1", "m2", "n1", "n2", "n3"]],
  ["hop", "Họp online với đồng nghiệp", ["c1", "w1", "w2", "w3", "t3"]],
  ["gia", "Thương lượng giá và hoa hồng", ["s2", "k2", "s1"]],
  ["hang", "Đặt hàng, xin mẫu, báo lỗi với hãng", ["b1", "b2", "b3", "b4", "s3"]],
  ["kho", "Làm việc với kho và đơn hàng", ["o1", "o2", "o3"]],
  ["brief", "Brief design, content, creator", ["g1", "g2", "g3", "m1"]],
  ["san", "Làm campaign, livestream với sàn", ["e2", "m3", "k1", "k3"]],
  ["khach", "Trả lời khách phàn nàn", ["e3"]],
  ["giao", "Giao việc và góp ý", ["t1", "t2"]],
  ["chat", "Chat và nghe điện thoại", ["h1", "h2", "h3"]],
  ["noi", "Nói chuyện hằng ngày", ["d1", "d2", "d3", "d4"]],
  ["di", "Đi công tác, tiếp đối tác", ["v1", "v2", "v3"]]
];
/* bài thêm sau này: ghi sit: "<mã tình huống>" trong bài là tự vào đúng chỗ */
for (const l of LONG) if (l.sit) { const s = SITS.find(x => x[0] === l.sit); if (s && !s[2].includes(l.id)) s[2].push(l.id); }
const LV = ["Chưa đủ dữ liệu", "Chưa dùng được", "Dùng được khi có phao", "Tự làm được", "Thoải mái"];
const WT = { n: 25, s: 20, o: 40, m: 15 }, CN = { n: "Nghe hiểu", s: "Nói theo mẫu", o: "Tự nói, tự viết", m: "Nhớ lâu" };
const GOALS = {
  path: { t: "Lộ trình đi làm và hằng ngày", get by() { const d = new Date(get("start") + "T00:00:00"); d.setDate(d.getDate() + 7 * PATH.length - 1); return ymd(d); }, ls: () => PATH_L, href: "#lo-trinh" },
};
function logR(id, kind, i, pct) {
  if (!L[id]) return; const r = structuredClone(get("res:" + id, {})); (r[kind] ||= {})[i] = [Math.round(pct), ymd()]; put("res:" + id, r); snap(L[id]);
}
/* chỉ tính lần đầu trong mỗi lượt mở câu, vì sau đó đã thấy đáp án */
function logOnce(kind, i, pct) { const k = kind + i; if ((ui.lg ||= {})[k]) return; ui.lg[k] = 1; logR(ui.l.id, kind, i, pct); }
const vals = o => Object.values(o || {}), sum = a => a.reduce((x, y) => x + y, 0);
/* một phần: g = điểm có tính câu chưa làm, a = đúng bao nhiêu trên câu đã làm, k = số câu đã làm */
const part = (ps, need, cap) => ({ g: Math.min(100, sum(ps) / Math.max(ps.length, Math.min(cap, need))), a: ps.length ? sum(ps) / ps.length : 0, k: ps.length });
function lesStat(l) {
  const r = get("res:" + l.id, {}), me = l.lines.map((x, i) => [x, i]).filter(([x]) => x[0] === "B"), P = {}, all = [...vals(r.n), ...vals(r.s), ...vals(r.t), ...vals(r.q)];
  if (l.lines.length) { P.n = part(vals(r.n).map(x => x[0]), l.lines.length, 6); P.s = part(vals(r.s).map(x => x[0]), l.lines.length, 6); }
  if (me.length + l.qa.length) P.o = part([...vals(r.t), ...vals(r.q)].map(x => x[0]), me.length + l.qa.length, 8);
  const ids = [...l.voc.map((_, i) => "v:" + l.id + ":" + i), ...me.filter(([x]) => x[1].length < 150).map(([, i]) => "l:" + l.id + ":" + i)], cs = ids.map(i => get("card:" + i)).filter(Boolean);
  if (ids.length) P.m = part(cs.map(c => Math.min(3, c.b) / 3 * 100), ids.length, 6);
  const w = sum(Object.keys(P).map(k => WT[k])) || 1;
  return { P, w, pct: sum(Object.keys(P).map(k => WT[k] * P[k].g)) / w, k: sum(Object.values(P).map(p => p.k)), days: new Set(all.map(x => x[1])) };
}
function stat(ls) {
  const a = ls.map(lesStat), P = {}, days = new Set(a.flatMap(x => [...x.days]));
  for (const k in WT) { const ps = a.map(x => x.P[k]).filter(Boolean), n = sum(ps.map(p => p.k)); if (ps.length) P[k] = { g: sum(ps.map(p => p.g)) / ps.length, a: n ? sum(ps.map(p => p.a * p.k)) / n : 0, k: n }; }
  return { P, pct: Math.round(sum(a.map(x => x.pct)) / (a.length || 1)), k: sum(a.map(x => x.k)), days: days.size };
}
function levelOf(st, real) {
  if (st.k < 4 && !real) return 0; const o = st.P.o?.g || 0;
  let v = st.k < 4 ? 1 : st.pct >= 80 && o >= 80 && st.days > 1 ? 4 : st.pct >= 60 && o >= 60 ? 3 : st.pct >= 35 ? 2 : 1;
  if (real === 1) v = Math.min(v, 2); if (real === 3) v = Math.max(v, 3); return v;
}
/* phần nên làm kế tiếp của một bài: nghe, nhại, rồi mới tự nói, cuối cùng là ôn thẻ */
function stepOf(l, total) {
  const s = lesStat(l), k = ["n", "s", "o", "m"].find(k => s.P[k] && s.P[k].g < (k === "o" ? 80 : 60)); if (!k) return null;
  return { l, k, gain: WT[k] / s.w * (100 - s.P[k].g) / total, href: k === "m" ? "#the" : `#bai-${l.id}-` + { n: "nghe", s: "noi", o: l.lines.some(x => x[0] === "B") ? "noi-vai" : "noi" }[k] };
}
function bestStep(ls, n = 1) {
  return ls.filter(l => stepOf(l, 1)).slice(0, 4).map(l => stepOf(l, ls.length)).sort((a, b) => b.gain - a.gain).slice(0, n);
}
const VERB = { n: "Nghe và điền từ", s: "Nhại theo, so với mẫu", o: "Tự nói không nhìn", m: "Ôn thẻ của bài" };
const stepV = (s, gain = 1) => `<a class="slim" href="${s.href}"><span>${VERB[s.k]}: ${esc(s.l.title)}</span>${gain ? `<b class="hit">+${Math.max(1, Math.round(s.gain))}%</b>` : ""}</a>`;
function snap(l) {
  for (const [k, g] of Object.entries(GOALS)) if (g.ls().includes(l)) { const h = get("lvh:" + k, {}), p = stat(g.ls()).pct, t = ymd(); if (h[t] !== p) put("lvh:" + k, Object.fromEntries(Object.entries({ ...h, [t]: p }).sort().slice(-60))); }
}
/* nhịp 14 ngày gần nhất, kéo thẳng tới ngày hẹn */
function outlook(k, pct) {
  const g = GOALS[k], h = Object.entries(get("lvh:" + k, {})).sort(), left = daysTo(g.by); if (!h.length || left < 1) return "";
  const old = h.filter(([d]) => daysTo(d) <= -14).at(-1), d0 = old ? -daysTo(old[0]) : 1 - daysTo(h[0][0]); if (d0 < 2) return "Học thêm một ngày nữa thì mới đoán được tới lúc đó đạt bao nhiêu.";
  const v = Math.max(0, pct - (old ? old[1] : 0)) / d0; return `Giữ nhịp này tới ${dm(g.by)} thì được khoảng <b>${Math.max(pct, Math.min(95, Math.round(pct + v * left)))}%</b>.`;
}
function goalV(k, title = 1) {
  const g = GOALS[k], ls = g.ls(), st = stat(ls), ok = st.k >= 4, steps = bestStep(ls, 3);
  return `<div class="card stackv goal"><div class="lvh">${title ? `<h2>${esc(g.t)}</h2>` : "<h2>Sẵn sàng tới đâu</h2>"}<b class="pc">${ok ? st.pct + "%" : "Chưa đủ dữ liệu"}</b></div>
  <div class="bar" role="img" aria-label="${ok ? "Sẵn sàng khoảng " + st.pct + " phần trăm" : "Chưa đủ dữ liệu"}"><i style="width:${ok ? st.pct : 0}%"></i></div>
  <p>${ok ? outlook(k, st.pct) : "Làm ít nhất 4 câu trong mục này thì Mini mới tính được."}</p>
  <div class="ps">${Object.keys(st.P).map(x => `<div><span>${CN[x]}</span><b>${Math.round(st.P[x].g)}%</b><i class="mb"><i style="width:${st.P[x].g}%"></i></i></div>`).join("")}</div>
  ${steps.length ? `<div><p class="soft small">Làm tốt phần nào thì tăng nhiều nhất</p>${steps.map(s => stepV(s)).join("")}</div>` : `<p>Mục này bạn vững rồi. Lâu lâu ôn thẻ cho khỏi quên.</p>`}</div>`;
}
const REAL = [[1, "Bị bí"], [2, "Phải nhìn phao"], [3, "Trôi chảy"]];
function sitV([id, t, ids]) {
  const ls = ids.map(x => L[x]).filter(Boolean), st = stat(ls), real = get("real:" + id, 0), v = levelOf(st, real), s = bestStep(ls)[0], P = st.P;
  const ev = [P.n?.k && `Nghe đúng ${Math.round(P.n.a)}% trong ${P.n.k} câu đã làm`, P.s?.k && `Máy nghe ra ${Math.round(P.s.a)}% khi bạn nói theo mẫu, ${P.s.k} câu`, P.o?.k && `Tự nói, tự viết đạt ${Math.round(P.o.a)}% trong ${P.o.k} câu`, P.m?.k && `Đã ôn ${P.m.k} thẻ`, real && `Ngoài đời bạn ghi: ${REAL[real - 1][1].toLowerCase()}`].filter(Boolean);
  return `<div class="card stackv sit"><div><h3>${esc(t)}</h3><p class="lv l${v}"><i></i><i></i><i></i><i></i><b>${LV[v]}</b></p></div>
  ${ev.length ? `<ul class="plain small">${ev.map(e => `<li>${e}</li>`).join("")}</ul>` : `<p class="soft small">Bạn chưa làm bài nào của tình huống này.</p>`}
  ${s ? `<div><p class="soft small">${v > 3 ? "Muốn chắc hơn" : "Để lên mức tiếp theo"}</p>${stepV(s, 0)}</div>` : ""}
  <div class="rl"><p class="soft small" id="rl-${id}">Dùng thật ngoài đời thì sao?</p><div class="row" role="group" aria-labelledby="rl-${id}">${REAL.map(([n, x]) => `<button data-a="real" data-s="${id}" data-v="${n}" aria-pressed="${real === n}" class="${real === n ? "on" : ""}">${x}</button>`).join("")}</div></div></div>`;
}
function levelV() {
  return `<div class="band"><section class="wrap wide top tuck"><div class="stackv" style="padding-bottom:24px"><h1>Bạn dùng được tới đâu</h1><p style="max-width:62ch">Mini chấm theo việc thật, không theo chứng chỉ. Điểm lấy từ câu bạn đã làm, câu chưa làm tính là 0, nên lúc đầu thấp là bình thường.</p></div>${cat("smug", "sign", "Chấm nè")}</section></div>
  <section class="wrap wide"><div class="grid g2">${goalV("path")}</div>
  <h2 class="sec">Từng tình huống</h2><div class="grid">${SITS.map(sitV).join("")}</div>
  <div class="grid g2" style="margin-top:28px"><details class="card"><summary>Mini tính thế nào</summary><ul class="plain"><li><b>Nghe hiểu 25%:</b> lần đầu bạn điền hoặc chép mỗi câu.</li><li><b>Nói theo mẫu 20%:</b> máy nghe ra bao nhiêu từ. Máy có thể nghe nhầm.</li><li><b>Tự nói, tự viết 40%:</b> đóng vai, trả lời câu hỏi, viết lại câu. Không dùng mic thì bạn tự chấm.</li><li><b>Nhớ lâu 15%:</b> thẻ bạn còn nhớ qua nhiều ngày.</li><li><b>Tự làm được:</b> tổng và phần tự nói đều từ 60%. <b>Thoải mái:</b> cả hai từ 80%, học ít nhất 2 ngày.</li></ul><p class="soft small">Đây là ước lượng. Dùng thật trôi chảy mới là bằng chứng chắc nhất, nên nhớ ghi lại ở từng tình huống.</p></details></div></section>`;
}
/* dòng ngắn cho trang chủ, Lộ trình */
const readyV = k => { const st = stat(GOALS[k].ls()); return `<a class="slim ready" href="#trinh-do"><span>Sẵn sàng tới đâu</span><b>${st.k < 4 ? "Chưa đủ dữ liệu" : "Khoảng " + st.pct + "%"}</b></a>`; };
/* tự chấm khi không dùng mic */
const selfV = (kind, id, i) => `<div class="self"><p class="soft small" id="sf">Câu này bạn nói được tới đâu?</p><div class="row" role="group" aria-labelledby="sf">${[[0, "Bí"], [50, "Phải nhìn gợi ý"], [100, "Tự nói được"]].map(([p, t]) => `<button data-a="self" data-k="${kind}" data-l="${id}" data-i="${i}" data-p="${p}">${t}</button>`).join("")}</div></div>`;
Object.assign(A, {
  self: b => { logR(b.dataset.l, b.dataset.k, b.dataset.i, +b.dataset.p); bump(); $$("button", b.parentNode).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); },
  real: b => { const k = "real:" + b.dataset.s, n = +b.dataset.v; put(k, get(k, 0) === n ? 0 : n); const c = b.closest(".sit"), t = document.createElement("div"); t.innerHTML = sitV(SITS.find(x => x[0] === b.dataset.s)); c.replaceWith(t.firstElementChild); $(`[data-s=${b.dataset.s}][data-v="${n}"]`).focus(); }
});
