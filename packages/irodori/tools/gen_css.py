"""Bake irodori.css into src/irodori.fk as a FREAK word.

Run after editing the stylesheet:  python3 tools/gen_css.py
Pass --check to fail (exit 1) when src/irodori.fk is out of date (CI does).
"""
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
root = here.parent
css = (root / "irodori.css").read_text(encoding="utf-8")
version = ""
for line in (root / "hangar.toml").read_text(encoding="utf-8").splitlines():
    if line.startswith("version"):
        version = line.split("=", 1)[1].strip().strip('"')
        break


def fk(line: str) -> str:
    # FREAK string literals escape backslash, quote and the interpolation braces.
    return line.replace("\\", "\\\\").replace('"', '\\"').replace("{", "\\{").replace("}", "\\}")


lines = css.rstrip("\n").split("\n")
body = "\n".join('    word_builder::append(out, "' + fk(line) + '\\n")' for line in lines)

src = """-- irodori: the Irodori stylesheet, baked from irodori.css by
-- tools/gen_css.py. Don't edit by hand.

-- The package version, read from hangar.toml when this file was generated.
task irodori_version() -> word {
    give back "%s"
}

-- The whole stylesheet, byte for byte the same as irodori.css. Serve it as
-- text/css (for example at /irodori.css) and link it before your own CSS.
task irodori_css() -> word {
    pilot out = word_builder::with_capacity(%d)
%s
    give back word_builder::finish(out)
}
""" % (version, len(css.encode("utf-8")) + 64, body)

target = root / "src" / "irodori.fk"
if "--check" in sys.argv:
    if not target.exists() or target.read_text(encoding="utf-8") != src:
        print("src/irodori.fk is stale: run python3 tools/gen_css.py", file=sys.stderr)
        sys.exit(1)
    print("src/irodori.fk matches irodori.css")
else:
    target.write_text(src, encoding="utf-8")
    print("src/irodori.fk: %d lines of css" % len(lines))
