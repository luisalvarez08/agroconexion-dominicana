"""Prueba de extremo a extremo: login + subida de foto de perfil."""
import base64
import json
import urllib.request

BASE = "http://127.0.0.1:8000/api/v1"

png_1px = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
)

# 1) Login
req = urllib.request.Request(
    f"{BASE}/auth/login",
    data=json.dumps(
        {"email": "carlos.jimenez@demanoenmano.do", "password": "DeMano2026!"}
    ).encode(),
    headers={"Content-Type": "application/json"},
)
resp = json.load(urllib.request.urlopen(req))
token = resp["accessToken"]
uid = resp["user"]["id"]
print("login ok:", resp["user"]["name"], "| documentId:", repr(resp["user"]["documentId"]))

# 2) Subida de foto (multipart manual)
boundary = "----dmmtestboundary"
body = (
    f"--{boundary}\r\n"
    'Content-Disposition: form-data; name="file"; filename="perfil.png"\r\n'
    "Content-Type: image/png\r\n\r\n"
).encode() + png_1px + f"\r\n--{boundary}--\r\n".encode()

req = urllib.request.Request(
    f"{BASE}/uploads/profile-image",
    data=body,
    headers={
        "Content-Type": f"multipart/form-data; boundary={boundary}",
        "Authorization": f"Bearer {token}",
    },
)
resp = json.load(urllib.request.urlopen(req))
url = resp["profileImageUrl"]
print("upload ok:", url)

# 3) Verificar que la imagen se sirve
img = urllib.request.urlopen(f"http://127.0.0.1:8000{url}").read()
print("served ok:", len(img), "bytes")

# 4) Rechazo de tipo inválido
try:
    body_bad = (
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="file"; filename="virus.txt"\r\n'
        "Content-Type: text/plain\r\n\r\n"
    ).encode() + b"malicious" + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        f"{BASE}/uploads/profile-image",
        data=body_bad,
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Authorization": f"Bearer {token}",
        },
    )
    urllib.request.urlopen(req)
    print("ERROR: aceptó un .txt")
except urllib.error.HTTPError as e:
    print("rechazo tipo inválido ok:", e.code)
