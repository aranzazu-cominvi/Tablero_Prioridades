#!/usr/bin/env python3
"""Regenera index.html (artefacto de una sola página) a partir de src/Dashboard_Editable.jsx."""
import pathlib, base64
raiz = pathlib.Path(__file__).parent
jsx = (raiz / "src" / "Dashboard_Editable.jsx").read_text()
tpl = (raiz / "src" / "template.html").read_text()
cola = 'const root = ReactDOM.createRoot(document.getElementById("root"));\nroot.render(<Root />);\n'
rh = base64.b64encode((raiz / "src" / "rh.html").read_bytes()).decode()
html = tpl.replace("/*__RH__*/", rh, 1).replace("/*__JSX__*/", jsx + cola, 1)
(raiz / "index.html").write_text(html)
print("index.html generado:", len(html), "bytes")
