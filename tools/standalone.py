"""Package the game's named ES module imports, styles and atlases for local play."""
import base64
import json
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULES = {}
IMPORT = re.compile(r"^import\s+\{([^}]+)\}\s+from ['\"](.*?)['\"];", re.M)
EXPORT = re.compile(r"^export ((?:async )?(?:function|class|const) (\w+))", re.M)


def compile_module(path):
    if path in MODULES:
        if not MODULES[path]:
            raise ValueError(f"Circular import from {path}")
        return
    MODULES[path] = None

    def dependency(match):
        dep = posixpath.normpath(posixpath.join(posixpath.dirname(path), match[2]))
        compile_module(dep)
        return f"const {{{match[1]}}} = modules['{dep}'];"

    source = (ROOT / path).read_text(encoding="utf-8")
    source = IMPORT.sub(dependency, source)
    names = ", ".join(m[2] for m in EXPORT.finditer(source))
    source = EXPORT.sub(r"\1", source)
    if re.search(r"^(?:export|import) ", source, re.M):
        raise ValueError(f"Unsupported module syntax in {path}")
    if path == "js/art.js":
        source = source.replace("'art/' + name + '.webp'", "artURLs[name]")
    if path == "js/main.js":
        source = source.split("if ('serviceWorker' in navigator")[0]
    del MODULES[path]
    MODULES[path] = f"modules['{path}'] = (() => {{\n{source}\nreturn {{{names}}};\n}})();"


def build(filename):
    def stylesheet(match):
        css = (ROOT / match[1]).read_text(encoding="utf-8")
        css = re.sub(r"url\('\.\./art/(\w+)\.webp'\)", r"var(--art-\1)", css)
        return "<style>\n" + css + "</style>"

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<link rel="stylesheet" href="(.*?)">', stylesheet, html)
    html = re.sub(r"  <link .*?>\n", "", html)
    art = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode("ascii")
           for p in sorted((ROOT / "art").glob("*.webp"))}
    compile_module("js/main.js")
    script = """(() => {
'use strict';
const modules = Object.create(null);
const artURLs = """ + json.dumps(art) + """;
for (const [id, url] of Object.entries(artURLs)) {
  document.documentElement.style.setProperty('--art-'+id,'url("'+url+'")');
}
""" + "\n".join(MODULES.values()) + "\n})();"
    html = html.replace('<script type="module" src="js/main.js"></script>',
                        '<script>' + script.replace('</script', r'<\/script') + '</script>')
    Path(filename).write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "PokeNotMon-Prismfall.html")
