"""Lấy dữ liệu Douyin / RedNote (Xiaohongshu) qua một trình duyệt thật (Edge/Chromium)
dùng tài khoản của chính bạn. Trình duyệt tự ký các request, mình chỉ "nghe" dữ liệu trả về.
"""
import asyncio
import json
import re
import sys
import threading
import time
import urllib.parse
from pathlib import Path

from playwright.async_api import async_playwright

BASE = Path(__file__).resolve().parent
PROFILE = BASE / "browser_profile"

DY_HOT_LABEL = {1: "Mới", 3: "Hot", 5: "Độc quyền", 8: "Đang lên", 16: "Bùng nổ"}


def parse_count(v):
    """'1.2万' -> 12000, '3亿' -> 300000000, 1234 -> 1234."""
    if v is None:
        return 0
    if isinstance(v, (int, float)):
        return int(v)
    s = str(v).strip().replace(",", "").replace("+", "")
    m = re.match(r"^([\d.]+)\s*(万|w|W|亿|k|K)?$", s)
    if not m:
        return 0
    n = float(m.group(1))
    u = m.group(2)
    if u in ("万", "w", "W"):
        n *= 1e4
    elif u == "亿":
        n *= 1e8
    elif u in ("k", "K"):
        n *= 1e3
    return int(n)


def _first(lst):
    return lst[0] if lst else ""


# ---------------------------------------------------------------- chuẩn hoá dữ liệu

def douyin_media(video):
    """Danh sách link không watermark của 1 video Douyin, kèm độ phân giải/bitrate."""
    out = []
    for br in video.get("bit_rate") or []:
        pa = br.get("play_addr") or {}
        urls = [u.replace("playwm", "play") for u in pa.get("url_list") or []]
        if urls:
            out.append({
                "urls": urls,
                "height": pa.get("height") or 0,
                "width": pa.get("width") or 0,
                "bitrate": br.get("bit_rate") or 0,
                "h265": bool(br.get("is_h265")),
                "size": pa.get("data_size") or 0,
            })
    pa = video.get("play_addr") or {}
    urls = [u.replace("playwm", "play") for u in pa.get("url_list") or []]
    if urls:
        out.append({"urls": urls, "height": pa.get("height") or video.get("height") or 0,
                    "width": pa.get("width") or video.get("width") or 0,
                    "bitrate": 0, "h265": False, "size": pa.get("data_size") or 0})
    return out


def norm_douyin(a, keyword):
    st = a.get("statistics") or {}
    v = a.get("video") or {}
    au = a.get("author") or {}
    tags = [t.get("hashtag_name") for t in a.get("text_extra") or [] if t.get("hashtag_name")]
    cover = _first((v.get("cover") or {}).get("url_list")) or _first((v.get("origin_cover") or {}).get("url_list"))
    is_video = 1 if (v.get("play_addr") and not a.get("images")) else 0
    aid = str(a["aweme_id"])
    return {
        "id": "dy_" + aid,
        "platform": "douyin",
        "post_id": aid,
        "keyword": keyword,
        "title": a.get("desc") or "",
        "author": au.get("nickname") or "",
        "likes": int(st.get("digg_count") or 0),
        "comments": int(st.get("comment_count") or 0),
        "shares": int(st.get("share_count") or 0),
        "collects": int(st.get("collect_count") or 0),
        "created": int(a.get("create_time") or 0),
        "duration": int((v.get("duration") or 0) / 1000),
        "cover": cover,
        "url": f"https://www.douyin.com/video/{aid}",
        "tags": tags,
        "is_video": is_video,
        "media": douyin_media(v),
        "token": "",
    }


def norm_xhs(item, keyword):
    nc = item.get("note_card") or {}
    it = nc.get("interact_info") or {}
    user = nc.get("user") or {}
    cover = nc.get("cover") or {}
    title = nc.get("display_title") or nc.get("title") or ""
    nid = str(item.get("id") or nc.get("note_id"))
    tok = item.get("xsec_token") or nc.get("xsec_token") or ""
    created = 0
    for c in nc.get("corner_tag_info") or []:
        if c.get("type") == "publish_time" and str(c.get("text", "")).isdigit():
            created = int(c["text"])
    return {
        "id": "xhs_" + nid,
        "platform": "xhs",
        "post_id": nid,
        "keyword": keyword,
        "title": title,
        "author": user.get("nickname") or user.get("nick_name") or "",
        "likes": parse_count(it.get("liked_count")),
        "comments": parse_count(it.get("comment_count")),
        "shares": parse_count(it.get("shared_count")),
        "collects": parse_count(it.get("collected_count")),
        "created": created,
        "duration": 0,
        "cover": cover.get("url_default") or cover.get("url_pre") or cover.get("url") or "",
        "url": f"https://www.xiaohongshu.com/explore/{nid}?xsec_token={urllib.parse.quote(tok)}&xsec_source=pc_search",
        "tags": re.findall(r"#([^#\s\[]+)", title),
        "is_video": 1 if nc.get("type") == "video" else 0,
        "media": [],
        "token": tok,
    }


def xhs_media(video):
    """Link không watermark của video RedNote: ưu tiên file gốc, sau đó stream nét nhất."""
    out = []
    if not video:
        return out
    key = ((video.get("consumer") or {}).get("originVideoKey")) or ""
    if key:
        out.append({"urls": [f"https://sns-video-bd.xhscdn.com/{key}", f"https://sns-video-hw.xhscdn.com/{key}"],
                    "height": 99999, "width": 0, "bitrate": 0, "h265": False, "size": 0, "origin": True})
    stream = ((video.get("media") or {}).get("stream")) or {}
    for codec in ("h264", "h265", "av1"):
        for s in stream.get(codec) or []:
            urls = [s.get("masterUrl")] + list(s.get("backupUrls") or [])
            urls = [u for u in urls if u]
            if urls:
                out.append({"urls": urls, "height": s.get("height") or 0, "width": s.get("width") or 0,
                            "bitrate": s.get("avgBitrate") or 0, "h265": codec != "h264",
                            "size": s.get("size") or 0})
    return out


def pick_order(media, prefer_h264=True):
    def key(m):
        return (1 if m.get("origin") else 0,
                0 if (prefer_h264 and m.get("h265")) else 1,
                m.get("height") or 0, m.get("bitrate") or 0)
    return sorted(media, key=key, reverse=True)


# ---------------------------------------------------------------- trình duyệt

class Browser:
    """Chạy Playwright trong một luồng riêng để server web không bị kẹt."""

    def __init__(self):
        self.loop = None
        self.pw = None
        self.ctx = None
        ready = threading.Event()

        def run():
            loop = asyncio.ProactorEventLoop() if sys.platform == "win32" else asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            self.loop = loop
            ready.set()
            loop.run_forever()

        threading.Thread(target=run, daemon=True).start()
        ready.wait()

    def call(self, coro, timeout=600):
        return asyncio.run_coroutine_threadsafe(coro, self.loop).result(timeout)

    async def _ensure(self):
        if self.ctx is None:
            if self.pw is None:
                self.pw = await async_playwright().start()
            PROFILE.mkdir(exist_ok=True)
            kw = dict(user_data_dir=str(PROFILE), headless=False, no_viewport=True, locale="zh-CN",
                      args=["--disable-blink-features=AutomationControlled", "--start-maximized"])
            ctx, last = None, None
            for channel in ("msedge", "chrome", None):
                try:
                    if channel:
                        ctx = await self.pw.chromium.launch_persistent_context(channel=channel, **kw)
                    else:
                        ctx = await self.pw.chromium.launch_persistent_context(**kw)
                    break
                except Exception as e:  # thử trình duyệt tiếp theo
                    last = e
            if ctx is None:
                raise RuntimeError(f"Không mở được trình duyệt: {last}")
            await ctx.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>undefined})")
            ctx.on("close", lambda *_: setattr(self, "ctx", None))
            self.ctx = ctx
        return self.ctx

    async def _page(self):
        ctx = await self._ensure()
        return await ctx.new_page()

    # ---------- đăng nhập
    async def open_login(self):
        ctx = await self._ensure()
        for url in ("https://www.douyin.com/", "https://www.xiaohongshu.com/explore"):
            p = await ctx.new_page()
            await p.goto(url, wait_until="domcontentloaded", timeout=60000)
        return True

    # ---------- scroll & chờ dữ liệu
    async def _collect(self, page, url, store, limit, first_wait=60, max_rounds=40):
        await page.goto(url, wait_until="domcontentloaded", timeout=60000)
        t0 = time.time()
        # Chờ đợt dữ liệu đầu tiên (cho bạn thời gian giải captcha / đăng nhập nếu bị hỏi)
        while not store and time.time() - t0 < first_wait:
            await page.wait_for_timeout(1000)
        if not store:
            raise RuntimeError("Không nhận được dữ liệu. Có thể trang đang hỏi đăng nhập hoặc captcha: "
                               "xử lý trong cửa sổ trình duyệt rồi bấm tìm lại.")
        stale = 0
        for _ in range(max_rounds):
            if len(store) >= limit or stale >= 4:
                break
            n = len(store)
            try:
                vp = page.viewport_size or {"width": 1200, "height": 800}
                await page.mouse.move(vp["width"] / 2, vp["height"] / 2)
            except Exception:
                await page.mouse.move(600, 400)
            await page.mouse.wheel(0, 5000)
            await page.keyboard.press("End")
            await page.wait_for_timeout(2200)
            stale = stale + 1 if len(store) == n else 0

    # ---------- Douyin
    async def douyin_hot(self):
        page = await self._page()
        try:
            await page.goto("https://www.douyin.com/", wait_until="domcontentloaded", timeout=60000)
            await page.wait_for_timeout(2500)
            data = await page.evaluate("""async () => {
                const r = await fetch('/aweme/v1/web/hot/search/list/?device_platform=webapp&aid=6383&channel=channel_pc_web&detail_list=1&source=6', {credentials: 'include'});
                return await r.json();
            }""")
        finally:
            await page.close()
        words = ((data or {}).get("data") or {}).get("word_list") or []
        if not words:
            raise RuntimeError("Chưa lấy được bảng hot Douyin. Hãy đăng nhập Douyin trong cửa sổ trình duyệt "
                               "(hoặc giải captcha nếu có) rồi thử lại.")
        return [{
            "rank": w.get("position") or i + 1,
            "word": w.get("word"),
            "hot": int(w.get("hot_value") or 0),
            "label": DY_HOT_LABEL.get(w.get("label"), ""),
            "videos": w.get("video_count") or 0,
        } for i, w in enumerate(words)]

    async def douyin_search(self, keyword, limit=60):
        page = await self._page()
        store = {}

        async def on_resp(resp):
            u = resp.url
            if "/aweme/v1/web/search/item" in u or "/aweme/v1/web/general/search" in u:
                try:
                    j = await resp.json()
                except Exception:
                    return
                for d in j.get("data") or []:
                    a = d.get("aweme_info")
                    if a and a.get("aweme_id"):
                        store[a["aweme_id"]] = a

        page.on("response", on_resp)
        try:
            url = f"https://www.douyin.com/search/{urllib.parse.quote(keyword)}?type=video"
            await self._collect(page, url, store, limit)
        finally:
            await page.close()
        return [norm_douyin(a, keyword) for a in store.values()]

    async def douyin_refresh(self, aweme_id):
        """Link video hết hạn sau vài giờ: mở lại trang video để lấy link mới."""
        page = await self._page()
        got = {}

        async def on_resp(resp):
            if "/aweme/v1/web/aweme/detail" in resp.url:
                try:
                    j = await resp.json()
                    if j.get("aweme_detail"):
                        got["a"] = j["aweme_detail"]
                except Exception:
                    pass

        page.on("response", on_resp)
        try:
            await page.goto(f"https://www.douyin.com/video/{aweme_id}", wait_until="domcontentloaded", timeout=60000)
            for _ in range(30):
                if got:
                    break
                await page.wait_for_timeout(1000)
        finally:
            await page.close()
        return douyin_media((got.get("a") or {}).get("video") or {}) if got else []

    # ---------- RedNote / Xiaohongshu
    async def xhs_hot(self):
        page = await self._page()
        got = {}

        async def on_resp(resp):
            u = resp.url
            if "/api/sns/web/v1/search/hot_list" in u or "/api/sns/web/v1/search/querytrending" in u:
                try:
                    got[u.split("?")[0].rsplit("/", 1)[-1]] = await resp.json()
                except Exception:
                    pass

        page.on("response", on_resp)
        try:
            await page.goto("https://www.xiaohongshu.com/explore", wait_until="domcontentloaded", timeout=60000)
            await page.wait_for_timeout(3000)
            for sel in ("#search-input", "input.search-input", "input[placeholder]"):
                try:
                    await page.click(sel, timeout=4000)
                    break
                except Exception:
                    continue
            for _ in range(15):
                if got:
                    break
                await page.wait_for_timeout(1000)
        finally:
            await page.close()
        out = []
        hot = (got.get("hot_list") or {}).get("data") or {}
        for i, it in enumerate(hot.get("items") or []):
            out.append({"rank": i + 1, "word": it.get("title") or it.get("name"),
                        "hot": parse_count(it.get("score")), "label": it.get("word_type") or "", "videos": 0})
        if not out:
            q = (got.get("querytrending") or {}).get("data") or {}
            for i, it in enumerate(q.get("queries") or []):
                out.append({"rank": i + 1, "word": it.get("search_word") or it.get("title"),
                            "hot": 0, "label": "", "videos": 0})
        if not out:
            raise RuntimeError("Chưa lấy được bảng hot RedNote. Hãy đăng nhập RedNote trong cửa sổ trình duyệt rồi thử lại.")
        return out

    async def xhs_search(self, keyword, limit=60):
        page = await self._page()
        store = {}

        async def on_resp(resp):
            if "/api/sns/web/v1/search/notes" in resp.url:
                try:
                    j = await resp.json()
                except Exception:
                    return
                for it in ((j.get("data") or {}).get("items")) or []:
                    if it.get("model_type", "note") == "note" and it.get("note_card"):
                        store[it["id"]] = it

        page.on("response", on_resp)
        try:
            url = ("https://www.xiaohongshu.com/search_result?keyword="
                   f"{urllib.parse.quote(keyword)}&source=web_explore_feed")
            await self._collect(page, url, store, limit)
        finally:
            await page.close()
        return [norm_xhs(it, keyword) for it in store.values()]

    async def xhs_detail(self, note_id, token):
        page = await self._page()
        try:
            url = (f"https://www.xiaohongshu.com/explore/{note_id}?xsec_token="
                   f"{urllib.parse.quote(token or '')}&xsec_source=pc_search")
            await page.goto(url, wait_until="domcontentloaded", timeout=60000)
            video = None
            for _ in range(20):
                video = await page.evaluate("""(id) => {
                    const s = window.__INITIAL_STATE__; if (!s || !s.note) return null;
                    let m = s.note.noteDetailMap; m = m && (m._value || m._rawValue || m);
                    const d = m && m[id]; const n = d && (d.note && (d.note._value || d.note));
                    if (!n || !n.video) return null;
                    return JSON.parse(JSON.stringify(n.video));
                }""", note_id)
                if video:
                    break
                await page.wait_for_timeout(1000)
        finally:
            await page.close()
        return xhs_media(video)

    # ---------- tải file
    async def fetch_file(self, urls, referer, dest: Path):
        ctx = await self._ensure()
        err = "không có link"
        for u in urls:
            try:
                r = await ctx.request.get(u, headers={"Referer": referer}, timeout=180000, max_redirects=10)
                body = await r.body()
                ctype = r.headers.get("content-type", "")
                if r.ok and len(body) > 20000 and ("video" in ctype or "octet" in ctype or "mp4" in ctype or not ctype):
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(body)
                    return len(body)
                err = f"HTTP {r.status}, {len(body)} byte, {ctype}"
            except Exception as e:
                err = str(e)
        raise RuntimeError(err)
