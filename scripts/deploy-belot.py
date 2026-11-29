"""Start Belot behind its named Cloudflare tunnel."""
import json
import pathlib
import socket
import subprocess
import time
import urllib.request

root = pathlib.Path(__file__).resolve().parents[1]
env_path = root / ".env"
PUBLIC_URL = "https://belot-score.sanea.dev"

def run(*args, capture=False):
    return subprocess.run(args, check=True, text=True,
                          stdout=subprocess.PIPE if capture else None).stdout

def save(values):
    lines = env_path.read_text().splitlines()
    keys = set(values)
    lines = [line for line in lines if line.split("=", 1)[0] not in keys]
    lines.extend(f"{key}={value}" for key, value in values.items())
    env_path.write_text("\n".join(lines) + "\n")
    env_path.chmod(0o600)

settings = dict(line.split("=", 1) for line in env_path.read_text().splitlines()
                if "=" in line and not line.startswith("#"))
port = int(settings.get("WEB_PORT", "5008"))
containers = run("sudo", "docker", "compose", "ps", "-q", "web", capture=True).strip()
if not containers:
    reserved = run("sudo", "docker", "ps", "--format", "{{.Ports}}", capture=True)
    while True:
        with socket.socket() as sock:
            if sock.connect_ex(("127.0.0.1", port)) != 0 and f":{port}->" not in reserved:
                break
        port += 1
save({"WEB_PORT": str(port)})
run("sudo", "docker", "compose", "up", "-d", "--wait", "--wait-timeout", "180")

url = PUBLIC_URL
# Temporary quick tunnel, replaced by the named tunnel:
# def current_url(): reads the trycloudflare URL from belot-tunnel.service logs
# systemd-run --unit=belot-tunnel cloudflared tunnel --url http://127.0.0.1:{port}
save({"CORS_ORIGIN": url})
run("sudo", "docker", "compose", "up", "-d", "--wait", "--wait-timeout", "180")
for attempt in range(60):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=10) as response:
            assert json.load(response)["status"] == "ok"
        break
    except Exception:
        if attempt == 59:
            raise
        time.sleep(2)
(root / ".public-url").write_text(url + "\n")
print(f"Belot: {url}\nMobile API: {url}/api")
