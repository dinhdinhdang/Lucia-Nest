/* Mèo Mini: nhân vật gốc của trang. cat(mood, prop, label) trả về chuỗi SVG.
   mood: idle | happy | listen | think | sleep | oops | smug | shock | cry | laugh | love | ok.  prop: "" | mic | pen | book | boba | sign (label là chữ trên bảng).
   Màu lông: cat.coat = "tam" (tam thể đeo tai nghe, mặc định), "trang" (trắng đeo kính râm), "cam" (mướp cam) hoặc "den". Hàm cat đọc giá trị này mỗi lần vẽ. */
window.cat = (() => {
  let n = 0;
  /* W: mõm, bụng, bàn chân. G: lông. D: vằn. F: nét trên mặt. */
  const build = ({ W, G, D, F, iris, cool, cali }) => {
  /* cali: màu mảng đen của mèo tam thể, còn O là mảng cam */
  const O = "#ffb25e", K = cali ? "#4a2545" : "#14304d", P = cali ? "#ff8fb1" : "#ff9dbb", T = cali ? "#5fd0d3" : "#4fb0f2", Y = "#ffd65c", LW = cool ? 1.7 : 2.4;
  const o = `stroke="${K}" stroke-width="${LW}" stroke-linejoin="round" stroke-linecap="round"`, l = `fill="none" ${o}`, lf = l.replace(K, F);
  const w = (s, n) => s.replace(`width="${LW}"`, `width="${cool ? Math.min(n, 2) : n}"`);
  const eye = (x, dy = 0) => `<g class="blink">${iris ? `<ellipse cx="${x}" cy="118" rx="18" ry="22" fill="${iris}"/>` : ""}<ellipse cx="${x}" cy="118" rx="${iris ? 12 : 15}" ry="${iris ? 18 : 20}" fill="${K}"/><ellipse cx="${x}" cy="126" rx="10" ry="10" fill="${cali ? "#b5508c" : "#2f78bd"}"/><ellipse cx="${x}" cy="131" rx="6" ry="4" fill="${cali ? "#ffb3d1" : "#a9dcff"}"/><circle cx="${x - 5}" cy="${109 + dy}" r="6.5" fill="#fff"/><circle cx="${x + 6}" cy="${121 + dy}" r="3" fill="#fff"/></g>`;
  const EYES = {
    idle: eye(82) + eye(158), listen: eye(82) + eye(158), think: eye(82, -3) + eye(158, -3) + `<path d="M66 88q14-10 28-5M146 80q14-4 26 6" ${lf}/>`,
    happy: `<path d="M66 122q16-24 32 0M142 122q16-24 32 0" ${lf}/>`, sleep: `<path d="M66 116q16 14 32 0M142 116q16 14 32 0" ${lf}/>`,
    smug: `<g fill="${iris || K}"><path d="M64 114h36q0 21-18 21t-18-21zM140 114h36q0 21-18 21t-18-21z"/></g><g fill="${iris ? K : "#fff"}"><circle cx="90" cy="120" r="5"/><circle cx="166" cy="120" r="5"/></g><path d="M60 113h43M137 113h43" ${w(lf, 3.2)}/><path d="M68 94l26 3M146 90q14-6 26 2" ${w(lf, 2.4)}/>`,
    shock: `<g fill="#fff" ${o}><circle cx="80" cy="114" r="21"/><circle cx="160" cy="114" r="21"/></g><circle cx="80" cy="114" r="5" fill="${K}"/><circle cx="160" cy="114" r="5" fill="${K}"/><path d="M62 82l22-8M178 82l-22-8" ${w(lf, 2.4)}/>`,
    cry: `${eye(82)}${eye(158)}<path d="M62 94l24-12M178 94l-24-12" ${w(lf, 2.4)}/><g class="tear" fill="#a6dcfb" ${w(o, 2.2)}><path d="M68 134q-4 22-22 30-16 4-12-10 8-14 24-24zM172 134q4 22 22 30 16 4 12-10-8-14-24-24z"/></g>`,
    laugh: `<path d="M62 124l20-14 18 12M140 122l18-12 20 14" ${w(lf, 3.2)}/><path d="M54 126q-8 10-2 14 8-2 2-14zM186 126q8 10 2 14-8-2-2-14z" fill="#a6dcfb" ${w(o, 2)}/>`,
    love: `<g class="beat" fill="#ff4f86" ${w(o, 2.2)}><path d="M82 138q-24-16-20-30 8-12 20 0 12-12 20 0 4 14-20 30zM158 138q-24-16-20-30 8-12 20 0 12-12 20 0 4 14-20 30z"/></g>`,
    ok: eye(82) + `<path d="M140 122q18-20 36-2" ${w(lf, 3.2)}/>`,
    oops: `<path d="M70 106l22 12-22 12M170 106l-22 12 22 12" ${lf}/>`
  };
  const EXTRA = {
    listen: `<g class="wave" ${l}><path d="M224 92q10 16 0 34"/><path d="M236 82q17 26 0 54"/></g>`,
    think: `<g fill="#fff" ${w(o, 2.2)}><circle cx="205" cy="42" r="6"/><circle cx="222" cy="22" r="10"/></g>`,
    sleep: `<text x="196" y="40" font-family="'Be Vietnam Pro',sans-serif" font-weight="700" font-size="34" fill="${K}">z<tspan dy="-12" font-size="24">z</tspan></text>`,
    oops: `<path d="M196 60q-14 20 0 26 14-6 0-26z" fill="#a6dcfb" ${w(o, 2.2)}/>`,
    smug: `<path d="M216 66l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="${Y}" ${w(o, 2)}/>`,
    shock: `<path d="M120 2v18M70 6l7 17M170 6l-7 17M226 60l14-8M14 60L2 52" ${w(l, 3.2)}/>`,
    laugh: `<g font-family="'Be Vietnam Pro',sans-serif" font-weight="700" fill="${K}"><text x="198" y="34" font-size="30" transform="rotate(12 198 34)">ha</text><text x="222" y="62" font-size="22" transform="rotate(12 222 62)">ha</text></g>`,
    love: `<g fill="#ff4f86" ${w(o, 2)}><path d="M222 48q-18-12-15-22 7-9 15 0 8-9 15 0 3 10-15 22zM20 40q-12-8-10-15 5-6 10 0 5-6 10 0 2 7-10 15z"/></g>`,
    ok: `<path d="M214 2l8 9 12-3 1 12 11 5-6 10 6 10-11 5-1 12-12-3-8 9-8-9-12 3-1-12-11-5 6-10-6-10 11-5 1-12 12 3z" fill="${Y}" ${w(o, 2.2)}/><text x="214" y="44" text-anchor="middle" font-family="'Be Vietnam Pro',sans-serif" font-weight="700" font-size="25" fill="${K}">OK</text>`,
    happy: `<g fill="${Y}" ${w(o, 2)}><path d="M214 30l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path d="M22 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>`
  };
  const PROP = {
    mic: `<g ${o}><rect x="165" y="196" width="16" height="42" rx="7" fill="${T}"/><circle cx="173" cy="186" r="20" fill="${Y}"/><path d="M158 182h30M162 192h22" stroke-width="2"/></g><circle cx="172" cy="222" r="13" fill="${W}" ${o}/>`,
    pen: `<g transform="rotate(24 172 206)" ${o}><rect x="164" y="170" width="16" height="50" fill="${Y}"/><path d="M164 220h16l-8 17z" fill="${W}"/><rect x="164" y="160" width="16" height="12" rx="4" fill="${P}"/></g><circle cx="166" cy="214" r="13" fill="${W}" ${o}/>`,
    book: `<g ${o}><path d="M72 206q24-10 48 4 24-14 48-4v40q-24-8-48 4-24-12-48-4z" fill="${T}"/><path d="M120 210v40"/></g><circle cx="72" cy="226" r="12" fill="${W}" ${o}/><circle cx="168" cy="226" r="12" fill="${W}" ${o}/>`,
    boba: `<g ${o}><path d="M176 168l8-26" stroke-width="4"/><path d="M150 180h46l-6 62h-34z" fill="#ffd9a8"/><rect x="145" y="170" width="56" height="12" rx="6" fill="${P}"/></g><g fill="${K}"><circle cx="164" cy="232" r="4.5"/><circle cx="175" cy="226" r="4.5"/><circle cx="184" cy="233" r="4.5"/><circle cx="168" cy="219" r="4.5"/></g><circle cx="152" cy="212" r="13" fill="${W}" ${o}/>`,
    sign: `<rect x="44" y="192" width="152" height="54" rx="14" fill="#fff" ${o}/><circle cx="46" cy="218" r="13" fill="${W}" ${o}/><circle cx="194" cy="218" r="13" fill="${W}" ${o}/>`
  };
  const m = d => `<path class="shut" d="${d}" ${w(l, 2.4)}/>`, big = d => `<path class="shut" d="${d}" fill="#d6336c" ${w(o, 2.2)}/>`;
  const MOUTH = {
    idle: m("M104 144q4 12 16 4 12 8 16-4"), oops: m("M108 156q6-8 12 0 6 8 12 0"), smug: m("M106 152q16 7 30-7"), cry: m("M104 158q6-10 11 0 5 8 10 0 6-10 11 0"),
    shock: big("M120 146c12 0 15 9 15 17s-5 13-15 13-15-5-15-13 3-17 15-17z"), laugh: big("M94 145q26 7 52 0-2 32-26 32t-26-32z") + `<path class="shut" d="M108 170q12-9 24 0-5 7-12 7t-12-7z" fill="${P}"/>`
  };
  const S = `fill="none" stroke="${D}" stroke-width="6" stroke-linecap="round"`;
  const FACE = "M120 36c50 0 84 27 91 64 8 46-28 82-91 82S21 146 29 100c7-37 41-64 91-64z", BODY = "M66 158Q16 186 18 230q2 34 102 34t102-34q2-44-48-72z";
  const head = (mood, id) => `<g><path d="M40 92Q30 26 48 20q18-2 44 24z" fill="${cali ? O : G}" ${o}/><path d="M200 92q10-66-8-72-18-2-44 24z" fill="${cali || G}" ${o}/><path d="M50 62q-3-24 3-28 8 0 20 12zM190 62q3-24-3-28-8 0-20 12z" fill="${P}"/>
    <clipPath id="c${id}"><path d="${FACE}"/></clipPath><g clip-path="url(#c${id})"><rect x="20" y="30" width="200" height="152" fill="${G}"/><path d="M120 128c30 0 54 14 54 36s-24 30-54 30-54-8-54-30 24-36 54-36z" fill="${W}"/>${cali ? `<path d="M20 30h84q8 40-14 58-26 20-70 14z" fill="${O}"/><path d="M220 30h-66q-4 26 14 42 22 18 52 20z" fill="${cali}"/><path d="M20 158q100 34 200-6v40H20z" fill="#f6e3e2"/>` : `<path d="M34 108q12-1 19 4M34 122q9 0 14 3M206 108q-12-1-19 4M206 122q-9 0-14 3" ${S}/>`}</g>
    <path d="${FACE}" ${l}/><path d="M112 37q-3-13 5-19 1 8 5 10 4-7 12-7-7 7-5 16" fill="${cali ? W : G}" ${o}/>
    <ellipse cx="54" cy="143" rx="13" ry="7" fill="${P}" opacity=".8"/><ellipse cx="186" cy="143" rx="13" ry="7" fill="${P}" opacity=".8"/>${EYES[mood] || EYES.idle}
    <path d="M114 136h12l-6 6z" fill="${P}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    ${MOUTH[mood] || MOUTH.idle}<path class="talk" d="M107 146q13 6 26 0-2 22-13 22t-13-22z" fill="#d6336c" ${w(o, 2.2)}/>
    <path d="M28 96C30-4 210-4 212 96" ${w(l, 11.5)}/><path d="M28 96C30-4 210-4 212 96" fill="none" stroke="${T}" stroke-width="6.5"/><g ${o}><rect x="10" y="88" width="28" height="48" rx="13" fill="${T}"/><rect x="202" y="88" width="28" height="48" rx="13" fill="${T}"/></g></g>`;
  let f = (mood = "idle", prop = "", label = "") => { const id = ++n; return `<svg class="cat ${mood}" viewBox="-4 -4 268 274" aria-hidden="true">
    <g class="tail"><path d="M190 244q44 6 44-24-1-16 10-18 12 0 10 20-4 42-56 42z" fill="${cali ? O : G}" ${o}/>${cali ? `<path d="M233.600 216q-.4-13 10.400-14 12 0 10 20l-.8 4q-9-8-19.600-10z" fill="${cali}" ${o}/>` : `<path d="M236 214q8 4 16 2M230 236q8 6 13 12" ${S.replace('"6"', '"5"')}/>`}</g>
    <clipPath id="b${id}"><path d="${BODY}"/></clipPath><g clip-path="url(#b${id})"><rect x="14" y="150" width="212" height="118" fill="${G}"/><ellipse cx="120" cy="238" rx="54" ry="50" fill="${W}"/>${cali ? `<path d="M174 160q46 26 48 66-24 6-40-14-14-22-8-52z" fill="${O}"/><path d="M14 212q30-6 38 16 4 22-14 40H14z" fill="${cali}"/>` : `<path d="M14 206q16-4 26 3M14 228q18-5 30 2M226 206q-16-4-26 3M226 228q-18-5-30 2" ${S}/>`}</g><path d="${BODY}" ${l}/><path d="M112 236q8 6 16 0" ${w(l, 2.2)}/>
    <path d="M72 262q-4-14 11-14t13 14M144 262q-2-14 13-14t11 14" fill="${W}" ${o}/>
    ${prop === "book" || prop === "sign" ? "" : `<path d="M50 200q-14 6-10 18 8 8 20-4" fill="${W}" ${o}/>${prop ? "" : `<path d="M190 200q14 6 10 18-8 8-20-4" fill="${W}" ${o}/>`}`}
    <g class="head">${head(mood, id)}</g><path d="M74 177q46 18 92 0l3 12q-49 18-98 0z" fill="${P}" ${o}/><circle cx="120" cy="194" r="10" fill="${Y}" ${w(o, 2.2)}/>
    ${PROP[prop] || ""}${prop === "sign" ? `<text x="120" y="227" text-anchor="middle" font-family="'Be Vietnam Pro',sans-serif" font-weight="700" font-size="19" fill="${K}">${label}</text>` : ""}${EXTRA[mood] || ""}</svg>`; };
  f.face = (mood = "idle") => `<svg xmlns="http://www.w3.org/2000/svg" class="face" viewBox="4 0 232 186" aria-hidden="true">${head(mood, ++n).replace(/<path class="talk"[^>]*>/, "")}</svg>`;
  if (cool) coolCat();
  return f;
  /* Mini trắng: lông xù, đuôi bông, bóng xanh da trời. Cảm xúc nằm ở miệng, chân mày và chỗ đẩy kính lên. */
  function coolCat() {
    const HEAD = "M47 86Q38 42 47 10 74 22 94 47 120 40 146 47 166 22 193 10 202 42 193 86 204 104 205 119L217 124 205 131 213 143 198 146 200 157Q174 178 120 178 66 178 40 157L42 146 27 143 35 131 23 124 35 119Q36 104 47 86Z";
    const BODY2 = "M80 164Q60 188 53 216L42 222 53 227Q48 248 62 258 120 270 178 258 192 248 187 227L198 222 187 216Q180 188 160 164Z";
    const TAIL = "M170 236Q212 232 212 192 210 156 236 126 262 158 257 198L265 206 254 209Q251 224 243 233L247 245 233 243Q212 266 172 259Z";
    const shade = (d, id, dx, dy) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="#8accf6"/><path d="${d}" fill="${W}" transform="translate(${dx} ${dy})"/></g><path d="${d}" ${l}/>`;
    const lens = (x, y, in1) => `<circle cx="${x}" cy="${y}" r="25" fill="#10243a" ${o}/><path d="M${x - 19} ${y + 5}a20 20 0 0 1 27-23l-20 32a20 20 0 0 1-7-9z" fill="#3c78ad"/><path d="M${x + 13} ${y - 12}l-14 23" stroke="#6fb4e6" stroke-width="3" stroke-linecap="round"/>${in1 || ""}`;
    const specs = (y, a, b, rot = 0) => `<g class="specs" transform="rotate(${rot} 120 ${y})"><path d="M109 ${y - 4}q11-7 22 0M59 ${y - 5}l-15-5M181 ${y - 5}l15-5" ${w(l, 2)} />${lens(84, y, a)}${lens(156, y, b)}</g>`;
    const heart = x => `<path class="beat" d="M${x} 122q-17-11-14-21 6-8 14 0 8-8 14 0 3 10-14 21z" fill="#ff5c8d"/>`, star = x => `<path d="M${x} 92l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="${Y}"/>`;
    const brow = d => `<path d="${d}" ${w(l, 2)}/>`, up = specs(66), dot = (x, y) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="9" ry="12" fill="${K}"/><circle cx="${x - 3}" cy="${y - 5}" r="4" fill="#fff"/></g>`;
    const LOOK = {
      idle: specs(107), happy: specs(107), listen: specs(107), laugh: specs(105, "", "", -5),
      think: specs(107, "", "", 4) + brow("M66 74q14-9 28-3M146 66q14-6 26 4"), smug: dot(84, 98) + dot(156, 98) + `<path d="M70 90h28M142 90h28" ${w(l, 2)}/>` + specs(126) + brow("M142 74q14-9 28 1"),
      sleep: specs(107) + brow("M66 144q0 0 0 0"), oops: `<path d="M72 102l20 10-20 10M168 102l-20 10 20 10" ${w(l, 2)}/>` + up,
      shock: `<g fill="#fff" ${o}><circle cx="84" cy="112" r="17"/><circle cx="156" cy="112" r="17"/></g><circle cx="84" cy="112" r="4" fill="${K}"/><circle cx="156" cy="112" r="4" fill="${K}"/>` + specs(60, "", "", -10),
      cry: dot(84, 112) + dot(156, 112) + up + `<g class="tear" fill="#a6dcfb" ${o}><path d="M74 128q-4 20-18 27-14 4-11-9 7-12 21-21zM166 128q4 20 18 27 14 4 11-9-7-12-21-21z"/></g>`,
      love: specs(107, heart(84), heart(156)), ok: specs(107, star(84), star(156))
    };
    const open = `<path class="shut" d="M107 143q13 5 26 0 2 27-13 28-15-1-13-28z" fill="#ff9dbb" ${o}/><path class="shut" d="M112 163q8-6 16 0-3 7-8 7t-8-7z" fill="#ffd0de"/>`, line = d => `<path class="shut" d="${d}" ${w(l, 2)}/>`;
    const LIPS = { idle: open, happy: open, ok: open, love: open, laugh: `<path class="shut" d="M94 142q26 8 52 0 0 31-26 31t-26-31z" fill="#ff9dbb" ${o}/><path class="shut" d="M106 164q14-9 28 0-5 8-14 8t-14-8z" fill="#ffd0de"/>`, listen: line("M106 146q3 9 14 3 11 6 14-3"), think: line("M110 152q10-4 18 1"), smug: line("M106 154q18 7 30-8"), sleep: `<ellipse class="shut" cx="120" cy="152" rx="5" ry="6" fill="#ff9dbb" ${o}/>`, oops: line("M106 156q7-8 14 0 7 8 14 0"), cry: line("M104 160q6-10 11 0 5 8 10 0 6-10 11 0"), shock: `<ellipse class="shut" cx="120" cy="156" rx="10" ry="13" fill="#ff9dbb" ${o}/>` };
    const head2 = (mood, id) => `<g>${shade(HEAD, "h" + id, -7, -5)}<path d="M56 62q-6-22-3-38 13 8 24 21zM184 62q6-22 3-38-13 8-24 21z" fill="#cfeafc"/>
      ${mood === "listen" ? `<path d="M30 104C30 8 210 8 210 104" ${w(l, 2)}/><path d="M36 102C38 18 202 18 204 102" ${w(l, 2)}/>` : ""}${LOOK[mood] || LOOK.idle}<path d="M115 134h10l-5 5z" fill="${K}"/>
      <ellipse cx="56" cy="142" rx="11" ry="5" fill="#ffc2d4" opacity=".8"/><ellipse cx="184" cy="142" rx="11" ry="5" fill="#ffc2d4" opacity=".8"/>
      ${LIPS[mood] || LIPS.idle}<path class="talk" d="M104 142q16 6 32 0 2 32-16 33-18-1-16-33z" fill="#ff9dbb" ${o}/>${mood === "listen" ? `<g ${o}><rect x="18" y="92" width="26" height="46" rx="12" fill="${T}"/><rect x="196" y="92" width="26" height="46" rx="12" fill="${T}"/></g>` : ""}</g>`;
    const arm = (d, m) => `<path d="${d}" ${m ? 'transform="matrix(-1 0 0 1 240 0)"' : ""} fill="${W}" ${o}/>`, DOWN = "M66 188Q42 194 38 210 42 224 58 216 66 212 72 204", UP = "M60 206Q30 200 10 174 4 158 18 155 32 158 46 174 60 184 74 188";
    f = (mood = "idle", prop = "", label = "") => { const id = ++n, both = prop === "book" || prop === "sign"; return `<svg class="cat ${mood}" viewBox="-4 -4 274 274" aria-hidden="true">
      <g class="tail">${shade(TAIL, "t" + id, -9, -7)}</g>${shade(BODY2, "b" + id, -8, -6)}<path d="M100 188l7 9 6-6 7 11 7-11 6 6 7-9" ${l}/>
      <path d="M64 258Q58 238 76 236 96 238 94 262ZM176 258Q182 238 164 236 144 238 146 262Z" fill="${W}" ${o}/>
      ${both ? "" : arm(mood === "happy" || mood === "love" || mood === "laugh" ? UP : DOWN) + (prop ? "" : arm(mood === "ok" || mood === "shock" ? UP : DOWN, 1))}
      <g class="head">${head2(mood, id)}</g>${PROP[prop] || ""}${prop === "sign" ? `<text x="120" y="227" text-anchor="middle" font-family="'Be Vietnam Pro',sans-serif" font-weight="700" font-size="20" fill="${K}">${label}</text>` : ""}${EXTRA[mood] || ""}</svg>`; };
    f.face = (mood = "idle") => `<svg xmlns="http://www.w3.org/2000/svg" class="face" viewBox="4 2 232 184" aria-hidden="true">${head2(mood, ++n).replace(/<path class="talk"[^>]*>/, "")}</svg>`;
  }
  };
  const C = { tam: build({ W: "#fffaf3", G: "#fffaf3", D: "#ffb25e", F: "#4a2545", cali: "#5a4a57" }), trang: build({ W: "#fff", G: "#fff", D: "#8accf6", F: "#14304d", cool: 1 }), cam: build({ W: "#fff6e6", G: "#ffad57", D: "#ee8130", F: "#14304d" }), den: build({ W: "#8d809f", G: "#5f5471", D: "#4f455f", F: "#fff1dc", iris: "#ffd04a" }) };
  const pick = () => C[cat.coat] || C.tam, cat = (...a) => pick()(...a); cat.face = m => pick().face(m); cat.coat = "tam";
  return cat;
})();
