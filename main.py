"""assets 静态资源 API

路由规则：
  - 指向文件：
      ?file   直接返回文件内容
      ?301    302/301 跳到 GitHub raw 链接
      ?info   返回文件信息（JSON）
      无参数  文件 > 2MB 跳 raw，否则直接返回文件
  - 指向目录：
      无参数  返回目录内文件/子目录列表（JSON）
      ?choose=N 从「当前目录的直接子文件」中随机取 N 个（不含子文件夹、不递归），
                返回完整 URL 列表（N=1 时直接返回单个 URL 字符串）
  - 每个被访问的目录若存在 assets.json，则读取其中的域名列表作为可访问来源白名单；
    文件不存在、读取失败或解析失败一律视为“均可访问”。

出错统一返回 JSON：{"ok": false, "error": "...", "code": <HTTP 状态码>}
"""

from __future__ import annotations

import json
import mimetypes
import os
import random
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, unquote

from flask import Flask, g, jsonify, redirect, request, send_file

app = Flask(__name__)

# 资源根目录：默认是 main.py 所在目录，可用环境变量覆盖（测试/自定义部署用）
BASE = Path(os.environ.get("ASSETS_ROOT") or Path(__file__).resolve().parent).resolve()

# GitHub raw 来源：github.com/leaf-CatLin/assets
GITHUB_REPO = os.environ.get("GITHUB_REPO", "leaf-CatLin/assets")
GITHUB_RAW_BRANCH = os.environ.get("GITHUB_RAW_BRANCH", "main")
RAW_BASE = f"https://raw.githubusercontent.com/{GITHUB_REPO}/{GITHUB_RAW_BRANCH}"

ASSETS_JSON_NAME = "assets.json"
LARGE_FILE_BYTES = 2 * 1024 * 1024  # 2MB
REDIRECT_STATUS = 301  # 想改成 302 只改这里
SKIP_NAMES = {"__pycache__", "node_modules", ".venv", "venv", ".git", ".idea"}
FILE_PARAMS = ("file", "301", "info")


class ApiError(Exception):
    """业务异常，统一转成 JSON 错误响应。"""

    def __init__(self, message: str, code: int = 400):
        super().__init__(message)
        self.message = message
        self.code = code


# --------------------------------------------------------------------------- #
# 响应与工具
# --------------------------------------------------------------------------- #
def _err(message: str, code: int):
    resp = jsonify({"ok": False, "error": message, "code": code})
    resp.status_code = code
    return resp


def _base_url() -> str:
    """取对外可访问的基地址，兼容 Vercel 反向代理。"""
    scheme = (request.headers.get("X-Forwarded-Proto") or request.scheme).split(",")[0].strip()
    host = (request.headers.get("X-Forwarded-Host") or request.host).split(",")[0].strip()
    return f"{scheme or request.scheme}://{host}"


def _rel(path: Path) -> str:
    """相对 BASE 的 POSIX 路径。"""
    if path == BASE:
        return ""
    return path.relative_to(BASE).as_posix()


def _public_url(path: Path) -> str:
    rel = _rel(path)
    tail = "/" + quote(rel, safe="/~!*()") if rel else ""
    return _base_url() + tail


def _raw_url(path: Path) -> str:
    return f"{RAW_BASE}/{quote(_rel(path), safe='/')}"


def _human(size: int) -> str:
    value = float(size)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if value < 1024 or unit == "TB":
            return f"{size} B" if unit == "B" else f"{value:.2f} {unit}"
        value /= 1024
    return f"{size} B"


def _file_info(path: Path) -> dict:
    st = path.stat()
    return {
        "name": path.name,
        "path": "/" + _rel(path),
        "size": st.st_size,
        "size_human": _human(st.st_size),
        "mime": mimetypes.guess_type(path.name)[0] or "application/octet-stream",
        "modified": datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).isoformat(),
        "url": _public_url(path),
        "raw_url": _raw_url(path),
    }


def _file_brief(path: Path) -> dict:
    st = path.stat()
    return {
        "type": "file",
        "name": path.name,
        "path": "/" + _rel(path),
        "size": st.st_size,
        "size_human": _human(st.st_size),
        "url": _public_url(path),
        "raw_url": _raw_url(path),
    }


# --------------------------------------------------------------------------- #
# assets.json 来源白名单
# --------------------------------------------------------------------------- #
def _normalize_origin(value: str | None) -> str:
    """把 URL / Origin / 域名统一成小写 host，方便比较。"""
    v = (value or "").strip().lower()
    if not v:
        return ""
    if "://" in v:
        v = v.split("://", 1)[1]
    v = v.split("/", 1)[0].split("?", 1)[0].split("#", 1)[0]
    if v.startswith("*."):
        return v
    if v.startswith("["):  # IPv6 字面量，去掉端口
        return v.split("]")[0] + "]"
    if v.count(":") == 1:
        head, _, port = v.rpartition(":")
        if port.isdigit():
            v = head
    return v


def _extract_origin_list(data):
    """从 assets.json 里取出域名列表，支持数组或若干常见键名。"""
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for key in (
            "domains", "domain", "origins", "origin", "allow", "allowed",
            "allowed_origins", "whitelist", "list", "来源", "域名",
        ):
            value = data.get(key)
            if isinstance(value, list):
                return value
            if isinstance(value, str):
                return [value]
    return None


def _item_to_origin(item) -> str:
    if isinstance(item, str):
        return item
    if isinstance(item, dict):
        for key in ("domain", "origin", "host", "url", "name"):
            value = item.get(key)
            if isinstance(value, str):
                return value
    return ""


def _find_assets_json(target: Path) -> Path | None:
    """从被访问的目录开始向上找 assets.json，找不到返回 None。"""
    current = target if target.is_dir() else target.parent
    while True:
        candidate = current / ASSETS_JSON_NAME
        if candidate.is_file():
            return candidate
        if current == BASE or BASE not in current.parents:
            return None
        current = current.parent


def _load_allowed_origins(target: Path) -> tuple[list[str] | None, Path | None]:
    """返回 (白名单, 来源文件)。白名单为 None 表示不做限制。"""
    path = _find_assets_json(target)
    if path is None:
        return None, None
    try:
        raw = json.loads(path.read_text(encoding="utf-8-sig"))
        items = _extract_origin_list(raw)
        if items is None:
            return None, path  # 结构不认识 -> 均放行
        origins = [o for o in (_normalize_origin(_item_to_origin(i)) for i in items) if o]
        if not origins:
            return None, path  # 空列表 -> 均放行
        return origins, path
    except Exception:
        # 读取出错 / 解析出错 -> 均放行
        return None, path


def _origin_matches(allowed: list[str], host: str) -> bool:
    for entry in allowed:
        if entry == "*" or entry == host:
            return True
        if entry.startswith("*."):
            suffix = entry[2:]
            if host == suffix or host.endswith("." + suffix):
                return True
    return False


def _guard(target: Path) -> None:
    """校验来源；不通过抛 403。"""
    allowed, source = _load_allowed_origins(target)
    g.allowed_origins = allowed
    g.assets_json = _rel(source) if source else None
    if allowed is None:
        return
    raw = request.headers.get("Origin") or request.headers.get("Referer") or ""
    if not raw:
        return  # 直接访问（无 Origin/Referer）放行
    host = _normalize_origin(raw)
    if not _origin_matches(allowed, host):
        raise ApiError(f"来源 {host or '(空)'} 不在 {ASSETS_JSON_NAME} 允许列表中", 403)


@app.after_request
def _apply_cors(resp):
    allowed = getattr(g, "allowed_origins", None)
    origin = request.headers.get("Origin")
    if allowed is None:
        resp.headers["Access-Control-Allow-Origin"] = "*"
    elif origin and _origin_matches(allowed, _normalize_origin(origin)):
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers.add("Vary", "Origin")
    resp.headers.setdefault("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
    resp.headers.setdefault(
        "Access-Control-Allow-Headers",
        request.headers.get("Access-Control-Request-Headers") or "*",
    )
    resp.headers.setdefault(
        "Access-Control-Expose-Headers",
        "Content-Length, Content-Range, Content-Disposition, ETag, Last-Modified",
    )
    resp.headers.setdefault("Access-Control-Max-Age", "86400")
    return resp


# --------------------------------------------------------------------------- #
# 路径解析
# --------------------------------------------------------------------------- #
def _resolve(subpath: str) -> Path | None:
    """把 URL 子路径解析成 BASE 内的真实路径；越界/隐藏路径返回 None。"""
    raw = unquote(subpath or "").replace("\\", "/").strip()
    if raw in ("", "/"):
        return BASE
    parts = []
    for segment in raw.split("/"):
        if segment in ("", "."):
            continue
        if segment == ".." or segment.startswith("."):
            return None
        parts.append(segment)
    if not parts:
        return BASE
    target = BASE.joinpath(*parts).resolve()
    if target != BASE and BASE not in target.parents:
        return None
    return target


# --------------------------------------------------------------------------- #
# 文件 / 目录分支
# --------------------------------------------------------------------------- #
def _send_file(path: Path):
    return send_file(
        path,
        conditional=True,
        etag=True,
        last_modified=path.stat().st_mtime,
        download_name=path.name,
    )


def _serve_file(path: Path):
    args = request.args
    if "file" in args:
        return _send_file(path)
    if "301" in args:
        return redirect(_raw_url(path), code=REDIRECT_STATUS)
    if "info" in args:
        payload = {"ok": True, "type": "file"}
        payload.update(_file_info(path))
        return jsonify(payload)
    # 无参数：按体积决定直出还是跳转
    if path.stat().st_size > LARGE_FILE_BYTES:
        return redirect(_raw_url(path), code=REDIRECT_STATUS)
    return _send_file(path)


def _direct_files(directory: Path) -> list[Path]:
    """收集目录下的「直接」文件：不递归子目录，也不包含子文件夹本身。

    跳过隐藏项与 assets.json。
    """
    try:
        entries = sorted(directory.iterdir(), key=lambda p: p.name.lower())
    except OSError:
        return []
    return [
        child
        for child in entries
        if child.is_file()
        and not child.name.startswith(".")
        and child.name != ASSETS_JSON_NAME
        and child.name not in SKIP_NAMES
    ]


def _listing(directory: Path):
    files, dirs = [], []
    for child in sorted(directory.iterdir(), key=lambda p: p.name.lower()):
        if child.name.startswith(".") or child.name in SKIP_NAMES:
            continue
        if child.is_dir():
            dirs.append(
                {
                    "type": "dir",
                    "name": child.name,
                    "path": "/" + _rel(child),
                    "url": _public_url(child) + "/",
                }
            )
        elif child.is_file():
            if child.name == ASSETS_JSON_NAME:
                continue
            files.append(_file_brief(child))
    return jsonify(
        {
            "ok": True,
            "type": "dir",
            "name": "" if directory == BASE else directory.name,
            "path": "/" + _rel(directory) if directory != BASE else "/",
            "count": len(files),
            "files": files,
            "dirs": dirs,
        }
    )


def _choose(directory: Path, raw_value: str | None):
    text = (raw_value or "").strip()
    if text == "":
        wanted = 1
    elif text.isdigit():
        wanted = int(text)
        if wanted < 1:
            raise ApiError("choose 必须是不小于 1 的整数", 400)
    else:
        raise ApiError(f"choose 参数需要整数，收到 {text!r}", 400)

    pool = _direct_files(directory)
    picked = random.sample(pool, min(wanted, len(pool))) if pool else []
    urls = [_public_url(p) for p in picked]
    # 只有一个时不构成列表
    data = urls[0] if len(urls) == 1 else urls
    return jsonify(
        {
            "ok": True,
            "type": "choose",
            "path": "/" + _rel(directory) if directory != BASE else "/",
            "requested": wanted,
            "available": len(pool),
            "count": len(urls),
            "data": data,
        }
    )


def _serve_dir(directory: Path):
    args = request.args
    if "choose" in args:
        return _choose(directory, args.get("choose"))
    for key in FILE_PARAMS:
        if key in args:
            raise ApiError(f"参数 {key} 仅适用于文件；/…{_rel(directory)} 是目录", 400)
    return _listing(directory)


# --------------------------------------------------------------------------- #
# 路由
# --------------------------------------------------------------------------- #
@app.route("/", defaults={"subpath": ""})
@app.route("/<path:subpath>")
def serve(subpath: str):
    target = _resolve(subpath)
    if target is None:
        raise ApiError("路径非法（越界或隐藏路径不可访问）", 400)
    _guard(target)
    if target.is_dir():
        return _serve_dir(target)
    if target.is_file():
        return _serve_file(target)
    raise ApiError(f"未找到资源: /{(subpath or '').strip('/')}", 404)


@app.errorhandler(ApiError)
def _handle_api_error(exc: ApiError):
    return _err(exc.message, exc.code)


@app.errorhandler(404)
def _handle_404(_exc):
    return _err("未找到请求的资源", 404)


@app.errorhandler(405)
def _handle_405(_exc):
    return _err("不支持的请求方法", 405)


@app.errorhandler(500)
def _handle_500(_exc):
    return _err("服务器内部错误", 500)


if __name__ == "__main__":
    app.run(debug=True, port=int(os.environ.get("PORT", "5000")))
