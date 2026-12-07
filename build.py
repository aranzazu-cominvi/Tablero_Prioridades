#!/usr/bin/env python3
"""Regenera index.html (artefacto de una sola página) a partir de src/Dashboard_Editable.jsx."""
import pathlib
raiz = pathlib.Path(__file__).parent
jsx = (raiz / "src" / "Dashboard_Editable.jsx").read_text()
tpl = (raiz / "src" / "template.html").read_text()
cola = 'const root = ReactDOM.createRoot(document.getElementById("root"));\nroot.render(<Root />);\n'
html = tpl.replace("/*__JSX__*/", jsx + cola, 1)
(raiz / "index.html").write_text(html)
print("index.html generado:", len(html), "bytes")
