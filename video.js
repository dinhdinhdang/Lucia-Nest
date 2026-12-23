// Studio Video (Admin → Video → Studio Video): bỏ giọng Trung, chèn nhạc, che chữ Trung, thêm phụ đề Việt, xuất video.
// Chạy hoàn toàn trong trình duyệt: video lưu ở IndexedDB của máy đang dùng, không tải lên máy chủ.
// AI dịch/đọc chữ dùng Supabase Edge Function "ai" (supabase/functions/ai) nếu đã cài; không có thì dùng
// trình dịch có sẵn của Chrome hoặc dán bản dịch tay. Đọc chữ miễn phí dùng Tesseract.js (tải từ CDN khi cần).
(() => {
const L = () => window.LN;
const TESS = window.LUCIA_TESS || { script: 'https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js' };
const STATUS = { moi: ['Mới tải lên', ''], sua: ['Đang chỉnh', ''], xuat: ['Đã xuất', 'paid'] };
const RATIOS = { '9:16': 'Dọc 9:16 (TikTok, Reels, Shorts)', '1:1': 'Vuông 1:1 (Facebook)', '4:5': 'Dọc 4:5 (Instagram)', '16:9': 'Ngang 16:9 (YouTube)', orig: 'Giữ tỉ lệ gốc' };
const MOODS = {
  vui: { name: 'Vui tươi', hint: 'túi, phụ kiện màu sắc, đồ cute', bpm: 116, prog: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], drums: 'four', lead: 'pluck', bass: 'eighth' },
  chill: { name: 'Nhẹ nhàng', hint: 'đồ tối giản, mở hộp, cận cảnh chất liệu', bpm: 84, prog: [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [60, 64, 67, 71]], drums: 'lofi', lead: 'soft', pad: 1, bass: 'root' },
  soi: { name: 'Sôi động', hint: 'flash sale, video nhanh, nhiều cảnh', bpm: 126, prog: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], drums: 'four', lead: 'saw', bass: 'off' },
  sang: { name: 'Sang trọng', hint: 'túi da, hàng cao cấp, quà tặng', bpm: 92, prog: [[62, 65, 69, 72], [55, 59, 65, 69], [60, 64, 67, 71], [57, 61, 64, 67]], drums: 'soft', lead: 'piano', pad: 1, bass: 'root' }
};
// Giọng Google Cloud tiếng Việt. Danh sách thật được tải từ Google khi mở tab (hàm ai, việc 'voices'); đây là danh sách dự phòng.
let VOICES = [['vi-VN-Wavenet-A', 'FEMALE'], ['vi-VN-Wavenet-B', 'MALE'], ['vi-VN-Wavenet-C', 'FEMALE'], ['vi-VN-Wavenet-D', 'MALE'], ['vi-VN-Neural2-A', 'FEMALE'], ['vi-VN-Neural2-D', 'MALE'], ['vi-VN-Standard-A', 'FEMALE'], ['vi-VN-Standard-B', 'MALE']].map(([name, gender]) => ({ name, gender })), voicesLoaded = false;
const VTYPES = [['Chirp3-HD', 'Chirp 3 HD: giống người thật nhất (miễn phí 1 triệu ký tự/tháng)'], ['Neural2', 'Neural2: rất tự nhiên (miễn phí 1 triệu ký tự/tháng)'], ['Wavenet', 'WaveNet: tự nhiên (miễn phí 4 triệu ký tự/tháng)'], ['Standard', 'Standard: cơ bản (miễn phí 4 triệu ký tự/tháng)']];
const vType = n => (VTYPES.find(([k]) => n.includes('-' + k + '-')) || ['', 'Khác'])[0];
const vLabel = v => v.name.replace(/^vi-VN-/, '').replace(/^(Chirp3-HD|Neural2|Wavenet|Standard)-/, '') + (v.gender === 'MALE' ? ' · nam' : v.gender === 'FEMALE' ? ' · nữ' : '');
// Giọng mô phỏng theo giọng thật (Gemini voice replication). Danh sách giọng đã tạo lưu trong trình duyệt này.
const MYV_KEY = 'lucia_my_voices';
const myVoices = () => { try { return JSON.parse(localStorage.getItem(MYV_KEY)) || []; } catch (e) { return []; } };
const saveMyVoices = l => { try { localStorage.setItem(MYV_KEY, JSON.stringify(l)); } catch (e) {} };
const isMine = v => /^voice(key)?_/.test(v || '');
// Giọng AI có sẵn của Gemini: dùng chung khoá GEMINI_API_KEY, không cần thẻ Google Cloud
const GVOICES = [['Sulafat', 'nữ', 'ấm áp'], ['Achird', 'nam', 'thân thiện'], ['Aoede', 'nữ', 'nhẹ nhàng'], ['Puck', 'nam', 'hào hứng'], ['Kore', 'nữ', 'chắc giọng'], ['Laomedeia', 'nữ', 'hào hứng'], ['Leda', 'nữ', 'trẻ trung'], ['Zephyr', 'nữ', 'tươi sáng'], ['Autonoe', 'nữ', 'tươi sáng'], ['Callirrhoe', 'nữ', 'thoải mái'], ['Despina', 'nữ', 'mượt'], ['Erinome', 'nữ', 'rõ ràng'], ['Achernar', 'nữ', 'mềm'], ['Vindemiatrix', 'nữ', 'dịu dàng'], ['Pulcherrima', 'nữ', 'mạnh mẽ'], ['Gacrux', 'nữ', 'trưởng thành'], ['Sadachbia', 'nam', 'sôi nổi'], ['Fenrir', 'nam', 'hăng hái'], ['Charon', 'nam', 'rõ thông tin'], ['Orus', 'nam', 'chắc giọng'], ['Iapetus', 'nam', 'rõ ràng'], ['Umbriel', 'nam', 'thoải mái'], ['Algieba', 'nam', 'mượt'], ['Zubenelgenubi', 'nam', 'tự nhiên'], ['Schedar', 'nam', 'đều giọng'], ['Sadaltager', 'nam', 'hiểu biết'], ['Rasalgethi', 'nam', 'rõ thông tin'], ['Alnilam', 'nam', 'chắc giọng'], ['Enceladus', 'nam', 'trầm ấm'], ['Algenib', 'nam', 'khàn']];
const DEF_VOICE = 'gemini:Sulafat';
const isGem = v => /^gemini:/.test(v || '');
let googleOff = false;
const CONSENT_VI = 'Tôi là chủ sở hữu giọng nói này và tôi đồng ý cho Google sử dụng giọng nói này để tạo mô hình giọng nói tổng hợp.';
const SAMPLE_READ = 'Xin chào cả nhà, hôm nay mình giới thiệu một mẫu túi mới về ở shop. Túi làm bằng da mềm, đựng vừa điện thoại, ví và cả chai nước nhỏ. Màu dễ phối đồ, đi làm hay đi chơi đều xinh. Ai thích thì nhắn shop liền nha, số lượng có hạn thôi đó.';
const STYLE = sp => 'Nói tiếng Việt tự nhiên, vui vẻ, ấm áp như đang giới thiệu sản phẩm cho khách' + (sp < 0 ? ', nói chậm rãi, rõ ràng' : sp > 0 ? ', nói nhanh, hào hứng' : '');
// Đổi file ghi âm (webm, mp3, m4a...) thành WAV 24 kHz mono 16-bit như Google yêu cầu, cắt bớt khoảng lặng đầu cuối
async function toWav(blob, maxSec) {
  const sr = 24000, buf = await new OfflineAudioContext(1, 1, sr).decodeAudioData(await blob.arrayBuffer());
  const n = buf.length, mono = new Float32Array(n); for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
  let pk = 0; for (const x of mono) pk = Math.max(pk, Math.abs(x)); const th = pk * 0.05;
  let a = 0, b = n - 1; while (a < n && Math.abs(mono[a]) < th) a++; while (b > a && Math.abs(mono[b]) < th) b--;
  a = Math.max(0, a - sr * 0.25 | 0); b = Math.min(n, b + sr * 0.4 | 0, a + maxSec * buf.sampleRate | 0);
  const len = Math.max(0, b - a), k = pk ? 0.9 / pk : 1, out = new DataView(new ArrayBuffer(44 + len * 2));
  const str = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + len * 2, true); str(8, 'WAVE'); str(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, mono[a + i] * k)) * 32767, true);
  const u8 = new Uint8Array(out.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return { b64: btoa(bin), dur: len / buf.sampleRate, blob: new Blob([u8], { type: 'audio/wav' }) };
}
const SPEEDS = [[-2, 'Chậm', 0.8], [-1, 'Hơi chậm', 0.9], [0, 'Bình thường', 1], [1, 'Hơi nhanh', 1.12], [2, 'Nhanh', 1.25]];
const DEF = () => ({
  audio: { mode: 'mute', vol: 1 }, voice: { on: false, voice: DEF_VOICE, speed: 0, vol: 1, duck: true, clips: {} }, music: { mode: 'gen', mood: 'vui', seed: 1, vol: 0.8, name: '' },
  regions: [], subs: [], style: { size: 6, color: '#ffffff', outline: true, box: false, boxColor: '#ff6f4e', pos: 'region', y: 80 },
  logo: { on: true, text: (window.SETTINGS && SETTINGS.shopName) || 'Lucia Nest', corner: 'tr' }, out: { ratio: '9:16', fit: 'blur', q: 720 }
});

// ---------- lưu trữ (IndexedDB) ----------
let dbp = null;
const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('lucia_video', 1); r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (store, mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), s = t.objectStore(store), r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
const Store = {
  all: () => tx('projects', 'readonly', s => s.getAll()),
  get: id => tx('projects', 'readonly', s => s.get(id)),
  put: p => tx('projects', 'readwrite', s => s.put(JSON.parse(JSON.stringify(p)))),
  file: k => tx('files', 'readonly', s => s.get(k)),
  putFile: (k, b) => tx('files', 'readwrite', s => s.put(b, k)),
  del: async id => { await tx('projects', 'readwrite', s => s.delete(id)); await tx('files', 'readwrite', s => s.delete(IDBKeyRange.bound(id, id + '\uffff'))); }
};

// ---------- tiện ích ----------
const fmtT = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
const fmtMB = b => (b / 1048576).toFixed(b > 1e8 ? 0 : 1) + ' MB';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const once = (el, ev) => new Promise((ok, no) => { const f = () => { el.removeEventListener(ev, f); el.removeEventListener('error', g); ok(); }, g = () => { el.removeEventListener(ev, f); no(new Error('Trình duyệt không mở được video này')); }; el.addEventListener(ev, f); el.addEventListener('error', g); });
const seek = async (v, t) => { if (Math.abs(v.currentTime - t) < 0.001 && v.readyState >= 2) return; const p = once(v, 'seeked'); v.currentTime = t; await p; };
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const isCJK = s => (s.match(/[\u3400-\u9fff]/g) || []).length;
const simText = (a, b) => { a = a.replace(/[\s\p{P}]/gu, ''); b = b.replace(/[\s\p{P}]/gu, ''); if (!a || !b) return a === b ? 1 : 0; const m = {}; for (const c of a) m[c] = (m[c] || 0) + 1; let n = 0; for (const c of b) if (m[c] > 0) { m[c]--; n++; } return 2 * n / (a.length + b.length); };
function newVideo(url) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = url; v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px'; document.body.appendChild(v); return v; }

// ---------- nhạc nền tự tạo (không bản quyền) ----------
async function genMusic(moodKey, seed, dur) {
  const M = MOODS[moodKey] || MOODS.vui, sr = 44100, oc = new OfflineAudioContext(2, Math.ceil((dur + 0.5) * sr), sr), R = rng(seed * 7919 + 17);
  const out = oc.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.attack.value = 0.003; const master = oc.createGain(); master.gain.value = 0.8; master.connect(out); out.connect(oc.destination);
  const noise = oc.createBuffer(1, sr, sr), nd = noise.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const tone = (t, m, d, type, peak, a = 0.005, cut = 0, pan = 0) => {
    const o = oc.createOscillator(), g = oc.createGain(); o.type = type; o.frequency.value = hz(m); let n = o;
    if (cut) { const f = oc.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); n = f; }
    const p = oc.createStereoPanner(); p.pan.value = pan; n.connect(g); g.connect(p); p.connect(master); env(g, t, a, peak, d); o.start(t); o.stop(t + a + d + 0.05);
  };
  const hit = (t, hp, peak, d) => { const s = oc.createBufferSource(), f = oc.createBiquadFilter(), g = oc.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); g.connect(master); env(g, t, 0.002, peak, d); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); };
  const kick = (t, peak = 0.9) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); o.connect(g); g.connect(master); env(g, t, 0.003, peak, 0.28); o.start(t); o.stop(t + 0.35); };
  const beat = 60 / M.bpm, bar = beat * 4, bars = Math.ceil(dur / bar) + 1;
  // giai điệu 4 ô nhịp lặp lại, nửa sau biến tấu nhẹ để không nhàm
  const motif = [...Array(4)].map(() => [...Array(8)].map(() => (R() < 0.62 ? Math.floor(R() * 5) : -1)));
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, ch = M.prog[b % M.prog.length], root = ch[0] - 24, vary = Math.floor(b / 4) % 2;
    if (M.pad) ch.forEach((m, i) => tone(t0, m, bar * 0.95, 'sawtooth', 0.035, 0.25, 900, i % 2 ? 0.3 : -0.3));
    if (M.lead === 'piano') ch.forEach((m, i) => { tone(t0 + i * 0.03, m, 1.6, 'triangle', 0.09); tone(t0 + i * 0.03, m + 12, 0.8, 'sine', 0.03); });
    else if (!M.pad) ch.forEach(m => tone(t0, m, beat * 1.6, 'triangle', 0.045, 0.01, 1800));
    for (let q = 0; q < 8; q++) {
      const t = t0 + q * beat / 2, sw = M.drums === 'lofi' && q % 2 ? beat * 0.08 : 0;
      if (M.bass === 'eighth') tone(t, root + (q === 7 ? 7 : 0), beat * 0.4, 'square', 0.07, 0.005, 500);
      if (M.bass === 'off' && q % 2) tone(t, root, beat * 0.4, 'sawtooth', 0.09, 0.005, 700);
      if (M.bass === 'root' && q % 4 === 0) tone(t, root, beat * 1.8, 'sine', 0.16, 0.01);
      if (M.drums === 'four' && q % 2 === 0) kick(t);
      if (M.drums === 'lofi' && (q === 0 || q === 5)) kick(t, 0.6);
      if (M.drums === 'soft' && q === 0) kick(t, 0.35);
      if ((M.drums === 'four' || M.drums === 'lofi') && (q === 2 || q === 6)) hit(t + sw, 1500, M.drums === 'lofi' ? 0.12 : 0.22, 0.14);
      if (M.drums !== 'soft' || q % 2) hit(t + sw, 7000, (M.drums === 'four' && q % 2) ? 0.07 : 0.04, 0.04);
      const n = motif[b % 4][q]; if (n >= 0 && !(vary && q === 7)) {
        const deg = ch[n % ch.length] + (n >= ch.length ? 12 : 0) + 12 - (vary && n === 2 ? 12 : 0);
        if (M.lead === 'pluck') tone(t + sw, deg, 0.22, 'triangle', 0.09, 0.003, 3500, 0.15);
        if (M.lead === 'saw') tone(t, deg, 0.16, 'sawtooth', 0.05, 0.003, 2600, -0.1);
        if (M.lead === 'soft' && q % 2 === 0) tone(t + sw, deg, 0.6, 'sine', 0.07, 0.02);
        if (M.lead === 'piano' && q % 2 === 0 && R() < 0.7) tone(t, deg + 12, 0.9, 'sine', 0.05, 0.004);
      }
    }
  }
  const buf = await oc.startRendering(); // chuẩn hoá: mọi kiểu nhạc to như nhau, không bị rè
  let sum = 0, pk = 0; for (let c = 0; c < 2; c++) for (const x of buf.getChannelData(c)) { sum += x * x; if (Math.abs(x) > pk) pk = Math.abs(x); }
  const rms = Math.sqrt(sum / buf.length / 2) || 1e-6, k = Math.min(0.95 / (pk || 1), Math.pow(10, -20 / 20) / rms);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
  return buf;
}

// ---------- âm thanh: tách giọng + trộn nhạc ----------
const cache = { orig: new Map(), music: new Map(), mix: new Map() };
async function origAudio(P) {
  if (cache.orig.has(P.id)) return cache.orig.get(P.id);
  let buf = null; try { const f = await Store.file(P.id); buf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await f.arrayBuffer()); } catch (e) { buf = null; }
  cache.orig.set(P.id, buf); return buf;
}
// Lọc giọng kiểu karaoke: giọng nói thường nằm giữa 2 kênh trái/phải, lấy trái trừ phải là giọng biến mất, nhạc hai bên còn lại.
function removeCenter(buf) {
  if (buf.numberOfChannels < 2) return null;
  const out = new AudioBuffer({ numberOfChannels: 2, length: buf.length, sampleRate: buf.sampleRate }), l = buf.getChannelData(0), r = buf.getChannelData(1), a = out.getChannelData(0), b = out.getChannelData(1);
  for (let i = 0; i < l.length; i++) { const s = (l[i] - r[i]) * 0.7; a[i] = s; b[i] = -s; }
  return out;
}
async function musicBuf(P) {
  const m = P.music;
  if (m.mode === 'gen') { const k = m.mood + '|' + m.seed + '|' + Math.ceil(P.dur); if (!cache.music.has(k)) cache.music.set(k, genMusic(m.mood, m.seed, P.dur)); return cache.music.get(k); }
  if (m.mode === 'file') { const k = P.id + '-music|' + m.name; if (!cache.music.has(k)) cache.music.set(k, Store.file(P.id + '-music').then(f => f && f.arrayBuffer()).then(ab => ab && new OfflineAudioContext(2, 1, 44100).decodeAudioData(ab)).catch(() => null)); return cache.music.get(k); }
  return null;
}
// ---------- giọng đọc AI tiếng Việt (Google Cloud Text-to-Speech qua hàm ai trên Supabase) ----------
const hashStr = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const ttsKey = (P, s) => hashStr((s.vi || '').trim() + '|' + P.voice.voice + '|' + P.voice.speed);
// clip của dòng phụ đề còn đúng với chữ và giọng hiện tại không
const clipOf = (P, s) => { const c = (P.voice.clips || {})[s.id]; return c && c.key === ttsKey(P, s) ? c : null; };
const decodeFile = k => { if (!cache.music.has(k)) cache.music.set(k, Store.file(k).then(f => f && f.arrayBuffer()).then(ab => ab && new OfflineAudioContext(2, 1, 44100).decodeAudioData(ab)).catch(() => null)); return cache.music.get(k); };
async function makeVoice(P, s) {
  const key = ttsKey(P, s), r = await window.Cloud.fn('ai', { task: 'tts', text: s.vi.trim(), voice: P.voice.voice, rate: (SPEEDS.find(x => x[0] === P.voice.speed) || [0, '', 1])[2], style: isMine(P.voice.voice) || isGem(P.voice.voice) ? STYLE(P.voice.speed) : undefined });
  if (!r || !r.audio) throw new Error((r && r.error) || 'Không nhận được giọng đọc');
  const bin = atob(r.audio), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const fk = P.id + '-tts-' + key; await Store.putFile(fk, new Blob([u8], { type: r.mime || 'audio/mpeg' })); cache.music.delete(fk);
  const buf = await decodeFile(fk); if (!buf) throw new Error('File giọng đọc bị lỗi');
  P.voice.clips[s.id] = { key, dur: +buf.duration.toFixed(2) };
}
const voiceLines = P => P.voice.on ? P.subs.filter(s => (s.vi || '').trim() && clipOf(P, s)).sort((a, b) => a.s - b.s) : [];

async function mixdown(P) {
  const key = JSON.stringify([P.id, P.audio, P.music, Math.ceil(P.dur), P.voice.on && [P.voice.vol, P.voice.duck, voiceLines(P).map(s => [s.s, clipOf(P, s).key])]]);
  if (cache.mix.has(key)) return cache.mix.get(key);
  const job = (async () => {
    const sr = 44100, len = Math.ceil(P.dur * sr), oc = new OfflineAudioContext(2, len, sr);
    if (P.audio.mode !== 'mute') {
      let o = await origAudio(P); if (o && P.audio.mode === 'karaoke') o = removeCenter(o);
      if (o) { const s = oc.createBufferSource(), g = oc.createGain(); s.buffer = o; g.gain.value = P.audio.vol; s.connect(g); g.connect(oc.destination); s.start(0); }
    }
    const spans = [];
    for (const s of voiceLines(P)) {
      const b = await decodeFile(P.id + '-tts-' + clipOf(P, s).key); if (!b) continue;
      const src = oc.createBufferSource(), g = oc.createGain(); src.buffer = b; g.gain.value = P.voice.vol; src.connect(g); g.connect(oc.destination); src.start(s.s); spans.push([s.s, s.s + b.duration]);
    }
    const mb = await musicBuf(P);
    if (mb) {
      const s = oc.createBufferSource(), g = oc.createGain(); s.buffer = mb; s.loop = true; s.connect(g); g.connect(oc.destination);
      // âm lượng nhạc theo thời gian: vào/ra nhỏ dần, nhỏ xuống khi đang có giọng đọc
      const v = P.music.vol, fo = Math.min(1.5, P.dur / 4), step = 0.02, n = Math.max(2, Math.ceil(P.dur / step)), curve = new Float32Array(n), duck = P.voice.duck ? 0.25 : 1;
      for (let i = 0; i < n; i++) {
        const t = i * step, base = Math.min(1, t / 0.4, (P.dur - t) / fo); let dk = 1;
        for (const [a, e] of spans) dk = Math.min(dk, t < a - 0.2 || t > e + 0.3 ? 1 : t < a ? 1 - (1 - duck) * (t - a + 0.2) / 0.2 : t <= e ? duck : duck + (1 - duck) * (t - e) / 0.3);
        curve[i] = v * Math.max(0, base) * dk;
      }
      g.gain.setValueCurveAtTime(curve, 0, P.dur); s.start(0);
    }
    return oc.startRendering();
  })();
  cache.mix.clear(); cache.mix.set(key, job); return job;
}

// ---------- vẽ khung hình ----------
function outSize(P, q) {
  const s = q || P.out.q, r = P.out.ratio, ev = n => Math.round(n / 2) * 2;
  if (r === '9:16') return [s, ev(s * 16 / 9)]; if (r === '1:1') return [s, s]; if (r === '4:5') return [s, ev(s * 5 / 4)]; if (r === '16:9') return [ev(s * 16 / 9), s];
  const k = s / Math.min(P.w, P.h); return [ev(P.w * k), ev(P.h * k)];
}
function fitRect(W, H, vw, vh, cover) { const sc = cover ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh), w = vw * sc, h = vh * sc; return { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
function blurDraw(ctx, v, sx, sy, sw, sh, dx, dy, dw, dh, k) { // làm mờ nhanh: thu nhỏ rồi phóng to (chạy được trên mọi trình duyệt)
  const tw = Math.max(2, Math.round(dw / k)), th = Math.max(2, Math.round(dh / k)); tmp.width = tw; tmp.height = th;
  tctx.imageSmoothingEnabled = true; tctx.drawImage(v, sx, sy, sw, sh, 0, 0, tw, th);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tmp, 0, 0, tw, th, dx, dy, dw, dh); ctx.restore();
}
const activeRegions = (P, t) => P.regions.filter(r => r.all || (t >= r.from && t <= r.to));
const activeSub = (P, t) => P.subs.find(s => t >= s.s && t < s.e && (s.vi || '').trim());
function wrap(ctx, text, maxW) {
  const go = mw => { const lines = []; text.split('\n').forEach(par => { let cur = ''; par.split(/\s+/).forEach(w => { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > mw && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); }); return lines; };
  let best = go(maxW), lo = maxW * 0.4, hi = maxW; // chia dòng cho đều, tránh dòng cuối chỉ còn một chữ
  if (best.length > 1) for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2, t = go(mid); if (t.length > best.length) lo = mid; else { hi = mid; best = t; } }
  return best;
}
function drawFrame(ctx, W, H, v, t, P, edit) {
  const vw = P.w, vh = P.h, R = fitRect(W, H, vw, vh, P.out.fit === 'cover');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (v.readyState >= 2) {
    if (P.out.fit !== 'cover' && (R.w < W - 1 || R.h < H - 1)) { const C = fitRect(W, H, vw, vh, true); blurDraw(ctx, v, 0, 0, vw, vh, C.x, C.y, C.w, C.h, 24); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(v, R.x, R.y, R.w, R.h);
  }
  const act = activeRegions(P, t);
  for (const r of act) {
    const dx = R.x + r.x * R.w, dy = R.y + r.y * R.h, dw = r.w * R.w, dh = r.h * R.h;
    if (r.mode === 'band') { ctx.save(); ctx.globalAlpha = r.alpha ?? 0.92; ctx.fillStyle = r.color || '#ffffff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(dx, dy, dw, dh, Math.min(dh / 3, W * 0.02)) : ctx.rect(dx, dy, dw, dh); ctx.fill(); ctx.restore(); }
    else if (v.readyState >= 2) blurDraw(ctx, v, r.x * vw, r.y * vh, r.w * vw, r.h * vh, dx, dy, dw, dh, Math.max(8, dh / 3.5));
  }
  const S = activeSub(P, t), st = P.style;
  if (S) {
    const px = Math.round(W * st.size / 100); ctx.font = `800 ${px}px "Be Vietnam Pro", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const reg = st.pos === 'region' && act[0], maxW = W * 0.88, lines = wrap(ctx, S.vi.trim(), maxW), lh = px * 1.25;
    const cy = reg ? R.y + (reg.y + reg.h / 2) * R.h : H * st.y / 100, top = Math.min(H - lines.length * lh - px * 0.4, Math.max(px * 0.4, cy - lines.length * lh / 2));
    lines.forEach((ln, i) => {
      const y = top + lh * (i + 0.5);
      if (st.box) { const w = ctx.measureText(ln).width + px * 0.8; ctx.fillStyle = st.boxColor; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - w / 2, y - lh / 2, w, lh, px * 0.25) : ctx.rect(W / 2 - w / 2, y - lh / 2, w, lh); ctx.fill(); }
      if (st.outline) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, px * 0.18); ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(ln, W / 2, y); }
      ctx.fillStyle = st.color; ctx.fillText(ln, W / 2, y);
    });
  }
  if (P.logo.on && P.logo.text) {
    const px = Math.round(W * 0.034); ctx.font = `800 ${px}px "Be Vietnam Pro", system-ui, sans-serif`; ctx.textBaseline = 'top';
    const right = P.logo.corner[1] === 'r', bottom = P.logo.corner[0] === 'b', x = right ? W - px : px, y = bottom ? H - px * 2.2 : px;
    ctx.textAlign = right ? 'right' : 'left'; ctx.globalAlpha = 0.9; ctx.lineWidth = px * 0.22; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.strokeText(P.logo.text, x, y); ctx.fillStyle = '#ffffff'; ctx.fillText(P.logo.text, x, y); ctx.globalAlpha = 1;
  }
  if (edit && edit.regions) P.regions.forEach(r => {
    const dx = R.x + r.x * R.w, dy = R.y + r.y * R.h, dw = r.w * R.w, dh = r.h * R.h, on = r.id === edit.sel, live = act.includes(r);
    ctx.save(); ctx.setLineDash(live ? [] : [6, 5]); ctx.lineWidth = on ? 3 : 2; ctx.strokeStyle = on ? '#ff6f4e' : '#f2d3ad'; ctx.strokeRect(dx, dy, dw, dh);
    if (on) { ctx.fillStyle = '#ff6f4e'; [[dx, dy], [dx + dw, dy], [dx, dy + dh], [dx + dw, dy + dh]].forEach(([x, y]) => ctx.fillRect(x - 6, y - 6, 12, 12)); }
    ctx.restore();
  });
  return R;
}

// ---------- đọc chữ Trung trong vùng (OCR) ----------
let tessP = null;
function loadTess() {
  if (window.Tesseract) return Promise.resolve();
  return tessP || (tessP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = TESS.script; s.onload = ok; s.onerror = () => { tessP = null; no(new Error('Không tải được bộ đọc chữ, kiểm tra mạng')); }; document.head.appendChild(s); }));
}
async function sampleRegion(P, url, reg, step, onProg) {
  const v = newVideo(url); await once(v, 'loadedmetadata');
  const sig = document.createElement('canvas'); sig.width = 64; sig.height = 16; const sc = sig.getContext('2d', { willReadFrequently: true });
  const out = [], sx = reg.x * P.w, sy = reg.y * P.h, sw = reg.w * P.w, sh = reg.h * P.h, k = Math.min(3, Math.max(1, 90 / sh)), cw = Math.round(sw * k), ch = Math.round(sh * k);
  let prev = null;
  try {
    for (let t = Math.min(0.2, P.dur / 2); t < P.dur; t += step) {
      if (!reg.all && (t < reg.from || t > reg.to)) continue;
      await seek(v, t); sc.drawImage(v, sx, sy, sw, sh, 0, 0, 64, 16);
      const d = sc.getImageData(0, 0, 64, 16).data, g = new Uint8Array(1024); for (let i = 0; i < 1024; i++) g[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
      let diff = 255; if (prev) { diff = 0; for (let i = 0; i < 1024; i++) diff += Math.abs(g[i] - prev[i]); diff /= 1024; }
      if (diff < 9) out[out.length - 1].t1 = t;
      else { const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(v, sx, sy, sw, sh, 0, 0, cw, ch); out.push({ t0: t, t1: t, c }); prev = g; }
      onProg(t / P.dur);
    }
  } finally { v.remove(); }
  return out;
}
// Phụ đề Douyin thường là chữ sáng (trắng/vàng) có viền tối. Tesseract chỉ đọc tốt chữ đen trên nền trắng, nên:
// lấy các mảng điểm sáng, giữ mảng nào được viền tối bao quanh (nét chữ), bỏ mảng nền sáng lớn, rồi tô đen trên nền trắng.
// mode 0: giữ mọi điểm sáng (chữ trắng trên nền tối); 1: lọc theo viền tối; 2: lọc thêm theo màu chữ.
function textMask(c, mode) {
  const W = c.width, H = c.height, o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0);
  const im = x.getImageData(0, 0, W, H), d = im.data, n = W * H, lum = new Uint8Array(n), keep = new Uint8Array(n);
  for (let i = 0; i < n; i++) lum[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
  if (!mode) for (let i = 0; i < n; i++) keep[i] = lum[i] > 165 ? 1 : 0;
  else {
    if (mode === 2) {
      // màu chữ = màu sáng hay gặp nhất ngay sát viền tối; chỉ giữ điểm gần màu đó (bỏ nền sáng khác màu)
      const hist = new Map();
      for (let i = W; i < n - W; i++) if (lum[i] > 165 && (lum[i - 1] < 90 || lum[i + 1] < 90 || lum[i - W] < 90 || lum[i + W] < 90)) { const k = (d[i * 4] >> 5) << 6 | (d[i * 4 + 1] >> 5) << 3 | d[i * 4 + 2] >> 5; hist.set(k, (hist.get(k) || 0) + 1); }
      let best = -1, bn = 0; hist.forEach((v, k) => { if (v > bn) { bn = v; best = k; } });
      const cr = ((best >> 6) & 7) * 32 + 16, cg = ((best >> 3) & 7) * 32 + 16, cb = (best & 7) * 32 + 16;
      if (best >= 0) for (let i = 0; i < n; i++) if (lum[i] > 165) { const dr = d[i * 4] - cr, dg = d[i * 4 + 1] - cg, db = d[i * 4 + 2] - cb; if (dr * dr + dg * dg + db * db > 75 * 75) lum[i] = 120; }
    }
    const lab = new Int32Array(n).fill(-1), stack = new Int32Array(n);
    for (let i0 = 0; i0 < n; i0++) {
      if (lab[i0] !== -1 || lum[i0] <= 165) continue;
      let sp = 0, cnt = 0, edge = 0, dark = 0, y0 = H, y1 = 0; stack[sp++] = i0; lab[i0] = i0; const px = [];
      while (sp) {
        const i = stack[--sp], y = (i / W) | 0, xx = i - y * W; px.push(i); cnt++; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const [nx, ny] of [[xx + 1, y], [xx - 1, y], [xx, y + 1], [xx, y - 1]]) {
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx;
          if (lum[j] > 165) { if (lab[j] === -1) { lab[j] = i0; stack[sp++] = j; } } else { edge++; if (lum[j] < 90) dark++; }
        }
      }
      if (cnt >= 4 && edge && dark / edge >= 0.35 && y1 - y0 < H * 0.9) for (const i of px) keep[i] = 1;
    }
  }
  for (let i = 0; i < n; i++) { const v = keep[i] ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return o;
}
const cleanZh = s => s.replace(/\s+/g, '').replace(/[|_~`^\\]/g, '').trim();
async function ocrTesseract(samples, onProg) {
  await loadTess();
  const opt = {}; ['workerPath', 'corePath', 'langPath'].forEach(k => { if (TESS[k]) opt[k] = TESS[k]; });
  const w = await Tesseract.createWorker('chi_sim', 1, opt);
  try {
    await w.setParameters({ tessedit_pageseg_mode: '6' });
    for (let i = 0; i < samples.length; i++) {
      const c = samples[i].c; let r = { confidence: -1, text: '' };
      for (const alt of [() => textMask(c, 1), () => textMask(c, 2), () => textMask(c, 0), () => c]) { if (r.confidence >= 80) break; const r2 = (await w.recognize(alt())).data; if (r2.confidence > r.confidence) r = r2; }
      const txt = cleanZh(r.text || ''); samples[i].zh = r.confidence >= 30 && isCJK(txt) >= 2 ? txt : ''; samples[i].conf = r.confidence;
      onProg((i + 1) / samples.length);
    }
  } finally { await w.terminate(); }
}
async function ocrAI(samples, onProg) {
  for (let i = 0; i < samples.length; i += 20) {
    const part = samples.slice(i, i + 20), images = part.map(s => { const c = s.c, k = Math.min(1, 800 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.85).split(',')[1]; });
    const r = await window.Cloud.fn('ai', { task: 'ocr', images });
    part.forEach((s, j) => { s.zh = cleanZh((r.zh || [])[j] || ''); });
    onProg(Math.min(1, (i + 20) / samples.length));
  }
}
function toSegments(samples, step, dur) {
  const segs = [];
  samples.forEach(s => {
    const last = segs[segs.length - 1];
    if (!s.zh) { if (last && last.open) last.open = false; return; }
    if (last && last.open && simText(last.zh, s.zh) >= 0.7) { last.t1 = s.t1; if ((s.conf ?? 100) > last.conf) { last.zh = s.zh; last.conf = s.conf; } return; }
    if (last) last.open = false;
    segs.push({ zh: s.zh, conf: s.conf ?? 100, t0: s.t0, t1: s.t1, open: true });
  });
  return segs.map((g, i) => ({ id: uid(), s: +Math.max(0, g.t0 - step / 2).toFixed(2), e: +Math.min(dur, i + 1 < segs.length ? Math.min(g.t1 + step / 2, segs[i + 1].t0 - step / 2) : g.t1 + step / 2).toFixed(2), zh: g.zh, vi: '' }));
}

// ---------- dịch Trung → Việt ----------
async function translate(lines) {
  const C = window.Cloud, errs = [];
  if (C && C.on && C.admin && C.fn) {
    try { const r = await C.fn('ai', { task: 'translate', lines }); if (r && r.vi) return { vi: r.vi, by: r.by || 'AI' }; } catch (e) { errs.push(e.status === 404 ? 'chưa cài hàm AI trên Supabase' : (e.message || '').includes('no_key') ? 'chưa thêm khoá GEMINI_API_KEY hoặc ANTHROPIC_API_KEY' : 'AI lỗi: ' + e.message); }
  } else errs.push('AI chỉ chạy khi web đã nối Supabase');
  if ('Translator' in self) {
    try {
      const lim = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('timeout'); })]);
      const a = await lim(Translator.availability({ sourceLanguage: 'zh', targetLanguage: 'vi' }), 5000);
      if (a !== 'unavailable') { const tr = await lim(Translator.create({ sourceLanguage: 'zh', targetLanguage: 'vi' }), 90000), vi = []; for (const l of lines) vi.push(l ? await lim(tr.translate(l), 15000) : ''); return { vi, by: 'trình dịch của Chrome' }; }
      errs.push('Chrome chưa hỗ trợ dịch Trung → Việt');
    } catch (e) { errs.push('Chrome dịch lỗi hoặc quá lâu'); }
  }
  return { vi: null, errs };
}

// ---------- xuất video ----------
function pickMime() {
  const list = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return list.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
async function exportVideo(P, url, ac, onProg, ctl) {
  const [W, H] = outSize(P), c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  const v = newVideo(url); await once(v, 'loadedmetadata'); await seek(v, 0);
  const mix = await mixdown(P), dest = ac.createMediaStreamDestination(); if (ac.state !== 'running') await ac.resume().catch(() => {});
  const mime = pickMime(); if (!mime) throw new Error('Trình duyệt này không quay được video. Hãy dùng Chrome hoặc Edge bản mới.');
  drawFrame(ctx, W, H, v, 0, P);
  const vs = c.captureStream(30), rec = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: W * H > 1e6 ? 9e6 : 5e6, audioBitsPerSecond: 160000 });
  const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise(r => { rec.onstop = r; });
  let src = null, stop = false; ctl.cancel = () => { stop = true; v.pause(); };
  rec.start(1000);
  const playing = once(v, 'playing'); v.play(); await playing;
  if (mix) { src = ac.createBufferSource(); src.buffer = mix; src.connect(dest); src.start(ac.currentTime, Math.min(v.currentTime, mix.duration - 0.01)); }
  await new Promise(done => {
    const step = () => { if (stop) return done(); drawFrame(ctx, W, H, v, v.currentTime, P); onProg(v.currentTime / P.dur); if (v.ended || v.currentTime >= P.dur - 0.02) return done(); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(step) : requestAnimationFrame(step); };
    v.addEventListener('ended', () => setTimeout(done, 50), { once: true }); step();
  });
  drawFrame(ctx, W, H, v, P.dur, P); await sleep(200);
  rec.stop(); await stopped; try { src && src.stop(); } catch (e) {} v.remove(); vs.getTracks().forEach(t => t.stop());
  if (stop) return null;
  return { blob: new Blob(chunks, { type: mime.split(';')[0] }), W, H, type: mime.split(';')[0] };
}
const srt = P => P.subs.filter(s => (s.vi || '').trim()).sort((a, b) => a.s - b.s).map((s, i) => { const f = t => { const ms = Math.round(t * 1000), h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, se = Math.floor(ms / 1000) % 60; return [h, m, se].map(x => String(x).padStart(2, '0')).join(':') + ',' + String(ms % 1000).padStart(3, '0'); }; return `${i + 1}\n${f(s.s)} --> ${f(s.e)}\n${s.vi.trim()}\n`; }).join('\n');
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const safeName = s => (s || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'video';

// ---------- trang danh sách ----------
let K = null, cleanup = null;
async function addVideo(file) {
  const { toast } = L();
  if (!file || !/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) return toast('Chọn file video (mp4, mov, webm)');
  if (file.size > 800 * 1048576) return toast('Video quá lớn (tối đa 800 MB). Hãy cắt ngắn trước nhé');
  const url = URL.createObjectURL(file), v = newVideo(url);
  try {
    await once(v, 'loadedmetadata'); if (!v.videoWidth) throw new Error('Không đọc được hình của video');
    await seek(v, Math.min(1, v.duration / 3));
    const c = document.createElement('canvas'), k = 160 / Math.max(v.videoWidth, v.videoHeight); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    const P = { id: uid(), name: file.name.replace(/\.[^.]+$/, ''), size: file.size, created: Date.now(), updated: Date.now(), status: 'moi', dur: v.duration, w: v.videoWidth, h: v.videoHeight, thumb: c.toDataURL('image/jpeg', 0.7), ...DEF() };
    if (P.w > P.h) P.out.ratio = '16:9';
    await Store.putFile(P.id, file); await Store.put(P);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    location.hash = 'admin-video-' + P.id;
  } catch (e) { toast(e.message || 'Không mở được video'); } finally { v.remove(); URL.revokeObjectURL(url); }
}
async function list() {
  const { esc, app, toast } = L(), items = (await Store.all().catch(() => [])).sort((a, b) => b.updated - a.updated);
  K.shell('admin-video', 'Studio Video', `
  <div class="box note"><b>Cách làm:</b> tải video gốc lên → bỏ giọng Trung và chọn nhạc → vẽ khung che chữ Trung → đọc chữ, dịch sang tiếng Việt và sửa lại → xuất video 9:16 hoặc 1:1 để đăng.
  <br><span class="muted">Video được xử lý và lưu ngay trong trình duyệt của máy này, không tải lên máy chủ. Nên dùng Chrome hoặc Edge trên máy tính, video 15–90 giây.</span></div>
  <label class="vdrop" id="vDrop"><input type="file" id="vFile" accept="video/*" hidden><b>+ Tải video gốc lên</b><span class="muted">Bấm để chọn hoặc kéo thả file mp4, mov, webm vào đây</span></label>
  ${items.length ? `<div class="scroll"><table class="tb"><tr><th></th><th>Video</th><th>Độ dài</th><th>Phụ đề</th><th>Trạng thái</th><th>Cập nhật</th><th></th></tr>
  ${items.map(p => `<tr><td class="th"><img class="vthumb" src="${p.thumb}" alt=""></td><td><a class="lnk" href="#admin-video-${p.id}"><b>${esc(p.name)}</b></a><br><span class="muted">${p.w}×${p.h} · ${fmtMB(p.size)}</span></td><td>${fmtT(p.dur)}</td><td>${p.subs.filter(s => s.vi).length}/${p.subs.length}</td><td><span class="pay-b ${STATUS[p.status][1]}">${STATUS[p.status][0]}</span></td><td class="nowrap">${new Date(p.updated).toLocaleString('vi-VN')}</td>
  <td class="nowrap"><a class="lnk" href="#admin-video-${p.id}">Sửa</a>${p.export ? ` · <button class="lnk" data-dl="${p.id}">Tải video</button> · <button class="lnk" data-post="${p.id}">Đăng bài</button>` : ''} · <button class="lnk" data-rm="${p.id}">Xoá</button></td></tr>`).join('')}</table></div>` : '<p class="muted">Chưa có video nào.</p>'}`);
  const inp = L().$('#vFile'), drop = L().$('#vDrop');
  inp.onchange = () => inp.files[0] && addVideo(inp.files[0]);
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); }; drop.ondragleave = () => drop.classList.remove('on');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); addVideo(e.dataTransfer.files[0]); };
  let armed = null;
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl) { const p = items.find(x => x.id === b.dataset.dl), f = await Store.file(p.id + '-out'); if (f) download(safeName(p.name) + (p.export.type.includes('mp4') ? '.mp4' : '.webm'), f); else toast('Không tìm thấy video đã xuất'); }
    if (b.dataset.post && window.socialFromVideo) window.socialFromVideo(b.dataset.post);
    if (b.dataset.rm) { if (armed !== b.dataset.rm) { armed = b.dataset.rm; b.textContent = 'Bấm lần nữa để xoá'; return; } await Store.del(armed); toast('Đã xoá video'); list(); }
  };
}

// ---------- trình chỉnh sửa ----------
async function editor(id) {
  const { esc, app, toast, $ } = L();
  const P = await Store.get(id); if (!P) { location.hash = 'admin-video'; return; }
  const file = await Store.file(id); if (!file) { toast('File video gốc đã mất khỏi trình duyệt này'); location.hash = 'admin-video'; return; }
  const D = DEF(); ['audio', 'voice', 'music', 'style', 'logo', 'out'].forEach(k => { P[k] = { ...D[k], ...(P[k] || {}) }; });
  const url = URL.createObjectURL(file);
  let tab = 'subs', sel = null, playing = false, raf = 0, ac = null, asrc = null, saveT = 0, busy = false;
  K.shell('admin-video', esc(P.name), `<p class="crumb" style="padding:0 0 12px"><a href="#admin-video">← Danh sách video</a></p>
  <div class="vs"><div class="vs-l">
    <div class="vs-stage"><canvas id="vc"></canvas></div>
    <div class="vs-ctl"><button class="icon" id="vPlay" aria-label="Phát">▶</button><input type="range" id="vSeek" min="0" max="${P.dur}" step="0.01" value="0" aria-label="Tua video"><span id="vTime" class="muted nowrap"></span></div>
    <div class="vtl" id="vTl"></div>
    <p class="muted" id="vHint"></p>
  </div><div class="vs-r">
    <div class="tabs adm-tabs" id="vTabs">${[['subs', 'Phụ đề'], ['cover', 'Che chữ Trung'], ['audio', 'Âm thanh & nhạc'], ['export', 'Xuất video']].map(([k, t]) => `<button data-vt="${k}">${t}</button>`).join('')}</div>
    <div id="vPanel"></div></div></div>`,
  `<span class="muted" id="vSaved"></span>`);
  const V = newVideo(url), cv = $('#vc'), ctx = cv.getContext('2d'), panel = $('#vPanel'), seekEl = $('#vSeek');
  const size = () => { const [w, h] = outSize(P, 360); cv.width = w; cv.height = h; };
  const draw = () => drawFrame(ctx, cv.width, cv.height, V, V.currentTime, P, tab === 'cover' ? { regions: 1, sel } : null);
  const save = () => { P.updated = Date.now(); if (P.status === 'moi') P.status = 'sua'; clearTimeout(saveT); $('#vSaved').textContent = 'Đang lưu...'; saveT = setTimeout(() => Store.put(P).then(() => { const s = $('#vSaved'); if (s) s.textContent = 'Đã lưu trong trình duyệt'; }), 400); };
  const changed = (redrawPanel) => { save(); timeline(); if (!playing) draw(); if (redrawPanel) render(); };
  const audioChanged = () => { stopAudio(); save(); if (playing) startAudio(); else mixdown(P).catch(() => {}); };
  function timeline() {
    const pc = t => (t / P.dur * 100).toFixed(3) + '%';
    $('#vTl').innerHTML = `<div class="lane"><span>Phụ đề</span><div>${P.subs.map(s => `<i data-sub="${s.id}" class="${s.vi ? '' : 'empty'}" style="left:${pc(s.s)};width:${pc(Math.max(0.05, s.e - s.s))}" title="${esc(s.vi || s.zh)}">${esc(s.vi || s.zh)}</i>`).join('')}</div></div>
      <div class="lane"><span>Che chữ</span><div>${P.regions.map((r, i) => `<i data-reg="${r.id}" class="reg ${r.id === sel ? 'on' : ''}" style="left:${pc(r.all ? 0 : r.from)};width:${pc(r.all ? P.dur : Math.max(0.05, r.to - r.from))}">Vùng ${i + 1}</i>`).join('')}</div></div><b class="ph" id="vPh"></b>`;
    head();
  }
  function head() { const t = V.currentTime; seekEl.value = t; $('#vTime').textContent = fmtT(t) + ' / ' + fmtT(P.dur); const ph = $('#vPh'); if (ph) ph.style.left = `calc(72px + (100% - 80px) * ${t / P.dur})`; }
  // phát thử: hình từ video (tắt tiếng), tiếng từ bản trộn đã xử lý
  async function startAudio() { stopAudio(); if (!ac) return; const mix = await mixdown(P).catch(() => null); if (!playing || !mix) return; asrc = ac.createBufferSource(); asrc.buffer = mix; asrc.connect(ac.destination); asrc.start(0, Math.min(V.currentTime, mix.duration - 0.01)); }
  function stopAudio() { if (asrc) { try { asrc.stop(); } catch (e) {} asrc = null; } }
  function play() { if (playing) return; if (!ac) ac = new AudioContext(); ac.resume(); if (V.currentTime >= P.dur - 0.05) V.currentTime = 0; playing = true; $('#vPlay').textContent = '❚❚'; V.play().then(startAudio); loop(); }
  function pause() { playing = false; $('#vPlay').textContent = '▶'; V.pause(); stopAudio(); cancelAnimationFrame(raf); draw(); head(); }
  function loop() { draw(); head(); if (V.ended) return pause(); raf = requestAnimationFrame(loop); }
  async function goto(t) { t = Math.max(0, Math.min(P.dur, t)); const was = playing; if (was) { V.pause(); stopAudio(); } await seek(V, t).catch(() => {}); if (was) { V.play(); startAudio(); } else { draw(); head(); } }
  const nowT = () => +V.currentTime.toFixed(2);

  // ----- các tab -----
  function render() {
    document.querySelectorAll('#vTabs button').forEach(b => b.classList.toggle('on', b.dataset.vt === tab));
    $('#vHint').textContent = tab === 'cover' ? 'Kéo chuột trên khung hình để vẽ vùng che chữ Trung. Kéo vùng để di chuyển, kéo góc cam để đổi kích thước.' : 'Bấm vào thanh thời gian bên dưới video để tua. Bấm khối phụ đề để nhảy tới dòng đó.';
    cv.style.cursor = tab === 'cover' ? 'crosshair' : 'default';
    const st = P.style, opt = (v, cur) => v === cur ? 'selected' : '';
    if (tab === 'subs') panel.innerHTML = `
      <div class="box"><h3>1. Lấy chữ Trung trên video</h3>
      ${P.regions.length ? `<div class="fg"><label class="fl">Đọc chữ trong<select id="oReg">${P.regions.map((r, i) => `<option value="${r.id}" ${opt(r.id, sel)}>Vùng che ${i + 1}</option>`).join('')}</select></label>
      <label class="fl">Cách đọc<select id="oEng"><option value="tess">Miễn phí trên máy (nhanh, kém chính xác hơn)</option><option value="ai" ${window.Cloud && Cloud.on ? 'selected' : ''}>AI Gemini hoặc Claude (chính xác, cần cài hàm AI)</option></select></label></div>
      <div class="pr"><button class="btn sm" id="oRun">Đọc chữ Trung</button><span class="muted" id="oMsg"></span></div><div class="vbar" id="oBar" hidden><i></i></div>` : '<p class="muted">Vào tab <b>Che chữ Trung</b> vẽ khung quanh dòng chữ Trung trước, rồi quay lại đây để máy tự đọc chữ trong khung đó. Hoặc tự thêm dòng bên dưới.</p>'}
      </div>
      <div class="box"><h3>2. Dịch và sửa phụ đề (${P.subs.length} dòng)</h3>
      <div class="pr" style="flex-wrap:wrap"><button class="btn sm" id="tRun" ${P.subs.some(s => s.zh) ? '' : 'disabled'}>Dịch các dòng chưa có tiếng Việt</button><button class="btn ghost sm" id="tPaste" ${P.subs.some(s => s.zh) ? '' : 'disabled'}>Dán bản dịch tay</button><button class="btn ghost sm" id="sAdd">+ Thêm dòng ở ${fmtT(nowT())}</button></div><span class="muted" id="tMsg"></span>
      <div class="vsubs">${P.subs.sort((a, b) => a.s - b.s).map(s => `<div class="vsub ${activeSub(P, V.currentTime) === s ? 'on' : ''}" data-id="${s.id}">
        <div class="vt"><button class="lnk" data-go="${s.s}">▶ ${fmtT(s.s)}</button><input type="number" step="0.1" min="0" data-sf="s" value="${s.s}" aria-label="Bắt đầu (giây)"><span>→</span><input type="number" step="0.1" min="0" data-sf="e" value="${s.e}" aria-label="Kết thúc (giây)"><button class="lnk" data-now="e" title="Đặt kết thúc = vị trí đang xem">⏱</button><button class="lnk" data-sdel aria-label="Xoá dòng">✕</button></div>
        <input data-sf="zh" value="${esc(s.zh)}" placeholder="Chữ Trung gốc" lang="zh">
        <textarea data-sf="vi" rows="2" placeholder="Tiếng Việt hiện trên video">${esc(s.vi)}</textarea></div>`).join('') || '<p class="muted">Chưa có dòng phụ đề.</p>'}</div>
      ${P.subs.length ? '<button class="lnk" id="sClear">Xoá tất cả phụ đề</button>' : ''}</div>
      <div class="box"><h3>3. Kiểu chữ tiếng Việt</h3><div class="fg">
        <label class="fl">Cỡ chữ<input type="range" min="3" max="11" step="0.5" data-st="size" value="${st.size}"></label>
        <label class="fl">Màu chữ<input type="color" data-st="color" value="${st.color}"></label>
        <label class="fl">Vị trí<select data-st="pos"><option value="region" ${opt('region', st.pos)}>Đè đúng chỗ chữ Trung (giữa vùng che)</option><option value="custom" ${opt('custom', st.pos)}>Tự chọn độ cao</option></select></label>
        <label class="fl">Độ cao (khi tự chọn)<input type="range" min="5" max="95" data-st="y" value="${st.y}"></label>
        <label class="tg"><input type="checkbox" data-st="outline" ${st.outline ? 'checked' : ''}> Viền đen quanh chữ</label>
        <label class="tg"><input type="checkbox" data-st="box" ${st.box ? 'checked' : ''}> Nền màu sau chữ <input type="color" data-st="boxColor" value="${st.boxColor}" style="width:44px;padding:2px"></label></div>
        <p class="muted">Muốn giữ chữ Trung và thêm tiếng Việt bên dưới: không vẽ vùng che, chọn "Tự chọn độ cao".</p></div>`;
    if (tab === 'cover') { const r = P.regions.find(x => x.id === sel); panel.innerHTML = `
      <div class="box"><h3>Vùng che chữ Trung (${P.regions.length})</h3>
      <p class="muted">Vẽ khung trên video quanh chỗ có chữ Trung (phụ đề, chữ quảng cáo). Chữ Việt sẽ đè lên đúng vùng này.</p>
      <div class="pr" style="flex-wrap:wrap"><button class="btn ghost sm" data-preset="sub">+ Vùng phụ đề phía dưới</button><button class="btn ghost sm" data-preset="top">+ Vùng chữ phía trên</button></div>
      <div class="chips" style="margin-top:12px">${P.regions.map((x, i) => `<button class="chip ${x.id === sel ? 'on' : ''}" data-rsel="${x.id}">Vùng ${i + 1}</button>`).join('')}</div>
      ${r ? `<div class="fg" style="margin-top:12px">
        <label class="fl">Cách che<select data-rf="mode"><option value="blur" ${opt('blur', r.mode)}>Làm mờ</option><option value="band" ${opt('band', r.mode)}>Phủ dải màu</option></select></label>
        <label class="fl">Màu dải<input type="color" data-rf="color" value="${r.color || '#ffffff'}"></label>
        <label class="tg f"><input type="checkbox" data-rf="all" ${r.all ? 'checked' : ''}> Che suốt cả video</label>
        <label class="fl">Từ giây<input type="number" step="0.1" min="0" data-rf="from" value="${r.from}" ${r.all ? 'disabled' : ''}></label>
        <label class="fl">Đến giây<input type="number" step="0.1" min="0" data-rf="to" value="${r.to}" ${r.all ? 'disabled' : ''}></label></div>
        <div class="pr" style="margin-top:8px"><button class="lnk" data-rnow="from">Từ = vị trí đang xem</button><button class="lnk" data-rnow="to">Đến = vị trí đang xem</button><button class="lnk" data-rdel>Xoá vùng này</button></div>` : '<p class="muted">Chọn hoặc vẽ một vùng để chỉnh.</p>'}
      </div><div class="box note"><b>Mẹo:</b> "Làm mờ" hợp với chữ nằm trên nền ảnh; "Phủ dải màu" che sạch hơn, hợp với phụ đề có nền. Xoá chữ bằng AI (vẽ lại nền như không có chữ) cần máy chủ có GPU, sẽ làm ở bước sau.</div>`; }
    if (tab === 'audio') { const a = P.audio, m = P.music; panel.innerHTML = `
      <div class="box"><h3>Âm thanh gốc (giọng Trung)</h3>
      ${[['mute', 'Bỏ hết âm thanh gốc', 'Khuyên dùng: hết giọng Trung, tránh luôn bản quyền nhạc gốc'], ['karaoke', 'Lọc giọng, giữ nhạc nền gốc (thử nghiệm)', 'Hợp với video giọng nói ở giữa, nhạc nền stereo. Nghe thử trước khi xuất'], ['keep', 'Giữ nguyên âm thanh gốc', 'Khi video không có lời nói']].map(([k, t, d]) => `<label class="vopt"><input type="radio" name="am" value="${k}" ${opt(k, a.mode) ? 'checked' : ''}><span><b>${t}</b><br><span class="muted">${d}</span></span></label>`).join('')}
      ${a.mode !== 'mute' ? `<label class="fl">Âm lượng âm gốc<input type="range" min="0" max="1.5" step="0.05" data-av="vol" value="${a.vol}"></label>` : ''}
      <p class="muted" id="aInfo"></p></div>
      ${voiceBox()}
      <div class="box"><h3>Nhạc nền</h3>
      <div class="vmoods">${Object.entries(MOODS).map(([k, x]) => `<button class="vmood ${m.mode === 'gen' && m.mood === k ? 'on' : ''}" data-mood="${k}"><b>${x.name}</b><span>${x.hint}</span></button>`).join('')}
        <button class="vmood ${m.mode === 'file' ? 'on' : ''}" data-mfile><b>Nhạc của bạn</b><span>${m.mode === 'file' && m.name ? esc(m.name) : 'Tải file mp3 có quyền dùng'}</span></button>
        <button class="vmood ${m.mode === 'none' ? 'on' : ''}" data-mnone><b>Không nhạc</b><span>Chỉ giữ âm gốc</span></button></div>
      <input type="file" id="mFile" accept="audio/*" hidden>
      ${m.mode === 'gen' ? '<div class="pr" style="margin-top:10px"><button class="btn ghost sm" id="mSeed">Đổi giai điệu khác</button><span class="muted">Nhạc do web tự soạn, không dính bản quyền, dùng bán hàng thoải mái.</span></div>' : ''}
      ${m.mode !== 'none' ? `<label class="fl" style="margin-top:10px">Âm lượng nhạc<input type="range" min="0" max="1.5" step="0.05" data-mv value="${m.vol}"></label>` : ''}
      <p class="muted">Bấm ▶ dưới video để nghe thử với hình. Gợi ý cho túi xách: <b>Vui tươi</b> hoặc <b>Sang trọng</b>. Không dùng nhạc trên mạng nếu chưa chắc được phép dùng thương mại, TikTok/Facebook sẽ tắt tiếng video.</p></div>`;
      if (P.voice.on && !voicesLoaded && window.Cloud && Cloud.on && Cloud.admin && Cloud.fn) { voicesLoaded = true; Cloud.fn('ai', { task: 'voices' }).then(r => { const vs = ((r && r.voices) || []).filter(v => vType(v.name)); if (vs.length) { VOICES = vs.sort((x, y) => x.name.localeCompare(y.name)); if (tab === 'audio') render(); } }).catch(e => { if (String(e.message || e).includes('no_google_key')) { googleOff = true; if (/^vi-VN-/.test(P.voice.voice)) { P.voice.voice = DEF_VOICE; audioChanged(); } if (tab === 'audio') render(); } }); }
      if (a.mode !== 'mute') origAudio(P).then(b => { const el = $('#aInfo'); if (el) el.textContent = !b ? 'Video này không có âm thanh gốc.' : a.mode === 'karaoke' && b.numberOfChannels < 2 ? 'Âm thanh gốc chỉ có 1 kênh (mono) nên không lọc giọng được. Hãy chọn "Bỏ hết âm thanh gốc".' : ''; });
    }
    if (tab === 'export') { const o = P.out, [W, H] = outSize(P), mime = pickMime(); panel.innerHTML = `
      <div class="box"><h3>Khung hình</h3><div class="fg">
        <label class="fl f">Tỉ lệ<select data-of="ratio">${Object.entries(RATIOS).map(([k, t]) => `<option value="${k}" ${opt(k, o.ratio)}>${t}</option>`).join('')}</select></label>
        <label class="fl">Cách đặt video<select data-of="fit"><option value="blur" ${opt('blur', o.fit)}>Giữ đủ hình, nền mờ</option><option value="cover" ${opt('cover', o.fit)}>Phóng to lấp đầy (cắt bớt mép)</option></select></label>
        <label class="fl">Chất lượng<select data-of="q"><option value="720" ${o.q == 720 ? 'selected' : ''}>720p (nhẹ, đăng nhanh)</option><option value="1080" ${o.q == 1080 ? 'selected' : ''}>1080p (nét hơn)</option></select></label>
        <label class="tg f"><input type="checkbox" data-lg="on" ${P.logo.on ? 'checked' : ''}> Gắn tên shop lên góc video</label>
        <label class="fl">Chữ logo<input data-lg="text" value="${esc(P.logo.text)}"></label>
        <label class="fl">Góc<select data-lg="corner">${[['tr', 'Trên phải'], ['tl', 'Trên trái'], ['br', 'Dưới phải'], ['bl', 'Dưới trái']].map(([k, t]) => `<option value="${k}" ${opt(k, P.logo.corner)}>${t}</option>`).join('')}</select></label></div></div>
      <div class="box"><h3>Xuất video</h3>
        <p class="muted">Kích thước ${W}×${H}, dài ${fmtT(P.dur)}, định dạng ${mime.includes('mp4') ? 'MP4' : mime ? 'WebM' : '—'}. Máy sẽ phát lại video để quay, mất khoảng ${Math.ceil(P.dur)} giây. <b>Giữ nguyên tab này</b> trong lúc xuất.</p>
        ${mime && !mime.includes('mp4') ? '<p class="muted">Trình duyệt này chỉ xuất được WebM. TikTok và Facebook vẫn nhận WebM; muốn MP4 thì dùng Chrome hoặc Edge bản mới.</p>' : ''}
        <div class="pr"><button class="btn" id="xRun" ${mime ? '' : 'disabled'}>Xuất video</button><button class="btn ghost sm" id="xCancel" hidden>Huỷ</button><button class="btn ghost sm" id="xSrt" ${P.subs.some(s => s.vi) ? '' : 'disabled'}>Tải phụ đề .srt</button></div>
        <div class="vbar" id="xBar" hidden><i></i></div><p class="muted" id="xMsg"></p>
        <div id="xOut"></div></div>`;
      showOut();
    }
  }
  function voiceBox() {
    const vo = P.voice, lines = P.subs.filter(s => (s.vi || '').trim()).sort((a, b) => a.s - b.s), need = lines.filter(s => !clipOf(P, s)).length;
    const long = lines.filter(s => { const c = clipOf(P, s); return c && c.dur > s.e - s.s + 0.15; });
    const mine = myVoices(), cur = mine.find(v => v.id === vo.voice);
    return `<div class="box"><h3>Giọng đọc tiếng Việt</h3>
      <label class="tg"><input type="checkbox" data-vo="on" ${vo.on ? 'checked' : ''}> Đọc phụ đề tiếng Việt thành giọng nói</label>
      ${vo.on ? `<div class="fg">
        <label class="fl">Giọng<select data-vo="voice"><optgroup label="Giọng của bạn (mô phỏng giọng thật)">${mine.map(v => `<option value="${v.id}" ${v.id === vo.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}<option value="__new">+ Tạo giọng mô phỏng mới...</option></optgroup><optgroup label="Giọng AI Gemini (dùng khoá Gemini)">${GVOICES.map(([n, g, d]) => `<option value="gemini:${n}" ${'gemini:' + n === vo.voice ? 'selected' : ''}>${n} · ${g}, ${d}</option>`).join('')}</optgroup>${VTYPES.map(([k, t]) => { const vs = VOICES.filter(v => vType(v.name) === k); return vs.length && (!googleOff || vs.some(v => v.name === vo.voice)) ? `<optgroup label="${t}">${vs.map(v => `<option value="${v.name}" ${v.name === vo.voice ? 'selected' : ''}>${vLabel(v)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>
        <label class="fl">Tốc độ đọc<select data-vo="speed">${SPEEDS.map(([k, t]) => `<option value="${k}" ${k === vo.speed ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="fl">Âm lượng giọng<input type="range" min="0" max="2" step="0.05" data-vo="vol" value="${vo.vol}"></label>
        <label class="tg"><input type="checkbox" data-vo="duck" ${vo.duck ? 'checked' : ''}> Nhạc tự nhỏ lại khi đang đọc</label></div>
        <div class="pr" style="margin-top:8px"><button class="btn ghost sm" id="voTry" style="white-space:nowrap;flex:none">▶ Nghe thử giọng này</button><span class="muted" id="voTryMsg">Đọc một câu mẫu với giọng và tốc độ đang chọn</span></div>
        ${cur ? `<p class="muted">Đang dùng giọng mô phỏng <b>${esc(cur.name)}</b>, tạo ngày ${new Date(cur.at).toLocaleDateString('vi-VN')}. <button class="lnk" id="voDelMine">Bỏ giọng này khỏi danh sách</button></p>` : ''}
        ${lines.length ? `<div class="pr" style="margin-top:10px"><button class="btn sm" id="voGen" ${need ? '' : 'disabled'}>${need ? `Tạo giọng đọc (${need} dòng)` : 'Đã có giọng cho mọi dòng'}</button><span class="muted" id="voMsg"></span></div>
        <ul class="vvo">${lines.map(s => { const c = clipOf(P, s), len = s.e - s.s; return `<li class="${c ? (c.dur > len + 0.15 ? 'warn' : 'ok') : ''}"><button class="lnk" data-go="${s.s}">${fmtT(s.s)}</button> ${esc(s.vi.trim().slice(0, 60))}<span>${c ? (c.dur > len + 0.15 ? `đọc ${c.dur}s, dài hơn phụ đề ${len.toFixed(1)}s` : `✓ ${c.dur}s`) : 'chưa có giọng'}</span></li>`; }).join('')}</ul>
        ${long.length ? '<button class="lnk" id="voFit">Tự xếp lại phụ đề cho vừa giọng đọc</button>' : ''}` : '<p class="muted">Chưa có dòng phụ đề tiếng Việt nào. Vào tab Phụ đề để thêm trước.</p>'}
        <p class="muted">Giọng Gemini và giọng mô phỏng dùng khoá <b>GEMINI_API_KEY</b>${googleOff ? '' : ', giọng Google Cloud (Chirp, Neural2, WaveNet) cần thêm khoá <b>GOOGLE_TTS_KEY</b>'} trên Supabase (xem README). Sửa chữ, đổi giọng hoặc tốc độ thì bấm tạo lại. Nên chọn "Bỏ hết âm thanh gốc" để không lẫn giọng Trung.</p>` : ''}</div>`;
  }
  async function genVoices() {
    if (busy) return; const C = window.Cloud;
    if (!(C && C.on && C.admin && C.fn)) return toast('Giọng đọc AI chỉ chạy khi web đã nối Supabase và đăng nhập admin');
    const todo = P.subs.filter(s => (s.vi || '').trim() && !clipOf(P, s)); if (!todo.length) return;
    busy = true; pause(); let done = 0, err = null; const msg = () => { const m = $('#voMsg'); if (m) m.textContent = `Đang tạo giọng ${done}/${todo.length}...`; }; msg();
    const btn = $('#voGen'); if (btn) btn.disabled = true;
    const queue = [...todo], worker = async () => { while (queue.length && !err) { const s = queue.shift(); try { await makeVoice(P, s); } catch (e) { err = e; } done++; msg(); } };
    await Promise.all([worker(), worker()]); busy = false; save(); audioChanged();
    if (err) { const m = String(err.message || err); toast(err.status === 404 ? 'Chưa cài hàm AI trên Supabase (xem README)' : m.includes('quota:') || /per day|Rate limit/i.test(m) ? 'Hết lượt giọng đọc miễn phí hôm nay của Google, mai dùng tiếp được (hoặc bật thanh toán trên aistudio.google.com)' : m.includes('no_google_key') ? 'Chưa thêm khoá GOOGLE_TTS_KEY trên Supabase (xem README)' : m.includes('no_gemini_key') ? 'Chưa thêm khoá GEMINI_API_KEY trên Supabase (xem README)' : 'Tạo giọng lỗi: ' + m); }
    else toast('Đã tạo giọng đọc. Bấm ▶ để nghe thử');
    if (tab === 'audio') render(); timeline();
  }
  // Xếp lại phụ đề cho vừa giọng đọc: dòng nào đọc dài thì kéo dài ra, các dòng sau dời lùi lại để giọng không chồng lên nhau
  function fitVoices() {
    const lines = P.subs.filter(s => (s.vi || '').trim()).sort((a, b) => a.s - b.s);
    let t = 0, moved = 0;
    lines.forEach(s => {
      const c = clipOf(P, s), len = Math.max(s.e - s.s, c ? c.dur + 0.15 : 0), start = Math.max(s.s, t);
      if (start > s.s + 0.01) moved++;
      s.s = +start.toFixed(2); s.e = +(start + len).toFixed(2); t = s.e + 0.05;
    });
    const over = lines.length ? lines[lines.length - 1].e - P.dur : 0;
    if (over > 0.05) { const last = lines[lines.length - 1]; last.e = +Math.max(last.s + 0.3, P.dur).toFixed(2); }
    changed(true); audioChanged(); render();
    toast(over > 0.05 ? `Giọng đọc dài hơn video ${over.toFixed(1)} giây. Chọn tốc độ "Hơi nhanh" rồi tạo lại giọng, hoặc rút gọn vài câu` : moved ? `Đã kéo dài phụ đề và dời ${moved} dòng sau lùi lại cho vừa giọng đọc` : 'Đã kéo dài phụ đề cho vừa giọng đọc');
  }
  // ----- nghe thử giọng: đọc một câu mẫu, lưu lại để lần sau nghe ngay không tốn lượt -----
  const TRY_TEXT = 'Xin chào cả nhà! Mẫu túi này vừa về, da mềm, màu siêu xinh. Ai thích thì nhắn shop liền nha!';
  let tryAudio = null;
  async function tryVoice(btn) {
    const msg = $('#voTryMsg'), C = window.Cloud, v = P.voice.voice, sp = P.voice.speed;
    if (tryAudio && !tryAudio.paused) { tryAudio.pause(); tryAudio = null; btn.textContent = '▶ Nghe thử giọng này'; return; }
    const fk = 'preview-' + hashStr(v + '|' + sp + '|' + TRY_TEXT);
    let blob = await Store.file(fk).catch(() => null);
    if (!blob) {
      if (!(C && C.on && C.admin && C.fn)) { msg.textContent = 'Nghe thử chỉ chạy khi web đã nối Supabase và đăng nhập admin.'; return; }
      btn.disabled = true; msg.textContent = 'Đang tạo câu mẫu...';
      try {
        const r = await C.fn('ai', { task: 'tts', text: TRY_TEXT, voice: v, rate: (SPEEDS.find(x => x[0] === sp) || [0, '', 1])[2], style: isMine(v) || isGem(v) ? STYLE(sp) : undefined });
        if (!r || !r.audio) throw new Error((r && r.error) || 'Không nhận được giọng đọc');
        const bin = atob(r.audio), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        blob = new Blob([u8], { type: r.mime || 'audio/mpeg' }); await Store.putFile(fk, blob).catch(() => {});
      } catch (e) {
        const m = String(e.message || e); btn.disabled = false;
        msg.textContent = e.status === 404 ? 'Chưa cài hàm AI trên Supabase (xem README).' : m.includes('quota:') || /per day|Rate limit/i.test(m) ? 'Hết lượt giọng đọc miễn phí hôm nay của Google. Câu mẫu đã nghe trước đó vẫn phát lại được.' : m.includes('no_gemini_key') ? 'Chưa thêm khoá GEMINI_API_KEY trên Supabase.' : m.includes('no_google_key') ? 'Chưa thêm khoá GOOGLE_TTS_KEY trên Supabase.' : 'Chưa tạo được câu mẫu: ' + m;
        return;
      }
      btn.disabled = false;
    }
    if (tryAudio) tryAudio.pause();
    const u = URL.createObjectURL(blob); tryAudio = new Audio(u); tryAudio.volume = Math.min(1, P.voice.vol);
    tryAudio.onended = () => { btn.textContent = '▶ Nghe thử giọng này'; URL.revokeObjectURL(u); };
    btn.textContent = '■ Dừng'; msg.textContent = '"' + TRY_TEXT + '"'; tryAudio.play().catch(() => { msg.textContent = 'Trình duyệt chặn phát âm thanh, bấm lại lần nữa nhé'; });
  }
  // ----- tạo giọng mô phỏng: ghi âm giọng mẫu + lời đồng ý -----
  const CL = { src: null, con: null, rec: null };
  const stopRec = () => { const r = CL.rec; if (!r) return; CL.rec = null; clearInterval(r.timer); if (r.mr.state !== 'inactive') r.mr.stop(); r.stream.getTracks().forEach(t => t.stop()); };
  function cloneModal() {
    CL.src = CL.con = null;
    const part = (k, title, body) => `<div class="box" style="margin:12px 0"><h4 style="margin-top:0">${title}</h4>${body}
      <div class="pr" style="flex-wrap:wrap"><button class="btn sm" data-rec="${k}">● Ghi âm</button><label class="btn ghost sm">Tải file ghi âm<input type="file" accept="audio/*,video/*" data-up="${k}" hidden></label><span class="muted" id="cv-${k}"></span></div>
      <audio id="cvp-${k}" controls hidden style="width:100%;margin-top:8px"></audio></div>`;
    K.modal(`<h3 style="margin-top:0">Tạo giọng mô phỏng giọng thật</h3>
      <p class="muted">Google cần 2 đoạn ghi âm của <b>cùng một người</b>. Chỉ dùng giọng của chính bạn, hoặc của người đã đồng ý cho shop dùng giọng. Ghi ở chỗ yên tĩnh, micro cách miệng khoảng một gang tay, nói như bình thường.</p>
      <label class="fl">Tên giọng<input id="cvName" value="Giọng của tôi" maxlength="60"></label>
      ${part('src', '1. Giọng mẫu (10–30 giây)', `<p class="muted">Đọc tự nhiên đoạn này như đang livestream bán hàng:</p><blockquote class="vquote">${SAMPLE_READ}</blockquote>`)}
      ${part('con', '2. Lời đồng ý (bắt buộc)', `<p class="muted">Chính người đó đọc rõ đúng câu này, Google sẽ kiểm tra:</p><blockquote class="vquote">${CONSENT_VI}</blockquote>`)}
      <label class="tg"><input type="checkbox" id="cvOk"> Đây là giọng của tôi, hoặc người nói đã đồng ý cho shop dùng giọng này</label>
      <div class="pr" style="margin-top:10px"><button class="btn" id="cvMake">Tạo giọng</button><span class="muted" id="cvMsg"></span></div>`);
  }
  async function setClip(k, blob) {
    const info = $('#cv-' + k); if (info) info.textContent = 'Đang xử lý...';
    try {
      const w = await toWav(blob, k === 'src' ? 30 : 20), min = k === 'src' ? 10 : 3;
      if (w.dur < min) { CL[k] = null; if (info) info.textContent = `Mới có ${w.dur.toFixed(1)} giây, cần ít nhất ${min} giây. Ghi lại nhé.`; return; }
      CL[k] = w; if (info) info.textContent = `✓ ${w.dur.toFixed(1)} giây`; const a = $('#cvp-' + k); if (a) { a.src = URL.createObjectURL(w.blob); a.hidden = false; }
    } catch (e) { CL[k] = null; if (info) info.textContent = 'Không đọc được file ghi âm này'; }
  }
  async function toggleRec(k, btn) {
    if (CL.rec) { const same = CL.rec.k === k; stopRec(); if (same) return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { return toast('Chưa có quyền dùng micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ để cho phép'); }
    const mr = new MediaRecorder(stream), chunks = [], t0 = Date.now(), max = k === 'src' ? 30 : 20;
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => { btn.textContent = '● Ghi lại'; btn.classList.remove('alt'); setClip(k, new Blob(chunks, { type: mr.mimeType })); };
    CL.rec = { k, mr, stream, timer: setInterval(() => { const sec = (Date.now() - t0) / 1000; btn.textContent = `■ Dừng (${sec.toFixed(0)}s)`; if (sec >= max) stopRec(); }, 250) };
    btn.textContent = '■ Dừng (0s)'; btn.classList.add('alt'); mr.start(250);
  }
  async function makeClone() {
    const msg = $('#cvMsg'), name = ($('#cvName').value || '').trim() || 'Giọng của tôi', C = window.Cloud;
    if (!CL.src || !CL.con) return msg.textContent = 'Cần đủ 2 đoạn ghi âm.';
    if (!$('#cvOk').checked) return msg.textContent = 'Hãy tick ô xác nhận đồng ý.';
    if (!(C && C.on && C.admin && C.fn)) return msg.textContent = 'Giọng mô phỏng chỉ chạy khi web đã nối Supabase và đăng nhập admin.';
    const b = $('#cvMake'); b.disabled = true; msg.textContent = 'Đang gửi cho Google tạo giọng, khoảng 10–30 giây...';
    try {
      const r = await C.fn('ai', { task: 'clone', name, source: CL.src.b64, consent: CL.con.b64 });
      if (!r || !r.id) throw new Error((r && r.error) || 'Không nhận được giọng');
      saveMyVoices([{ id: r.id, name, at: Date.now() }, ...myVoices()]); P.voice.voice = r.id; P.voice.on = true;
      $('#modal').hidden = true; audioChanged(); render(); toast('Đã tạo giọng "' + name + '". Bấm "Tạo giọng đọc" để đọc phụ đề bằng giọng này');
    } catch (e) {
      const m = String(e.message || e); b.disabled = false;
      msg.textContent = m.includes('no_gemini_key') ? 'Chưa thêm khoá GEMINI_API_KEY trên Supabase (xem README).' : e.status === 404 ? 'Chưa cài hàm AI trên Supabase (xem README).' : 'Google chưa tạo được giọng: ' + m + '. Thử ghi lại rõ hơn, đọc đúng câu đồng ý.';
    }
  }
  async function showOut() {
    const box = $('#xOut'); if (!box || !P.export) return;
    const f = await Store.file(P.id + '-out'); if (!f || !$('#xOut')) return;
    const u = URL.createObjectURL(f); box.innerHTML = `<h4>Bản đã xuất (${new Date(P.export.at).toLocaleString('vi-VN')})</h4><video src="${u}" controls playsinline class="vout"></video>
      <div class="pr"><button class="btn sm" id="xPost">Đăng lên mạng xã hội</button><button class="btn ghost sm" id="xDl">Tải video về máy</button><span class="muted">${P.export.W}×${P.export.H} · ${fmtMB(f.size)}</span></div>`;
    $('#xPost').onclick = () => window.socialFromVideo && window.socialFromVideo(P.id);
    $('#xDl').onclick = () => download(safeName(P.name) + (P.export.type.includes('mp4') ? '.mp4' : '.webm'), f);
  }

  // ----- vẽ vùng che bằng chuột -----
  let drag = null;
  const toSrc = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * cv.width, y = (e.clientY - r.top) / r.height * cv.height, R = fitRect(cv.width, cv.height, P.w, P.h, P.out.fit === 'cover'); return { x: (x - R.x) / R.w, y: (y - R.y) / R.h, tol: 9 / R.w, tolY: 9 / R.h }; };
  const clamp = r => { r.w = Math.min(1, Math.max(0.02, r.w)); r.h = Math.min(1, Math.max(0.02, r.h)); r.x = Math.min(1 - r.w, Math.max(0, r.x)); r.y = Math.min(1 - r.h, Math.max(0, r.y)); };
  const newRegion = (x, y, w, h) => { const r = { id: uid(), x, y, w, h, mode: 'blur', color: '#ffffff', alpha: 0.92, all: true, from: 0, to: +P.dur.toFixed(1) }; P.regions.push(r); sel = r.id; return r; };
  cv.onpointerdown = e => {
    if (tab !== 'cover') return; e.preventDefault(); cv.setPointerCapture(e.pointerId); if (playing) pause();
    const p = toSrc(e), cur = P.regions.find(r => r.id === sel);
    if (cur) for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (Math.abs(p.x - (cur.x + cx * cur.w)) < p.tol * 1.5 && Math.abs(p.y - (cur.y + cy * cur.h)) < p.tolY * 1.5) { drag = { k: 'size', r: cur, cx, cy, o: { ...cur } }; return; }
    const hit = [...P.regions].reverse().find(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) { sel = hit.id; drag = { k: 'move', r: hit, p, o: { ...hit } }; draw(); return; }
    drag = { k: 'new', p, r: null };
  };
  cv.onpointermove = e => {
    if (!drag) return; const p = toSrc(e);
    if (drag.k === 'new') { const x = Math.max(0, Math.min(p.x, drag.p.x)), y = Math.max(0, Math.min(p.y, drag.p.y)), w = Math.min(1, Math.max(p.x, drag.p.x)) - x, h = Math.min(1, Math.max(p.y, drag.p.y)) - y; if (!drag.r) { if (w < 0.02 && h < 0.02) return; drag.r = newRegion(x, y, w, h); } Object.assign(drag.r, { x, y, w, h }); }
    if (drag.k === 'move') { drag.r.x = drag.o.x + p.x - drag.p.x; drag.r.y = drag.o.y + p.y - drag.p.y; clamp(drag.r); }
    if (drag.k === 'size') { const o = drag.o, r = drag.r; if (drag.cx) r.w = p.x - o.x; else { r.x = p.x; r.w = o.x + o.w - p.x; } if (drag.cy) r.h = p.y - o.y; else { r.y = p.y; r.h = o.y + o.h - p.y; } if (r.w < 0) { r.x += r.w; r.w = -r.w; } if (r.h < 0) { r.y += r.h; r.h = -r.h; } clamp(r); }
    draw();
  };
  cv.onpointerup = () => { if (!drag) return; const d = drag; drag = null; if (d.r) clamp(d.r); if (d.k === 'new' && !d.r) { sel = null; } changed(true); };

  // ----- sự kiện -----
  $('#vPlay').onclick = () => playing ? pause() : play();
  seekEl.oninput = () => goto(+seekEl.value);
  $('#vTl').onclick = e => {
    const s = e.target.closest('[data-sub]'), g = e.target.closest('[data-reg]');
    if (s) { const x = P.subs.find(y => y.id === s.dataset.sub); tab = 'subs'; render(); goto(x.s + 0.01); setTimeout(() => { const row = document.querySelector(`.vsub[data-id="${x.id}"]`); if (row) { row.scrollIntoView({ block: 'nearest' }); row.querySelector('textarea').focus(); } }, 50); return; }
    if (g) { sel = g.dataset.reg; tab = 'cover'; render(); timeline(); draw(); return; }
    const lane = e.target.closest('.lane > div'); if (lane) { const r = lane.getBoundingClientRect(); goto((e.clientX - r.left) / r.width * P.dur); }
  };
  V.addEventListener('seeked', () => { if (!playing) { draw(); head(); } });
  V.addEventListener('loadeddata', () => draw());
  let lastSub = null;
  V.addEventListener('timeupdate', () => { if (tab !== 'subs') return; const a = activeSub(P, V.currentTime) || null; if (a === lastSub) return; lastSub = a; document.querySelectorAll('.vsub').forEach(el => el.classList.toggle('on', !!a && el.dataset.id === a.id)); });
  const onKey = e => { if (e.code === 'Space' && !e.target.closest('input,textarea,select,button')) { e.preventDefault(); playing ? pause() : play(); } };
  document.addEventListener('keydown', onKey);

  app.oninput = e => {
    const el = e.target, row = el.closest('.vsub'), val = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value;
    if (row && el.dataset.sf) { const s = P.subs.find(x => x.id === row.dataset.id); s[el.dataset.sf] = val; if (el.dataset.sf === 'e' && s.e < s.s) s.e = s.s; return changed(); }
    if (el.dataset.st) { P.style[el.dataset.st] = val; return changed(); }
    if (el.dataset.rf) { const r = P.regions.find(x => x.id === sel); r[el.dataset.rf] = val; return changed(el.dataset.rf === 'all'); }
    if (el.dataset.av) { P.audio.vol = val; return audioChanged(); }
    if (el.hasAttribute('data-mv')) { P.music.vol = val; return audioChanged(); }
    if (el.dataset.vo === 'voice' && el.value === '__new') { el.value = P.voice.voice; return cloneModal(); }
    if (el.dataset.vo === 'voice' && el.value === P.voice.voice) return;
    if (el.dataset.vo) { const k = el.dataset.vo; P.voice[k] = k === 'speed' ? +el.value : val; audioChanged(); if (k !== 'vol') render(); return; }
    if (el.dataset.lg) { P.logo[el.dataset.lg] = val; return changed(); }
  };
  app.onchange = async e => {
    const el = e.target;
    if (el.name === 'am') { P.audio.mode = el.value; audioChanged(); render(); }
    if (el.dataset.of) { P.out[el.dataset.of] = el.dataset.of === 'q' ? +el.value : el.value; size(); changed(true); }
    if (el.id === 'oReg') { sel = el.value; draw(); }
    if (el.dataset.up && el.files[0]) setClip(el.dataset.up, el.files[0]);
    if (el.id === 'mFile' && el.files[0]) { const f = el.files[0]; if (f.size > 30 * 1048576) return toast('File nhạc tối đa 30 MB'); await Store.putFile(P.id + '-music', f); P.music.mode = 'file'; P.music.name = f.name; audioChanged(); render(); }
  };
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vt) { tab = b.dataset.vt; render(); draw(); return; }
    if (b.dataset.go != null) { goto(+b.dataset.go + 0.01); return; }
    const row = b.closest('.vsub'), s = row && P.subs.find(x => x.id === row.dataset.id);
    if (s && b.dataset.now) { s[b.dataset.now] = nowT(); return changed(true); }
    if (s && b.hasAttribute('data-sdel')) { P.subs = P.subs.filter(x => x !== s); return changed(true); }
    if (b.id === 'sAdd') { const t = nowT(); P.subs.push({ id: uid(), s: t, e: +Math.min(P.dur, t + 2.5).toFixed(2), zh: '', vi: '' }); changed(true); return; }
    if (b.id === 'sClear') { if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Bấm lần nữa để xoá hết'; return; } P.subs = []; return changed(true); }
    if (b.dataset.preset) { const r = b.dataset.preset === 'sub' ? newRegion(0.06, 0.72, 0.88, 0.13) : newRegion(0.06, 0.08, 0.88, 0.12); r.mode = 'blur'; return changed(true); }
    if (b.dataset.rsel) { sel = b.dataset.rsel; render(); timeline(); draw(); return; }
    const r = P.regions.find(x => x.id === sel);
    if (r && b.dataset.rnow) { r.all = false; r[b.dataset.rnow] = nowT(); if (r.to < r.from) [r.from, r.to] = [r.to, r.from]; return changed(true); }
    if (r && b.hasAttribute('data-rdel')) { P.regions = P.regions.filter(x => x !== r); sel = null; return changed(true); }
    if (b.dataset.mood) { const same = P.music.mode === 'gen' && P.music.mood === b.dataset.mood; P.music.mode = 'gen'; P.music.mood = b.dataset.mood; audioChanged(); render(); if (!same && !playing) { toast('Đang soạn nhạc ' + MOODS[b.dataset.mood].name + '... bấm ▶ để nghe'); } return; }
    if (b.id === 'mSeed') { P.music.seed = (P.music.seed || 1) + 1; audioChanged(); toast('Đã đổi giai điệu. Bấm ▶ để nghe'); return; }
    if (b.hasAttribute('data-mfile')) { $('#mFile').click(); return; }
    if (b.dataset.rec) return toggleRec(b.dataset.rec, b);
    if (b.id === 'cvMake') return makeClone();
    if (b.id === 'voDelMine') { saveMyVoices(myVoices().filter(v => v.id !== P.voice.voice)); P.voice.voice = DEF_VOICE; audioChanged(); render(); return; }
    if (b.id === 'voTry') return tryVoice(b);
    if (b.id === 'voGen') return genVoices();
    if (b.id === 'voFit') return fitVoices();
    if (b.hasAttribute('data-mnone')) { P.music.mode = 'none'; audioChanged(); render(); return; }
    if (b.id === 'oRun') return runOCR();
    if (b.id === 'tRun') return runTranslate();
    if (b.id === 'tPaste') return pasteModal();
    if (b.id === 'tApply') { const lines = $('#tIn').value.split('\n'), rows = P.subs.filter(x => x.zh); rows.forEach((x, i) => { if (lines[i] != null && lines[i].trim()) x.vi = lines[i].trim(); }); $('#modal').hidden = true; changed(true); toast('Đã điền bản dịch'); return; }
    if (b.id === 'tCopy') { navigator.clipboard.writeText($('#tZh').value).then(() => toast('Đã sao chép chữ Trung'), () => { $('#tZh').select(); toast('Bấm Ctrl+C để sao chép'); }); return; }
    if (b.hasAttribute('data-mclose')) { stopRec(); $('#modal').hidden = true; return; }
    if (b.id === 'xSrt') { download(safeName(P.name) + '.srt', new Blob([srt(P)], { type: 'text/plain' })); return; }
    if (b.id === 'xRun') return runExport();
    if (b.id === 'xCancel' && xctl.cancel) { xctl.cancel(); return; }
  };

  async function runOCR() {
    if (busy) return; const reg = P.regions.find(r => r.id === ($('#oReg') || {}).value) || P.regions[0], eng = $('#oEng').value, msg = $('#oMsg'), bar = $('#oBar');
    if (eng === 'ai' && !(window.Cloud && Cloud.on && Cloud.admin)) return toast('AI chỉ chạy khi web đã nối Supabase và đăng nhập admin. Chọn cách đọc miễn phí nhé');
    busy = true; pause(); bar.hidden = false; const prog = (a, b) => p => { bar.firstChild.style.width = (a + (b - a) * p) * 100 + '%'; };
    try {
      msg.textContent = 'Đang xem từng đoạn video...'; const step = 0.5, samples = await sampleRegion(P, url, reg, step, prog(0, 0.3));
      msg.textContent = `Đang đọc chữ (${samples.length} khung khác nhau)...`;
      let usedFree = eng !== 'ai';
      if (eng === 'ai') {
        try { await ocrAI(samples, prog(0.3, 1)); } catch (e) {
          if (e.status === 404) throw e;
          console.warn(e); usedFree = true; msg.textContent = 'AI đang bận nên tạm đọc bằng cách miễn phí trên máy...'; await ocrTesseract(samples, prog(0.3, 1));
          toast('AI đang quá tải, đã đọc bằng cách miễn phí trên máy. Lát nữa bạn có thể bấm đọc lại bằng AI');
        }
      } else await ocrTesseract(samples, prog(0.3, 1));
      const segs = toSegments(samples, step, P.dur);
      if (!segs.length) { msg.textContent = 'Không thấy chữ Trung trong vùng này. Thử vẽ khung sát dòng chữ hơn, hoặc đổi cách đọc.'; return; }
      P.subs = P.subs.filter(s => s.vi && !s.zh).concat(segs); changed(true); toast(`Đã đọc được ${segs.length} dòng chữ Trung`);
      if (!usedFree || P.subs.some(s => s.zh && !s.vi)) runTranslate();
    } catch (err) {
      console.warn(err); const m = $('#oMsg'); if (m) m.textContent = err.status === 404 ? 'Chưa cài hàm AI trên Supabase (xem README). Hãy chọn cách đọc miễn phí.' : 'Lỗi: ' + (err.message || err);
    } finally { busy = false; const bb = $('#oBar'); if (bb) bb.hidden = true; }
  }
  async function runTranslate() {
    const rows = P.subs.filter(s => s.zh && !(s.vi || '').trim()); if (!rows.length) return toast('Các dòng đều đã có tiếng Việt');
    const msg = $('#tMsg'); if (msg) msg.textContent = 'Đang dịch ' + rows.length + ' dòng...';
    const r = await translate(rows.map(s => s.zh));
    if (!r.vi) { const m = $('#tMsg'); if (m) m.textContent = 'Chưa dịch tự động được (' + r.errs.join('; ') + '). Dùng nút "Dán bản dịch tay".'; return pasteModal(); }
    rows.forEach((s, i) => { s.vi = (r.vi[i] || '').trim(); }); changed(true); toast('Đã dịch bằng ' + r.by + '. Bạn đọc lại và sửa cho tự nhiên nhé');
  }
  function pasteModal() {
    const rows = P.subs.filter(s => s.zh), zh = rows.map(s => s.zh).join('\n');
    K.modal(`<h3 style="margin-top:0">Dán bản dịch tay</h3><p class="muted">1. Sao chép chữ Trung (mỗi dòng một câu) → dịch bằng Google Dịch hoặc nhờ người dịch. 2. Dán bản tiếng Việt vào ô dưới, <b>giữ đúng số dòng và thứ tự</b>.</p>
      <textarea id="tZh" rows="6" readonly lang="zh">${esc(zh)}</textarea>
      <div class="pr"><button class="btn ghost sm" id="tCopy">Sao chép chữ Trung</button><a class="btn ghost sm" target="_blank" rel="noopener" href="https://translate.google.com/?sl=zh-CN&tl=vi&op=translate&text=${encodeURIComponent(zh.slice(0, 4500))}">Mở Google Dịch ↗</a></div>
      <textarea id="tIn" rows="6" placeholder="Dán tiếng Việt vào đây, mỗi dòng một câu">${esc(rows.map(s => s.vi || '').join('\n'))}</textarea><button class="btn" id="tApply">Áp dụng</button>`);
  }
  const xctl = {};
  async function runExport() {
    if (busy) return; busy = true; pause();
    const xa = new AudioContext(), bar = $('#xBar'), msg = $('#xMsg'), btn = $('#xRun'), cn = $('#xCancel');
    btn.disabled = true; cn.hidden = false; bar.hidden = false; msg.textContent = 'Đang chuẩn bị âm thanh...';
    try {
      const out = await exportVideo(P, url, xa, p => { bar.firstChild.style.width = p * 100 + '%'; msg.textContent = `Đang quay video... ${Math.round(p * 100)}%`; }, xctl);
      if (!out) { msg.textContent = 'Đã huỷ.'; return; }
      await Store.putFile(P.id + '-out', out.blob); P.export = { at: Date.now(), type: out.type, W: out.W, H: out.H, size: out.blob.size }; P.status = 'xuat'; await Store.put(P);
      msg.textContent = 'Xuất xong. Xem lại bên dưới rồi tải về máy.'; showOut(); toast('Đã xuất video');
    } catch (err) { console.warn(err); msg.textContent = 'Lỗi khi xuất: ' + (err.message || err); }
    finally { busy = false; xa.close(); xctl.cancel = null; const b2 = $('#xRun'); if (b2) b2.disabled = false; const c2 = $('#xCancel'); if (c2) c2.hidden = true; const bb = $('#xBar'); if (bb) bb.hidden = true; }
  }

  cleanup = () => { stopRec(); if (tryAudio) tryAudio.pause(); playing = false; cancelAnimationFrame(raf); stopAudio(); if (ac) ac.close(); if (xctl.cancel) xctl.cancel(); V.pause(); V.remove(); document.removeEventListener('keydown', onKey); clearTimeout(saveT); Store.put(P); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  size(); render(); timeline();
  await once(V, 'loadeddata').catch(() => toast('Trình duyệt không phát được video này. Thử Chrome, hoặc đổi video sang mp4 (H.264).'));
  draw(); head(); mixdown(P).catch(() => {});
}

// Trang khác (vd Video viral) đưa một file video thẳng vào Studio: tạo dự án mới rồi mở trình chỉnh sửa
window.videoAddFile = addVideo;
// Trang Đăng bài lấy các video đã xuất từ đây
window.videoExports = async () => (await Store.all().catch(() => [])).filter(p => p.export).sort((a, b) => b.export.at - a.export.at)
  .map(p => ({ id: p.id, name: p.name, thumb: p.thumb, dur: p.dur, at: p.export.at, subs: p.subs.slice().sort((a, b) => a.s - b.s).map(s => (s.vi || '').trim()).filter(Boolean).join(' ') }));
window.videoExportFile = id => Store.file(id + '-out');
window.renderVideo = (h, kit) => {
  K = kit; if (cleanup) { const c = cleanup; cleanup = null; c(); }
  const id = h.slice('admin-video-'.length);
  if (h === 'admin-video' || !id) list(); else editor(id);
};
addEventListener('hashchange', () => { if (cleanup && !location.hash.startsWith('#admin-video-')) { const c = cleanup; cleanup = null; c(); } });
})();
