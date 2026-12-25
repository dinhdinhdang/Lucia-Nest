/* Mèo Miu: nhân vật gốc của trang. cat(mood, prop, label) trả về chuỗi SVG.
   mood: idle | happy | listen | think | sleep | oops.  prop: "" | mic | pen | book | sign (label là chữ trên bảng). */
window.cat = (() => {
  let n = 0;
  const K = "#4a2545", W = "#fffaf3", G = "#ffb25e", P = "#ff8fb1", T = "#5fd0d3", Y = "#ffd84d";
  const o = `stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`, l = `fill="none" ${o}`;
  const w = (s, n) => s.replace('width="5"', `width="${n}"`);
  const eye = (x, dy = 0) => `<g class="blink"><ellipse cx="${x}" cy="118" rx="15" ry="20" fill="${K}"/><ellipse cx="${x}" cy="126" rx="10" ry="10" fill="#b5508c"/><ellipse cx="${x}" cy="131" rx="6" ry="4" fill="#ffb3d1"/><circle cx="${x - 5}" cy="${109 + dy}" r="6.5" fill="#fff"/><circle cx="${x + 6}" cy="${121 + dy}" r="3" fill="#fff"/></g>`;
  const EYES = {
    idle: eye(82) + eye(158), listen: eye(82) + eye(158), think: eye(82, -3) + eye(158, -3) + `<path d="M66 88q14-10 28-5M146 80q14-4 26 6" ${l}/>`,
    happy: `<path d="M66 122q16-24 32 0M142 122q16-24 32 0" ${l}/>`, sleep: `<path d="M66 116q16 14 32 0M142 116q16 14 32 0" ${l}/>`,
    oops: `<path d="M70 106l22 12-22 12M170 106l-22 12 22 12" ${l}/>`
  };
  const EXTRA = {
    listen: `<g class="wave" ${l}><path d="M224 92q10 16 0 34"/><path d="M236 82q17 26 0 54"/></g>`,
    think: `<g fill="#fff" ${w(o, 4)}><circle cx="205" cy="42" r="6"/><circle cx="222" cy="22" r="10"/></g>`,
    sleep: `<text x="196" y="40" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="34" fill="${K}">z<tspan dy="-12" font-size="24">z</tspan></text>`,
    oops: `<path d="M196 60q-14 20 0 26 14-6 0-26z" fill="#a9e4f0" ${w(o, 4)}/>`,
    happy: `<g fill="${Y}" ${w(o, 3.5)}><path d="M214 30l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path d="M22 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>`
  };
  const PROP = {
    mic: `<g ${o}><rect x="165" y="196" width="16" height="42" rx="7" fill="${T}"/><circle cx="173" cy="186" r="20" fill="${Y}"/><path d="M158 182h30M162 192h22" stroke-width="3"/></g><circle cx="172" cy="222" r="13" fill="${W}" ${o}/>`,
    pen: `<g transform="rotate(24 172 206)" ${o}><rect x="164" y="170" width="16" height="50" fill="${Y}"/><path d="M164 220h16l-8 17z" fill="${W}"/><rect x="164" y="160" width="16" height="12" rx="4" fill="${P}"/></g><circle cx="166" cy="214" r="13" fill="${W}" ${o}/>`,
    book: `<g ${o}><path d="M72 206q24-10 48 4 24-14 48-4v40q-24-8-48 4-24-12-48-4z" fill="${T}"/><path d="M120 210v40"/></g><circle cx="72" cy="226" r="12" fill="${W}" ${o}/><circle cx="168" cy="226" r="12" fill="${W}" ${o}/>`,
    sign: `<rect x="44" y="192" width="152" height="54" rx="14" fill="#fff" ${o}/><circle cx="46" cy="218" r="13" fill="${W}" ${o}/><circle cx="194" cy="218" r="13" fill="${W}" ${o}/>`
  };
  const head = (mood, id) => `<g><path d="M40 92Q30 26 48 20q18-2 44 24zM200 92q10-66-8-72-18-2-44 24z" fill="${W}" ${o}/><path d="M40 92Q30 26 48 20q18-2 44 24z" fill="${G}" ${o}/><path d="M50 62q-3-24 3-28 8 0 20 12zM190 62q3-24-3-28-8 0-20 12z" fill="${P}"/>
    <clipPath id="c${id}"><path d="M120 36c58 0 94 32 94 76 0 42-38 66-94 66s-94-24-94-66c0-44 36-76 94-76z"/></clipPath><g clip-path="url(#c${id})"><rect x="20" y="30" width="200" height="152" fill="${W}"/><path d="M20 30h84q8 40-14 58-26 20-70 14z" fill="${G}"/><path d="M20 158q100 34 200-6v40H20z" fill="#f3dfe4"/><path d="M112 34l4 22M128 34l-3 18" stroke="${G}" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M120 36c58 0 94 32 94 76 0 42-38 66-94 66s-94-24-94-66c0-44 36-76 94-76z" ${l}/>
    <ellipse cx="56" cy="142" rx="14" ry="8" fill="${P}" opacity=".75"/><ellipse cx="184" cy="142" rx="14" ry="8" fill="${P}" opacity=".75"/>${EYES[mood] || EYES.idle}
    <path d="M114 136h12l-6 6z" fill="${P}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <path class="shut" d="${mood === "oops" ? "M108 156q6-8 12 0 6 8 12 0" : "M104 144q4 12 16 4 12 8 16-4"}" ${w(l, 4)}/><path class="talk" d="M107 146q13 6 26 0-2 22-13 22t-13-22z" fill="#d6336c" ${w(o, 4)}/>
    <path d="M28 96C30-4 210-4 212 96" ${w(l, 15)}/><path d="M28 96C30-4 210-4 212 96" fill="none" stroke="${T}" stroke-width="6"/><g ${o}><rect x="10" y="88" width="28" height="48" rx="13" fill="${T}"/><rect x="202" y="88" width="28" height="48" rx="13" fill="${T}"/></g></g>`;
  const f = (mood = "idle", prop = "", label = "") => { const id = ++n; return `<svg class="cat ${mood}" viewBox="-4 0 260 270" aria-hidden="true">
    <path class="tail" d="M168 238q50 8 48-34-2-20 12-24 16 0 14 26-4 56-70 54z" fill="${G}" ${o}/>
    <path d="M78 170q-22 40-14 78 4 14 56 14t56-14q8-38-14-78z" fill="${W}" ${o}/><path d="M92 236q28-22 56 0l-4 22H96z" fill="#fff"/><path d="M84 260q-6-20 12-20t14 20M130 260q-4-20 14-20t12 20" fill="${W}" ${o}/>
    ${prop === "mic" || prop === "pen" ? `<path d="M80 196q-12 14-4 26 10 6 16-6" fill="${W}" ${o}/>` : prop ? "" : `<path d="M80 196q-12 14-4 26 10 6 16-6M160 196q12 14 4 26-10 6-16-6" fill="${W}" ${o}/>`}
    <g class="head">${head(mood, id)}</g><path d="M84 176q36 16 72 0l2 12q-38 16-76 0z" fill="${P}" ${o}/><circle cx="120" cy="194" r="10" fill="${Y}" ${w(o, 4)}/>
    ${PROP[prop] || ""}${prop === "sign" ? `<text x="120" y="227" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="25" fill="${K}">${label}</text>` : ""}${EXTRA[mood] || ""}</svg>`; };
  f.face = (mood = "idle") => `<svg xmlns="http://www.w3.org/2000/svg" class="face" viewBox="4 0 232 186" aria-hidden="true">${head(mood, ++n).replace(/<path class="talk"[^>]*>/, "")}</svg>`;
  return f;
})();
