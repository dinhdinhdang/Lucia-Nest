// Supabase Edge Function "ai": gọi Claude cho trang Admin (dịch phụ đề, đọc chữ Trung trên khung hình).
// Chỉ admin đã đăng nhập gọi được. Khoá Claude cất ở Supabase (Edge Functions → Secrets → ANTHROPIC_API_KEY),
// không bao giờ nằm trong trình duyệt.
import Anthropic from "npm:@anthropic-ai/sdk@1.22.0";

const MODEL = "claude-opus-5-5";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const client = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

// Hỏi Supabase xem người gọi có trong bảng admins không (hàm is_admin trong schema.sql).
async function isAdmin(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const r = await fetch(`${url}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: { apikey: key, Authorization: auth, "Content-Type": "application/json" },
    body: "{}",
  });
  return r.ok && (await r.json()) === true;
}

// Gọi Claude, ép trả về JSON đúng khuôn. Bị từ chối thì để máy chủ tự chuyển sang model dự phòng.
async function ask(system: string, content: Anthropic.Beta.BetaContentBlockParam[], schema: Record<string, unknown>) {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason === "refusal") throw new Error("refused");
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return JSON.parse(text);
}

const TRANSLATE_SYS =
  "Bạn dịch phụ đề video bán hàng từ tiếng Trung sang tiếng Việt cho một shop túi xách và đồ thời trang. " +
  "Dịch tự nhiên, ngắn gọn như người Việt nói, giọng thân thiện kiểu chốt đơn trên TikTok. " +
  "Giữ số đo, giá, chất liệu đúng nghĩa. Mỗi dòng vào cho đúng một dòng ra, giữ nguyên thứ tự. Dòng trống thì trả về chuỗi rỗng.";
const OCR_SYS =
  "Mỗi ảnh là một vùng cắt từ khung hình video, thường chứa phụ đề hoặc chữ quảng cáo tiếng Trung. " +
  "Chép lại đúng chữ Trung trong từng ảnh (bỏ chữ mờ ở nền, bỏ logo và watermark như 抖音). " +
  "Ảnh không có chữ thì trả về chuỗi rỗng. Trả về đúng một mục cho mỗi ảnh, theo thứ tự.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ error: "no_key" }, 500);
  if (!(await isAdmin(req))) return json({ error: "not_admin" }, 403);
  let body: { task?: string; lines?: string[]; images?: string[]; note?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  try {
    if (body.task === "translate") {
      const lines = (body.lines || []).slice(0, 300).map((s) => String(s).slice(0, 500));
      if (!lines.length) return json({ vi: [] });
      const out = await ask(
        TRANSLATE_SYS + (body.note ? " Ghi chú của shop: " + String(body.note).slice(0, 500) : ""),
        [{ type: "text", text: JSON.stringify({ lines }) }],
        { type: "object", properties: { vi: { type: "array", items: { type: "string" } } }, required: ["vi"], additionalProperties: false },
      );
      return json({ vi: lines.map((_, i) => out.vi[i] ?? "") });
    }
    if (body.task === "ocr") {
      const images = (body.images || []).slice(0, 40);
      if (!images.length) return json({ zh: [] });
      const content: Anthropic.Beta.BetaContentBlockParam[] = [];
      images.forEach((b64, i) => {
        content.push({ type: "text", text: `Ảnh ${i + 1}:` });
        content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } });
      });
      const out = await ask(OCR_SYS, content, {
        type: "object", properties: { zh: { type: "array", items: { type: "string" } } }, required: ["zh"], additionalProperties: false,
      });
      return json({ zh: images.map((_, i) => out.zh[i] ?? "") });
    }
    return json({ error: "bad_task" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message || e) }, 502);
  }
});
