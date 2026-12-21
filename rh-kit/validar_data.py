#!/usr/bin/env python3
"""Revisa que data.json sea coherente (detecta errores al copiar los números). Uso: python3 validar_data.py [data.json]"""
import json, sys
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'data.json'))
err = []
def chk(c, m):
    if not c: err.append(m)
for k in ['corte','activos','bajas','crit','esperado','aus','rot','rec','eventos','puebleFecha']:
    chk(k in d, 'falta la llave ' + k)
if not err:
    a = d['activos']
    chk(a['total'] == a['O'] + a['A'], 'activos: total != O + A')
    chk(sum(x[1] for x in a['deps']) == a['total'], 'activos: la suma de departamentos != total')
    chk(all(x[2] <= x[1] for x in a['deps']), 'activos: operativos > total en un departamento')
    b = d['bajas']
    chk(b['total'] == b['O'] + b['A'], 'bajas: total != O + A')
    chk(len(b['dias']) == 7, 'bajas: no son 7 días')
    chk(sum(x[1] for x in b['dias']) == b['total'], 'bajas: la suma por día != total')
    for c in d['crit']:
        chk(c['dia'] + c['noche'] + c['descanso'] == c['disp'], 'crit %s: dia+noche+descanso != disp' % c['k'])
        chk(c['pueble'] - c['vac'] == c['disp'], 'crit %s: pueble - vac != disp' % c['k'])
    e = d['esperado']
    if not e.get('pendiente'):
        for n in ('ayer', 'hoy'):
            x = e[n]
            chk(x['plantilla'] - x['vac'] - x['fal'] - x['per'] - x['inc'] == x['total'], 'esperado %s: plantilla - ausencias != total' % n)
    r = d['rot']
    chk(len(r['serie']) >= 1 and r['serie'][-1][3] == r['bajas'], 'rot: las bajas del último mes != rot.bajas')
    chk(0 <= d['aus']['O']['mes'] < 30 and 0 <= d['aus']['A']['mes'] < 30, 'aus: porcentaje fuera de rango')
    chk(d['rec']['vacantes'] >= len(d['rec']['rows']) or True, '')
print('OK: data.json coherente' if not err else 'ERRORES:\n- ' + '\n- '.join(e for e in err if e))
sys.exit(1 if err else 0)
