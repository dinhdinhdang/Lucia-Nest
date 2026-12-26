// Supabase Edge Function "social": kết nối tài khoản và đăng bài lên Facebook, Instagram, Threads, Pinterest, TikTok, YouTube.
// Cần chạy supabase/social.sql trước. Khi tạo hàm trên Supabase phải TẮT "Verify JWT" (đồng hồ hẹn giờ gọi vào không có phiên đăng nhập);
// hàm tự kiểm tra mọi lượt gọi: hoặc là admin đã đăng nhập, hoặc có mã bí mật của đồng hồ.
// Token của các trang nằm trong bảng social_accounts, không bao giờ trả về trình duyệt.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Obj = Record<string, any>;
type Platform = "facebook" | "instagram" | "threads" | "pinterest" | "tiktok" | "youtube" | "shopee"; // shopee: Shopee không mở API cho người chỉ làm affiliate, bạn tự đăng trong app
const PLATFORMS: Platform[] = ["facebook", "instagram", "threads", "pinterest", "tiktok", "youtube"];
const FB = "https://graph.facebook.com/v26.0";
const IG_LOGIN = "https://graph.instagram.com/v26.0"; // Instagram kết nối riêng; kết nối qua fanpage thì dùng FB
const TH = "https://graph.threads.com/v1.0";
const PIN = "https://api.pinterest.com/v5";
const TT = "https://open.tiktokapis.com/v2";
const DAY = 86400_000;

// ---------- gọi API ----------
// status 0 = mất kết nối. Không đưa URL vào thông báo lỗi vì URL có thể chứa token.
class ApiError extends Error {
  constructor(public host: string, public status: number, msg: string) { super(msg); }
  get unsure() { return this.status === 0 || this.status >= 500; } // không biết trang kia đã nhận hay chưa
}
class Stop extends Error {} // lỗi do nội dung/cài đặt, thử lại cũng vậy

// Không dùng lại kết nối cũ: khi kết nối cũ bị ngắt, Deno tự gửi lại yêu cầu, có thể làm bài bị đăng hai lần.
let client: unknown;
try { client = (Deno as any).createHttpClient?.({ poolMaxIdlePerHost: 0 }); } catch { /* máy chủ không hỗ trợ thì dùng mặc định */ }
async function send(url: string, init: RequestInit = {}, timeout = 60_000): Promise<Response> {
  const host = new URL(url).host;
  try { return await fetch(url, { ...init, ...(client ? { client } : {}), signal: AbortSignal.timeout(timeout) } as RequestInit); } catch { throw new ApiError(host, 0, `Mất kết nối tới ${host}`); }
}
function errText(j: any, status: number): string {
  const e = j?.error;
  return String((typeof e === "object" && (e.error_user_msg || e.message)) || j?.error_message || j?.error_description || j?.message || (typeof e === "string" && e) || `HTTP ${status}`).slice(0, 400);
}
async function call(url: string, init: RequestInit = {}, timeout?: number): Promise<any> {
  const r = await send(url, init, timeout), t = await r.text();
  let j: any = null;
  try { j = t ? JSON.parse(t) : {}; } catch { /* không phải JSON */ }
  // TikTok trả error.code = "ok" khi thành công, có khi báo lỗi với HTTP 200
  if (!r.ok || (j?.error?.code && j.error.code !== "ok") || (typeof j?.error === "string" && j.error)) {
    const code = typeof j?.error === "object" && typeof j.error?.code === "string" ? j.error.code + ": " : "";
    throw new ApiError(new URL(url).host, r.ok ? 400 : r.status, code + errText(j, r.status));
  }
  if (j === null) throw new ApiError(new URL(url).host, r.status, "Phản hồi không đọc được");
  return j;
}
const form = (o: Obj) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]));
// Ghi rõ Content-Type: nếu để fetch tự điền thì có thêm ";charset=UTF-8", TikTok có thể báo "request parameters are malformed"
const postForm = (url: string, o: Obj, headers: Obj = {}, timeout?: number) =>
  call(url, { method: "POST", body: form(o).toString(), headers: { "Content-Type": "application/x-www-form-urlencoded", ...headers } }, timeout);
const postJson = (url: string, o: unknown, token: string) =>
  call(url, { method: "POST", body: JSON.stringify(o), headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8" } });
const get = (url: string, q: Obj = {}, token = "") => call(url + (Object.keys(q).length ? "?" + form(q) : ""), token ? { headers: { Authorization: "Bearer " + token } } : {});

// ---------- cơ sở dữ liệu và Storage (quyền máy chủ) ----------
const SB = Deno.env.get("SUPABASE_URL")!;
function serviceKey(): string {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"), v = k.default || Object.values(k)[0]; if (v) return String(v); } catch { /* dùng khoá cũ */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
const sbHeaders = () => { const k = serviceKey(); return { apikey: k, Authorization: "Bearer " + k, "Content-Type": "application/json" }; };
async function db(path: string, init: RequestInit = {}): Promise<any> {
  const r = await send(SB + path, { ...init, headers: { ...sbHeaders(), ...(init.headers as Obj || {}) } }), t = await r.text();
  if (!r.ok) throw new Error("db: " + t.slice(0, 300));
  return t ? JSON.parse(t) : null;
}
const eq = encodeURIComponent;
const upsert = (table: string, row: Obj) => db(`/rest/v1/${table}`, { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(row) });
const patch = (table: string, where: string, row: Obj) => db(`/rest/v1/${table}?${where}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });
const rpc = (fn: string, args: Obj = {}) => db(`/rest/v1/rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
const conf = async (key: string) => (await db(`/rest/v1/social_config?key=eq.${eq(key)}&select=value`))?.[0]?.value;
const setConf = (key: string, value: unknown) => upsert("social_config", { key, value });
async function signed(path: string): Promise<string> { // link tạm 1 ngày để Instagram, Threads, Pinterest tự tải file
  const j = await db(`/storage/v1/object/sign/social/${path}`, { method: "POST", body: JSON.stringify({ expiresIn: 86400 }) });
  return SB + "/storage/v1" + j.signedURL;
}
async function fileBytes(path: string): Promise<ArrayBuffer> {
  const r = await send(`${SB}/storage/v1/object/social/${path}`, { headers: sbHeaders() });
  if (!r.ok) throw new Stop("Không tìm thấy file video trên máy chủ. Hãy soạn lại bài và chọn lại video.");
  return await r.arrayBuffer();
}

// ---------- tài khoản ----------
type Account = { platform: Platform; account_id: string | null; name: string; avatar: string | null; secret: Obj; expires_at: string | null; refresh_at: string | null; error: string | null };
const account = async (p: Platform): Promise<Account | null> => (await db(`/rest/v1/social_accounts?platform=eq.${p}`))?.[0] || null;
const app = async (p: Platform): Promise<{ id: string; secret: string }> => {
  const a = await conf("app:" + p);
  if (!a?.id || !a?.secret) throw new Stop("Chưa điền ID và mã bí mật của app");
  return a;
};
const at = (sec: unknown) => Number(sec) > 0 ? new Date(Date.now() + Number(sec) * 1000).toISOString() : null;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

const SCOPES: Record<Platform, string> = {
  shopee: "",
  facebook: "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish",
  instagram: "instagram_business_basic,instagram_business_content_publish",
  threads: "threads_basic,threads_content_publish",
  pinterest: "user_accounts:read,boards:read,boards:write,pins:read,pins:write",
  tiktok: "user.info.basic,video.upload",
  youtube: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
};
async function authUrl(p: Platform, redirect_uri: string, state: string): Promise<string> {
  const { id } = await app(p), base = { redirect_uri, state, response_type: "code", scope: SCOPES[p] };
  if (p === "facebook") return "https://www.facebook.com/v26.0/dialog/oauth?" + form({ client_id: id, ...base });
  if (p === "instagram") return "https://www.instagram.com/oauth/authorize?" + form({ client_id: id, ...base });
  if (p === "threads") return "https://threads.com/oauth/authorize?" + form({ client_id: id, ...base });
  if (p === "pinterest") return "https://www.pinterest.com/oauth/?" + form({ client_id: id, ...base });
  if (p === "tiktok") return "https://www.tiktok.com/v2/auth/authorize/?" + form({ client_key: id, ...base });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + form({ client_id: id, ...base, access_type: "offline", prompt: "consent" });
}
const pinAuth = (a: { id: string; secret: string }) => ({ Authorization: "Basic " + btoa(a.id + ":" + a.secret) });

// Đổi mã đăng nhập lấy token, rồi lưu tài khoản
async function finishAuth(p: Platform, code: string, redirect_uri: string) {
  const a = await app(p), std = { client_id: a.id, client_secret: a.secret, grant_type: "authorization_code", redirect_uri, code };
  if (p === "facebook") {
    const s = await postForm(`${FB}/oauth/access_token`, { client_id: a.id, client_secret: a.secret, redirect_uri, code });
    const l = await postForm(`${FB}/oauth/access_token`, { grant_type: "fb_exchange_token", client_id: a.id, client_secret: a.secret, fb_exchange_token: s.access_token });
    const fields = "id,name,access_token,picture{url}", list: Obj[] = (await get(`${FB}/me/accounts`, { fields, limit: 100, access_token: l.access_token })).data || [];
    // Fanpage nằm trong trang quản lý tài sản doanh nghiệp không có trong me/accounts: lấy id từ quyền vừa cấp (chỉ có khi chọn từng Trang) rồi hỏi riêng
    const dbg = await get(`${FB}/debug_token`, { input_token: l.access_token, access_token: `${a.id}|${a.secret}` }).catch((e) => { console.error("debug_token", String((e as Error).message)); return {}; });
    const ids = new Set<string>((dbg.data?.granular_scopes || []).filter((x: Obj) => String(x.scope).startsWith("pages_")).flatMap((x: Obj) => (x.target_ids || []).map(String)));
    for (const x of list) ids.delete(String(x.id));
    list.push(...(await Promise.all([...ids].map((id) => get(`${FB}/${id}`, { fields, access_token: l.access_token }).catch((e) => { console.error("page", id, String((e as Error).message)); return null; })))).filter((x) => x));
    const pages = list.filter((x: Obj) => x.access_token).map((x: Obj) => ({ id: x.id, name: x.name, token: x.access_token, avatar: x.picture?.data?.url || null }));
    if (!pages.length) throw new Stop("Không thấy fanpage nào. Khi Facebook hỏi, hãy chọn đúng fanpage và cho phép hết các quyền");
    const old = (await account(p))?.account_id, g = pages.length === 1 ? pages[0] : pages.find((x: Obj) => x.id === old); // kết nối lại thì giữ fanpage đang dùng
    if (g) return savePage(g, pages);
    await findIg(pages); return save(p, { account_id: null, name: "", avatar: null, secret: { pages } });
  }
  if (p === "instagram") {
    const s = await postForm("https://api.instagram.com/oauth/access_token", std), one = s.data?.[0] || s;
    const l = await get("https://graph.instagram.com/access_token", { grant_type: "ig_exchange_token", client_secret: a.secret, access_token: one.access_token });
    return saveToken(p, l.access_token, l.expires_in);
  }
  if (p === "threads") {
    const s = await postForm("https://graph.threads.com/oauth/access_token", std);
    const l = await get("https://graph.threads.com/access_token", { grant_type: "th_exchange_token", client_secret: a.secret, access_token: s.access_token });
    return saveToken(p, l.access_token, l.expires_in);
  }
  if (p === "pinterest") {
    const t = await postForm(`${PIN}/oauth/token`, { grant_type: "authorization_code", code, redirect_uri }, pinAuth(a));
    const me = await get(`${PIN}/user_account`, {}, t.access_token);
    return save(p, { account_id: me.id || me.username, name: me.username || "", avatar: me.profile_image || null, secret: { token: t.access_token, refresh: t.refresh_token }, expires_at: at(t.expires_in), refresh_at: inDays(20) });
  }
  if (p === "tiktok") {
    const t = await postForm(`${TT}/oauth/token/`, { client_key: a.id, client_secret: a.secret, grant_type: "authorization_code", code, redirect_uri });
    if (!String(t.scope || "").includes("video.upload")) throw new Stop("Bạn chưa cho phép quyền tải video lên (video.upload)");
    const me = (await get(`${TT}/user/info/`, { fields: "open_id,avatar_url,display_name" }, t.access_token)).data?.user || {};
    return save(p, { account_id: t.open_id, name: me.display_name || "TikTok", avatar: me.avatar_url || null, secret: { token: t.access_token, refresh: t.refresh_token }, expires_at: at(t.expires_in) });
  }
  const t = await postForm("https://oauth2.googleapis.com/token", std);
  if (!t.refresh_token) throw new Stop("Google không cấp quyền lâu dài. Hãy bấm Kết nối lại");
  if (!String(t.scope || "").includes("youtube.upload")) throw new Stop("Bạn chưa tick cho phép quyền tải video lên YouTube");
  const ch = (await get("https://www.googleapis.com/youtube/v3/channels", { part: "snippet", mine: "true" }, t.access_token)).items?.[0];
  if (!ch) throw new Stop("Tài khoản Google này chưa có kênh YouTube");
  return save(p, { account_id: ch.id, name: ch.snippet.title, avatar: ch.snippet.thumbnails?.default?.url || null, secret: { token: t.access_token, refresh: t.refresh_token }, expires_at: at(t.expires_in) });
}
const save = (platform: Platform, row: Obj) => upsert("social_accounts", { platform, expires_at: null, refresh_at: null, error: null, updated_at: new Date().toISOString(), ...row });
// Tìm Instagram liên kết với từng fanpage, ghi vào page.ig
const findIg = (pages: Obj[]) => Promise.all(pages.map(async (g) => {
  try {
    const x = (await get(`${FB}/${g.id}`, { fields: "instagram_business_account{id,username,profile_picture_url}", access_token: g.token })).instagram_business_account;
    g.ig = x ? { id: String(x.id), name: x.username || "", avatar: x.profile_picture_url || null } : null;
  } catch (e) { console.error("instagram", String((e as Error).message)); } // lỗi tạm thời thì giữ kết quả lần trước
}));
const saveIg = (g: Obj) => save("instagram", { account_id: g.ig.id, name: g.ig.name, avatar: g.ig.avatar, secret: { token: g.token, fb: true } });
async function savePage(g: Obj, pages: Obj[]) {
  await findIg(pages);
  await save("facebook", { account_id: g.id, name: g.name, avatar: g.avatar, secret: { token: g.token, pages } });
  // Instagram đăng bằng token của fanpage mà nó liên kết (không hết hạn). Fanpage đang chọn có Instagram thì dùng luôn;
  // không có thì giữ Instagram bạn đã chọn ở fanpage khác, miễn là còn quyền.
  const now = await account("instagram"), from = g.ig ? g : now?.secret.fb ? pages.find((x) => x.ig?.id === now.account_id) : null;
  if (from) await saveIg(from);
  else if (now?.secret.fb) await db("/rest/v1/social_accounts?platform=eq.instagram", { method: "DELETE" });
}
// Instagram, Threads: token 60 ngày, dùng cho cả đăng nhập và dán token
async function saveToken(p: Platform, token: string, expires?: number) {
  const me = p === "instagram"
    ? await get(`${IG_LOGIN}/me`, { fields: "user_id,username,profile_picture_url", access_token: token })
    : await get(`${TH}/me`, { fields: "id,username,threads_profile_picture_url", access_token: token });
  const one = me.data?.[0] || me;
  return save(p, { account_id: String(one.user_id || one.id), name: one.username || "", avatar: one.profile_picture_url || one.threads_profile_picture_url || null, secret: { token }, expires_at: at(expires || 60 * 86400), refresh_at: inDays(25) });
}
// Gia hạn token; trả về tài khoản với token mới
async function refresh(acc: Account): Promise<Account> {
  const p = acc.platform, s = acc.secret;
  let row: Obj;
  if (p === "instagram" || p === "threads") {
    const t = p === "instagram"
      ? await get("https://graph.instagram.com/refresh_access_token", { grant_type: "ig_refresh_token", access_token: s.token })
      : await get("https://graph.threads.com/refresh_access_token", { grant_type: "th_refresh_token", access_token: s.token });
    row = { secret: { token: t.access_token }, expires_at: at(t.expires_in || 60 * 86400), refresh_at: inDays(25) };
  } else if (p === "pinterest") {
    const t = await postForm(`${PIN}/oauth/token`, { grant_type: "refresh_token", refresh_token: s.refresh }, pinAuth(await app(p)));
    row = { secret: { token: t.access_token, refresh: t.refresh_token || s.refresh }, expires_at: at(t.expires_in), refresh_at: inDays(20) };
  } else if (p === "tiktok") {
    const a = await app(p), t = await postForm(`${TT}/oauth/token/`, { client_key: a.id, client_secret: a.secret, grant_type: "refresh_token", refresh_token: s.refresh });
    row = { secret: { token: t.access_token, refresh: t.refresh_token || s.refresh }, expires_at: at(t.expires_in) };
  } else if (p === "youtube") {
    const a = await app(p), t = await postForm("https://oauth2.googleapis.com/token", { client_id: a.id, client_secret: a.secret, grant_type: "refresh_token", refresh_token: s.refresh });
    row = { secret: { token: t.access_token, refresh: s.refresh }, expires_at: at(t.expires_in) };
  } else return acc;
  await patch("social_accounts", "platform=eq." + p, { ...row, error: null, updated_at: new Date().toISOString() });
  return { ...acc, ...row } as Account;
}
async function ready(p: Platform): Promise<Account> {
  let acc = await account(p);
  if (!acc?.account_id || !acc.secret.token) throw new Stop("Chưa kết nối tài khoản. Vào Đăng bài → Kết nối");
  if (acc.expires_at && Date.parse(acc.expires_at) < Date.now() + 10 * 60_000) {
    try { acc = await refresh(acc); } catch (e) {
      if (e instanceof ApiError && (e.unsure || e.status === 429)) throw e;
      await patch("social_accounts", "platform=eq." + p, { error: "Phiên kết nối đã hết hạn" });
      throw new Stop("Phiên kết nối đã hết hạn. Vào Đăng bài → Kết nối và bấm kết nối lại");
    }
  }
  return acc;
}

// ---------- đăng bài: mỗi trang đi từng bước, nhớ bước đang làm dở trong state ----------
type Post = { id: string; name: string; content: Obj; media: { path: string; type: "image" | "video"; w: number; h: number; dur: number; size: number; cover?: string }[]; options: Obj };
type Ctx = { post: Post; acc: Account; st: Obj; text: string; tags: string[]; title: string; bytes: () => Promise<ArrayBuffer>; commit: <T>(f: () => Promise<T>) => Promise<T> };
type Step = { done: true; url?: string | null; note?: string; app?: boolean } | { wait: number };
const clean = (s: unknown) => String(s || "").replace(/^#+/, "").trim();

const RUN: Record<Platform, (c: Ctx) => Promise<Step>> = {
  async facebook({ post, acc, st, text, bytes, commit }) {
    const id = acc.account_id!, access_token = acc.secret.token, m = post.media, v = m[0]?.type === "video" ? m[0] : null;
    if (!m.length) { const r = await commit(() => postForm(`${FB}/${id}/feed`, { message: text, link: post.options.link, access_token })); return { done: true, url: "https://www.facebook.com/" + r.id }; }
    if (!v) {
      if (m.length === 1) { const url = await signed(m[0].path), r = await commit(() => postForm(`${FB}/${id}/photos`, { url, caption: text, access_token })); return { done: true, url: "https://www.facebook.com/" + (r.post_id || r.id) }; }
      const ids: string[] = [];
      for (const x of m) ids.push((await postForm(`${FB}/${id}/photos`, { url: await signed(x.path), published: "false", access_token })).id);
      const r = await commit(() => postForm(`${FB}/${id}/feed`, { message: text, access_token, ...Object.fromEntries(ids.map((x, i) => [`attached_media[${i}]`, { media_fbid: x }])) }));
      return { done: true, url: "https://www.facebook.com/" + r.id };
    }
    if (!st.video) {
      // Reel: video dọc 9:16, 3–90 giây. Còn lại đăng dạng video thường.
      const reel = Math.abs(v.w / v.h - 9 / 16) < 0.02 && v.dur >= 3 && v.dur <= 90;
      if (!reel) {
        const file_url = await signed(v.path), r = await commit(() => postForm(`${FB}/${id}/videos`, { file_url, description: text, access_token }, {}, 120_000));
        st.video = r.id; st.url = "https://www.facebook.com/" + r.id; return { wait: 20 };
      }
      const s = await postForm(`${FB}/${id}/video_reels`, { upload_phase: "start", access_token }), b = await bytes();
      await call(`https://rupload.facebook.com/video-upload/v26.0/${s.video_id}`, { method: "POST", headers: { Authorization: "OAuth " + access_token, offset: "0", file_size: String(b.byteLength) }, body: b }, 120_000);
      await commit(() => postForm(`${FB}/${id}/video_reels`, { upload_phase: "finish", video_id: s.video_id, video_state: "PUBLISHED", description: text, access_token }));
      st.video = s.video_id; st.url = "https://www.facebook.com/reel/" + s.video_id; return { wait: 20 };
    }
    const s = (await get(`${FB}/${st.video}`, { fields: "status", access_token })).status || {};
    if (s.video_status === "error" || s.processing_phase?.status === "error") throw new Stop("Facebook không xử lý được video: " + (s.processing_phase?.errors?.[0]?.message || s.processing_phase?.error?.message || "lỗi định dạng"));
    if (s.video_status === "ready" || s.publishing_phase?.status === "complete") return { done: true, url: st.url };
    return { wait: 30 };
  },

  async instagram({ post, acc, st, text, commit }) {
    const id = acc.account_id!, access_token = acc.secret.token, m = post.media, IG = acc.secret.fb ? FB : IG_LOGIN;
    if (!m.length) throw new Stop("Instagram cần ít nhất 1 ảnh hoặc video");
    if (!st.container) {
      if (m[0].type === "video") st.container = (await postForm(`${IG}/${id}/media`, { media_type: "REELS", video_url: await signed(m[0].path), caption: text, share_to_feed: "true", access_token })).id;
      else if (m.length === 1) st.container = (await postForm(`${IG}/${id}/media`, { image_url: await signed(m[0].path), caption: text, access_token })).id;
      else {
        const kids: string[] = [];
        for (const x of m) kids.push((await postForm(`${IG}/${id}/media`, { image_url: await signed(x.path), is_carousel_item: "true", access_token })).id);
        st.container = (await postForm(`${IG}/${id}/media`, { media_type: "CAROUSEL", children: kids.join(","), caption: text, access_token })).id;
      }
      return { wait: m[0].type === "video" ? 20 : 5 };
    }
    const s = await get(`${IG}/${st.container}`, { fields: "status_code,status", access_token });
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Stop("Instagram không nhận file: " + (s.status || s.status_code));
    if (s.status_code !== "FINISHED") return { wait: 20 };
    const r = await commit(() => postForm(`${IG}/${id}/media_publish`, { creation_id: st.container, access_token }));
    return { done: true, url: await get(`${IG}/${r.id}`, { fields: "permalink", access_token }).then((x) => x.permalink).catch(() => null) };
  },

  async threads({ post, acc, st, text, tags, commit }) {
    const id = acc.account_id!, access_token = acc.secret.token, m = post.media;
    if (!st.container) {
      const topic_tag = clean(tags[0]).replace(/[.&]/g, "").slice(0, 50), base = { text, topic_tag, access_token };
      const src = async (x: Post["media"][0]) => x.type === "video" ? { media_type: "VIDEO", video_url: await signed(x.path) } : { media_type: "IMAGE", image_url: await signed(x.path) };
      if (m.length > 1) {
        const kids: string[] = [];
        for (const x of m) kids.push((await postForm(`${TH}/${id}/threads`, { ...await src(x), is_carousel_item: "true", access_token })).id);
        st.container = (await postForm(`${TH}/${id}/threads`, { media_type: "CAROUSEL", children: kids.join(","), ...base })).id;
      } else st.container = (await postForm(`${TH}/${id}/threads`, { ...(m.length ? await src(m[0]) : { media_type: "TEXT" }), ...base })).id;
      return { wait: m[0]?.type === "video" ? 30 : 5 };
    }
    const s = await get(`${TH}/${st.container}`, { fields: "status,error_message", access_token });
    if (s.status === "ERROR" || s.status === "EXPIRED") throw new Stop("Threads không nhận file: " + (s.error_message || s.status));
    if (s.status !== "FINISHED") return { wait: 20 };
    const r = await commit(() => postForm(`${TH}/${id}/threads_publish`, { creation_id: st.container, access_token }));
    return { done: true, url: await get(`${TH}/${r.id}`, { fields: "permalink", access_token }).then((x) => x.permalink).catch(() => null) };
  },

  async pinterest({ post, acc, st, text, title, bytes, commit }) {
    const token = acc.secret.token, m = post.media, board_id = post.options.board;
    if (!board_id) throw new Stop("Chưa chọn bảng Pinterest");
    if (!m.length) throw new Stop("Pinterest cần ảnh hoặc video");
    let media_source: Obj;
    if (m[0].type === "video") {
      if (!m[0].cover) throw new Stop("Thiếu ảnh bìa cho video Pinterest. Hãy soạn lại bài");
      if (!st.media) {
        const u = await postJson(`${PIN}/media`, { media_type: "video" }, token), f = new FormData();
        for (const [k, v] of Object.entries(u.upload_parameters || {})) f.append(k, String(v));
        f.append("file", new Blob([await bytes()], { type: "video/mp4" }), "video.mp4");
        const r = await send(u.upload_url, { method: "POST", body: f }, 120_000); await r.body?.cancel();
        if (!r.ok) throw new ApiError("pinterest", r.status, "Không tải được video lên Pinterest (" + r.status + ")");
        st.media = u.media_id; return { wait: 15 };
      }
      const s = await get(`${PIN}/media/${st.media}`, {}, token);
      if (s.status === "failed") throw new Stop("Pinterest không xử lý được video");
      if (s.status !== "succeeded") return { wait: 20 };
      media_source = { source_type: "video_id", media_id: st.media, cover_image_url: await signed(m[0].cover) };
    } else if (m.length === 1) media_source = { source_type: "image_url", url: await signed(m[0].path) };
    else media_source = { source_type: "multiple_image_urls", items: await Promise.all(m.slice(0, 5).map(async (x) => ({ url: await signed(x.path) }))) };
    const body: Obj = { board_id, title: title.slice(0, 100), description: text.slice(0, 500), media_source };
    if (post.options.link) body.link = post.options.link;
    const r = await commit(() => postJson(`${PIN}/pins`, body, token));
    return { done: true, url: `https://www.pinterest.com/pin/${r.id}/` };
  },

  // TikTok chỉ cho app nội bộ gửi video vào hộp thư ứng dụng (bản nháp), chủ shop mở TikTok bấm đăng.
  async tiktok({ post, acc, st, bytes }) {
    const token = acc.secret.token, v = post.media[0];
    if (v?.type !== "video") throw new Stop("TikTok chỉ nhận video qua cách này");
    if (!st.publish) {
      const b = await bytes(), n = b.byteLength;
      const r = await postJson(`${TT}/post/publish/inbox/video/init/`, { source_info: { source: "FILE_UPLOAD", video_size: n, chunk_size: n, total_chunk_count: 1 } }, token);
      const u = await send(r.data.upload_url, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Range": `bytes 0-${n - 1}/${n}` }, body: b }, 120_000); await u.body?.cancel();
      if (!u.ok) throw new ApiError("tiktok", u.status, "Không tải được video lên TikTok (" + u.status + ")");
      st.publish = r.data.publish_id; return { wait: 15 };
    }
    const s = (await postJson(`${TT}/post/publish/status/fetch/`, { publish_id: st.publish }, token)).data || {};
    if (s.status === "FAILED") throw new Stop("TikTok từ chối video: " + (s.fail_reason || "không rõ lý do"));
    if (s.status === "SEND_TO_USER_INBOX" || s.status === "PUBLISH_COMPLETE") return { done: true, app: s.status !== "PUBLISH_COMPLETE", note: "Video đã vào hộp thư TikTok. Mở app TikTok, vào Hộp thư, dán nội dung, gắn giỏ hàng (Thêm liên kết → Sản phẩm) rồi bấm Đăng" };
    return { wait: 20 };
  },

  async youtube({ post, acc, text, tags, title, bytes, commit }) {
    const v = post.media[0], token = acc.secret.token;
    if (v?.type !== "video") throw new Stop("YouTube chỉ nhận video");
    const no = (s: string) => s.replace(/[<>]/g, ""), b = await bytes(), privacyStatus = ["public", "unlisted", "private"].includes(post.options.privacy) ? post.options.privacy : "public";
    const r = await send("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(b.byteLength) },
      body: JSON.stringify({ snippet: { title: no(title).slice(0, 100) || "Video", description: no(text).slice(0, 2500), tags: tags.map(clean).filter(Boolean).slice(0, 15), categoryId: "26" }, status: { privacyStatus, selfDeclaredMadeForKids: false } }),
    });
    const loc = r.headers.get("location"), t = await r.text();
    if (!r.ok || !loc) { let j = null; try { j = JSON.parse(t); } catch { /* bỏ qua */ } throw new ApiError("youtube", r.status, errText(j, r.status)); }
    const x = await commit(() => call(loc, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: b }, 120_000));
    const got = x.status?.privacyStatus;
    return { done: true, url: "https://youtu.be/" + x.id, note: got && got !== privacyStatus ? `YouTube đang để video ở chế độ "${got}". Vào YouTube Studio để đổi` : undefined };
  },

  // Tới giờ thì chuyển sang "chờ bạn bấm đăng"; video và nội dung lấy ở mục Lịch và bài đã đăng
  async shopee({ post }) {
    if (post.media[0]?.type !== "video") throw new Stop("Shopee Video chỉ nhận video");
    return { done: true, app: true, note: "Tải video về điện thoại, mở app Shopee, vào mục Video để đăng, dán nội dung và gắn sản phẩm" };
  },
};

const UNSURE = "Mất kết nối đúng lúc bấm đăng nên không chắc bài đã lên chưa. Hãy mở trang kiểm tra trước, chưa thấy bài thì bấm Thử lại";
async function runTarget(t: Obj, post: Post, bytes: () => Promise<ArrayBuffer>) {
  const p = t.platform as Platform, where = `post_id=eq.${t.post_id}&platform=eq.${p}`, st: Obj = { ...(t.state || {}) };
  const put = (row: Obj) => patch("social_targets", where, { ...row, updated_at: new Date().toISOString() });
  const finish = (row: Obj) => put({ locked_until: null, ...row });
  if (st.committing) return finish({ status: "loi", error: UNSURE }); // lần trước dừng giữa chừng ở bước đăng
  const c = post.content?.[p] || {}, tags: string[] = (c.tags || []).map(clean).filter(Boolean);
  const text = String(c.text || "").trim() + (tags.length && p !== "threads" ? "\n\n" + tags.map((x) => "#" + x.replace(/\s+/g, "")).join(" ") : "");
  // Đánh dấu trước bước không quay lại được, để không bao giờ tự đăng trùng
  const commit = async <T>(f: () => Promise<T>): Promise<T> => {
    await put({ state: { ...st, committing: true } });
    try { return await f(); } catch (e) { // thành công thì giữ dấu cho tới khi finish() ghi kết quả
      if (e instanceof ApiError && e.unsure) throw new Stop(UNSURE);
      throw e;
    }
  };
  try {
    const r = await RUN[p]({ post, acc: p === "shopee" ? {} as Account : await ready(p), st, text, tags, title: String(c.title || post.name || "").trim(), bytes, commit });
    if ("done" in r) return await finish({ status: r.app ? "can_app" : "xong", url: r.url || null, note: r.note || null, error: null, state: st });
    st.waits = (st.waits || 0) + 1;
    if (st.waits > 60) return await finish({ status: "loi", error: "Trang xử lý video quá lâu. Hãy mở trang kiểm tra rồi thử lại", state: {} });
    return await finish({ status: "chay", state: st, next_at: at(r.wait) });
  } catch (e) {
    console.error(p, String((e as Error).message || e));
    const again = !(e instanceof Stop) && (!(e instanceof ApiError) || e.unsure || e.status === 429) && t.tries < 3;
    if (again) return await finish({ status: "chay", state: st, tries: t.tries + 1, next_at: at(60 * (t.tries + 1)), note: "Tạm lỗi, sẽ tự thử lại" });
    return await finish({ status: "loi", error: String((e as Error).message || e).slice(0, 500), state: {}, note: null });
  }
}
// Chỉ nhận việc mới trong 60 giây đầu: gói miễn phí tắt hàm sau 150 giây, phải chừa đủ giờ cho một lần tải video đang dở.
// Phần còn lại đồng hồ gọi lại ở phút sau.
async function work(postId: string | null) {
  const end = Date.now() + 60_000;
  while (Date.now() < end) {
    const list = await rpc("social_claim", { p_post: postId });
    if (!list?.length) {
      if (!postId) return;
      const next = (await db(`/rest/v1/social_targets?post_id=eq.${postId}&status=in.(cho,chay)&select=next_at&order=next_at&limit=1`))?.[0];
      if (!next) return;
      const ms = Math.max(2000, Date.parse(next.next_at) - Date.now());
      if (Date.now() + ms > end) return;
      await new Promise((ok) => setTimeout(ok, ms)); continue;
    }
    const post = (await db(`/rest/v1/social_posts?id=eq.${list[0].post_id}`))[0] as Post;
    let buf: Promise<ArrayBuffer> | null = null; // chỉ tải video về một lần cho mọi trang
    const bytes = () => buf ||= fileBytes(post.media[0].path);
    for (const t of list) {
      if (Date.now() > end) await patch("social_targets", `post_id=eq.${t.post_id}&platform=eq.${t.platform}`, { locked_until: null });
      else await runTarget(t, post, bytes);
    }
  }
}
async function chores() {
  for (const a of (await db(`/rest/v1/social_accounts?refresh_at=lte.${eq(new Date().toISOString())}`)) || []) {
    try { await refresh(a); } catch (e) {
      const late = a.expires_at && Date.parse(a.expires_at) < Date.now();
      await patch("social_accounts", "platform=eq." + a.platform, { refresh_at: late ? null : inDays(1), error: late ? "Phiên kết nối đã hết hạn" : null });
      console.error("refresh", a.platform, String((e as Error).message));
    }
  }
  for (const p of (await rpc("social_purgeable")) || []) {
    const prefixes = p.media.flatMap((m: Obj) => [m.path, m.cover]).filter(Boolean);
    await db("/storage/v1/object/social", { method: "DELETE", body: JSON.stringify({ prefixes }) });
    await patch("social_posts", "id=eq." + p.id, { purged_at: new Date().toISOString() });
  }
}
function background(f: Promise<unknown>) {
  const g = f.catch((e) => console.error(String((e as Error).message || e)));
  (globalThis as any).EdgeRuntime?.waitUntil?.(g);
}

// ---------- ai được gọi ----------
async function isAdmin(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const key = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const r = await send(`${SB}/rest/v1/rpc/is_admin`, { method: "POST", headers: { apikey: key, Authorization: auth, "Content-Type": "application/json" }, body: "{}" });
  return r.ok && (await r.json()) === true;
}
// ---------- Shopee Affiliate ----------
const shopee = async () => { const c = (await conf("shopee")) || {}; return { aff_id: c.aff_id || "", app_id: c.app_id || "", has_secret: !!(c.app_id && c.secret) }; };
async function shopeeSearch(q: string) {
  const c = await conf("shopee");
  if (!c?.app_id || !c?.secret) throw new Stop("Chưa điền App ID và mã bí mật Shopee");
  const body = JSON.stringify({ query: `{productOfferV2(keyword:${JSON.stringify(q)},sortType:1,page:1,limit:20){nodes{productName imageUrl priceMin sales commissionRate offerLink}}}` });
  const ts = Math.floor(Date.now() / 1000), hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c.app_id + ts + body + c.secret));
  const sign = [...new Uint8Array(hash)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const j = await call("https://open-api.affiliate.shopee.vn/graphql", { method: "POST", body, headers: { "Content-Type": "application/json", Authorization: `SHA256 Credential=${c.app_id}, Timestamp=${ts}, Signature=${sign}` } }, 20_000);
  if (j.errors?.length) {
    const e = j.errors[0], code = Number(e.extensions?.code);
    throw new Stop(code === 10020 ? "Shopee báo sai App ID hoặc mã bí mật" : code === 10035 ? "Tài khoản này chưa được Shopee mở Open API" : code === 10030 ? "Tìm nhiều quá, chờ một lát rồi thử lại" : "Shopee: " + String(e.extensions?.message || e.message).slice(0, 200));
  }
  return (j.data?.productOfferV2?.nodes || []).filter((x: Obj) => /^https:\/\/([a-z-]+\.)*(shopee\.vn|shp\.ee|shope\.ee)\//.test(x.offerLink || "")).map((x: Obj) => ({ name: String(x.productName || ""), img: x.imageUrl || "", price: Number(x.priceMin) || 0, sales: Number(x.sales) || 0, rate: Number(x.commissionRate) || 0, link: x.offerLink }));
}
// Đồng hồ có chạy và có gọi vào được không
async function clockState(fnUrl: string): Promise<string> {
  const last = await conf("last_tick");
  if (!last || Date.now() - Date.parse(last) > 5 * 60_000) return "no_tick";
  const r = await send(fnUrl, { method: "POST", headers: { "Content-Type": "application/json", "x-cron-secret": await conf("cron_secret") }, body: '{"task":"ping"}' }, 10_000).catch(() => null);
  await r?.body?.cancel();
  return r?.ok ? "ok" : r?.status === 401 ? "verify_jwt" : "unreachable";
}
async function overview() {
  const [accs, cfg] = await Promise.all([db("/rest/v1/social_accounts"), db("/rest/v1/social_config?key=like.app:*")]);
  const pages: Obj[] = (accs as Account[]).find((x) => x.platform === "facebook")?.secret.pages || [];
  return PLATFORMS.map((platform) => {
    const a = (accs as Account[]).find((x) => x.platform === platform), c = (cfg as Obj[]).find((x) => x.key === "app:" + platform)?.value;
    return {
      platform, app_id: c?.id || "", has_secret: !!c?.secret, connected: !!a?.account_id, account_id: a?.account_id || null, name: a?.name || "", avatar: a?.avatar || null, error: a?.error || null,
      pages: platform === "facebook" ? pages.map((x) => ({ id: x.id, name: x.name })) : undefined,
      igs: platform === "instagram" ? pages.filter((x) => x.ig).map((x) => ({ id: x.ig.id, name: x.ig.name, page: x.name })) : undefined,
    };
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: Obj;
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  try {
    const cron = req.headers.get("x-cron-secret");
    if (cron) {
      if (cron !== (await conf("cron_secret"))) return json({ error: "forbidden" }, 403);
      if (b.task === "tick") background(chores().catch((e) => console.error(String(e))).then(() => work(null)));
      return json({ ok: true });
    }
    if (!(await isAdmin(req))) return json({ error: "not_admin" }, 403);
    const p = b.platform as Platform, fnUrl = `${SB}/functions/v1/social`;
    if (b.platform !== undefined && !PLATFORMS.includes(p)) return json({ error: "bad_platform" }, 400);
    switch (b.task) {
      case "accounts": {
        if ((await conf("fn_url")) !== fnUrl) await setConf("fn_url", fnUrl);
        const [accounts, clock, sp] = await Promise.all([overview(), b.clock ? clockState(fnUrl) : null, shopee()]);
        return json({ accounts, clock, shopee: sp });
      }
      case "save_app": {
        const old = (await conf("app:" + p)) || {}, id = String(b.id || "").trim(), secret = String(b.secret || "").trim() || (old.id === id ? old.secret : "");
        if (!id || !secret) throw new Stop("Điền đủ ID và mã bí mật của app");
        await setConf("app:" + p, { id, secret }); return json({ ok: true });
      }
      case "shopee_save": {
        const old = (await conf("shopee")) || {}, aff_id = String(b.aff_id || "").trim().replace(/^an_/, ""), app_id = String(b.app_id || "").trim();
        if (!/^\d{5,20}$/.test(aff_id)) throw new Stop("Affiliate ID là một dãy số, bạn xem lại nhé");
        const secret = app_id ? String(b.secret || "").trim() || (old.app_id === app_id ? old.secret : "") : "";
        if (app_id && !secret) throw new Stop("Điền thêm mã bí mật của app, hoặc để trống App ID");
        await setConf("shopee", { aff_id, app_id, secret }); return json({ shopee: await shopee() });
      }
      case "shopee_search": {
        const q = String(b.q || "").trim().slice(0, 120);
        if (!q) throw new Stop("Gõ tên sản phẩm trước nhé");
        return json({ items: await shopeeSearch(q) });
      }
      case "auth_url": return json({ url: await authUrl(p, String(b.redirect_uri), String(b.state)) });
      case "auth_finish": await finishAuth(p, String(b.code), String(b.redirect_uri)); return json({ ok: true });
      case "paste_token":
        if (p !== "instagram" && p !== "threads") throw new Stop("Trang này không dùng cách dán token");
        await saveToken(p, String(b.token || "").trim()); return json({ ok: true });
      case "pick_page": {
        const pages = (await account("facebook"))?.secret.pages || [], g = pages.find((x: Obj) => x.id === b.id);
        if (!g) throw new Stop("Không tìm thấy fanpage này, hãy kết nối lại");
        await savePage(g, pages); return json({ ok: true });
      }
      case "pick_ig": {
        const g = ((await account("facebook"))?.secret.pages || []).find((x: Obj) => x.ig && x.ig.id === b.id);
        if (!g) throw new Stop("Không tìm thấy Instagram này, hãy kết nối lại Facebook");
        await saveIg(g); return json({ ok: true });
      }
      case "disconnect": await db("/rest/v1/social_accounts?platform=eq." + p, { method: "DELETE" }); return json({ ok: true });
      case "boards": {
        const a = await ready("pinterest"), r = await get(`${PIN}/boards`, { page_size: 100 }, a.secret.token);
        return json({ boards: (r.items || []).map((x: Obj) => ({ id: x.id, name: x.name })) });
      }
      case "run": if (!/^[0-9a-f-]{36}$/.test(String(b.post_id))) return json({ error: "bad_id" }, 400); background(work(b.post_id)); return json({ ok: true });
    }
    return json({ error: "bad_task" }, 400);
  } catch (e) {
    const m = String((e as Error).message || e); console.error(b.task, m);
    return json({ error: m }, e instanceof Stop ? 400 : 502);
  }
});
