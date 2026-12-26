"""Run against a loopback or HTTPS gallery; Python websockets 16 was used."""
import json
import re
import sys
import urllib.request
from pathlib import Path
from urllib.error import HTTPError

from websockets.sync.client import connect

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8091"
root = Path(__file__).resolve().parents[1]

def fetch(path, mime=None):
    with urllib.request.urlopen(base + path, timeout=5) as r:
        if mime:
            assert r.headers.get_content_type() == mime, dict(r.headers)
        return r.read()

html = fetch("/", "text/html").decode()
assert "<h1" in html and ">Shiori</h1>" in html and ">0 clicks</output>" in html
assert 'command="show-modal"' in html and 'commandfor="sample-dialog"' in html
assert 'aria-labelledby="sample-dialog-title"' in html and 'method="dialog"' in html
assert 'href="/designer"' in html
for route, filename, mime in [
    ("/designer", "designer.html", "text/html"),
    ("/designer.js", "designer.js", "text/javascript"),
    ("/collections.css", "packages/irodori/collections.css", "text/css"),
    ("/FKlg2.png", "packages/irodori/FKlg2.png", "image/png"),
    ("/freak.css", "packages/irodori/freak.css", "text/css"),
    ("/studio.css", "packages/irodori/studio.css", "text/css"),
    ("/blueprint.js", "blueprint.js", "text/javascript"),
    ("/studio.js", "studio.js", "text/javascript"),
    ("/motion.css", "motion.css", "text/css"),
    ("/designer.css", "designer.css", "text/css"),
]:
    assert fetch(route, mime) == (root / filename).read_bytes()
assert fetch("/favicon.svg", "image/svg+xml") == (root / "favicon.svg").read_bytes()
assert fetch("/irodori.css", "text/css") == (root / "packages/irodori/irodori.css").read_bytes()
assert fetch("/shiori.css", "text/css") == (root / "shiori.css").read_bytes()
assert fetch("/source/kumiki.fk", "text/plain") == (root / "packages/kumiki/src/kumiki.fk").read_bytes()
assert fetch("/healthz") == b"ok"
try:
    fetch("/missing")
except HTTPError as e:
    assert e.code == 404
else:
    raise AssertionError("Unexpected successful /missing")

def el_id(tag, suffix):
    return int(re.search(r"<" + tag + r' data-ks="(\d+)"[^>]*>' + suffix, html)[1])

increment = el_id("button", "Add one</button>")
variant = el_id("button", "Switch to outline</button>")
disable = el_id("button", "Disable preview</button>")
theme = el_id("button", "Switch theme</button>")
output = el_id("output", "0 clicks</output>")
page = el_id("main", "")
url = base.replace("https://", "wss://", 1).replace("http://", "ws://", 1) + "/_ks/ito?resume=1&path=%2F"

def receive(ws):
    return json.loads(ws.recv(timeout=5))["p"]

def start(ws):
    ws.send("r\t\t0")
    result = receive(ws)
    assert any(p[0] == "s" for p in result), result

def click(ws, seq, element):
    ws.send(f"e\t{seq}\t{element}\tclick\t")
    return receive(ws)

with connect(url, origin=base, open_timeout=5) as a, connect(url, origin=base, open_timeout=5) as b:
    start(a)
    start(b)
    assert ["x", output, 0, "1 click"] in click(a, 1, increment)
    assert ["x", output, 0, "2 clicks"] in click(a, 2, increment)
    assert ["a", increment, "data-variant", "outline"] in click(a, 3, variant)
    patch = click(a, 4, disable)
    assert ["a", increment, "disabled", "disabled"] in patch and ["ra", increment, "data-ks-e"] in patch
    assert ["a", page, "data-theme", "light"] in click(a, 5, theme)
    assert ["x", output, 0, "1 click"] in click(b, 1, increment)

print("PASS: prerender, dialog markup, exact CSS/source bytes, health, 404, live clicks/props/theme, isolated tabs")
