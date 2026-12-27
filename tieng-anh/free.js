"use strict";
/* ---------- dò lỗi và mẹo đọc, làm ngay trên trang ---------- */
/* dò lỗi người Việt hay gặp; chỉ giữ luật ít báo nhầm. [mẫu, cách sửa, vì sao] */
const CHECKS = [
  [/\b(am|is|are|was|were) agree\b/i, "agree", "Agree đã là động từ, không cần am, is, are."],
  [/\bdiscuss(ed|ing)? about\b/i, (m, a) => "discuss" + (a || ""), "Discuss đi thẳng với việc cần bàn, không có about."],
  [/\baccording to me\b/i, "in my opinion", "Nói ý kiến của mình thì dùng in my opinion."],
  [/\b(information|feedback|equipment|advice|furniture|software|staff|luggage)s\b/i, "$1", "Từ này không thêm s."],
  [/\bmore (better|cheaper|faster|easier|bigger|smaller|higher|lower|longer|stronger|louder)\b/i, "$1", "Đuôi er đã là so sánh hơn, bỏ more."],
  [/\b(can|will|must|should|could|would) to (?=[a-z])/i, "$1 ", "Sau can, will, should là động từ, không có to."],
  [/\b(did not|didn't|don't|doesn't) (went|sold|bought|came|sent|made|gave|took|saw|said|told|found|paid|got)\b/i, (m, a, b) => a + " " + { went: "go", sold: "sell", bought: "buy", came: "come", sent: "send", made: "make", gave: "give", took: "take", saw: "see", said: "say", told: "tell", found: "find", paid: "pay", got: "get" }[b.toLowerCase()], "Sau did, do, does thì động từ về nguyên mẫu."],
  [/(?<!\b(?:does|do|did|can|will|could|would|should|must|let|make|help|may|might|if|and|or|but|see|to|not) )\b(he|she|it) (don't|have|go|want|need|sell|buy|like)\b/i, (m, a, b) => a + " " + ({ "don't": "doesn't", have: "has", go: "goes" }[b.toLowerCase()] || b + "s"), "He, she, it thì động từ thêm s hoặc es."],
  [/\bthere have\b/i, "there are", "Có cái gì ở đâu: there is hoặc there are."],
  [/\b(I|we|they|you) very (like|want|need|love)\b/i, "$1 really $2", "Very không đứng trước động từ, dùng really."],
  [/(\d|\b(?:two|five|ten|fifteen|twenty|thirty|forty|fifty|sixty)) percents\b/i, "$1 percent", "Percent không thêm s."],
  [/\blook(ing)? forward to (meet|see|hear|work|visit|receive)\b/i, (m, a, b) => "look" + (a || "") + " forward to " + (b === "receive" ? "receiving" : b + "ing"), "Sau look forward to là động từ thêm ing."],
  [/\bsuggest(ed)? (?:you )?to (start|use|make|send|try|check|change|move|add|give)\b/i, (m, a, b) => "suggest" + (a || "") + " " + b.replace(/e$/, "") .replace(/^cut$/, "cutt") + "ing", "Suggest đi với động từ thêm ing."],
  [/\bsince ((?:\d+|two|three|four|five|six|seven|eight|nine|ten) (?:days|weeks|months|years))\b/i, "for $1", "Khoảng thời gian dùng for, mốc thời gian dùng since."],
  [/\bexplain me\b/i, "explain to me", "Explain cần to trước người nghe."],
  [/\bsay me\b/i, "tell me", "Say không đi thẳng với người, dùng tell."],
  [/\bdepend(s)? of\b/i, "depend$1 on", "Depend đi với on."],
  [/\binterested (?:with|about|on)\b/i, "interested in", "Interested đi với in."],
  [/\bin (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, "on $1", "Ngày trong tuần dùng on."],
  [/\bin (the )?(morning|afternoon|evening) (?:of )?(today|tomorrow|yesterday)\b/i, (m, a, b, c) => c.toLowerCase() === "today" ? "this " + b : c + " " + b, "Nói gọn: tomorrow morning, this afternoon."],
  [/\bon next (week|month|year|monday|friday)\b/i, "next $1", "Trước next không cần on."],
  [/\bgo to home\b/i, "go home", "Home không cần to."],
  [/\bopen the (light|fan|tv)\b/i, "turn on the $1", "Bật đèn, quạt là turn on."],
  [/\bprice is (cheap|expensive)\b/i, (m, a) => "price is " + (a.toLowerCase() === "cheap" ? "low" : "high"), "Giá thì thấp hay cao. Hàng mới cheap hay expensive."],
  [/\b(a) ((?:apple|email|order|offer|update|idea|issue|item|example|event|error|easy|important|extra|online|interesting|hour|agreement|invoice|image|increase|account|ad)\b)/i, "an $2", "Trước âm nguyên âm dùng an."],
  [/\ban ((?:voucher|discount|product|sale|store|shop|banner|good|new|big|small|sample|budget|campaign|customer|unit|useful|price|plan|meeting|speaker)\b)/i, "a $1", "Từ này mở đầu bằng phụ âm nên dùng a."],
  [/(^|[\s"(])i(?=[\s,.!?']|$)/, "$1I", "I luôn viết hoa."]
];
function freeCheck(text) {
  const out = []; for (const [re, to, why] of CHECKS) { const m = String(text).match(re); if (m) out.push({ from: m[0].trim(), to: m[0].replace(re, to).trim(), why }); }
  return out.slice(0, 5);
}
const fixList = a => `<ul>${a.map(f => `<li><span class="miss">${esc(f.from)}</span> thành <span class="hit">${esc(f.to)}</span>. ${esc(f.why)}</li>`).join("")}</ul>`;
A.quick = b => {
  const t = $("#" + b.dataset.for).value.trim(); if (!t) return toast("Viết hoặc nói câu của bạn vào ô trước."); const a = freeCheck(t), o = $("#ai");
  o.innerHTML = a.length ? fixList(a) + errNote(saveErrs(t, a)) : `<p>Không thấy lỗi thường gặp nào. Trang chỉ dò ${CHECKS.length} lỗi hay mắc, nên so thêm với bài mẫu nhé.</p>`; bump();
};

/* giải thích câu tự thêm: nhận ra mẫu câu quen, và lấy nghĩa từ khó trong từ điển */
const GRAM = [
  [/\bcould you\b/i, "Could you + động từ: nhờ lịch sự, mềm hơn Can you."], [/\bwould you (mind|like)\b/i, "Would you mind + V-ing để nhờ khéo, Would you like + danh từ hoặc to V để mời."],
  [/\bwould it be possible\b/i, "Would it be possible to + động từ: xin một việc khó, rất lịch sự."], [/\bif\b.*\b(we|I|you)(?:'ll| will| can)\b|\b(?:'ll|will|can)\b.*\bif\b/i, "If + hiện tại, will hoặc can + động từ: điều kiện có thể xảy ra."],
  [/\b(have|has|'ve)(?:n't| not)? (?:just |already |also )?\w+(?:ed|en|nt|ught|t)\b/i, "Have hoặc has + động từ cột 3: việc đã xong và còn liên quan tới bây giờ."], [/\b(?:I'll|we'll|will)\b/i, "Will + động từ: hứa hoặc quyết định ngay lúc nói."],
  [/\b(am|is|are|'m|'re) \w+ing\b/i, "Be + V-ing: việc đang làm, hoặc lịch đã chốt sắp tới."], [/\blook(?:ing)? forward to\b/i, "Look forward to + danh từ hoặc V-ing: mong chờ."],
  [/\bas soon as\b/i, "As soon as + câu ở hiện tại: ngay khi việc đó xảy ra."], [/\bby (the |monday|tuesday|wednesday|thursday|friday|noon|tomorrow|\d)/i, "By + thời điểm: chậm nhất là lúc đó."],
  [/\b\w+er than\b|\bmore \w+ than\b/i, "So sánh hơn: tính từ ngắn thêm er, dài thì thêm more, rồi than."], [/\blet's\b|\blet me\b/i, "Let me hoặc let's + động từ nguyên mẫu: đề nghị nhẹ nhàng."],
  [/\bneed(?:s)? to\b/i, "Need to + động từ: cần làm gì."], [/\b(was|were|is|are|be|been) \w+ed\b/i, "Be + động từ cột 3: câu bị động, chú ý vào việc chứ không phải người làm."]
];
function freeNote(en) {
  const g = GRAM.filter(([re]) => re.test(en)).slice(0, 2).map(x => x[1]).join(" "), seen = new Set(), p = [];
  for (const w of [...Object.keys(DICT).filter(k => k.includes(" ") && en.toLowerCase().includes(k)), ...(en.toLowerCase().match(/[a-z]+/g) || [])]) { const d = dictOf(w); if (d && !seen.has(d.w)) { seen.add(d.w); p.push(d); } }
  p.sort((a, b) => b.w.length - a.w.length); return g || p.length ? { g, free: 1, p: p.slice(0, 3).map(d => ({ en: d.w, vi: d.vi + ". " + d.def, ex: d.job })) } : null;
}
/* mẹo đọc cho từ máy nghe nhầm: nhấn âm từ từ điển, âm cuối theo chính tả */
const END_TIP = [[/(ch|tch)$/, "bật ra nhẹ như “ch” có gió"], [/sh$/, "chu môi, đẩy hơi “sh”"], [/th$/, "đặt đầu lưỡi giữa hai răng"], [/(s|ce|se|x|z)$/, "giữ tiếng xì ở cuối"], [/(t|te|ed)$/, "bật nhẹ âm t hoặc d"], [/(k|ck|ke|c)$/, "bật nhẹ âm k trong cổ"], [/(p|pe)$/, "mím môi rồi bật p"], [/(d|de)$/, "chạm lưỡi, giữ d"], [/(f|fe|ph|gh)$/, "răng chạm môi dưới, đẩy hơi f"], [/(v|ve)$/, "răng chạm môi dưới, rung v"], [/(l|le|ll)$/, "cong lưỡi chạm nướu trên"], [/(b|be|g|ge)$/, "đừng nuốt âm cuối"]];
function freeTips(ws) {
  const li = ws.map(w => { const d = dictOf(w), f = finalOf(w), e = f && END_TIP.find(([re]) => re.test(w.slice(0, f[1]).toLowerCase())); return d?.st || e ? `<li><b>${esc(w)}</b>${d?.st ? `: nhấn ${esc(d.st)}` : ""}${e ? `${d?.st ? "," : ":"} cuối từ ${e[1]}` : ""}.</li>` : ""; }).join("");
  return li ? `<ul>${li}</ul>` : "";
}
/* từ gốc của dạng chia, tra trong bảng dựng sẵn */
const IRR = Object.fromEntries("went:go gone:go sold:sell bought:buy came:come sent:send made:make gave:give given:give took:take taken:take saw:see seen:see said:say told:tell found:find paid:pay got:get gotten:get ran:run held:hold kept:keep left:leave lost:lose met:meet led:lead spent:spend built:build brought:bring thought:think taught:teach caught:catch chose:choose chosen:choose grew:grow grown:grow knew:know known:know wrote:write written:write spoke:speak spoken:speak broke:break broken:break fell:fall fallen:fall rose:rise risen:rise began:begin begun:begin drove:drive driven:drive ate:eat eaten:eat forgot:forget forgotten:forget understood:understand meant:mean felt:feel heard:hear won:win wore:wear worn:wear flew:fly flown:fly drew:draw drawn:draw threw:throw thrown:throw showed:show shown:show stood:stand sat:sit slept:sleep swam:swim sang:sing hid:hide hidden:hide stuck:stick bent:bend lent:lend dealt:deal children:child people:person men:man women:woman feet:foot teeth:tooth mice:mouse better:good best:good worse:bad worst:bad was:be were:be been:be is:be are:be am:be has:have had:have did:do does:do done:do".split(" ").map(x => x.split(":")));
const bases = w => { const a = [w, IRR[w]], add = (re, ...to) => { if (re.test(w)) for (const t of to) a.push(w.replace(re, t)); }; add(/ies$/, "y"); add(/es$/, "", "e"); add(/s$/, ""); add(/ied$/, "y"); add(/([bdgklmnprt])\1(ed|ing|er|est)$/, "$1"); add(/(ed|ing|er|est)$/, "", "e"); add(/ily$/, "y"); add(/ly$/, ""); return [...new Set(a.filter(x => x && x.length > 1))]; };
const dictOf = w => { w = w.toLowerCase(); if (w.length < 3) return null; for (const b of bases(w)) if (Object.hasOwn(DICT, b)) return DICT[b]; return null; };

const noteV = o => o ? `<div class="sample" style="white-space:normal">${o.g ? `<h3>Ngữ pháp</h3><p style="margin-bottom:12px">${esc(o.g)}</p>` : ""}${o.p.length ? `<h3>${o.g ? "Cụm từ tiêu biểu" : "Ngữ pháp và cụm từ"}</h3>${o.p.map(p => `<div class="way"><p><b>${esc(p.en)}</b>: ${esc(p.vi)}${p.ex ? `<br><span class="soft">Ví dụ: ${esc(p.ex)}</span>` : ""}</p><div class="row"><button data-a="say" data-t="${esc(p.ex || p.en)}">Nghe</button><button data-a="keep" data-t="${esc(p.en)}" data-vi="${esc(p.vi)}">Lưu thẻ</button></div></div>`).join("")}` : ""}</div>` : "";
