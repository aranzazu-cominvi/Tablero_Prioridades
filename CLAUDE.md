# Reunión de Resultados COMINVI — notas para continuar el trabajo

Responsable: Gibrán Ochoa Hernández (Supervisor de Procesos, COMINVI). **Trabaja en español**: respuestas, textos de la interfaz y mensajes de commit en español.
Perfil de trabajo: proyectos de mejora para la visualización de resultados en una empresa minera, formatos y KPIs por departamento.

## Qué es
Un solo archivo HTML (artefacto de Claude) con el dashboard de la reunión diaria de resultados y, dentro, un **tablero de proyección** a pantalla completa para supervisores.

- Artefacto publicado: https://claude.ai/artifact/FngmnPnRRka7mP6qVZwGqV (slug `77c0ebdc-08c5-4609-a304-e24b7d019288`)
- Stack: React 18 UMD + Recharts + Babel-standalone (JSX en el navegador) + SheetJS 0.18.5, todo por CDN. No hay bundler.
- `src/Dashboard_Editable.jsx` es la **fuente** (~9,100 líneas). `index.html` es el resultado de compilarla con `python3 build.py` (inserta el JSX en `src/template.html`). No edites `index.html` a mano.

## Flujo de trabajo
1. Editar `src/Dashboard_Editable.jsx`.
2. Revisar sintaxis: `esbuild src/Dashboard_Editable.jsx --loader:.jsx=jsx --outfile=/dev/null`.
3. `python3 build.py` → regenera `index.html`.
4. Publicar al artefacto (`publish_files` con slug arriba, `base_version` = versión vigente de `get_artifact`, archivo `index.html`). Si el clasificador rechaza la primera llamada, reenviar la misma una vez.
5. Commit de `src/` e `index.html` juntos.

## Datos compartidos (base de datos del artefacto)
Los datos viven en la BD del artefacto, no en el repo. Documentos en `dashboard/<clave>` con forma `{"value":"<JSON string>"}`; en el código se leen con `useSharedData(clave, valorInicial)`.
- `cominvi-prioridades-v1`: prioridades semanales (semana, ini, fin, meta, obras con plan/real/disparos/fechaDisp/estado).
- `cominvi-prioridades-mensuales-v1`: prioridades del mes.
- `cominvi-desarrollo-v1`: datos compactos del Excel de Desarrollo.
- `cominvi-disparos-prog-v1`: proyección de disparos programados (escena 3 del tablero). Hoy se transcribe a mano; falta un cargador.

## Tablero de proyección (`TableroProyeccion`)
Escenario de 1920×1080 escalado, escenas que rotan solas: `semana` → `mes` → `disparos` (`TP_ESCENAS`). Tema claro.
- Listas largas con scroll automático (`TpListaAuto`): duración de escena = max(30 s, ciclo de la lista + 3 s), tope 150 s.
- Estado de una obra: `prioEstadoKey(o, meta, modo, ini)` + `tpPrep`. Colores en `TP_ESTADOS`. Semanal: sin disparos hechos pasa de "espera" a "alerta" al vencer su fecha; con avance < 50 % = crítica, 50 %–meta = en riesgo, ≥ meta = cumplida.
- En el tablero "Cara de tope cerrada" se muestra como "Cumplida".
- Escena semanal: izquierda medidor + 4 módulos sombreados por avance (rojo < 50 %, naranja 50–99 %, verde 100 %; números en negro); derecha bloques grandes: nombre al centro, % + barra larga + metros a la derecha (ya sin calendario de turnos).
- Escena de disparos: todas las obras con disparo programado hoy y los 2 días siguientes (encabezado con día y fecha dd/mm/aa), prioritarias en amarillo, recortada hasta donde llegue `prog.hasta`.
- Logo COMINVI arriba a la derecha (`TP_LOGO`, PNG base64 con fondo transparente); sobre el título va "COMINVI · DESARROLLO".

## Cargadores de Excel
- `parsePresentacionExcel`: Presentación de resultados del mes. La hoja `APEGO DESARROLLO` es **opcional** (el Excel de Diciembre ya no la trae; sin ella se conservan obras críticas y adherencia).
- `parseDesarrolloExcel`: Reporte de Desarrollo (`Plan mes` y `Planeacion sem`).

## Pruebas locales
El entorno de pruebas no carga fuentes ni CDN. Para ver el tablero se compila solo la sección del tablero con esbuild (con stubs de `useSharedData` y `prioEstadoKey`) y se captura con Playwright. La fuente de respaldo es más ancha que Barlow Condensed (la real), así que un texto que se amontona en la prueba suele estar bien en producción.

## Módulo de Seguridad (`SeguridadPanel`)
Rediseño ejecutivo (clases `sg-*`): encabezado "REPORTE DIARIO DE SEGURIDAD" con fecha editable (`cominvi-seg-kpis-v1.fechaReporte`, si no existe usa hoy), 4 KPI (días sin accidentes = dato; accidentes = incidentes tipo ACT/AP; incidentes = el resto; condiciones = registros de `cominvi-notas-seguridad-v1`), tarjetas de incidentes y condiciones, RIT hoy/mañana. Los registros de condiciones siguen siendo texto libre: `sgParseCondicion` saca ubicación (Xo y nivel), tipo, estado (verde/naranja/rojo) y acción SOLO de lo que dice el texto; si no lo dice, no se muestra ni se inventa. Todo es editable en modo edición, directo en las tarjetas: título/subtítulo y fecha (`kpis.titulo/subtitulo/fechaReporte`), el KPI de días sin accidentes (dato manual `kpis.diasSinAccidentes`); accidentes/incidentes/condiciones SIEMPRE se cuentan solos desde los registros (se ignoran los `kpis.accidentes/incidentes/condiciones` guardados), incidentes (`ubic/estado/accion` opcionales además de folio/tipo/descripcion/turno/fecha) y condiciones (texto libre se interpreta; al editarla se guarda como objeto `{ubic,tipo,estado,texto,accion}`; `sgNormCondicion` acepta ambos formatos), RIT. CCRM y evidencia fotográfica se conservan debajo.

**Memoria por día de Seguridad:** el encabezado dice "REPORTE DIARIO" y el botón de fecha abre un calendario (`SgCalendario`). El día en curso (fecha del equipo) es el tablero en vivo; al editar en modo edición, tras 1.2 s se guarda un registro del día en `cominvi-seg-dia-AAAA-MM-DD` ({kpis, incidentes, notas, rit, ccrm}; sin evidencia fotográfica) y se marca en `cominvi-seg-hist-indice-v1` ({"AAAA-MM-DD":1}). Al elegir otro día, `SgDia` carga su registro con el mismo diseño (solo editable en modo edición; si no existe, muestra "Sin registro guardado"). `SeguridadPanel` es el contenedor; `SgVista` es el diseño.

## Pendientes
- Cargador para la proyección de disparos (`cominvi-disparos-prog-v1`): definir cómo llegará la proyección de la semana siguiente (Excel, imagen o tabla).
- Significado de las celdas rosas en la tabla de disparos programados (hoy cuentan como disparos normales).
- Diferencia 104.6 % vs 110.1 % en Extracción.

**Encabezado fusionado de Seguridad:** ya no hay encabezado propio (`SgEncabezado` se eliminó). El módulo superior de la agenda muestra "Seguridad (REPORTE DIARIO)" y el selector de fecha/calendario se dibuja ahí mediante un portal al hueco `#sg-topbar-slot` (si el hueco no existe, el selector se muestra dentro del panel). Ya no se edita `kpis.titulo/subtitulo`. Las tarjetas de incidentes/condiciones están en flex centrado (560 px), se estiran al mismo alto por fila y alinean sus secciones por `data-sg` (placeholders `.sg-ph`); cada tarjeta se abre en grande con `PantallaCompleta` y las fotos con clic.

**Secciones de Seguridad en vista:** solo 3 títulos, según aplique: ACCIDENTES (tipos AP/ACT), INCIDENTES (DE/ALERTA) y CONDICIONES (todas, ordenadas por estado: actividad detenida → requiere atención → controlada → sin estado; el estado se ve en la etiqueta de cada tarjeta). En modo edición hay dos bloques: "Accidentes e incidentes" y "Condiciones". CCRM se muestra en anillos (`CcrmAnillo`) con marca del % programado.

**Módulo Capricornio (agenda #7):** ya no muestra el Pareto de demoras (se eliminó `ParetoDemorasPanel`). Es el mismo `MantenimientoPanel` de Mantenimiento con otro catálogo: `FLOTA_CAPRI` (familia **Camión** CA-453…CA-472 sin 467/468, 18 unidades, y familia **Operadores**, 16 nombres tomados de la tabla de colores). Datos en `cominvi-capricornio-flota-v1` y notas en `cominvi-capricornio-incidencias-v1`. `MantenimientoPanel`/`MantCarrusel` reciben `catalogo` y `claveIncidencias`; las funciones `entradaFlota/flotaDeFamilia/opcionesFamilia/contarEconomicosFamilia/resumenFlotilla/sincronizarFlota` aceptan el catálogo como último parámetro (por omisión `FLOTA_CATALOGO` de Mantenimiento). `etq` en el catálogo cambia textos por familia (Operadores: columna "Operador", "No disponibles", "+ Agregar operador"; clase `mc-nom` ensancha la primera columna). El doc viejo `cominvi-capricornio-v1` ya no se usa.

**Disponibilidad del mes (Capricornio):** la gráfica de abajo es `CapriDisponibilidadMes` (se pasa a `MantenimientoPanel` con `renderGrafica`; Mantenimiento conserva su gráfica de barras). Muestra, por familia (Camión / Operadores) y por mes (◀ ▶): % de disponibilidad, curva diaria en SVG y matriz equipo × día. Datos en `cominvi-capricornio-disp-v1` (`{"CA-458":{"2026-12-26":1,"2026-12-27":0}}`; 1 = fuera de servicio, 0 = corregido a disponible). Los días se marcan solos desde la "fecha de paro" de cada fila de la tabla hasta hoy (solo donde no hay dato; no pisa correcciones) y se conservan aunque la fila se elimine; en modo edición un clic en una celda alterna ✕/disponible. No hay historia anterior a lo que se capture en la tabla.

**Alta desde la matriz de disponibilidad:** en modo edición, un clic en la celda de HOY de un equipo que no está en la tabla abre el mismo recuadro de "Agregar equipo" (`MantNuevoRegistro` con `inicial={eco, fecha}`, estado `alta` en `MantenimientoPanel`; `renderGrafica(rows, alta)`). En días anteriores el clic solo alterna ✕/disponible. Si hoy el equipo sigue en la tabla, el clic en su ✕ muestra un aviso (primero se elimina de la tabla).

**Operadores por cuadrilla (Capricornio):** `CapricornioPanel` envuelve a `MantenimientoPanel`. La lista de operadores vive en `cominvi-capricornio-operadores-v1` (`[{nombre, cuadrilla: 1|2|3|null}]`; si no existe se usa `OPERADORES_CAPRI_INICIAL`, los 16 nombres sin cuadrilla). El filtro Todas / Cuadrilla 1-3 (`CuadrillaPills`) está en el lado del módulo Operadores y en la gráfica de disponibilidad; reduce el catálogo de la familia Operadores (`soloLista`: las filas de otros operadores se ocultan pero siguen guardadas) y por tanto "Disponibles de N", la matriz y los KPI. En modo edición, "Administrar operadores" (`CapriOperadoresAdmin`) agrega, asigna cuadrilla y elimina (doble clic; al eliminar también salen sus filas de la tabla; el historial de la matriz se conserva). La pestaña Camión/Operadores de la gráfica y el carrusel de arriba están sincronizados (`familiaSel` / `onFamilia` en `MantCarrusel`). Ya no hay leyenda de ayuda bajo la matriz.

**Operadores como personas:** la familia Operadores ya no usa la tabla; `MantPersonas` dibuja una tarjeta por operador (icono de persona verde = presente, rojo = ausente, nombre debajo y, si falta, el motivo; insignia C1-C3 si tiene cuadrilla). Se activa con `etq.personas` en el catálogo; `etq.simple` hace que el recuadro de alta pida solo operador y "Motivo del ausentismo" (fecha = día del clic o hoy; la fila se guarda con `falla: true`, `avance: null`). En modo edición: clic en una tarjeta verde abre el recuadro con el operador ya elegido; en una roja se edita el motivo y "Ya regresó ✓" elimina la fila.

**Regreso a operar (Capricornio):** el estado de `cominvi-capricornio-disp-v1` vive en `CapricornioPanel` (se pasa a `CapriDisponibilidadMes` como `marks/saveMarks/status`). Al quitar una fila de la tabla (botón "Ya regresó ✓" de operadores o "Eliminar" de camiones) `onSaveFilas` pone en 0 la marca de HOY de esa unidad (no vuelve a marcarse sola); los días anteriores se conservan como historial.

**Cuadrilla visible (Capricornio):** la cuadrilla que se muestra (Todas / 1 / 2 / 3) se elige SOLO en modo edición y se guarda en `cominvi-capricornio-cuadrilla-v1` (número 0-3). Fuera de edición `CuadrillaPills` (`fija`) solo muestra una etiqueta con la cuadrilla elegida y no se puede cambiar; vale igual para el módulo de Operadores y para la gráfica de disponibilidad.

**Operadores reales de Capricornio (28-dic-2026):** `OPERADORES_CAPRI_DATOS` trae los 49 operadores de las 3 cuadrillas (A = 1: 16, B = 2: 17, C = 3: 16; nombres en el orden de las listas, apellidos primero; no incluye "STAND BY" ni "VACANTE"). Son la lista inicial por omisión; la vigente está en `cominvi-capricornio-operadores-v1`. Los 16 nombres de prueba anteriores ya no existen.
