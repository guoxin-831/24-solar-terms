"""Local DeepSeek credentials. The service only reads the key on its server."""
import ctypes
import getpass
import os
from pathlib import Path
from tempfile import NamedTemporaryFile


def state_dir():
    base = Path(os.environ.get("LOCALAPPDATA") or (Path.home() / ".local" / "share"))
    return base / "SolarTermsAI"


def protect(data, decrypt=False):
    if os.name != "nt":
        return data

    class Blob(ctypes.Structure):
        _fields_ = [("size", ctypes.c_uint32), ("data", ctypes.c_void_p)]

    buf = ctypes.create_string_buffer(data)
    src = Blob(len(data), ctypes.cast(buf, ctypes.c_void_p))
    dst = Blob()
    crypt = ctypes.windll.crypt32
    func = crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    if not func(ctypes.byref(src), None, None, None, None, 1, ctypes.byref(dst)):
        raise OSError("无法使用当前 Windows 账户解密或保存密钥")
    try:
        return ctypes.string_at(dst.data, dst.size)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(dst.data))


def api_key():
    key = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if key:
        return key
    path = state_dir() / "deepseek.credential"
    return protect(path.read_bytes(), decrypt=True).decode("utf-8") if path.is_file() else ""


def save_key(key):
    directory = state_dir()
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=directory, delete=False) as tmp:
        tmp.write(protect(key.encode("utf-8")))
    os.replace(tmp.name, directory / "deepseek.credential")


if __name__ == "__main__":
    value = getpass.getpass("DeepSeek API Key (input hidden): ").strip()
    if not value or any(c.isspace() for c in value):
        raise SystemExit("Invalid key. Nothing saved.")
    save_key(value)
    print("Key saved for the local DeepSeek service.")
