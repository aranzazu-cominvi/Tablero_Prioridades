#!/usr/bin/env python3
"""Reconstruye ../src/rh.html (copia del "Reporte diario RH") a partir de data.json y fotos/.
Uso:  cd rh-kit && python3 -I construir.py
- data.json: el objeto DATA del artefacto de RH (mismas llaves). Las fotos se listan como "eventos/<nombre>.jpg".
- fotos/<nombre>.jpg: la foto; si no existe, se omite. Se reduce a 800 px (calidad 76) si es mayor.
Después: cd .. && python3 build.py  (incrusta src/rh.html en index.html)."""
import base64, io, json, os, subprocess
aqui = os.path.dirname(os.path.abspath(__file__))
os.chdir(aqui)
if not os.path.isdir('node_modules'):
    subprocess.run(['npm', 'install', '--no-audit', '--no-fund', '--silent'], check=True)
d = json.load(open('data.json'))

def foto_uri(ruta):
    f = os.path.join('fotos', os.path.basename(ruta))
    if not os.path.isfile(f):
        return None
    raw = open(f, 'rb').read()
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        if max(im.size) > 800 or len(raw) > 140_000:
            im.thumbnail((800, 800))
            b = io.BytesIO(); im.save(b, 'JPEG', quality=76, optimize=True, progressive=True); raw = b.getvalue()
    except ImportError:
        pass
    return 'data:image/jpeg;base64,' + base64.b64encode(raw).decode()

for e in d.get('eventos', []):
    e['fotos'] = [u for u in (foto_uri(f) for f in e.get('fotos', [])) if u]
    e.pop('cover', None)

src = open('ReporteDiarioRH.template.jsx').read()
assert '/*DATA*/ null' in src
open('ReporteDiarioRH.jsx', 'w').write(src.replace('/*DATA*/ null', json.dumps(d, ensure_ascii=False, indent=1)))
subprocess.run(['npx', 'esbuild', 'main.jsx', '--bundle', '--minify', '--format=iife', '--jsx=automatic', '--loader:.jsx=jsx',
                '--define:process.env.NODE_ENV="production"', '--outfile=dist.js', '--log-level=warning'], check=True)
subprocess.run(['npx', 'tailwindcss', '-i', 'base.css', '-o', 'dist.css', '--minify'], check=True, stderr=subprocess.DEVNULL)
js = open('dist.js').read().replace('</script', '<\\/script'); css = open('dist.css').read()
aviso = ('(function(){function e(){try{parent.postMessage({rhAlto:Math.ceil(document.body.getBoundingClientRect().height),'
         'rhCorte:%s,rhGen:%s},"*")}catch(x){}}if(window.ResizeObserver)new ResizeObserver(e).observe(document.body);'
         'window.addEventListener("load",e);e();})();') % (json.dumps(d.get('corte', '')), json.dumps(d.get('generado', '')))
html = f'''<!DOCTYPE html>
<html lang="es" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reporte diario RH</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
<style>{css}</style></head>
<body><div id="root"><p style="padding:40px 24px;font:600 20px -apple-system,Inter,sans-serif;color:#6E6E73">Reporte diario RH · cargando indicadores…</p></div>
<script>{js}</script>
<script>{aviso}</script></body></html>'''
open(os.path.join('..', 'src', 'rh.html'), 'w').write(html)
print('src/rh.html generado:', len(html), 'bytes')
