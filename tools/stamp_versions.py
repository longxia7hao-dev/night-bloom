#!/usr/bin/env python3
"""Cache-bust every JS module and the stylesheet by content hash.

ES module imports (`import ... from './art.js'`) carry no ?v=, so phones kept
serving stale modules for up to GitHub Pages' 10-minute max-age (or longer).
This writes an import map into index.html that rewrites each module URL to
`?v=<hash>`, plus hashed URLs for main.js and main.css. Run before every push:
    python3 tools/stamp_versions.py
"""
import hashlib, json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
h = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()[:10]

# Art is loaded by URL from art.js; fold the art hashes into art.js's version via ART_VERSION.
art = root / 'src/art.js'
art_hash = hashlib.sha256(b''.join(p.read_bytes() for p in sorted((root / 'assets/web').glob('*.webp')))).hexdigest()[:10]
src = art.read_text()
src = re.sub(r'const ART_VERSION = [^;]+;', f'const ART_VERSION = "{art_hash}";', src)
art.write_text(src)

imports = {}
for p in sorted((root / 'src').rglob('*.js')):
    rel = './' + p.relative_to(root).as_posix()
    imports[rel] = f'{rel}?v={h(p)}'

html_path = root / 'index.html'
html = html_path.read_text()
block = '<script type="importmap">' + json.dumps({'imports': imports}, indent=2) + '</script>'
html = re.sub(r'\s*<script type="importmap">.*?</script>', '', html, flags=re.S)
html = html.replace('<link rel="stylesheet"', block + '\n    <link rel="stylesheet"', 1)
html = re.sub(r'href="\./styles/main\.css[^"]*"', f'href="./styles/main.css?v={h(root / "styles/main.css")}"', html)
html = re.sub(r'src="\./src/main\.js[^"]*"', f'src="./src/main.js?v={h(root / "src/main.js")}"', html)
html_path.write_text(html)
print(f'stamped {len(imports)} modules, art {art_hash}')
