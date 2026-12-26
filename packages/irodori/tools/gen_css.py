"""Bake the Irodori stylesheets into src/irodori.fk.

Run after editing the stylesheet:  python3 tools/gen_css.py
Pass --check to fail (exit 1) when src/irodori.fk is out of date (CI does).
"""
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
root = here.parent
version = ""
for line in (root / "hangar.toml").read_text(encoding="utf-8").splitlines():
    if line.startswith("version"):
        version = line.split("=", 1)[1].strip().strip('"')
        break


def fk(line: str) -> str:
    # FREAK string literals escape backslash, quote and the interpolation braces.
    return line.replace("\\", "\\\\").replace('"', '\\"').replace("{", "\\{").replace("}", "\\}")


def stylesheet(task: str, filename: str) -> str:
    css = (root / filename).read_text(encoding="utf-8")
    lines = css.rstrip("\n").split("\n")
    body = "\n".join('    word_builder::append(out, "' + fk(line) + '\\n")' for line in lines)
    return """-- Serve this as text/css at /%s.
task %s() -> word {
    pilot out = word_builder::with_capacity(%d)
%s
    give back word_builder::finish(out)
}
""" % (filename, task, len(css.encode("utf-8")) + 64, body)


src = """-- Irodori stylesheets, baked by tools/gen_css.py. Don't edit by hand.

-- The package version, read from hangar.toml when this file was generated.
task irodori_version() -> word {
    give back "%s"
}

""" % version
src += stylesheet("irodori_css", "irodori.css")
src += "\n" + stylesheet("irodori_collections_css", "collections.css")
src += "\n" + stylesheet("irodori_freak_css", "freak.css")
src += "\n" + stylesheet("irodori_studio_css", "studio.css")

target = root / "src" / "irodori.fk"
if "--check" in sys.argv:
    if not target.exists() or target.read_text(encoding="utf-8") != src:
        print("src/irodori.fk is stale: run python3 tools/gen_css.py", file=sys.stderr)
        sys.exit(1)
    print("src/irodori.fk matches all stylesheets")
else:
    target.write_text(src, encoding="utf-8")
    print("Baked all stylesheets into src/irodori.fk")
