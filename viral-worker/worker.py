"""Máy thu thập video viral Douyin / RedNote cho trang Admin của Lucia Nest.

Chạy trên máy tính của bạn (Windows/Mac), mở một trình duyệt Edge/Chrome thật đã đăng nhập Douyin và RedNote.
Trang Admin → Video viral tạo lệnh (lấy bảng hot, tìm video, tải video) vào Supabase; máy này nhận lệnh,
chạy, rồi ghi kết quả ngược lại. Video tải về được đưa lên Supabase Storage (bucket 'viral') để mở thẳng
trong Studio Video.

Chạy: python worker.py   (lần đầu hỏi email + mật khẩu admin, chỉ lưu phiên đăng nhập, không lưu mật khẩu)
"""
import getpass
import json
import os
import re
import sys
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
SESSION_FILE = BASE / ".session.json"
ENV_FILE = BASE / "worker.env"
VERSION = "1.0"
POLL = 3                 # giây giữa hai lần hỏi lệnh mới
MIN_GAP = 30             # giây tối thiểu giữa hai lần tìm/lấy hot trên cùng nền tảng (tránh captcha, khoá tài khoản)
MAX_UPLOAD = 50 * 1048576  # gói miễn phí Supabase: tối đa 50 MB mỗi file


def load_env():
    env = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    # Mặc định lấy địa chỉ Supabase từ config.js của web (thư mục cha) nếu có
    cfg = BASE.parent / "config.js"
    if cfg.exists():
        txt = cfg.read_text(encoding="utf-8")
        for k, name in (("SUPABASE_URL", "supabaseUrl"), ("SUPABASE_KEY", "supabaseAnonKey")):
            m = re.search(name + r"\s*:\s*'([^']*)'", txt)
            if m and not env.get(k):
                env[k] = m.group(1)
    for k in ("SUPABASE_URL", "SUPABASE_KEY", "DOWNLOAD_DIR"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


ENV = load_env()
SB = (ENV.get("SUPABASE_URL") or "").rstrip("/")
KEY = ENV.get("SUPABASE_KEY") or ""
DOWNLOAD_DIR = Path(ENV.get("DOWNLOAD_DIR") or (Path.home() / "Downloads" / "ViralVideos"))


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ---------------------------------------------------------------- Supabase

class Api:
    def __init__(self):
        self.ses = None
        if SESSION_FILE.exists():
            try:
                self.ses = json.loads(SESSION_FILE.read_text(encoding="utf-8"))
            except Exception:
                self.ses = None

    def _http(self, method, url, data=None, headers=None, timeout=120):
        req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read()
        except urllib.error.HTTPError as e:
            txt = e.read().decode("utf-8", "replace")[:400]
            err = RuntimeError(f"HTTP {e.code}: {txt}")
            err.status = e.code
            raise err
        return json.loads(body) if body else None

    def _auth(self, grant, body):
        j = self._http("POST", f"{SB}/auth/v1/token?grant_type={grant}", json.dumps(body).encode(),
                       {"apikey": KEY, "Content-Type": "application/json"})
        self.ses = {"access_token": j["access_token"], "refresh_token": j["refresh_token"],
                    "expires_at": int(time.time()) + int(j.get("expires_in") or 3600),
                    "email": (j.get("user") or {}).get("email")}
        SESSION_FILE.write_text(json.dumps(self.ses), encoding="utf-8")

    def login(self):
        if self.ses:
            try:
                self._auth("refresh_token", {"refresh_token": self.ses["refresh_token"]})
                return
            except Exception:
                log("Phiên đăng nhập cũ hết hạn, đăng nhập lại.")
        print("\nĐăng nhập bằng tài khoản ADMIN của web (giống khi vào trang #admin).")
        while True:
            email = input("Email: ").strip()
            pw = getpass.getpass("Mật khẩu (gõ không hiện chữ): ")
            try:
                self._auth("password", {"email": email, "password": pw})
                break
            except Exception as e:
                print("Đăng nhập không được:", e)
        if not self.rpc("is_admin"):
            SESSION_FILE.unlink(missing_ok=True)
            sys.exit("Tài khoản này chưa có quyền admin (email chưa có trong bảng admins).")
        log("Đã đăng nhập:", self.ses.get("email"))

    def token(self):
        if self.ses["expires_at"] - 120 < time.time():
            self._auth("refresh_token", {"refresh_token": self.ses["refresh_token"]})
        return self.ses["access_token"]

    def call(self, method, path, body=None, headers=None, raw=None, ctype=None, timeout=120):
        h = {"apikey": KEY, "Authorization": "Bearer " + self.token()}
        data = None
        if raw is not None:
            data = raw
            h["Content-Type"] = ctype or "application/octet-stream"
        elif body is not None:
            data = json.dumps(body, ensure_ascii=False).encode("utf-8")
            h["Content-Type"] = "application/json"
        h.update(headers or {})
        return self._http(method, SB + path, data, h, timeout)

    def rpc(self, fn, args=None):
        return self.call("POST", f"/rest/v1/rpc/{fn}", args or {})

    def rest(self, method, table, query="", body=None, prefer=None):
        return self.call(method, f"/rest/v1/{table}{('?' + query) if query else ''}", body,
                         {"Prefer": prefer} if prefer else None)


# ---------------------------------------------------------------- việc cần làm

def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def safe_name(s, n=60):
    s = re.sub(r"[\\/:*?\"<>|\r\n\t#]+", " ", s or "").strip()
    return s[:n].strip() or "video"


class Worker:
    def __init__(self, api):
        self.api = api
        self._b = None
        self.last = {}  # nền tảng -> thời điểm lần tìm cuối

    def browser(self):
        if self._b is None:
            from scraper import Browser
            self._b = Browser()
        return self._b

    def wait_gap(self, platform):
        gap = MIN_GAP - (time.time() - self.last.get(platform, 0))
        if gap > 0:
            log(f"Chờ {int(gap)} giây cho an toàn trước khi gọi {platform}...")
            time.sleep(gap)
        self.last[platform] = time.time()

    def heartbeat(self, busy=""):
        try:
            self.api.rest("POST", "viral_worker", "on_conflict=id",
                          {"id": "main", "seen_at": now_iso(),
                           "info": {"version": VERSION, "busy": busy, "os": sys.platform}},
                          "resolution=merge-duplicates,return=minimal")
        except Exception as e:
            log("Không gửi được tín hiệu:", e)

    def claim(self):
        rows = self.api.rest("GET", "viral_jobs", "select=*&status=eq.cho&order=id.asc&limit=1")
        if not rows:
            return None
        j = rows[0]
        got = self.api.rest("PATCH", "viral_jobs", f"id=eq.{j['id']}&status=eq.cho",
                            {"status": "chay", "started_at": now_iso()}, "return=representation")
        return got[0] if got else None

    def finish(self, job, result=None, error=None):
        self.api.rest("PATCH", "viral_jobs", f"id=eq.{job['id']}",
                      {"status": "loi" if error else "xong", "result": result, "error": error,
                       "finished_at": now_iso()}, "return=minimal")

    def run(self, job):
        p = job.get("params") or {}
        kind = job["kind"]
        b = self.browser()
        if kind == "login":
            b.call(b.open_login())
            return {"ok": True}
        plat = p.get("platform") if p.get("platform") in ("douyin", "xhs") else "douyin"
        if kind == "hot":
            self.wait_gap(plat)
            items = b.call(b.douyin_hot() if plat == "douyin" else b.xhs_hot())
            self.api.rest("POST", "viral_hot", "", {"platform": plat, "items": items}, "return=minimal")
            return {"count": len(items)}
        if kind == "search":
            kw = (p.get("keyword") or "").strip()
            if not kw:
                raise RuntimeError("Chưa có từ khoá")
            limit = max(10, min(int(p.get("limit") or 60), 200))
            self.wait_gap(plat)
            items = b.call(b.douyin_search(kw, limit) if plat == "douyin" else b.xhs_search(kw, limit))
            new = 0
            for i in range(0, len(items), 50):
                new += self.api.rpc("viral_save", {"p_items": items[i:i + 50]}) or 0
            return {"found": len(items), "new": new}
        if kind == "download":
            return self.download(p)
        raise RuntimeError("Lệnh lạ: " + kind)

    def download(self, p):
        from scraper import pick_order
        vid = p.get("id") or ""
        rows = self.api.rest("GET", "viral_videos", "select=*&id=eq." + urllib.parse.quote(vid))
        if not rows:
            raise RuntimeError("Không tìm thấy video trong kho")
        r = rows[0]
        b = self.browser()
        plat = r["platform"]
        dest = DOWNLOAD_DIR / ("Douyin" if plat == "douyin" else "RedNote") / f"{safe_name(r['title'])}_{r['post_id']}.mp4"
        referer = "https://www.douyin.com/" if plat == "douyin" else "https://www.xiaohongshu.com/"
        prefer = p.get("prefer_h264", True)

        def attempt(media):
            last = "không có link tải"
            for m in pick_order(media, prefer):
                try:
                    size = b.call(b.fetch_file(m["urls"], referer, dest))
                    return {"size": size, "height": m.get("height") if m.get("height") != 99999 else None,
                            "h265": bool(m.get("h265")), "origin": bool(m.get("origin"))}
                except Exception as e:
                    last = str(e)
            raise RuntimeError(last)

        if plat == "douyin":
            try:
                info = attempt(r.get("media") or [])
            except Exception:
                info = attempt(b.call(b.douyin_refresh(r["post_id"])))  # link cũ hết hạn
        else:
            info = attempt(b.call(b.xhs_detail(r["post_id"], r.get("token"))))
        upd = {"local_file": str(dest), "file_size": info["size"], "file_info": info,
               "updated_at": now_iso()}
        uploaded = False
        if p.get("upload", True) and info["size"] <= MAX_UPLOAD:
            path = f"{plat}/{r['post_id']}.mp4"
            self.api.call("POST", "/storage/v1/object/viral/" + path, raw=dest.read_bytes(), ctype="video/mp4",
                          headers={"x-upsert": "true"}, timeout=600)
            upd["file_path"] = path
            uploaded = True
        self.api.rest("PATCH", "viral_videos", "id=eq." + urllib.parse.quote(vid), upd, "return=minimal")
        return {**info, "file": str(dest), "uploaded": uploaded,
                "too_big": info["size"] > MAX_UPLOAD}

    def loop(self):
        # Lệnh đang chạy dở từ lần trước (máy tắt giữa chừng) thì báo lỗi để admin bấm lại
        try:
            self.api.rest("PATCH", "viral_jobs", "status=eq.chay",
                          {"status": "loi", "error": "Máy thu thập bị tắt khi đang chạy, hãy bấm lại"}, "return=minimal")
            old = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - 7 * 86400))
            self.api.rest("DELETE", "viral_jobs", f"created_at=lt.{old}", prefer="return=minimal")
        except Exception as e:
            log("Lỗi dọn lệnh cũ:", e)
        log("Đang chờ lệnh từ trang Admin → Video viral. Đừng đóng cửa sổ này và cửa sổ trình duyệt của công cụ.")
        beat = 0
        while True:
            try:
                if time.time() - beat > 20:
                    self.heartbeat()
                    beat = time.time()
                job = self.claim()
                if not job:
                    time.sleep(POLL)
                    continue
                log(f"Lệnh #{job['id']}: {job['kind']} {json.dumps(job.get('params') or {}, ensure_ascii=False)}")
                self.heartbeat(job["kind"])
                try:
                    res = self.run(job)
                    self.finish(job, res)
                    log("  xong:", json.dumps(res, ensure_ascii=False))
                except Exception as e:
                    msg = str(e) or e.__class__.__name__
                    log("  lỗi:", msg)
                    self.finish(job, error=msg[:1000])
                beat = 0
            except KeyboardInterrupt:
                raise
            except Exception:
                traceback.print_exc()
                time.sleep(10)


def main():
    if not SB or not KEY:
        sys.exit("Thiếu địa chỉ Supabase. Đặt thư mục viral-worker cạnh config.js của web, "
                 "hoặc tạo file worker.env (xem worker.env.example).")
    api = Api()
    api.login()
    try:
        Worker(api).loop()
    except KeyboardInterrupt:
        log("Đã tắt máy thu thập.")


if __name__ == "__main__":
    main()
