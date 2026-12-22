# Actualizar la copia del "Reporte diario RH"

El punto 2 de la agenda (Recursos humanos) muestra una **copia** del artefacto de RH, no un enlace en vivo
(el artefacto de RH es de otra organización y no se puede incrustar). Este documento dice cómo se actualiza.
**Se hace a pedido, con la persona presente**: Gibrán escribe "actualiza RH" en el chat. NO se puede automatizar: la tarea programada
intentada no pudo leer el artefacto de RH porque, al ser de otra organización, el sistema exige que la persona confirme cada lectura
(`read_shared_artifact`). Por eso se quitaron el botón "Actualizar" y la tarea programada.
Todo en español: mensajes y commits.

## Datos fijos
- Artefacto de RH (origen, de otra organización, solo lectura): slug `34c4d621-d2dc-4c5e-90d4-fd74ad3891e9`
  (https://claude.ai/artifact/7WwFjB3r3KiL5tykRNAtZ6).
- Tablero (destino): slug `77c0ebdc-08c5-4609-a304-e24b7d019288`. Se publica con `publish_files` (archivo `index.html`).
- Repositorio: `aranzazu-cominvi/Tablero_Prioridades` (GitHub). Código de la copia: carpeta `rh-kit/`.
- La copia muestra solo desde las tarjetas hacia abajo (sin el encabezado de RH: lo pone la agenda).
- (Sin uso desde que se quitó el botón) Estado de la actualización: documento de la base de datos del tablero `dashboard/cominvi-rh-estado-v1`
  con forma `{"value":"<JSON string>"}`; el JSON es `{"ultima":"<ISO>","estado":"ok|sin_cambios|error","corte":"AAAA-MM-DD","generado":"HH:MM","nota":"<texto corto en español>"}`.
  El tablero lo lee y lo muestra junto al botón. Escríbelo SIEMPRE al terminar (también si hay error o no hubo cambios).

## Pasos
1. **Repositorio.** Si no está en el disco, `add_repo` (owner `aranzazu-cominvi`, repo `Tablero_Prioridades`, access `push`),
   clónalo como indique la herramienta y registra la raíz con `register_repo_root`. Si ya está, `git pull`.
   Lee `CLAUDE.md` y este documento.
2. **Leer los datos de RH.** El objeto `DATA` solo existe dentro del `index.html` compilado de RH (minificado).
   - `read_file` (slug de RH, `path` = `index.html`, sin límite) o `read_artifact`: la respuesta trae `total_lines`; el `DATA`
     está justo antes del bloque de licencias que cierra el script (el archivo termina con muchas líneas de comentarios de licencias de lucide);
     el 22/12/2026 estaba hacia las "líneas" 88–104 de 334 (sondea con `offset`/`limit` pequeños). Busca `l1={generado:` (o el literal que empieza en `{generado:`)
     y llega hasta `fuente:{...}}`. Los acentos vienen como `\xE9` (JavaScript): conviértelos (`\xE9` = é, `\xF3` = ó, etc.).
     Las llaves de propiedad NO están minificadas (`activos`, `bajas`, `crit`, `puebleFecha`, `esperado`, `aus`, `rot`, `rec`, `eventos`, `corte`, `generado`).
   - Si RH agregó un archivo `data.json` a su artefacto (revisa con `read_artifact`, campo `content_files`), léelo y úsalo tal cual: es mejor.
   - Copia los valores SIN redondear ni reinterpretar. No inventes campos ni cifras. El logotipo (cadena base64 enorme) no se necesita.
3. **Escribir `rh-kit/data.json`** (JSON válido; las llaves van entre comillas; fechas como en el original). Las fotos de cada evento
   quedan como `"eventos/<nombre>.jpg"`. Luego `python3 rh-kit/validar_data.py`: si falla, vuelve a leer y corrige;
   si sigue fallando, NO publiques: escribe el estado `error` con la nota "Los datos de RH no cuadran: <qué>".
4. **¿Hubo cambios?** Compara con el `data.json` anterior (`git diff`). Si solo cambió `fuente` o nada, no publiques:
   estado `sin_cambios` (con `corte` y `generado` actuales) y termina.
5. **Fotos nuevas.** Para cada nombre de `eventos[].fotos` que no exista en `rh-kit/fotos/`:
   las imágenes del artefacto de RH NO se pueden leer directo (es de otra organización). Cópialas primero a nuestro tablero con
   `copy_file` (de `from_slug` RH a `slug` del tablero, misma ruta `eventos/<nombre>.jpg`; hasta 6 por llamada, `base_version` = versión vigente de `get_artifact`;
   vuelve a pedir la versión entre llamadas), y luego léelas con `read_file` sobre NUESTRO tablero (`paths`, `max_bytes` 4194304):
   cada imagen queda guardada en disco (la respuesta muestra `[Image source: /tmp/...jpg]` en el mismo orden que la lista `files`).
   Copia cada una a `rh-kit/fotos/<nombre>.jpg`. `construir.py` las reduce a 800 px. Haz las copias ANTES de publicar el `index.html`.
   Los eventos viejos que RH quite del `DATA` ya no se muestran; sus fotos pueden borrarse de `rh-kit/fotos/`.
6. **Compilar.** `cd rh-kit && python3 -I construir.py` (instala dependencias con npm la primera vez), luego `cd .. && python3 build.py`.
   Revisa con esbuild la sintaxis de `src/Dashboard_Editable.jsx` como indica `CLAUDE.md` si lo tocaste (normalmente no).
7. **Actualizar el artefacto.** `get_artifact` (versión vigente) y `publish_files` con `index.html` (etiqueta: "RH: actualización <corte>").
   Si el clasificador lo rechaza, reenvía la misma llamada una vez. Si hay conflicto de versión, vuelve a pedir `get_artifact` y reintenta.
8. **Commit y push** de `rh-kit/` (sin `node_modules`), `src/rh.html` e `index.html`; mensaje en español, con el pie
   `Co-Authored-By: Claude <noreply@anthropic.com>`.
9. **Estado.** Escribe `dashboard/cominvi-rh-estado-v1` (`db_write`) con estado `ok`, `corte`, `generado` y una nota corta
   ("Actualizado" y, si aplica, "fotos nuevas: N").

## Si algo cambió en el diseño de RH
Referencia de la última copia: plantilla de RH `kit/app.template.jsx` con `total_lines` = 574 (versión del artefacto de RH `1797865311-4efc`).
Lee `kit/app.template.jsx` de RH con `read_file` (solo el encabezado de la respuesta: `total_lines` y `version`).
Si `total_lines` cambió, igual actualiza los datos, pero agrega a la nota: "RH cambió el diseño de su reporte: pedir a Claude que revise la copia".
No intentes reescribir el diseño en una actualización automática.

## En lo que NO debes meterte
No cambies nada en el artefacto de RH (es de otra organización). No toques otros datos del tablero. No publiques sin pasar `validar_data.py`.
Al informar, di "actualicé el artefacto", nunca "publiqué".
