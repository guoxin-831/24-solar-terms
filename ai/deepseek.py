"""DeepSeek's server-side chat completions adapter."""
import json
import os
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from .credentials import api_key
from .prompts import PROMPTS

ENDPOINT = "https://api.deepseek.com/chat/completions"


class ServiceError(Exception):
    def __init__(self, code, message, status=502):
        self.code, self.message, self.status = code, message, status
        super().__init__(message)


class DeepSeek:
    def __init__(self):
        self.model = os.environ.get("DEEPSEEK_MODEL") or "deepseek-flash"

    def ready(self):
        return bool(api_key())

    def call(self, stage, payload, prompt=None):
        key = api_key()
        if not key:
            raise ServiceError("key_missing", "尚未配置 DeepSeek API Key。请在本机运行「配置DeepSeek密钥.cmd」。", 503)
        body = {"model": self.model, "messages": [{"role": "system", "content": prompt or PROMPTS[stage]},
                {"role": "user", "content": json.dumps(payload, ensure_ascii=False)}],
                "response_format": {"type": "json_object"}, "thinking": {"type": "disabled"},
                "temperature": {"generate": 0.55, "general": 0.6}.get(stage, 0.1),
                "max_tokens": {"generate": 4400, "review": 900, "route": 600, "answer": 2200,
                               "general": 1800}[stage]}
        req = Request(ENDPOINT, data=json.dumps(body).encode(), headers={
            "Content-Type": "application/json", "Authorization": "Bearer " + key}, method="POST")
        for attempt in range(2):
            try:
                with urlopen(req, timeout=75) as response:
                    result = json.load(response)
                choice = result["choices"][0]
                if choice["finish_reason"] != "stop":
                    raise ValueError("incomplete")
                obj = json.loads(choice["message"]["content"])
                if not isinstance(obj, dict) or not result.get("id") or not result.get("model"):
                    raise ValueError("invalid response")
                return obj, {"stage": stage, "model": result["model"], "id": result["id"],
                             "usage": result.get("usage", {})}
            except HTTPError as exc:
                if exc.code in (429, 500, 502, 503, 504) and not attempt:
                    time.sleep(1)
                    continue
                code, msg = {401: ("authentication", "DeepSeek 拒绝了密钥，请在本机重新配置。"),
                             403: ("permission", "此密钥无权调用当前 DeepSeek 模型。"),
                             402: ("balance", "DeepSeek 账户余额不足。"),
                             429: ("rate_limit", "DeepSeek 请求过于频繁，请稍后重试。")}.get(
                                 exc.code, ("provider", f"DeepSeek 返回 HTTP {exc.code}，请检查模型配置或稍后重试。"))
                raise ServiceError(code, msg, 429 if exc.code == 429 else 502) from None
            except (TimeoutError, OSError, URLError) as exc:
                raise ServiceError("network", "连接 DeepSeek 超时或网络不可用，请重试。", 503) from exc
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                if not attempt:
                    continue
                raise ServiceError("model_format", "DeepSeek 未返回完整的结构化结果，请重试。") from exc
