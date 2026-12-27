/*
 * Reporte diario RH · CoMinVi · Mina Aranzazu
 * Indicador general ejecutivo construido con los datos del "Tablero RH Aranzazu".
 * React + Tailwind + Framer Motion + lucide-react. Gráficos SVG nativos (velocímetros y barras).
 * Los datos van en DATA (sin nombres de personas): se regeneran desde el tablero en cada corte.
 */
import React, { useEffect, useRef, useState } from "react";
import { motion, animate, useReducedMotion, useInView, MotionConfig, AnimatePresence } from "framer-motion";
import {
  Users, UserMinus, Sun, Moon, CalendarCheck, Gauge, TrendingDown, Briefcase,
  Ticket, Camera, MapPin, Plane, Stethoscope, FileClock, UserX, HardHat, Info,
} from "lucide-react";

const DATA = /*DATA*/ null;

/* Paleta CoMinVi: azul marino institucional, azul acero, ámbar minero, esmeralda; el naranja es el del logotipo. */
const C = { navy: "var(--navy)", steel: "var(--steel)", amber: "var(--amber)", green: "var(--green)", red: "var(--red)" };

/* ---------- utilidades ---------- */
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const ymd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const dmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ""); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; };
const fmtLargo = (d) => d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtCorto = (d) => d.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (a, b) => (b ? (a / b) * 100 : 0);
const nf = (n, d = 0) => n.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
const ease = [0.22, 1, 0.36, 1];

function useCount(to, decimals = 0, delay = 0) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) { setV(to); return; }
    const c = animate(0, to, { duration: 1.4, delay: 0.25 + delay, ease, onUpdate: setV });
    return () => c.stop();
  }, [to, reduce, delay]);
  return [ref, nf(v, decimals)];
}

function Num({ value, decimals = 0, suffix = "", className = "", delay = 0 }) {
  const reduce = useReducedMotion();
  const [ref, txt] = useCount(value, decimals, delay);
  return (
    <motion.span ref={ref} className={"inline-block tabular-nums " + className}
      initial={reduce ? false : { y: "0.45em", scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 210, damping: 13, delay: 0.15 + delay }}>
      <span className="mv-num" style={{ animationDelay: `${1.45 + delay}s` }}>{txt}{suffix}</span>
    </motion.span>
  );
}

/* Tarjeta Bento. Entra escalonada y, cada vez que aparece en pantalla (o al tocarla), vuelve a animar sus datos.
   En reposo siempre muestra el dato final (capturas y exportaciones salen completas). */
function Card({ children, className = "", i = 0 }) {
  const reduce = useReducedMotion();
  const ref = useRef(null), prev = useRef(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [run, setRun] = useState(0);
  useEffect(() => {
    /* la primera lectura no cuenta: las tarjetas visibles ya se animan al cargar */
    if (prev.current === null) { prev.current = ref.current.getBoundingClientRect().top < window.innerHeight * 0.75; return; }
    if (inView && !prev.current && !reduce) setRun((x) => x + 1);
    prev.current = inView;
  }, [inView, reduce]);
  return (
    <motion.section
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.05 + i * 0.08, ease }}
      whileHover={reduce ? undefined : { y: -4, transition: { duration: 0.25, delay: 0 } }}
      onClick={() => { if (!reduce && !String(window.getSelection())) setRun((x) => x + 1); }}
      className={"card rounded-3xl p-6 min-w-0 flex flex-col " + className}
    >
      <React.Fragment key={run}>{children}</React.Fragment>
    </motion.section>
  );
}

/* Renglón que entra deslizándose. */
function Row({ as = "li", k = 0, className = "", children, ...p }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return <M className={className} initial={reduce ? false : { opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.35 + k * 0.07, ease }} {...p}>{children}</M>;
}

function Head({ icon: Icon, title, sub, tint = C.navy }) {
  return (
    <div className="flex items-start gap-3 mb-4">
      <span className="mv-pop grid place-items-center w-9 h-9 rounded-xl shrink-0" style={{ background: `color-mix(in srgb, ${tint} 12%, transparent)`, color: tint }}>
        <Icon size={18} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold leading-tight text-ink">{title}</h3>
        {sub && <p className="text-[13px] text-ink3 leading-snug mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function Bar({ value, max, color, delay = 0, h = "h-2" }) {
  const reduce = useReducedMotion();
  return (
    <div className={"w-full rounded-full bg-track overflow-hidden " + h}>
      <motion.div
        className="mv-sheen h-full rounded-full"
        style={{ background: color }}
        initial={{ width: reduce ? `${pct(value, max)}%` : 0 }}
        animate={{ width: `${pct(value, max)}%` }}
        transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.2 + delay }}
      />
    </div>
  );
}

const Chip = ({ children, tone = "neu" }) => {
  const t = { ok: [C.green], warn: [C.amber], bad: [C.red], neu: ["var(--ink3)"], navy: [C.navy] }[tone][0];
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap"
      style={{ background: `color-mix(in srgb, ${t} 13%, transparent)`, color: tone === "neu" ? "var(--ink2)" : t }}>
      {children}
    </span>
  );
};

/* ---------- Nivel 1 ---------- */
function Activos({ d }) {
  const { total, O, A } = d.activos;
  return (
    <Card i={0}>
      <Head icon={Users} title="Personal activo" />
      <Num value={total} className="kpi" />
      <div className="mt-5">
        <div className="flex h-3 rounded-full overflow-hidden gap-[3px]">
          <motion.div className="mv-sheen h-full rounded-l-full" style={{ background: C.navy }} initial={{ flexGrow: 0 }} animate={{ flexGrow: O }} transition={{ duration: 1.2, ease }} />
          <motion.div className="mv-sheen h-full rounded-r-full" style={{ background: C.amber }} initial={{ flexGrow: 0 }} animate={{ flexGrow: A }} transition={{ duration: 1.2, ease, delay: 0.1 }} />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          {[["Operativos", O, C.navy], ["Administrativos", A, C.amber]].map(([l, v, c]) => (
            <div key={l} className="min-w-0">
              <div className="flex items-center gap-1.5 text-[13px] text-ink3"><i className="w-2 h-2 rounded-full" style={{ background: c }} />{l}</div>
              <div className="text-[22px] font-semibold tracking-tight text-ink tabular-nums"><Num value={v} delay={0.1} /> <span className="text-[13px] font-medium text-ink3"><Num value={pct(v, total)} suffix=" %" delay={0.2} /></span></div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-auto pt-5">
        <ul className="space-y-2">
          {d.activos.deps.map(([n, v, o], k) => (
            <Row key={n} k={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 items-center text-[13px]">
              <span className="text-ink2 truncate">{n}</span><span className="font-semibold text-ink tabular-nums"><Num value={v} delay={k * 0.07} /></span>
              <div className="col-span-2 flex h-1.5 rounded-full bg-track overflow-hidden mt-1" style={{ width: `${pct(v, d.activos.deps[0][1])}%` }}>
                <motion.i className="h-full" style={{ background: C.navy }} initial={{ width: 0 }} animate={{ width: `${pct(o, v)}%` }} transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.3 + k * 0.08 }} />
                <motion.i className="h-full" style={{ background: C.amber }} initial={{ width: 0 }} animate={{ width: `${pct(v - o, v)}%` }} transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.4 + k * 0.08 }} />
              </div>
            </Row>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Bajas({ d }) {
  const b = d.bajas, mx = Math.max(1, ...b.dias.map((x) => x[1]));
  return (
    <Card i={1}>
      <Head icon={UserMinus} tint={C.red} title="Bajas · 7 días" sub={`${ymd(b.ini).getDate()}–${ymd(b.fin).getDate()} ${MES[ymd(b.fin).getMonth()]}`} />
      <div className="flex items-end justify-between gap-3">
        <Num value={b.total} className="kpi" />
        <div className="flex items-end gap-1.5 h-12 pb-2" aria-label="Bajas por día">
          {b.dias.map(([day, n], k) => (
            <div key={day} className="flex flex-col items-center gap-1" title={`${fmtCorto(ymd(day))}: ${n}`}>
              <motion.i className="mv-wave block w-2.5 rounded-full" style={{ background: n ? C.red : "var(--track)", animationDelay: `${1.2 + k * 0.14}s` }}
                initial={{ height: 4 }} animate={{ height: 4 + (n / mx) * 30 }} transition={{ duration: 0.8, delay: 0.3 + k * 0.05, ease }} />
              <span className="text-[10px] text-ink3 leading-none">{ymd(day).toLocaleDateString("es-MX", { weekday: "narrow" })}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        <Chip tone="navy"><Num value={b.O} /> operativas</Chip><Chip tone="warn"><Num value={b.A} /> administrativas</Chip>
      </div>
      <ul className="mt-4 space-y-2">
        {b.cats.map(([n, v]) => (
          <li key={n} className="flex items-center justify-between gap-3 text-[13.5px]">
            <span className="text-ink2 truncate">{n}</span>
            <span className="font-semibold text-ink tabular-nums">{v}</span>
          </li>
        ))}
        {!b.cats.length && <li className="text-[13.5px] text-ink3">Sin bajas en la semana.</li>}
      </ul>
    </Card>
  );
}

function Criticas({ d }) {
  const r = d.crit, dia = r.reduce((s, x) => s + x.dia, 0), noche = r.reduce((s, x) => s + x.noche, 0);
  const pue = r.reduce((s, x) => s + x.pueble, 0), vac = r.reduce((s, x) => s + x.vac, 0);
  const mx = Math.max(...r.map((x) => x.pueble));
  return (
    <Card i={2}>
      <Head icon={HardHat} tint={C.steel} title="Categorías críticas" sub={`Hoy · ${ymd(d.corte).getDate()} ${MES[ymd(d.corte).getMonth()]}`} />
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2"><Sun size={20} className="mv-sun" style={{ color: C.amber }} /><Num value={dia} className="text-[34px] font-bold tracking-tight text-ink" /></div>
        <div className="flex items-center gap-2"><Moon size={19} className="mv-moon" style={{ color: C.navy }} /><Num value={noche} className="text-[34px] font-bold tracking-tight text-ink" /></div>
      </div>
      <div className="text-[13px] text-ink3 mt-1"><Num value={pue} /> en Pueble − <Num value={vac} /> de vacaciones = <b className="text-ink font-semibold"><Num value={pue - vac} delay={0.2} /></b></div>
      <ul className="mt-4 space-y-3">
        {r.map((x, k) => (
          <Row key={x.k} k={k}>
            <div className="flex justify-between gap-2 text-[13px] mb-1">
              <span className="text-ink2 truncate">{x.n}</span>
              <span className="tabular-nums text-ink3 whitespace-nowrap flex items-center gap-1"><Sun size={12} style={{ color: C.amber }} /><b className="text-ink font-semibold"><Num value={x.dia} delay={k * 0.07} /></b><Moon size={11} className="ml-1" style={{ color: C.navy }} /><b className="text-ink font-semibold"><Num value={x.noche} delay={0.08 + k * 0.07} /></b><span className="ml-1">de <Num value={x.disp} delay={0.14 + k * 0.07} /></span>{x.vac > 0 && <span className="ml-1 flex items-center gap-0.5" title="De vacaciones"><Plane size={11} className="mv-plane" style={{ color: C.steel }} />{x.vac}</span>}</span>
            </div>
            <div className="flex h-2 rounded-full bg-track overflow-hidden" style={{ width: `${pct(x.pueble, mx)}%` }}>
              <motion.i className="mv-sheen h-full" style={{ background: C.amber }} initial={{ width: 0 }} animate={{ width: `${pct(x.dia, x.pueble)}%` }} transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.25 + k * 0.08 }} />
              <motion.i className="mv-sheen h-full" style={{ background: C.navy }} initial={{ width: 0 }} animate={{ width: `${pct(x.noche, x.pueble)}%` }} transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.35 + k * 0.08 }} />
            </div>
          </Row>
        ))}
      </ul>
    </Card>
  );
}

function Esperado({ d }) {
  if (d.esperado.pendiente) {
    const p = d.esperado;
    return (
      <Card i={3}>
        <Head icon={CalendarCheck} tint={C.green} title="Personal esperado" />
        <Num value={p.plantilla} className="kpi" />
        <div className="text-[13px] text-ink3 mt-1">activos en la base</div>
        <div className="mt-auto pt-6 rounded-2xl bg-soft p-4 flex items-start gap-3">
          <FileClock size={18} style={{ color: C.amber }} className="shrink-0 mt-0.5" />
          <div className="text-[13.5px] text-ink2 leading-snug">Incidencias pendientes.<br /><span className="text-ink3">Se actualizan a las 8:45.</span></div>
        </div>
      </Card>
    );
  }
  const { ayer: A, hoy: H } = d.esperado;
  const dif = H.total - A.total;
  const cols = [
    ["Ayer", "registrado", A, C.steel],
    ["Hoy", "proyección", H, C.green],
  ];
  const rows = [
    ["Vacaciones", "vac", Plane, C.steel], ["Faltas", "fal", UserX, C.red],
    ["Permisos", "per", FileClock, C.amber], ["Incapacidades", "inc", Stethoscope, C.green],
  ];
  return (
    <Card i={3}>
      <Head icon={CalendarCheck} tint={C.green} title="Personal esperado" />
      <div className="grid grid-cols-2 gap-4">
        {cols.map(([l, s, e, c], k) => (
          <div key={l} className={"min-w-0 " + (k ? "pl-4 border-l border-[var(--line)]" : "")}>
            <div className="text-[13px] font-semibold text-ink mb-1">{l} <span className="font-normal text-ink3 whitespace-nowrap">· {ymd(e.fecha).getDate()} {MES[ymd(e.fecha).getMonth()]}</span></div>
            <Num value={e.total} delay={k * 0.15} className="text-[clamp(36px,3.4vw,46px)] font-bold tracking-[-0.045em] leading-none text-ink" />
            <div className="mt-2.5"><Bar value={e.total} max={e.plantilla} color={c} delay={k * 0.15} h="h-2" /></div>
          </div>
        ))}
      </div>

      <div className="mt-auto pt-4">
        <div className="grid grid-cols-[minmax(0,1fr)_3.2rem_3.2rem] gap-x-2 text-[11.5px] text-ink3 pb-1.5 border-b border-[var(--line)]">
          <span>Ausencias</span><span className="text-right">Ayer</span><span className="text-right">Hoy</span>
        </div>
        {rows.map(([l, k, I, c], n) => (
          <Row as="div" key={k} k={n} className="grid grid-cols-[minmax(0,1fr)_3.2rem_3.2rem] gap-x-2 items-center py-1.5 text-[13px]">
            <span className="flex items-center gap-1.5 text-ink2 truncate"><I size={14} style={{ color: c }} className={"shrink-0 " + (k === "vac" ? "mv-plane" : "")} />{l}</span>
            <span className="text-right tabular-nums text-ink3"><Num value={A[k]} delay={n * 0.07} /></span>
            <span className="text-right tabular-nums font-semibold text-ink"><Num value={H[k]} delay={0.08 + n * 0.07} /></span>
          </Row>
        ))}
        <div className="grid grid-cols-[minmax(0,1fr)_3.2rem_3.2rem] gap-x-2 items-center pt-2 mt-1 border-t border-[var(--line)] text-[13px]">
          <span className="flex items-start gap-1.5 text-ink2 leading-snug"><Info size={14} style={{ color: C.amber }} className={"shrink-0 mt-0.5 " + (H.sincap ? "mv-beat" : "")} />No tiene registro de chequeo</span>
          <span className="text-right tabular-nums text-ink3"><Num value={A.sincap} delay={0.3} /></span>
          <span className="text-right tabular-nums font-semibold text-ink"><Num value={H.sincap} delay={0.35} /></span>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Nivel 2 ---------- */
const ZONAS = [[0, 3, C.green, "Óptimo"], [3, 4, C.amber, "Precaución"], [4, 8, C.red, "Crítico"]];
const MAXG = 8;

function GaugeSVG({ value, label }) {
  const reduce = useReducedMotion();
  const R = 92, cx = 120, cy = 116, sw = 16;
  const ang = (v) => Math.PI * (1 - Math.min(v, MAXG) / MAXG);
  const pt = (v, r = R) => [cx + r * Math.cos(ang(v)), cy - r * Math.sin(ang(v))];
  const arc = (a, b, r = R) => { const [x1, y1] = pt(a, r), [x2, y2] = pt(b, r); return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`; };
  const deg = (Math.min(value, MAXG) / MAXG) * 180 - 90;
  const zona = ZONAS.find(([a, b]) => value >= a && value < b) || ZONAS[2];
  return (
    <svg viewBox="0 0 240 140" className="w-full max-w-[300px] mx-auto overflow-visible" role="img" aria-label={`${label}: ${nf(value, 2)} %`}>
      <path d={arc(0, MAXG)} fill="none" stroke="var(--track)" strokeWidth={sw} strokeLinecap="round" />
      {ZONAS.map(([a, b, c], k) => (
        <motion.path key={k} d={arc(a + (k ? 0.06 : 0), b - (k < 2 ? 0.06 : 0))} fill="none" stroke={c} strokeWidth={sw} strokeLinecap={k === 0 || k === 2 ? "round" : "butt"}
          style={{ opacity: c === zona[2] ? 1 : 0.28 }}
          initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.2 + k * 0.15, ease }} />
      ))}
      {[0, 2, 4, 6, 8].map((t) => { const [x, y] = pt(t, R - 22); return <text key={t} x={x} y={y + 4} textAnchor="middle" className="fill-[var(--ink3)]" style={{ fontSize: 10 }}>{t}</text>; })}
      <motion.path d={arc(0, Math.max(0.05, Math.min(value, MAXG)), R - 12)} fill="none" stroke={zona[2]} strokeWidth={3} strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduce ? { duration: 0 } : { duration: 1.1, delay: 1.5, ease }} />
      <motion.g style={{ originX: `${cx}px`, originY: `${cy}px` }} initial={{ rotate: reduce ? deg : -90 }} animate={{ rotate: reduce ? deg : [-90, 90, deg - 7, deg + 4, deg] }}
        transition={reduce ? { duration: 0 } : { duration: 2.6, delay: 0.35, times: [0, 0.38, 0.76, 0.89, 1], ease: "easeInOut" }}>
        <motion.g style={{ originX: `${cx}px`, originY: `${cy}px` }} animate={reduce ? { rotate: 0 } : { rotate: [0, 0.8, -0.6, 0.4, 0] }} transition={reduce ? { duration: 0 } : { duration: 3.6, delay: 3.2, repeat: Infinity, repeatDelay: 0.8, ease: "easeInOut" }}>
          <line x1={cx} y1={cy} x2={cx} y2={cy - R + 4} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />
        </motion.g>
      </motion.g>
      <circle cx={cx} cy={cy} r={7} fill="var(--card)" stroke="var(--ink)" strokeWidth={3} />
    </svg>
  );
}

function GaugeBlock({ title, a }) {
  const zona = ZONAS.find(([x, y]) => a.mes >= x && a.mes < y) || ZONAS[2];
  const tone = zona[3] === "Óptimo" ? "ok" : zona[3] === "Precaución" ? "warn" : "bad";
  const delta = a.mes - a.prev;
  return (
    <div className="min-w-0 flex flex-col items-center text-center">
      <div className="text-[14px] font-semibold text-ink mb-1">{title}</div>
      <GaugeSVG value={a.mes} label={title} />
      <div className="-mt-1"><Num value={a.mes} decimals={2} suffix=" %" className="text-[36px] font-bold tracking-tight text-ink" delay={1} /></div>
      <div className="flex flex-wrap justify-center gap-1.5 mt-1">
        <Chip tone={tone}>{zona[3]}</Chip>
        <Chip tone={delta <= 0 ? "ok" : "bad"}><span className={delta <= 0 ? "mv-down" : "mv-up"}>{delta <= 0 ? "▼" : "▲"}</span> {nf(Math.abs(delta), 2)} pts</Chip>
      </div>
      <div className="text-[12px] text-ink3 mt-2 tabular-nums"><Num value={a.perdidos} delay={0.4} /> ausencias de <Num value={a.planeados} delay={0.4} /> turnos</div>
    </div>
  );
}

function Ausentismo({ d }) {
  return (
    <Card i={4} className="lg:col-span-7">
      <Head icon={Gauge} tint={C.steel} title="Ausentismo operativo vs. administrativo" sub="Mes en curso · meta < 4 %" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1 items-center">
        <GaugeBlock title="Operativo" a={d.aus.O} />
        <GaugeBlock title="Administrativo" a={d.aus.A} />
      </div>
      <div className="flex flex-wrap justify-center gap-4 mt-5 text-[12px] text-ink3">
        {ZONAS.map(([a, b, c, l]) => <span key={l} className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />{l}</span>)}
      </div>
    </Card>
  );
}

function Rotacion({ d }) {
  const r = d.rot, reduce = useReducedMotion();
  const mx = Math.max(r.meta * 1.5, ...r.serie.map((x) => x[2])) * 1.14;
  const cur = r.serie[r.serie.length - 1];
  return (
    <Card i={5} className="lg:col-span-5">
      <Head icon={TrendingDown} tint={C.navy} title="Rotación del mes" sub={`${MES[r.m - 1]} ${r.y} · ${r.curso ? "en curso" : "cierre"} · meta < 4 %`} />
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <Num value={r.mes} decimals={2} suffix=" %" className="kpi" />
        <div className="text-right text-[13px] text-ink3 leading-relaxed">
          <div><b className="text-ink font-semibold tabular-nums"><Num value={r.bajas} /></b> bajas · <b className="text-ink font-semibold tabular-nums"><Num value={r.altas} delay={0.1} /></b> {r.altas === 1 ? "alta" : "altas"}</div>
          {r.nocuentan > 0 && <div className="text-[12px]">+{r.nocuentan} bajas que no cuentan</div>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        <Chip tone={r.mes < r.meta ? "ok" : "bad"}>{r.mes < r.meta ? "Bajo la meta" : "Sobre la meta"}</Chip>
      </div>
      <div className="relative mt-6 h-[150px] flex-1 min-h-[150px]">
        <motion.div initial={{ opacity: 0, scaleX: reduce ? 1 : 0 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ duration: 0.9, delay: 0.7, ease }} className="absolute inset-x-0 border-t border-dashed z-10 origin-left" style={{ bottom: `${pct(r.meta, mx)}%`, borderColor: C.red }}>
          <span className="absolute right-0 -top-5 text-[11px] font-medium" style={{ color: C.red }}>Meta 4 %</span>
        </motion.div>
        <div className="absolute inset-0 flex items-end gap-[6px]">
          {r.serie.map(([y, m, v, n], k) => {
            const last = k === r.serie.length - 1;
            return (
              <div key={`${y}-${m}`} className="flex-1 h-full flex flex-col justify-end items-center group min-w-0" title={`${MES[m - 1]} ${y}: ${nf(v, 2)} % · ${n} bajas`}>
                <motion.span className={"relative z-20 rounded px-0.5 bg-[var(--card)] text-[9.5px] sm:text-[11px] leading-none mb-1 tabular-nums " + (last ? "font-bold text-ink" : "text-ink3")}
                  initial={reduce ? false : { opacity: 0, y: 10, scale: 0.5 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.75 + k * 0.07 }}>{nf(v, 1)}</motion.span>
                <motion.div className={"w-full rounded-t-md rounded-b-sm " + (last ? "mv-sheen mv-glow" : "")}
                  style={{ background: last ? C.navy : v >= r.meta ? `color-mix(in srgb, ${C.red} 55%, transparent)` : `color-mix(in srgb, ${C.steel} 35%, transparent)` }}
                  initial={{ height: reduce ? `${pct(v, mx)}%` : 0 }} animate={{ height: `${pct(v, mx)}%` }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 10, delay: 0.25 + k * 0.07 }} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex gap-[6px] mt-1.5">
        {r.serie.map(([y, m], k) => <span key={k} className={"flex-1 text-center text-[10.5px] min-w-0 " + (k === r.serie.length - 1 ? "text-ink font-semibold" : "text-ink3")}>{MES[m - 1].slice(0, 1).toUpperCase()}<span className="hidden sm:inline">{MES[m - 1].slice(1)}</span></span>)}
      </div>
    </Card>
  );
}

/* ---------- Nivel 3 ---------- */
function Pipeline({ d }) {
  const r = d.rec, ind = dmy(r.ind);
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const dias = ind ? Math.round((ind - hoy) / 864e5) : null;
  const estado = dias == null ? ["Sin fecha registrada", "bad"] : dias > 1 ? [`Faltan ${dias} días`, "ok"] : dias === 1 ? ["Mañana", "warn"] : dias === 0 ? ["Hoy", "warn"] : ["Fecha vencida", "bad"];
  const sinCand = Math.max(0, r.vacantes - r.proceso - r.listos);
  return (
    <Card i={6} className="lg:col-span-5">
      <Head icon={Briefcase} tint={C.navy} title="Atracción de talento" />
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-soft p-4 min-w-0">
          <div className="text-[12.5px] text-ink3">Vacantes</div>
          <Num value={r.vacantes} className="text-[40px] font-bold tracking-tight text-ink leading-none" />
        </div>
        <div className="rounded-2xl bg-soft p-4 min-w-0">
          <div className="text-[12.5px] text-ink3">Por contratar</div>
          <Num value={r.pendientes} className="text-[40px] font-bold tracking-tight text-ink leading-none" />
        </div>
      </div>
      <ul className="mt-4 mb-4 divide-y divide-[var(--line)]">
        {r.rows.map(([area, cat, n, p, l, tipo], k) => (
          <Row key={cat} k={k} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
            <div className="min-w-0"><div className="text-ink font-medium truncate">{cat}</div></div>
            <Chip tone={l ? "ok" : p ? "warn" : "bad"}>{l ? `${l} listo` : p ? "En proceso" : "Sin candidato"}</Chip>
          </Row>
        ))}
      </ul>
      <motion.div className="ticket mv-ticket mt-auto rounded-3xl p-5 text-white relative overflow-hidden"
        initial={{ opacity: 0, y: 14, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: 0.8, delay: 0.6, ease }}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-[12.5px] text-white/75"><Ticket size={15} />Próxima inducción</div>
          <span className={"rounded-full px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap " + (estado[1] === "bad" ? "mv-beat bg-[var(--red)]" : estado[1] === "warn" ? "bg-[var(--amber)] text-[#1b1300]" : "bg-white/15")}>{estado[0]}</span>
        </div>
        <div className="text-[28px] font-bold tracking-tight leading-tight mt-2">{ind ? cap(ind.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })) : r.ind || "—"}</div>
        <div className="perf my-4" />
        <div className="grid grid-cols-3 gap-2 text-[12px] text-white/70">
          <div>Meta<b className="block text-[20px] text-white">{Number(r.meta) ? <Num value={Number(r.meta)} delay={0.5} /> : r.meta || "—"}</b></div>
          <div>Listos<b className="block text-[20px] text-white"><Num value={r.listos} delay={0.6} /></b></div>
          <div>En proceso<b className="block text-[20px] text-white"><Num value={r.proceso} delay={0.7} /></b></div>
        </div>
      </motion.div>
    </Card>
  );
}

/* Carrusel de fotos de un evento: cambia cada 5 s, con fundido; se pausa al pasar el cursor. */
const FOTO_MS = 5000;
function Carrusel({ e }) {
  const reduce = useReducedMotion();
  const [bad, setBad] = useState({});
  const fotos = (e.fotos && e.fotos.length ? e.fotos : e.cover ? [e.cover] : []).filter((f) => !bad[f]);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const n = fotos.length, k = n ? i % n : 0;
  useEffect(() => {
    if (n < 2 || pausa) return;
    const t = setInterval(() => setI((x) => x + 1), FOTO_MS);
    return () => clearInterval(t);
  }, [n, pausa]);
  useEffect(() => { if (n > 1) { const im = new Image(); im.src = fotos[(k + 1) % n]; } }, [k, n]);
  const ir = (x) => setI(((x % n) + n) % n);
  if (!n) return <div className="w-full h-full ticket grid place-items-center"><Camera size={36} className="text-white/60" /></div>;
  return (
    <div className="absolute inset-0" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <AnimatePresence initial={false}>
        <motion.img key={fotos[k]} src={fotos[k]} alt={`${e.t} · foto ${k + 1} de ${n}`}
          className="mv-photo absolute inset-0 w-full h-full object-cover"
          onError={() => setBad((x) => ({ ...x, [fotos[k]]: 1 }))}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.9, ease }} />
      </AnimatePresence>
      {n > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/55 backdrop-blur px-2.5 py-1 text-[11.5px] font-medium text-white tabular-nums">{k + 1} / {n}</span>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-2.5 flex justify-center gap-1 rounded-full bg-black/40 backdrop-blur px-2" role="tablist" aria-label="Fotos del evento">
            {fotos.map((f, j) => (
              <button key={f} type="button" role="tab" aria-selected={j === k} aria-label={`Foto ${j + 1}`} onClick={() => ir(j)}
                className="h-6 grid place-items-center px-0.5">
                <i className={"block h-1.5 rounded-full transition-all duration-300 " + (j === k ? "w-5 bg-white" : "w-1.5 bg-white/55")} />
              </button>
            ))}
          </div>
        </>
      )}
      {n === 1 && <span className="absolute right-3 top-3 rounded-full bg-black/55 backdrop-blur px-2.5 py-1 text-[11.5px] font-medium text-white">1 foto</span>}
    </div>
  );
}

function Eventos({ d }) {
  return (
    <Card i={7} className="lg:col-span-7">
      <Head icon={Camera} tint={C.amber} title="Eventos CoMinVi" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
        {d.eventos.map((e, k) => (
          <motion.article key={e.id} className="rounded-3xl overflow-hidden bg-soft flex flex-col min-w-0"
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.5 + k * 0.12, ease }}>
            <div className="relative flex-1 min-h-[220px] overflow-hidden">
              <Carrusel e={e} />
              <span className="absolute left-3 top-3 rounded-full bg-black/55 backdrop-blur px-2.5 py-1 text-[11.5px] font-medium text-white">{e.cat}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <div className="text-[12px] text-ink3">{fmtCorto(ymd(e.d))}</div>
              <h4 className="text-[18px] font-semibold tracking-tight leading-snug text-ink">{e.t}</h4>
              <div className="flex items-center gap-1 text-[12.5px] text-ink3"><MapPin size={13} />{e.lugar}</div>
            </div>
          </motion.article>
        ))}
      </div>
    </Card>
  );
}

/* ---------- Página (sin encabezado: lo aporta el tablero que la aloja) ---------- */
export default function ReporteDiarioRH() {
  const d = DATA;
  const corte = ymd(d.corte);
  return (
    <MotionConfig reducedMotion="user">
    <main className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-3 pb-8 sm:pb-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <Activos d={d} /><Bajas d={d} /><Criticas d={d} /><Esperado d={d} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 mt-4 sm:mt-5">
        <Ausentismo d={d} /><Rotacion d={d} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 mt-4 sm:mt-5">
        <Pipeline d={d} /><Eventos d={d} />
      </div>

      <details className="card rounded-3xl px-6 py-4 mt-5 text-[13px] text-ink3 leading-relaxed">
        <summary className="cursor-pointer text-ink2 font-medium flex items-center gap-2"><Info size={15} />Fuentes y cálculo</summary>
        <ul className="mt-3 space-y-1.5 list-disc pl-5">
          <li>Todo proviene del Tablero RH Aranzazu, corte del {fmtLargo(corte)}. No se guardan nombres de personas.</li>
          <li>Personal activo: Base datos Aranzazu.xlsx, estatus Activo, dividido por la columna Tipo.</li>
          <li>Bajas: fecha de baja dentro de los 7 días que terminan en el corte, agrupadas por categoría (puesto).</li>
          <li>Categorías críticas: personal con nombre en PUEBLE ARANZAZU.xlsx (fecha {d.puebleFecha}) por categoría, menos quienes están hoy de vacaciones según Nóminas › Vacaciones programadas. Sol = cuadrilla en 1er. turno y luna = cuadrilla en 2do. turno según el encabezado del Pueble; el resto hasta «de N» es la cuadrilla en descanso. No descuenta faltas, permisos ni incapacidades.</li>
          <li>Personal esperado: totales diarios de la hoja ConcentradoGral de la Lista de Asistencia (semanal + quincenal). Faltas = F y FC; permisos = P, PP y PD; incapacidades = EG, I, IPM y EV. «No tiene registro de chequeo» = celda del día en blanco en la lista (sin contar bajas ni cambios de unidad); se muestra aparte y no se resta del personal esperado. Cada columna usa solo lo capturado en su propio día; mientras la captura de hoy no termine, Hoy puede subir o bajar. No descuenta descansos del rol ni Stand-by.</li>
          <li>Ausentismo y rotación: IR_IA 2024-2026 Aranzazu.xlsx; el mes en curso es un avance y llega hasta donde ese archivo esté capturado, que puede ser antes del corte. «Bajas que no cuentan» son las de la columna Bajas NO % y quedan fuera del porcentaje de rotación. La plantilla de rotación ({nf(d.rot.plantilla)}) viene de ese archivo y puede diferir de la base de personal.</li>
          <li>Reclutamiento: RESUMEN VACANTES.xlsx. Eventos: carpeta Eventos de Recursos Humanos.</li>
        </ul>
      </details>
    </main>
    </MotionConfig>
  );
}
