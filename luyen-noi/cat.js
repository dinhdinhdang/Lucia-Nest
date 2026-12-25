/* Mèo Miu: nhân vật gốc của trang. cat(mood, prop, label) trả về chuỗi SVG.
   mood: idle | happy | listen | think | sleep | oops | smug | shock | cry | laugh | love | ok.  prop: "" | mic | pen | book | boba | sign (label là chữ trên bảng). */
window.cat = (() => {
  let n = 0;
  const K = "#4a2545", W = "#fffaf3", G = "#ffb25e", P = "#ff8fb1", T = "#5fd0d3", Y = "#ffd84d";
  const o = `stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`, l = `fill="none" ${o}`;
  const w = (s, n) => s.replace('width="5"', `width="${n}"`);
  const eye = (x, dy = 0) => `<g class="blink"><ellipse cx="${x}" cy="118" rx="15" ry="20" fill="${K}"/><ellipse cx="${x}" cy="126" rx="10" ry="10" fill="#b5508c"/><ellipse cx="${x}" cy="131" rx="6" ry="4" fill="#ffb3d1"/><circle cx="${x - 5}" cy="${109 + dy}" r="6.5" fill="#fff"/><circle cx="${x + 6}" cy="${121 + dy}" r="3" fill="#fff"/></g>`;
  const EYES = {
    idle: eye(82) + eye(158), listen: eye(82) + eye(158), think: eye(82, -3) + eye(158, -3) + `<path d="M66 88q14-10 28-5M146 80q14-4 26 6" ${l}/>`,
    happy: `<path d="M66 122q16-24 32 0M142 122q16-24 32 0" ${l}/>`, sleep: `<path d="M66 116q16 14 32 0M142 116q16 14 32 0" ${l}/>`,
    smug: `<g fill="${K}"><path d="M64 114h36q0 21-18 21t-18-21zM140 114h36q0 21-18 21t-18-21z"/></g><g fill="#fff"><circle cx="90" cy="120" r="5"/><circle cx="166" cy="120" r="5"/></g><path d="M60 113h43M137 113h43" ${w(l, 6)}/><path d="M68 94l26 3M146 90q14-6 26 2" ${w(l, 4)}/>`,
    shock: `<g fill="#fff" ${o}><circle cx="80" cy="114" r="21"/><circle cx="160" cy="114" r="21"/></g><circle cx="80" cy="114" r="5" fill="${K}"/><circle cx="160" cy="114" r="5" fill="${K}"/><path d="M62 82l22-8M178 82l-22-8" ${w(l, 4)}/>`,
    cry: `${eye(82)}${eye(158)}<path d="M62 94l24-12M178 94l-24-12" ${w(l, 4)}/><g class="tear" fill="#a9e4f0" ${w(o, 4)}><path d="M68 134q-4 22-22 30-16 4-12-10 8-14 24-24zM172 134q4 22 22 30 16 4 12-10-8-14-24-24z"/></g>`,
    laugh: `<path d="M62 124l20-14 18 12M140 122l18-12 20 14" ${w(l, 6)}/><path d="M54 126q-8 10-2 14 8-2 2-14zM186 126q8 10 2 14-8-2-2-14z" fill="#a9e4f0" ${w(o, 3)}/>`,
    love: `<g class="beat" fill="#ff4f86" ${w(o, 4)}><path d="M82 138q-24-16-20-30 8-12 20 0 12-12 20 0 4 14-20 30zM158 138q-24-16-20-30 8-12 20 0 12-12 20 0 4 14-20 30z"/></g>`,
    ok: eye(82) + `<path d="M140 122q18-20 36-2" ${w(l, 6)}/>`,
    oops: `<path d="M70 106l22 12-22 12M170 106l-22 12 22 12" ${l}/>`
  };
  const EXTRA = {
    listen: `<g class="wave" ${l}><path d="M224 92q10 16 0 34"/><path d="M236 82q17 26 0 54"/></g>`,
    think: `<g fill="#fff" ${w(o, 4)}><circle cx="205" cy="42" r="6"/><circle cx="222" cy="22" r="10"/></g>`,
    sleep: `<text x="196" y="40" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="34" fill="${K}">z<tspan dy="-12" font-size="24">z</tspan></text>`,
    oops: `<path d="M196 60q-14 20 0 26 14-6 0-26z" fill="#a9e4f0" ${w(o, 4)}/>`,
    smug: `<path d="M216 66l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="${Y}" ${w(o, 3.5)}/>`,
    shock: `<path d="M120 2v18M70 6l7 17M170 6l-7 17M226 60l14-8M14 60L2 52" ${w(l, 6)}/>`,
    laugh: `<g font-family="'Baloo 2',sans-serif" font-weight="700" fill="${K}"><text x="198" y="34" font-size="30" transform="rotate(12 198 34)">ha</text><text x="222" y="62" font-size="22" transform="rotate(12 222 62)">ha</text></g>`,
    love: `<g fill="#ff4f86" ${w(o, 3.5)}><path d="M222 48q-18-12-15-22 7-9 15 0 8-9 15 0 3 10-15 22zM20 40q-12-8-10-15 5-6 10 0 5-6 10 0 2 7-10 15z"/></g>`,
    ok: `<path d="M214 2l8 9 12-3 1 12 11 5-6 10 6 10-11 5-1 12-12-3-8 9-8-9-12 3-1-12-11-5 6-10-6-10 11-5 1-12 12 3z" fill="${Y}" ${w(o, 4)}/><text x="214" y="44" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="25" fill="${K}">OK</text>`,
    happy: `<g fill="${Y}" ${w(o, 3.5)}><path d="M214 30l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path d="M22 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>`
  };
  const PROP = {
    mic: `<g ${o}><rect x="165" y="196" width="16" height="42" rx="7" fill="${T}"/><circle cx="173" cy="186" r="20" fill="${Y}"/><path d="M158 182h30M162 192h22" stroke-width="3"/></g><circle cx="172" cy="222" r="13" fill="${W}" ${o}/>`,
    pen: `<g transform="rotate(24 172 206)" ${o}><rect x="164" y="170" width="16" height="50" fill="${Y}"/><path d="M164 220h16l-8 17z" fill="${W}"/><rect x="164" y="160" width="16" height="12" rx="4" fill="${P}"/></g><circle cx="166" cy="214" r="13" fill="${W}" ${o}/>`,
    book: `<g ${o}><path d="M72 206q24-10 48 4 24-14 48-4v40q-24-8-48 4-24-12-48-4z" fill="${T}"/><path d="M120 210v40"/></g><circle cx="72" cy="226" r="12" fill="${W}" ${o}/><circle cx="168" cy="226" r="12" fill="${W}" ${o}/>`,
    boba: `<g ${o}><path d="M176 168l8-26" stroke-width="7"/><path d="M150 180h46l-6 62h-34z" fill="#ffd9a8"/><rect x="145" y="170" width="56" height="12" rx="6" fill="${P}"/></g><g fill="${K}"><circle cx="164" cy="232" r="4.5"/><circle cx="175" cy="226" r="4.5"/><circle cx="184" cy="233" r="4.5"/><circle cx="168" cy="219" r="4.5"/></g><circle cx="152" cy="212" r="13" fill="${W}" ${o}/>`,
    sign: `<rect x="44" y="192" width="152" height="54" rx="14" fill="#fff" ${o}/><circle cx="46" cy="218" r="13" fill="${W}" ${o}/><circle cx="194" cy="218" r="13" fill="${W}" ${o}/>`
  };
  const m = d => `<path class="shut" d="${d}" ${w(l, 4)}/>`, big = d => `<path class="shut" d="${d}" fill="#d6336c" ${w(o, 4)}/>`;
  const MOUTH = {
    idle: m("M104 144q4 12 16 4 12 8 16-4"), oops: m("M108 156q6-8 12 0 6 8 12 0"), smug: m("M106 152q16 7 30-7"), cry: m("M104 158q6-10 11 0 5 8 10 0 6-10 11 0"),
    shock: big("M120 146c12 0 15 9 15 17s-5 13-15 13-15-5-15-13 3-17 15-17z"), laugh: big("M94 145q26 7 52 0-2 32-26 32t-26-32z") + `<path class="shut" d="M108 170q12-9 24 0-5 7-12 7t-12-7z" fill="${P}"/>`
  };
  const head = (mood, id) => `<g><path d="M40 92Q30 26 48 20q18-2 44 24zM200 92q10-66-8-72-18-2-44 24z" fill="${W}" ${o}/><path d="M40 92Q30 26 48 20q18-2 44 24z" fill="${G}" ${o}/><path d="M50 62q-3-24 3-28 8 0 20 12zM190 62q3-24-3-28-8 0-20 12z" fill="${P}"/>
    <clipPath id="c${id}"><path d="M120 36c50 0 84 27 91 64 8 46-28 82-91 82S21 146 29 100c7-37 41-64 91-64z"/></clipPath><g clip-path="url(#c${id})"><rect x="20" y="30" width="200" height="152" fill="${W}"/><path d="M20 30h84q8 40-14 58-26 20-70 14z" fill="${G}"/><path d="M20 158q100 34 200-6v40H20z" fill="#f3dfe4"/><path d="M112 34l4 22M128 34l-3 18" stroke="${G}" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M120 36c50 0 84 27 91 64 8 46-28 82-91 82S21 146 29 100c7-37 41-64 91-64z" ${l}/>
    <ellipse cx="56" cy="142" rx="14" ry="8" fill="${P}" opacity=".75"/><ellipse cx="184" cy="142" rx="14" ry="8" fill="${P}" opacity=".75"/>${EYES[mood] || EYES.idle}
    <path d="M114 136h12l-6 6z" fill="${P}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    ${MOUTH[mood] || MOUTH.idle}<path class="talk" d="M107 146q13 6 26 0-2 22-13 22t-13-22z" fill="#d6336c" ${w(o, 4)}/>
    <path d="M28 96C30-4 210-4 212 96" ${w(l, 15)}/><path d="M28 96C30-4 210-4 212 96" fill="none" stroke="${T}" stroke-width="6"/><g ${o}><rect x="10" y="88" width="28" height="48" rx="13" fill="${T}"/><rect x="202" y="88" width="28" height="48" rx="13" fill="${T}"/></g></g>`;
  const f = (mood = "idle", prop = "", label = "") => { const id = ++n; return `<svg class="cat ${mood}" viewBox="-4 -4 268 274" aria-hidden="true">
    <path class="tail" d="M196 250q44 6 44-24-1-16 10-18 12 0 10 20-4 42-56 42z" transform="translate(-6 -6)" fill="${G}" ${o}/>
    <path d="M66 158Q16 186 18 230q2 34 102 34t102-34q2-44-48-72z" fill="${W}" ${o}/><path d="M174 160q46 26 48 66-24 6-40-14-14-22-8-52z" fill="${G}"/><path d="M66 158Q16 186 18 230q2 34 102 34t102-34q2-44-48-72z" ${l}/><path d="M112 232q8 6 16 0" ${w(l, 4)}/>
    <path d="M72 262q-4-14 11-14t13 14M144 262q-2-14 13-14t11 14" fill="${W}" ${o}/>
    ${prop === "book" || prop === "sign" ? "" : `<path d="M50 200q-14 6-10 18 8 8 20-4" fill="${W}" ${o}/>${prop ? "" : `<path d="M190 200q14 6 10 18-8 8-20-4" fill="${W}" ${o}/>`}`}
    <g class="head">${head(mood, id)}</g><path d="M74 177q46 18 92 0l3 12q-49 18-98 0z" fill="${P}" ${o}/><circle cx="120" cy="194" r="10" fill="${Y}" ${w(o, 4)}/>
    ${PROP[prop] || ""}${prop === "sign" ? `<text x="120" y="227" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="22" fill="${K}">${label}</text>` : ""}${EXTRA[mood] || ""}</svg>`; };
  f.face = (mood = "idle") => `<svg xmlns="http://www.w3.org/2000/svg" class="face" viewBox="4 0 232 186" aria-hidden="true">${head(mood, ++n).replace(/<path class="talk"[^>]*>/, "")}</svg>`;
  return f;
})();
