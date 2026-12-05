"""Construit la version web publiable (dist-web/) à partir de `npx expo export -p web`.

Usage : python3 scripts/build-web.py <dossier_export>
Les fichiers sont renommés en chemins courts et relatifs (a/N.ext, j/app.js) pour
fonctionner depuis n'importe quel sous-dossier.
"""
import base64, os, re, shutil, sys

src = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '..', 'dist-web')
shutil.rmtree(out, ignore_errors=True)
os.makedirs(os.path.join(out, 'a'))
os.makedirs(os.path.join(out, 'j'))
jsdir = os.path.join(src, '_expo/static/js/web')
bundle_name = [f for f in os.listdir(jsdir) if f.endswith('.js')][0]
js = open(os.path.join(jsdir, bundle_name), encoding='utf-8').read()
refs = sorted(set(re.findall(r'"(/assets/[^"]+)"', js)), key=lambda r: (r.rsplit('.', 1)[1] != 'png', r))
# Une version d'artefact contient au plus 512 fichiers : les plus petites images sont
# intégrées au bundle (data URI) pour rester sous MAX_FILES fichiers.
MAX_FILES = 460
size = lambda r: os.path.getsize(os.path.join(src, r.lstrip('/')))
inline = set(sorted(refs, key=size)[: max(0, len(refs) + 3 - MAX_FILES)])
MIME = {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'gif': 'image/gif'}
for ref in inline:
    ext = ref.rsplit('.', 1)[1].lower()
    data = base64.b64encode(open(os.path.join(src, ref.lstrip('/')), 'rb').read()).decode()
    js = js.replace(f'"{ref}"', f'"data:{MIME.get(ext, "application/octet-stream")};base64,{data}"')
refs = [r for r in refs if r not in inline]
for i, ref in enumerate(refs):
    ext = ref.rsplit('.', 1)[1]
    shutil.copy(os.path.join(src, ref.lstrip('/')), os.path.join(out, 'a', f'{i}.{ext}'))
    js = js.replace(f'"{ref}"', f'"./a/{i}.{ext}"')
open(os.path.join(out, 'j', 'app.js'), 'w', encoding='utf-8').write(js)
html = open(os.path.join(src, 'index.html'), encoding='utf-8').read()
html = html.replace('<html lang="en">', '<html lang="fr">')
html = re.sub(r'src="/_expo/static/js/web/[^"]+"', 'src="./j/app.js"', html)
html = html.replace('href="/favicon.ico"', 'href="./favicon.ico"')
html = html.replace('</style>', '  html, body, #root { touch-action: none; overscroll-behavior: none; }\n    </style>', 1)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
shutil.copy(os.path.join(src, 'favicon.ico'), os.path.join(out, 'favicon.ico'))
print(len(refs), 'assets,', len(inline), 'intégrées')
