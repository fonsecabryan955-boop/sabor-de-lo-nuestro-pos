import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { Plus, Minus, X, Send, CheckCircle2, Clock, ChefHat, UtensilsCrossed, Receipt, Bike, BarChart3, Lock, Printer, UserCheck, Wallet, Tag, Tv, Percent, Users, Archive, ClipboardList, CalendarClock, Search } from "lucide-react";
const supabaseUrl = "https://tgzxcmorfgpblfsgwcgv.supabase.co";
const supabaseKey = "sb_publishable_BDJcoHqoybh94C8tm0AoLg_rsQuZ51P";
const supabase = createClient(supabaseUrl, supabaseKey);
const DEFAULT_BRANCH_ID = "main"; // ✅ Sucursal original (Masatepe) — no se toca para no perder los datos ya guardados
const BRANCHES_REGISTRY_ID = "__branches__"; // fila especial en pos_state que guarda la lista de sucursales
const RESTAURANT_NAME = "El Sabor de lo Nuestro Masatepe";
// Logo de marca para el pie (parte de atrás) de los recibos/comprobantes impresos:
// tenedor y cuchara juntos, "El Sabor de lo Nuestro" en naranja, "MASATEPE" debajo.
function brandLogoFooterHtml() {
  return `
    <div style="text-align:center; margin-top:12px; padding-top:8px; border-top:1px dashed #000;">
      <div style="font-weight:900; font-size:12px; letter-spacing:0.3px;">El Sabor de lo Nuestro</div>
      <div style="font-size:9px; letter-spacing:3px; margin-top:2px; font-weight:700;">MASATEPE</div>
    </div>`;
}
const SHIFT_START = "17:00";
const SHIFT_END = "21:00";
const LATE_GRACE_MIN = 10;
const DEFAULT_PIN = "1234";
const POLL_MS = 4000;
const PAYDAY_DAYS = [15, 30]; // días del mes en que aparece el aviso de pago (quincenal)
// Semilla inicial del menú — a partir de aquí el menú se administra desde la app (botón "Gestionar menú" en Mesas)
const DEFAULT_MENU = [
  { id: "b1", name: "Hamburguesa Clásica", price: 190, cat: "Hamburguesas", active: true },
  { id: "b2", name: "Kryspi Burguer", price: 200, cat: "Hamburguesas", active: true },
  { id: "b3", name: "Big Campeona", price: 250, cat: "Hamburguesas", active: true },
  { id: "f1", name: "Pingüi Frapp", price: 120, cat: "Frappés", active: true },
  { id: "f2", name: "Fresa Frapp", price: 120, cat: "Frappés", active: true },
  { id: "f3", name: "Oreo Frapp", price: 120, cat: "Frappés", active: true },
  { id: "f4", name: "Chocolate Frapp", price: 120, cat: "Frappés", active: true },
  { id: "c1", name: "Dedos de Pollo (6u)", price: 200, cat: "Chicken Mood", active: true },
  { id: "c2", name: "Alitas x6", price: 230, cat: "Chicken Mood", active: true },
  { id: "c3", name: "Alitas x12", price: 450, cat: "Chicken Mood", active: true },
  { id: "c4", name: "Alitas Fritas", price: 220, price12: 430, cat: "Chicken Mood", active: true },
  { id: "a1", name: "Hotdog", price: 60, cat: "Antojitos", active: true },
  { id: "a2", name: "Tacos al Pastor", price: 195, cat: "Antojitos", active: true },
  { id: "p1", name: "Panini de Pollo", price: 235, cat: "Paninis", active: true },
  { id: "p2", name: "Panini de Jamón", price: 190, cat: "Paninis", active: true },
  { id: "e1", name: "Papas Francesas", price: 50, cat: "Extras", active: true },
  { id: "e2", name: "Papas Cheddar", price: 100, cat: "Extras", active: true },
  { id: "e3", name: "Salchipapas", price: 160, cat: "Extras", active: true },
  { id: "s1", name: "Salsa BBQ", price: 30, cat: "Salsas", active: true },
  { id: "s2", name: "Salsa Buffalo", price: 30, cat: "Salsas", active: true },
  { id: "s3", name: "Salsa Ranch", price: 30, cat: "Salsas", active: true },
  { id: "s4", name: "Salsa de la Casa", price: 30, cat: "Salsas", active: true },
  { id: "d1", name: "Soda", price: 40, cat: "Bebidas", active: true },
  { id: "d2", name: "Té de Limón", price: 30, cat: "Bebidas", active: true },
  { id: "d3", name: "Jugo de Naranja", price: 40, cat: "Bebidas", active: true },
  { id: "d4", name: "Hi-C", price: 30, cat: "Bebidas", active: true },
];
const DEFAULT_CATS = [
  { name: "Hamburguesas", icon: "🍔" },
  { name: "Frappés", icon: "🥤" },
  { name: "Chicken Mood", icon: "🍗" },
  { name: "Antojitos", icon: "🌮" },
  { name: "Paninis", icon: "🥪" },
  { name: "Extras", icon: "🍟" },
  { name: "Salsas", icon: "🥫" },
  { name: "Bebidas", icon: "🧃" },
];
const INVENTORY_UNITS = ["unidad", "lb", "kg", "g", "litro", "ml", "paquete"];
const INVENTORY_CATEGORIES = ["Carnes", "Verduras y frutas", "Lácteos", "Abarrotes", "Bebidas", "Empaques y desechables", "Limpieza", "Otros"];
const EXPENSE_CATEGORIES = [
  { id: "Insumos", icon: "🍗", label: "Insumos / Materia prima", color: "#D1453A" },
  { id: "Luz", icon: "💡", label: "Luz", color: "#E8862E" },
  { id: "Agua", icon: "🚰", label: "Agua", color: "#3E7FD9" },
  { id: "Renta", icon: "🏠", label: "Renta / Alquiler", color: "#6A4FB6" },
  { id: "Mantenimiento", icon: "🔧", label: "Mantenimiento y reparaciones", color: "#158A4A" },
  { id: "Transporte", icon: "🚚", label: "Transporte / Combustible", color: "#0288D1" },
  { id: "Publicidad", icon: "📣", label: "Publicidad y marketing", color: "#D81B60" },
  { id: "Impuestos", icon: "🏛️", label: "Impuestos y trámites", color: "#455A64" },
  { id: "Otro", icon: "🧾", label: "Otro gasto", color: "#8a7a63" },
];
function expenseCatMeta(catId) {
  return EXPENSE_CATEGORIES.find((c) => c.id === (catId || "Otro")) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
}
const MOVEMENT_TYPES = {
  compra:      { label: "Compra / Entrada", short: "Compra",  dir: 1,  icon: "🟢", color: "#2E7D32", bg: "rgba(46,125,50,0.08)" },
  consumo:     { label: "Consumo manual",   short: "Consumo", dir: -1, icon: "📤", color: "#E8862E", bg: "rgba(232,163,61,0.10)" },
  merma:       { label: "Merma / Pérdida",  short: "Merma",   dir: -1, icon: "🔴", color: "#D1453A", bg: "rgba(193,39,45,0.08)" },
  ajuste_mas:  { label: "Ajuste por conteo (+)", short: "Ajuste +", dir: 1,  icon: "⚖️", color: "#3E7FD9", bg: "rgba(62,127,217,0.08)" },
  ajuste_menos:{ label: "Ajuste por conteo (−)", short: "Ajuste −", dir: -1, icon: "⚖️", color: "#3E7FD9", bg: "rgba(62,127,217,0.08)" },
  venta:       { label: "Venta (automático)", short: "Venta", dir: -1, icon: "🛒", color: "#8a7a63", bg: "rgba(138,122,99,0.08)" },
  // compatibilidad con registros antiguos
  entrada:     { label: "Entrada", short: "Entrada", dir: 1,  icon: "🟢", color: "#2E7D32", bg: "rgba(46,125,50,0.08)" },
  salida:      { label: "Salida", short: "Salida", dir: -1, icon: "🔴", color: "#D1453A", bg: "rgba(193,39,45,0.08)" },
};
const WING_SAUCES = [
  { id: "bbq", label: "BBQ" },
  { id: "buffalo", label: "Buffalo" },
  { id: "ranch", label: "Ranch" },
  { id: "casa", label: "Salsa de la Casa" },
];
function money(n) {
  return "C$" + (n || 0).toLocaleString("es-NI", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function nextFolio(log) {
  return (log || []).reduce((m, x) => Math.max(m, Number(x.folio) || 0), 0) + 1;
}
// Envío a domicilio: se guarda en el pedido (deliveryFee) y se suma como una línea más al cobrar e imprimir
function itemsWithFee(d) {
  const fee = Number(d.deliveryFee) || 0;
  const base = d.items || [];
  if (d.type === "pickup" || fee <= 0) return base;
  return [...base, { menuId: "__envio__", name: "Envío a domicilio", price: fee, qty: 1, isFee: true }];
}
function orderTotal(items) {
  return items.reduce((sum, it) => sum + it.price * it.qty, 0);
}
function methodLabel(s) {
  if (s.method === "Fiado") return `Fiado — ${s.fiadoPerson || "sin nombre"}${s.fiadoPaid ? " (ya pagado)" : " (pendiente)"}`;
  return s.method + (s.bank ? ` (${s.bank})` : "");
}
function markFiadoPaid(state, saleId, method, bank) {
  const mark = (arr) => arr.map((s) => (s.id === saleId ? { ...s, fiadoPaid: true, fiadoPaidAt: new Date().toISOString(), fiadoPaidMethod: method || "Efectivo", fiadoPaidBank: bank || null } : s));
  return { ...state, sales: mark(state.sales || []), salesLog: mark(state.salesLog || []) };
}
// Cobros de fiados anteriores que entraron como dinero real dentro de un rango de tiempo (por método).
function fiadoCollections(sales, start, end) {
  const inRange = sales.filter((s) => s.method === "Fiado" && s.fiadoPaid && s.fiadoPaidAt && new Date(s.fiadoPaidAt) >= start && new Date(s.fiadoPaidAt) <= end);
  const byMethod = (m) => inRange.filter((s) => (s.fiadoPaidMethod || "Efectivo") === m).reduce((sum, s) => sum + s.total, 0);
  return { efectivo: byMethod("Efectivo"), tarjeta: byMethod("Tarjeta"), transferencia: byMethod("Transferencia"), count: inRange.length };
}
// Monto de una venta que corresponde a un método de pago. Los encargos pagados con varios
// métodos (ej. anticipo por transferencia + saldo en efectivo) guardan `splitPayments`.
function saleAmountByMethod(s, method) {
  if (Array.isArray(s.splitPayments) && s.splitPayments.length) {
    return s.splitPayments.filter((p) => p.method === method).reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }
  return s.method === method ? s.total : 0;
}
const WEEKDAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
// Clasifica día por día el periodo [start, end] para un empleado: trabajado / falta / descanso / pendiente (futuro).
// restDay es 0-6 (domingo=0) o null si no tiene día de descanso fijo.
function attendanceBetween(employeeName, start, end, clockRecords, restDay) {
  const byDay = {};
  clockRecords.filter((r) => r.employee === employeeName).forEach((r) => {
    const key = new Date(r.time).toDateString();
    // Si hay un registro de trabajo y uno de falta el mismo día, el de trabajo manda.
    if (!byDay[key] || (byDay[key].absent && !r.absent)) byDay[key] = r;
  });
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const cur = new Date(start); cur.setHours(0, 0, 0, 0);
  const lastDay = new Date(end);
  const days = [];
  let worked = 0, absent = 0, rest = 0, pending = 0, late = 0;
  while (cur <= lastDay) {
    const key = cur.toDateString();
    const rec = byDay[key];
    let status;
    if (cur > todayEnd) status = "pendiente";
    else if (rec && !rec.absent) status = "trabajado";
    else if (restDay !== null && restDay !== undefined && restDay !== "" && cur.getDay() === Number(restDay)) status = "descanso";
    else status = "falta";
    if (status === "trabajado") { worked++; if (rec.late) late++; }
    else if (status === "falta") absent++;
    else if (status === "descanso") rest++;
    else pending++;
    days.push({ date: new Date(cur), status, late: rec ? rec.late : false });
    cur.setDate(cur.getDate() + 1);
  }
  return { days, worked, absent, rest, pending, late, totalDays: days.length };
}
// Rango calendario de la quincena activa (día 1-15 o 16-fin de mes), maneja meses de 28/29/30/31 días.
function quincenaRange(dateRef) {
  const d = dateRef || new Date();
  const year = d.getFullYear(), month = d.getMonth(), day = d.getDate();
  if (day <= 15) {
    return { start: new Date(year, month, 1, 0, 0, 0), end: new Date(year, month, 15, 23, 59, 59, 999), label: "Quincena 1 (día 1 al 15)" };
  }
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { start: new Date(year, month, 16, 0, 0, 0), end: new Date(year, month, lastDay, 23, 59, 59, 999), label: `Quincena 2 (día 16 al ${lastDay})` };
}
// Rango del mes calendario actual (día 1 al día de hoy). Al cambiar de mes el rango cambia
// solo — no hay que "reiniciar" nada a mano, el conteo arranca de cero automáticamente.
function monthToDateRange(dateRef) {
  const d = dateRef || new Date();
  const year = d.getFullYear(), month = d.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: new Date(year, month, 1, 0, 0, 0),
    end: new Date(year, month, lastDay, 23, 59, 59, 999),
    label: d.toLocaleDateString("es-NI", { month: "long", year: "numeric" }),
  };
}
const DEFAULT_SECTIONS = [
  { name: "Salón Principal", icon: "🍽️" },
];
function emptyTables() {
  return Array.from({ length: 5 }, (_, i) => ({ id: i + 1, status: "libre", kitchenStatus: null, items: [], section: "Salón Principal" }));
}
function initialState() {
  return {
    tables: emptyTables(),
    sections: DEFAULT_SECTIONS,
    deliveries: [],
    encargos: [],
    sales: [],
    expenses: [],
    employees: [],
    clockRecords: [],
    promotions: [],
    salesLog: [],
    expensesLog: [],
    payments: [],
    cashSessions: [],
    salesGoal: 0,
    pin: DEFAULT_PIN,
    menuItems: DEFAULT_MENU,
    menuCats: DEFAULT_CATS,
    inventory: [],
    inventoryLog: [],
  };
}
function todayStr() {
  return new Date().toDateString();
}
// Cascarón premium: menú lateral verde oscuro + barra superior de vidrio (en celular el menú es un cajón que se abre con ☰)
function ShellChrome({ nav, view, onNav, badgeCount, connError, connStatus, lastSync, audioReady, onSound, notifPermission, onNotif, adminUnlocked, onBackup, onPrinter, branchName, showBranch, salesLog }) {
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") { e.preventDefault(); setPalette((v) => !v); setQ(""); setSel(0); }
      else if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const palResults = nav.filter((n) => norm(n.label).includes(norm(q)));
  const GROUPS = [
    { label: "Operación", ids: ["mesas", "cocina", "caja", "delivery", "encargos"] },
    { label: "Negocio", ids: ["promos", "clientes", "empleados", "inventario"] },
    { label: "Análisis", ids: ["reportes", "global", "historial", "menutv"] },
  ];
  const byId = {};
  nav.forEach((n) => { byId[n.id] = n; });
  const used = new Set();
  const groups = GROUPS.map((g) => ({ label: g.label, items: g.ids.filter((id) => byId[id]).map((id) => { used.add(id); return byId[id]; }) })).filter((g) => g.items.length > 0);
  const rest = nav.filter((n) => !used.has(n.id));
  if (rest.length) groups.push({ label: "Más", items: rest });
  const go = (id) => { onNav(id); setOpen(false); };
  const dateLabel = new Date().toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <style>{`
        .shell-outer { padding-left: 272px; }
        .shell-side { position: fixed; top: 0; left: 0; bottom: 0; width: 272px; z-index: 30; display: flex; flex-direction: column; color: #fff; overflow: hidden;
          background: radial-gradient(420px 280px at 0% 0%, rgba(80,220,120,0.24), transparent 70%), radial-gradient(360px 280px at 100% 100%, rgba(232,134,46,0.18), transparent 70%), linear-gradient(185deg, #0E4A24 0%, #0A3A1C 55%, #062A13 100%);
          box-shadow: 10px 0 40px rgba(6,38,15,0.28); }
        .shell-side::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0.5;
          background-image: linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px); background-size: 34px 34px; }
        .shell-side > * { position: relative; }
        .shell-brand { display: flex; align-items: center; gap: 12px; padding: 22px 18px 16px; }
        .shell-logo { width: 46px; height: 46px; border-radius: 15px; display: flex; align-items: center; justify-content: center; font-size: 25px; flex-shrink: 0;
          background: linear-gradient(135deg, #3CD66B, #12A100); box-shadow: 0 8px 22px rgba(60,214,107,0.45), inset 0 1px 0 rgba(255,255,255,0.4); }
        .shell-brand-name { font-family: 'Fraunces', serif; font-weight: 600; font-size: 16px; line-height: 1.15; color: #FFF8E7; }
        .shell-brand-sub { font-size: 9.5px; letter-spacing: 4px; font-weight: 800; color: #F2C14E; margin-top: 4px; }
        .shell-nav { flex: 1; min-height: 0; overflow-y: auto; padding: 2px 14px 10px; }
        .shell-group { font-size: 10.5px; letter-spacing: 1.6px; text-transform: uppercase; color: rgba(255,255,255,0.4); font-weight: 800; padding: 14px 12px 6px; }
        .shell-item { position: relative; display: flex; align-items: center; gap: 12px; width: 100%; padding: 7px 10px; margin-bottom: 3px; border-radius: 14px; border: none; background: transparent; color: rgba(255,255,255,0.78); font-weight: 700; font-size: 13.5px; cursor: pointer; text-align: left; font-family: inherit; transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease; }
        .shell-item:hover { background: rgba(255,255,255,0.08); color: #fff; transform: translateX(3px); }
        .shell-item-ico { width: 34px; height: 34px; border-radius: 11px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.07); flex-shrink: 0; transition: background 0.18s ease, box-shadow 0.18s ease; }
        .shell-item.active { background: linear-gradient(90deg, rgba(60,214,107,0.32), rgba(60,214,107,0.06)); color: #fff; box-shadow: inset 0 0 0 1px rgba(120,255,160,0.22), 0 6px 18px rgba(0,0,0,0.18); }
        .shell-item.active .shell-item-ico { background: linear-gradient(135deg, #5BFF8A, #12A100); color: #04230f; box-shadow: 0 4px 14px rgba(60,214,107,0.55); }
        .shell-item.active::before { content: ""; position: absolute; left: -14px; top: 9px; bottom: 9px; width: 4px; border-radius: 0 6px 6px 0; background: #7CFFA3; box-shadow: 0 0 14px #7CFFA3; }
        .shell-item-badge { margin-left: auto; min-width: 20px; text-align: center; padding: 1px 7px; border-radius: 20px; background: linear-gradient(135deg, #FF7A45, #D1453A); color: #fff; font-size: 11px; font-weight: 800; line-height: 17px; box-shadow: 0 3px 10px rgba(209,69,58,0.5); animation: shellBadgePop 0.35s ease; }
        .shell-foot { padding: 12px 14px 16px; border-top: 1px solid rgba(255,255,255,0.08); }
        .shell-status { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.09); margin-bottom: 10px; }
        .shell-status.bad { background: rgba(209,69,58,0.22); border-color: rgba(255,120,100,0.35); }
        .shell-dot { width: 9px; height: 9px; border-radius: 50%; background: #5BFF8A; box-shadow: 0 0 10px #5BFF8A; animation: shellPulse 1.8s ease-in-out infinite; flex-shrink: 0; }
        .shell-status.bad .shell-dot { background: #FF6B5A; box-shadow: 0 0 10px #FF6B5A; }
        .shell-status-t { font-weight: 800; font-size: 12.5px; }
        .shell-status-s { font-size: 10.5px; color: rgba(255,255,255,0.6); margin-top: 1px; }
        .shell-tools { display: flex; gap: 8px; }
        .shell-tool { height: 36px; padding: 0 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.13); background: rgba(255,255,255,0.07); color: #fff; font-weight: 700; font-size: 12.5px; cursor: pointer; font-family: inherit; }
        .shell-tool.wide { flex: 1; }
        .shell-topbar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 12px; padding: 12px 28px; background: rgba(247,242,230,0.78); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid rgba(18,161,0,0.12); }
        .shell-burger { display: none; width: 40px; height: 40px; border-radius: 12px; border: 1px solid rgba(18,161,0,0.25); background: #fff; font-size: 18px; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
        .shell-scrim { display: none; }
        .shell-search { display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 12px; border-radius: 12px; border: 1px solid rgba(18,161,0,0.22); background: #fff; font-weight: 700; font-size: 12.5px; color: #14210F; cursor: pointer; font-family: inherit; }
        .shell-search kbd { font-family: inherit; font-size: 10.5px; font-weight: 800; color: #5C7A3D; background: rgba(18,161,0,0.08); border-radius: 6px; padding: 2px 6px; }
        .shell-pal-bg { position: fixed; inset: 0; z-index: 120; background: rgba(6,38,15,0.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: flex-start; padding: 12vh 14px 0; }
        .shell-pal { width: 100%; max-width: 480px; background: #FBF7EA; border-radius: 20px; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,0.4); border: 1px solid rgba(18,161,0,0.2); animation: shellViewIn 0.18s ease; }
        .shell-pal input { width: 100%; box-sizing: border-box; border: none; border-bottom: 1px solid rgba(18,161,0,0.15); padding: 16px 18px; font-size: 15px; font-weight: 700; background: transparent; font-family: inherit; box-shadow: none; }
        .shell-pal-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 11px 18px; border: none; background: transparent; font-weight: 700; font-size: 14px; cursor: pointer; text-align: left; font-family: inherit; color: #14210F; }
        .shell-pal-item.sel { background: rgba(18,161,0,0.12); }
        @keyframes shellPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }
        @media (max-width: 960px) {
          .shell-outer { padding-left: 0; }
          .shell-side { z-index: 90; width: min(84vw, 300px); transform: translateX(-104%); transition: transform 0.28s cubic-bezier(.22,1,.36,1); }
          .shell-side.open { transform: none; }
          .shell-scrim { display: block; position: fixed; inset: 0; z-index: 85; background: rgba(6,38,15,0.5); backdrop-filter: blur(2px); }
          .shell-burger { display: flex; }
          .shell-search span, .shell-search kbd { display: none; }
          .shell-topbar { padding: 10px 14px; }
        }
        @media print { .shell-side, .shell-topbar, .shell-scrim { display: none !important; } .shell-outer { padding-left: 0 !important; } }
      `}</style>
      {open && <div className="shell-scrim" onClick={() => setOpen(false)} />}
      <aside className={"shell-side" + (open ? " open" : "")}>
        <div className="shell-brand">
          <div className="shell-logo">🍔</div>
          <div>
            <div className="shell-brand-name">El Sabor de lo Nuestro</div>
            <div className="shell-brand-sub">MASATEPE</div>
          </div>
        </div>
        <nav className="shell-nav">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="shell-group">{g.label}</div>
              {g.items.map((n) => {
                const Icon = n.icon;
                const cnt = badgeCount(n.id);
                return (
                  <button key={n.id} className={"shell-item" + (view === n.id ? " active" : "")} onClick={() => go(n.id)}>
                    <span className="shell-item-ico"><Icon size={18} /></span>
                    <span>{n.label}</span>
                    {cnt > 0 && <span key={cnt} className="shell-item-badge">{cnt}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="shell-foot">
          <div className={"shell-status" + (connError ? " bad" : "")}>
            <span className="shell-dot" />
            <div style={{ minWidth: 0 }}>
              <div className="shell-status-t">{connError ? "Sin conexión" : "En línea"}</div>
              <div className="shell-status-s">
                {connError ? String(connError).slice(0, 38) : lastSync ? `sync ${lastSync.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}` : connStatus}
              </div>
            </div>
          </div>
          <div className="shell-tools">
            <button className="shell-tool wide" onClick={onSound} title="Activar o probar el sonido">{audioReady ? "🔊" : "🔇"} Sonido</button>
            {notifPermission !== "unsupported" && notifPermission !== "granted" && (
              <button className="shell-tool" onClick={onNotif} title="Activar notificaciones del sistema">🔔</button>
            )}
            {adminUnlocked && <button className="shell-tool" onClick={onBackup} title="Descargar respaldo de los datos">💾</button>}
            {adminUnlocked && <button className="shell-tool" onClick={onPrinter} title="Configurar la impresora">🖨️</button>}
          </div>
        </div>
      </aside>
      <header className="shell-topbar">
        <button className="shell-burger" onClick={() => setOpen(true)} title="Abrir menú">☰</button>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: "#000", textTransform: "capitalize" }}>{dateLabel}</div>
          {showBranch && <div style={{ fontSize: 10.5, fontWeight: 700, color: "#12A100" }}>📍 {branchName}</div>}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
          <button className="shell-search" onClick={() => { setPalette(true); setQ(""); setSel(0); }} title="Ir rápido a una sección (Ctrl + K)">
            🔍 <span>Ir a…</span> <kbd>Ctrl K</kbd>
          </button>
          <TodayChip salesLog={salesLog} />
        </div>
      </header>
      {palette && (
        <div className="shell-pal-bg" onClick={() => setPalette(false)}>
          <div className="shell-pal" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              placeholder="¿A dónde quieres ir?  (Mesas, Caja, Clientes…)"
              value={q}
              onChange={(e) => { setQ(e.target.value); setSel(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setSel((v) => Math.min(v + 1, Math.max(0, palResults.length - 1))); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setSel((v) => Math.max(v - 1, 0)); }
                else if (e.key === "Enter" && palResults[sel]) { go(palResults[sel].id); setPalette(false); }
              }}
            />
            <div style={{ maxHeight: "50vh", overflowY: "auto", padding: "6px 0" }}>
              {palResults.length === 0 && <div style={{ padding: "14px 18px", fontSize: 13, color: "#5C7A3D" }}>Nada coincide con “{q}”.</div>}
              {palResults.map((n, i) => {
                const Icon = n.icon;
                return (
                  <button key={n.id} className={"shell-pal-item" + (i === sel ? " sel" : "")} onMouseEnter={() => setSel(i)} onClick={() => { go(n.id); setPalette(false); }}>
                    <Icon size={18} /> <span style={{ flex: 1 }}>{n.label}</span>
                    {view === n.id && <span style={{ fontSize: 10.5, color: "#12A100", fontWeight: 800 }}>● aquí</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
// Número que "corre" suavemente hasta su nuevo valor
function CountUp({ value, format }) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(target);
  const curRef = useRef(target);
  useEffect(() => {
    const from = curRef.current;
    if (from === target) return undefined;
    const t0 = performance.now();
    const dur = 650;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = p >= 1 ? target : from + (target - from) * e;
      curRef.current = cur;
      setShown(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{format ? format(shown) : Math.round(shown)}</>;
}
// Lluvia de confeti (se usa al alcanzar la meta de ventas)
function fireConfetti() {
  try {
    const colors = ["#12A100", "#E8862E", "#F2C14E", "#D1453A", "#5BFF8A", "#ffffff"];
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:200;overflow:hidden";
    for (let i = 0; i < 80; i++) {
      const p = document.createElement("span");
      const size = 6 + Math.random() * 7;
      p.style.cssText = `position:absolute;top:-24px;left:${Math.random() * 100}%;width:${size}px;height:${size * 1.6}px;background:${colors[i % colors.length]};border-radius:2px;transform:rotate(${Math.random() * 360}deg);animation:confettiFall ${2.4 + Math.random() * 1.8}s ${Math.random() * 0.7}s cubic-bezier(.2,.7,.3,1) forwards`;
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 5400);
  } catch (e) {}
}
// Pantalla de carga con la marca del restaurante
function SplashScreen() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(160deg, #F2ECD8, #FBF7EA)", fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');
        @keyframes splashBar { 0% { transform: translateX(-110%); } 100% { transform: translateX(260%); } }
        @keyframes splashFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
      `}</style>
      <div style={{ fontSize: 44, animation: "splashFloat 2.2s ease-in-out infinite" }}>🍴</div>
      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 26, color: "#E8862E", marginTop: 8 }}>El Sabor de lo Nuestro</div>
      <div style={{ fontSize: 11, letterSpacing: 5, fontWeight: 800, color: "#000", marginTop: 4 }}>MASATEPE</div>
      <div style={{ width: 150, height: 4, borderRadius: 10, background: "rgba(18,161,0,0.15)", marginTop: 22, overflow: "hidden" }}>
        <div style={{ width: "40%", height: "100%", borderRadius: 10, background: "linear-gradient(90deg, #12A100, #E8862E)", animation: "splashBar 1.3s ease-in-out infinite" }} />
      </div>
      <div style={{ fontSize: 11.5, color: "#5C7A3D", marginTop: 12, fontWeight: 700 }}>Cargando el sistema…</div>
    </div>
  );
}

// Reloj en vivo + lo cobrado hoy (no cuenta fiados pendientes)
function TodayChip({ salesLog }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(iv);
  }, []);
  const todayKey = now.toDateString();
  const todays = (salesLog || []).filter((x) => new Date(x.time).toDateString() === todayKey && !(x.method === "Fiado" && !x.fiadoPaid));
  const total = todays.reduce((sum, x) => sum + (Number(x.total) || 0), 0);
  return (
    <span
      title="Lo cobrado hoy (sin contar fiados pendientes)"
      style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 20, border: "1px solid rgba(18,161,0,0.25)", background: "rgba(18,161,0,0.06)", fontWeight: 800, fontSize: 12, color: "#000" }}
    >
      <span>🕐 {now.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}</span>
      <span style={{ width: 1, height: 14, background: "rgba(18,161,0,0.3)" }} />
      <span style={{ color: "#12A100" }}>Hoy <CountUp value={total} format={money} /></span>
      <span style={{ color: "#5C7A3D", fontWeight: 700 }}>{todays.length} {todays.length === 1 ? "venta" : "ventas"}</span>
    </span>
  );
}

// Si una pantalla falla, el sistema no se queda en blanco: muestra opciones para continuar.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, k: 0 };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    try { console.error("Error en el sistema:", error, info); } catch (e) {}
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "#F2ECD8", fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
          <div style={{ maxWidth: 380, width: "100%", background: "#FBF7EA", border: "1px solid rgba(18,161,0,0.2)", borderRadius: 20, padding: 26, textAlign: "center", boxShadow: "0 18px 40px rgba(0,0,0,0.18)" }}>
            <div style={{ fontSize: 40 }}>🛠️</div>
            <div style={{ fontWeight: 800, fontSize: 18, color: "#000", marginTop: 6 }}>Algo falló en esta pantalla</div>
            <div style={{ fontSize: 12.5, color: "#5C7A3D", marginTop: 6, lineHeight: 1.45 }}>
              Tus ventas y pedidos están guardados. Toca Reintentar; si sigue igual, recarga la página.
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <button onClick={() => this.setState({ error: null, k: this.state.k + 1 })} style={{ flex: 1, padding: 12, borderRadius: 12, border: "1px solid rgba(18,161,0,0.3)", background: "#fff", fontWeight: 800, cursor: "pointer" }}>Reintentar</button>
              <button onClick={() => window.location.reload()} style={{ flex: 1, padding: 12, borderRadius: 12, border: "none", background: "linear-gradient(135deg, #D1453A, #E8862E)", color: "#fff", fontWeight: 800, cursor: "pointer" }}>Recargar</button>
            </div>
            <div style={{ fontSize: 10, color: "#8a7a63", marginTop: 12, wordBreak: "break-word" }}>{String((this.state.error && this.state.error.message) || this.state.error)}</div>
          </div>
        </div>
      );
    }
    return <React.Fragment key={this.state.k}>{this.props.children}</React.Fragment>;
  }
}
export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
function AppInner() {
  const [state, setState] = useState(initialState());
  const [loaded, setLoaded] = useState(false);
  const [branchId, setBranchId] = useState(() => localStorage.getItem("sucursalId") || null);
  const [branches, setBranches] = useState([]);
  const [branchesLoaded, setBranchesLoaded] = useState(false);
  // Registro de sucursales: vive en su propia fila de pos_state, separado del estado operativo
  // de cada sucursal (mesas/caja/inventario/etc.), para poder listar todas sin mezclarlas.
  useEffect(() => {
    let alive = true;
    async function loadBranches() {
      const { data, error } = await supabase.from("pos_state").select("value").eq("id", BRANCHES_REGISTRY_ID).maybeSingle();
      if (!alive) return;
      if (!error && data) {
        try {
          setBranches(JSON.parse(data.value).branches || []);
        } catch (e) {
          setBranches([{ id: DEFAULT_BRANCH_ID, name: RESTAURANT_NAME }]);
        }
      } else {
        const seed = [{ id: DEFAULT_BRANCH_ID, name: RESTAURANT_NAME }];
        setBranches(seed);
        await supabase.from("pos_state").insert({ id: BRANCHES_REGISTRY_ID, value: JSON.stringify({ branches: seed }) });
      }
      setBranchesLoaded(true);
    }
    loadBranches();
    return () => { alive = false; };
  }, []);
  function pickBranch(id) {
    localStorage.setItem("sucursalId", id);
    initRef.current = false;
    setBranchId(id);
  }
  async function createBranch(name) {
    const id = "b" + Date.now();
    const next = [...branches, { id, name }];
    setBranches(next);
    await supabase.from("pos_state").upsert({ id: BRANCHES_REGISTRY_ID, value: JSON.stringify({ branches: next }) });
    await supabase.from("pos_state").insert({ id, value: JSON.stringify(initialState()) });
    pickBranch(id);
  }
  const [view, setView] = useState(() => {
    const p = new URLSearchParams(window.location.search).get("pantalla");
    return p === "cocina" || p === "menutv" ? p : "mesas";
  });
  const [activeTable, setActiveTable] = useState(null);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [showNewDelivery, setShowNewDelivery] = useState(false);
  const [menuManagerOpen, setMenuManagerOpen] = useState(false);
  const [tvManagerOpen, setTvManagerOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(null);
  const ADMIN_VIEWS = ["caja", "reportes", "historial", "global"];
  const adminLockTimerRef = useRef(null);
  // Se re-bloquea solo al salir de Caja/Reportes/Historial, para que el mesero no se quede
  // usando el acceso que abrió el cajero/dueño en el mismo dispositivo.
  useEffect(() => {
    if (!ADMIN_VIEWS.includes(view)) setAdminUnlocked(null);
  }, [view]);
  // Auto-bloqueo por inactividad (5 min) mientras está en una sección protegida.
  useEffect(() => {
    if (!adminUnlocked) return;
    function resetTimer() {
      clearTimeout(adminLockTimerRef.current);
      adminLockTimerRef.current = setTimeout(() => setAdminUnlocked(null), 5 * 60 * 1000);
    }
    resetTimer();
    window.addEventListener("mousedown", resetTimer);
    window.addEventListener("keydown", resetTimer);
    window.addEventListener("touchstart", resetTimer);
    return () => {
      clearTimeout(adminLockTimerRef.current);
      window.removeEventListener("mousedown", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      window.removeEventListener("touchstart", resetTimer);
    };
  }, [adminUnlocked]);
  const [receiptFor, setReceiptFor] = useState(null);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [connStatus, setConnStatus] = useState("Conectando…");
  const [connError, setConnError] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [readyToast, setReadyToast] = useState(null);
  const [audioReady, setAudioReady] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() => (typeof Notification !== "undefined" ? Notification.permission : "unsupported"));
  const skipNextPoll = useRef(false);
  const chargeGuardRef = useRef({}); // evita cobrar dos veces la misma cuenta por un doble toque
  useEffect(() => {
    // Mantiene lista la impresora directa (QZ) para que imprimir sea inmediato
    warmUpPrinter();
    const iv = setInterval(warmUpPrinter, 60000);
    window.addEventListener("focus", warmUpPrinter);
    return () => { clearInterval(iv); window.removeEventListener("focus", warmUpPrinter); };
  }, []);
  const lastUpdatedRef = useRef(null); // updated_at (ms) de la última versión que este dispositivo ya tiene
  const initRef = useRef(false);
  const audioCtxRef = useRef(null);
  const prevStatusRef = useRef(null);
  const toastTimerRef = useRef(null);
  useEffect(() => {
    function unlock() {
      let ctx = audioCtxRef.current;
      if (!ctx) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); audioCtxRef.current = ctx; } catch (e) { return; }
      }
      if (ctx.state === "suspended") ctx.resume();
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.value = 0.0001;
        osc.frequency.value = 440;
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
        setAudioReady(true);
      } catch (e) {}
    }
    window.addEventListener("click", unlock);
    window.addEventListener("touchstart", unlock);
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);
  function playReadyBeep() {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    [0, 0.28].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = 1046.5;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.24);
      osc.start(now + offset);
      osc.stop(now + offset + 0.26);
    });
  }
  function playNewOrderBeep() {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    [0, 0.15, 0.3].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }
  // Notificación del navegador (banner del sistema) — funciona mientras la pestaña/app
  // siga abierta, aunque el empleado esté viendo otra cosa. No requiere servidor.
  function notifyBrowser(title, body) {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      const n = new Notification(title, { body, icon: "🍔🍗", tag: "sabor-pedido", renotify: true });
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) {}
  }
  function requestNotifPermission() {
    if (typeof Notification === "undefined") return;
    Notification.requestPermission().then((perm) => setNotifPermission(perm));
  }
  const persist = useCallback(async (next) => {
    if (!branchId) return;
    setState(next);
    skipNextPoll.current = true;
    const stamp = new Date().toISOString();
    const { error } = await supabase.from("pos_state").upsert({
      id: branchId,
      value: JSON.stringify(next),
      updated_at: stamp,
    });
    if (error) {
      setConnStatus("Error al guardar");
      setConnError(error.message || JSON.stringify(error));
    } else {
      lastUpdatedRef.current = new Date(stamp).getTime();
      setConnStatus("Conectado");
      setConnError(null);
      setLastSync(new Date());
    }
  }, [branchId]);
  useEffect(() => {
    if (!branchId) return;
    let alive = true;
    async function load() {
      const { data, error } = await supabase.from("pos_state").select("value, updated_at").eq("id", branchId).maybeSingle();
      if (error) {
        setConnStatus("Error al cargar");
        setConnError(error.message || JSON.stringify(error));
      } else if (data && alive) {
        setState(JSON.parse(data.value));
        lastUpdatedRef.current = data.updated_at ? new Date(data.updated_at).getTime() : null;
        setConnStatus("Conectado");
        setConnError(null);
        setLastSync(new Date());
      } else {
        setConnStatus("Conectado (sin datos aún)");
      }
      if (alive) setLoaded(true);
    }
    load();
    const iv = setInterval(async () => {
      if (skipNextPoll.current) {
        skipNextPoll.current = false;
        return;
      }
      // 1) Consulta liviana: solo la fecha de última modificación (unos pocos bytes).
      const head = await supabase.from("pos_state").select("updated_at").eq("id", branchId).maybeSingle();
      if (head.error) {
        setConnStatus("Error al sincronizar");
        setConnError(head.error.message || JSON.stringify(head.error));
        return;
      }
      if (!alive) return;
      const remoteTs = head.data && head.data.updated_at ? new Date(head.data.updated_at).getTime() : null;
      if (remoteTs !== null && remoteTs === lastUpdatedRef.current) {
        setConnStatus("Conectado");
        setConnError(null);
        setLastSync(new Date());
        return;
      }
      // 2) Hubo cambios (o no hay fecha): ahora sí baja el estado completo.
      const { data, error } = await supabase.from("pos_state").select("value, updated_at").eq("id", branchId).maybeSingle();
      if (error) {
        setConnStatus("Error al sincronizar");
        setConnError(error.message || JSON.stringify(error));
      } else if (data && alive) {
        setState(JSON.parse(data.value));
        lastUpdatedRef.current = data.updated_at ? new Date(data.updated_at).getTime() : null;
        setConnStatus("Conectado");
        setConnError(null);
        setLastSync(new Date());
      }
    }, POLL_MS);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [branchId]);
  useEffect(() => {
    if (loaded && !initRef.current && branchId) {
      initRef.current = true;
      supabase
        .from("pos_state")
        .select("id")
        .eq("id", branchId)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error) {
            setConnStatus("Error al inicializar");
            setConnError(error.message || JSON.stringify(error));
            return;
          }
          if (!data) {
            supabase.from("pos_state").insert({ id: branchId, value: JSON.stringify(state) }).then(({ error: insErr }) => {
              if (insErr) {
                setConnStatus("Error al crear registro inicial");
                setConnError(insErr.message || JSON.stringify(insErr));
              } else {
                setConnStatus("Conectado");
              }
            });
          }
        });
    }
  }, [loaded]);
  // Respaldo automático: una copia diaria del estado en pos_state (id "__backup__<sucursal>__<fecha>").
  // Se conservan los últimos 7 días. Para restaurar: copiar el `value` de la fila del día al registro de la sucursal.
  const stateRef = useRef(state);
  stateRef.current = state;
  const backupDoneRef = useRef(null);
  useEffect(() => {
    if (!loaded || !branchId) return;
    async function runBackup() {
      const day = new Date().toLocaleDateString("en-CA");
      const key = `${branchId}|${day}`;
      if (backupDoneRef.current === key) return;
      backupDoneRef.current = key;
      try {
        const backupId = `__backup__${branchId}__${day}`;
        const { data: existing } = await supabase.from("pos_state").select("id").eq("id", backupId).maybeSingle();
        if (!existing) {
          await supabase.from("pos_state").insert({ id: backupId, value: JSON.stringify(stateRef.current) });
        }
        const { data: all } = await supabase.from("pos_state").select("id").like("id", `__backup__${branchId}__%`).order("id", { ascending: false });
        const old = (all || []).map((r) => r.id).slice(7);
        if (old.length) await supabase.from("pos_state").delete().in("id", old);
      } catch (e) {}
    }
    runBackup();
    const iv = setInterval(runBackup, 30 * 60 * 1000);
    return () => clearInterval(iv);
  }, [loaded, branchId]);
  function downloadBackup() {
    const stamp = new Date().toLocaleDateString("en-CA");
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo_sabor_${branchId}_${stamp}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const tables = Array.isArray(state.tables) ? state.tables : emptyTables();
  const sections = Array.isArray(state.sections) && state.sections.length ? state.sections : DEFAULT_SECTIONS;
  const deliveries = Array.isArray(state.deliveries) ? state.deliveries : [];
  const encargos = Array.isArray(state.encargos) ? state.encargos : [];
  const sales = Array.isArray(state.sales) ? state.sales : [];
  const expenses = Array.isArray(state.expenses) ? state.expenses : [];
  const employees = Array.isArray(state.employees) ? state.employees : [];
  const clockRecords = Array.isArray(state.clockRecords) ? state.clockRecords : [];
  const promotions = Array.isArray(state.promotions) ? state.promotions : [];
  const salesLog = Array.isArray(state.salesLog) ? state.salesLog : [];
  const expensesLog = Array.isArray(state.expensesLog) ? state.expensesLog : [];
  const payments = Array.isArray(state.payments) ? state.payments : [];
  const cashSessions = Array.isArray(state.cashSessions) ? state.cashSessions : [];
  const salesGoal = state.salesGoal || 0;
  const pin = state.pin || DEFAULT_PIN;
  const menuItems = Array.isArray(state.menuItems) && state.menuItems.length ? state.menuItems : DEFAULT_MENU;
  const menuCats = Array.isArray(state.menuCats) && state.menuCats.length ? state.menuCats : DEFAULT_CATS;
  const inventory = Array.isArray(state.inventory) ? state.inventory : [];
  const inventoryLog = Array.isArray(state.inventoryLog) ? state.inventoryLog : [];
  useEffect(() => {
    const current = {};
    tables.forEach((t) => { if (t.items.length) current["table" + t.id] = { status: t.kitchenStatus, label: `Mesa ${t.id}` }; });
    deliveries.forEach((d) => { if (d.items.length) current["delivery" + d.id] = { status: d.kitchenStatus, label: d.customer }; });
    if (prevStatusRef.current) {
      let readyFound = null;
      let newOrderFound = null;
      for (const key in current) {
        const prev = prevStatusRef.current[key];
        if (current[key].status === "listo" && (!prev || prev.status !== "listo")) {
          readyFound = current[key].label;
        }
        if (current[key].status === "pendiente" && (!prev || prev.status !== "pendiente")) {
          newOrderFound = current[key].label;
        }
      }
      if (newOrderFound) {
        playNewOrderBeep();
        setReadyToast(`🆕 Nuevo pedido: ${newOrderFound}`);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setReadyToast(null), 6000);
        notifyBrowser("🆕 Nuevo pedido", newOrderFound);
      } else if (readyFound) {
        playReadyBeep();
        setReadyToast(`✅ ${readyFound} está listo`);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setReadyToast(null), 6000);
        notifyBrowser("✅ Pedido listo", `${readyFound} está listo para entregar`);
      }
    }
    prevStatusRef.current = current;
  }, [tables, deliveries]);
  function withTables(fn) {
    persist({ ...state, tables: fn(tables) });
  }
  function withDeliveries(fn) {
    persist({ ...state, deliveries: fn(deliveries) });
  }
  function withEncargos(fn) {
    persist({ ...state, encargos: fn(encargos) });
  }
  function addEncargo(data) {
    const initialDeposit = Number(data.deposit) || 0;
    const encargo = {
      id: Date.now(),
      customer: data.customer || "",
      phone: data.phone || "",
      eventDate: data.eventDate,
      eventTime: data.eventTime || "",
      fulfillment: data.fulfillment || "recoge",
      address: data.address || "",
      description: data.description || "",
      items: Array.isArray(data.items) ? data.items : [],
      manualTotal: data.manualTotal ? Number(data.manualTotal) : 0,
      deposit: initialDeposit,
      payments: initialDeposit > 0 ? [{ id: Date.now(), amount: initialDeposit, method: data.depositMethod || "Efectivo", note: "Anticipo inicial", time: new Date().toISOString() }] : [],
      depositPaid: !!data.deposit,
      status: "pendiente",
      notes: data.notes || "",
      createdAt: new Date().toISOString(),
    };
    withEncargos((es) => [...es, encargo]);
  }
  function updateEncargo(id, patch) {
    withEncargos((es) => es.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }
  function deleteEncargo(id) {
    withEncargos((es) => es.filter((e) => e.id !== id));
  }
  function addEncargoPayment(id, amount, method, note) {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    withEncargos((es) => es.map((e) => {
      if (e.id !== id) return e;
      const payments = [...(e.payments || []), { id: Date.now(), amount: amt, method: method || "Efectivo", note: note || "", time: new Date().toISOString() }];
      return { ...e, payments, deposit: payments.reduce((s, p) => s + p.amount, 0) };
    }));
  }
  function deleteEncargoPayment(id, paymentId) {
    withEncargos((es) => es.map((e) => {
      if (e.id !== id) return e;
      const payments = (e.payments || []).filter((p) => p.id !== paymentId);
      return { ...e, payments, deposit: payments.reduce((s, p) => s + p.amount, 0) };
    }));
  }
  // Al marcar un encargo como "entregado": registra la venta real en Caja/Reportes,
  // descuenta el inventario de insumos usado, y deja constancia del método con que se liquidó el saldo.
  function completeEncargoDelivery(id, settleMethod, settleBank) {
    const e = encargos.find((x) => x.id === id);
    if (!e) return;
    const total = e.items && e.items.length ? orderTotal(e.items) : (Number(e.manualTotal) || 0);
    const alreadyPaid = (e.payments || []).reduce((s, p) => s + p.amount, 0) || Number(e.deposit) || 0;
    const balance = Math.max(0, total - alreadyPaid);
    let payments = e.payments || [];
    if (balance > 0) {
      payments = [...payments, { id: Date.now(), amount: balance, method: settleMethod || "Efectivo", note: "Liquidación al entregar", time: new Date().toISOString() }];
    }
    const finalMethod = balance > 0 ? settleMethod : (payments.length ? payments[payments.length - 1].method : "Efectivo");
    // Desglose real por método de pago (para que Caja y Reportes no cuenten todo con un solo método)
    const paidSum = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const splitPayments = paidSum > 0
      ? payments.filter((p) => Number(p.amount) > 0).map((p) => ({ method: p.method || "Efectivo", amount: Math.round((Number(p.amount) * total / paidSum) * 100) / 100 }))
      : [];
    const sale = {
      id: Date.now(), folio: nextFolio(salesLog), kind: "encargo", ref: e.customer,
      items: e.items && e.items.length ? e.items : [{ menuId: `encargo-${e.id}`, name: e.description || "Encargo especial", price: total, qty: 1 }],
      subtotal: total, discountAmount: 0, discountLabel: null, total, tip: 0,
      method: finalMethod, splitPayments, bank: (finalMethod === "Tarjeta" || finalMethod === "Transferencia") && settleBank ? settleBank : null,
      time: new Date().toISOString(),
    };
    const invResult = e.items && e.items.length ? deductInventoryForSale(e.items) : null;
    const next = {
      ...state,
      encargos: encargos.map((x) => (x.id === id ? { ...x, status: "entregado", payments, deposit: total, deliveredSaleId: sale.id } : x)),
      sales: [...sales, sale],
      salesLog: [...salesLog, sale],
      ...(invResult || {}),
    };
    persist(next);
  }
  function addEncargoItem(id, menuItem, qty) {
    const addQty = Math.max(1, Number(qty) || 1);
    withEncargos((es) => es.map((e) => {
      if (e.id !== id) return e;
      const existing = e.items.find((it) => it.menuId === menuItem.id);
      const items = existing
        ? e.items.map((it) => (it.menuId === menuItem.id ? { ...it, qty: it.qty + addQty } : it))
        : [...e.items, { menuId: menuItem.id, name: menuItem.name, price: menuItem.price, qty: addQty }];
      return { ...e, items };
    }));
  }
  function changeEncargoItemQty(id, menuId, delta) {
    withEncargos((es) => es.map((e) => {
      if (e.id !== id) return e;
      const items = e.items.map((it) => (it.menuId === menuId ? { ...it, qty: it.qty + delta } : it)).filter((it) => it.qty > 0);
      return { ...e, items };
    }));
  }
  function addTable(section) {
    const nextId = tables.length ? Math.max(...tables.map((t) => t.id)) + 1 : 1;
    withTables((ts) => [...ts, { id: nextId, status: "libre", kitchenStatus: null, items: [], section: section || sections[0]?.name || "Salón Principal" }]);
  }
  function removeTable(id) {
    withTables((ts) => ts.filter((t) => t.id !== id));
  }
  function setTableSection(id, sectionName) {
    withTables((ts) => ts.map((t) => (t.id === id ? { ...t, section: sectionName } : t)));
  }
  function addSection(name, icon) {
    const clean = (name || "").trim();
    if (!clean) return;
    if (sections.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return;
    persist({ ...state, sections: [...sections, { name: clean, icon: icon || "🍽️" }] });
  }
  function renameSection(oldName, newName, icon) {
    const clean = (newName || "").trim();
    if (!clean) return;
    persist({
      ...state,
      sections: sections.map((s) => (s.name === oldName ? { name: clean, icon: icon || s.icon } : s)),
      tables: tables.map((t) => (t.section === oldName ? { ...t, section: clean } : t)),
    });
  }
  function deleteSection(name) {
    const remaining = sections.filter((s) => s.name !== name);
    const finalSections = remaining.length ? remaining : DEFAULT_SECTIONS;
    const fallback = finalSections[0].name;
    persist({
      ...state,
      sections: finalSections,
      tables: tables.map((t) => (t.section === name ? { ...t, section: fallback } : t)),
    });
  }
  function addItemToOrder(kind, id, menuItem) {
    const addFn = (items) => {
      const existing = items.find((it) => it.menuId === menuItem.id);
      if (existing) return items.map((it) => (it.menuId === menuItem.id ? { ...it, qty: it.qty + 1 } : it));
      return [...items, { menuId: menuItem.id, name: menuItem.name, price: menuItem.price, qty: 1, notes: "" }];
    };
    if (kind === "table") {
      withTables((ts) => ts.map((t) => (t.id === id ? { ...t, items: addFn(t.items), status: "ocupada", occupiedAt: t.occupiedAt || new Date().toISOString() } : t)));
    } else {
      withDeliveries((ds) => ds.map((d) => (d.id === id ? { ...d, items: addFn(d.items) } : d)));
    }
  }
  function changeQty(kind, id, menuId, delta) {
    const changeFn = (items) => items.map((it) => (it.menuId === menuId ? { ...it, qty: it.qty + delta } : it)).filter((it) => it.qty > 0);
    if (kind === "table") withTables((ts) => ts.map((t) => (t.id === id ? { ...t, items: changeFn(t.items) } : t)));
    else withDeliveries((ds) => ds.map((d) => (d.id === id ? { ...d, items: changeFn(d.items) } : d)));
  }
  function setNote(kind, id, menuId, note) {
    const noteFn = (items) => items.map((it) => (it.menuId === menuId ? { ...it, notes: note } : it));
    if (kind === "table") withTables((ts) => ts.map((t) => (t.id === id ? { ...t, items: noteFn(t.items) } : t)));
    else withDeliveries((ds) => ds.map((d) => (d.id === id ? { ...d, items: noteFn(d.items) } : d)));
  }
  function sendToKitchen(kind, id) {
    const stamp = (x) => ({ ...x, kitchenStatus: "pendiente", kitchenSentAt: x.kitchenSentAt || new Date().toISOString() });
    if (kind === "table") withTables((ts) => ts.map((t) => (t.id === id ? stamp(t) : t)));
    else withDeliveries((ds) => ds.map((d) => (d.id === id ? stamp(d) : d)));
  }
  function cancelOrder(kind, id) {
    if (kind === "table") {
      withTables((ts) => ts.map((t) => (t.id === id ? { ...t, status: "libre", kitchenStatus: null, items: [], kitchenSentAt: null, occupiedAt: null } : t)));
    } else {
      withDeliveries((ds) => ds.filter((d) => d.id !== id));
    }
  }
  function advanceKitchen(kind, id, next) {
    const stamp = (x) => ({ ...x, kitchenStatus: next, kitchenSentAt: new Date().toISOString() });
    if (kind === "table") withTables((ts) => ts.map((t) => (t.id === id ? stamp(t) : t)));
    else withDeliveries((ds) => ds.map((d) => (d.id === id ? stamp(d) : d)));
  }
  // Marca un platillo individual del ticket como preparado (tipo KDS). No toca kitchenSentAt
  // para que el cronómetro del ticket siga contando desde que se envió originalmente.
  function toggleKitchenItemDone(kind, id, menuId) {
    const toggleFn = (items) => items.map((it) => (it.menuId === menuId ? { ...it, kitchenDone: !it.kitchenDone } : it));
    if (kind === "table") {
      withTables((ts) => ts.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, items: toggleFn(t.items) };
        if (t.kitchenStatus === "pendiente") next.kitchenStatus = "preparando";
        return next;
      }));
    } else {
      withDeliveries((ds) => ds.map((d) => {
        if (d.id !== id) return d;
        const next = { ...d, items: toggleFn(d.items) };
        if (d.kitchenStatus === "pendiente") next.kitchenStatus = "preparando";
        return next;
      }));
    }
  }
  function closeTicket(kind, id, method, discount, tip, itemMenuIds, bank, fiadoPersonName, cashGivenAmount) {
    const guardKey = `${kind}:${id}:${itemMenuIds && itemMenuIds.length ? itemMenuIds.join(",") : "all"}`;
    const guardNow = Date.now();
    if (chargeGuardRef.current[guardKey] && guardNow - chargeGuardRef.current[guardKey] < 2500) return;
    chargeGuardRef.current[guardKey] = guardNow;
    const disc = discount && discount.value > 0 ? discount : null;
    const tipAmount = Number(tip) || 0;
    const bankInfo = (method === "Tarjeta" || method === "Transferencia") && bank ? bank : null;
    const fiadoInfo = method === "Fiado" ? { fiadoPerson: (fiadoPersonName || "").trim(), fiadoPaid: false } : {};
    // Efectivo: guarda con cuánto pagó el cliente y el vuelto para que salgan en el recibo
    const cashGivenNum = cashGivenAmount === undefined || cashGivenAmount === null || cashGivenAmount === "" ? null : Number(cashGivenAmount);
    function cashInfoFor(due) {
      if (method !== "Efectivo" || cashGivenNum === null || !isFinite(cashGivenNum) || cashGivenNum < due) return {};
      return { paidWith: cashGivenNum, changeGiven: cashGivenNum - due };
    }
    function computeTotal(items) {
      const sub = orderTotal(items);
      if (!disc) return { subtotal: sub, discountAmount: 0, total: sub };
      const discountAmount = disc.type === "percent" ? Math.round(sub * (disc.value / 100)) : Math.min(disc.value, sub);
      return { subtotal: sub, discountAmount, total: Math.max(0, sub - discountAmount) };
    }
    if (kind === "table") {
      const t = tables.find((t) => t.id === id);
      if (!t.items.length) return;
      const splitting = itemMenuIds && itemMenuIds.length > 0 && itemMenuIds.length < t.items.length;
      const chargedItems = splitting ? t.items.filter((it) => itemMenuIds.includes(it.menuId)) : t.items;
      const remainingItems = splitting ? t.items.filter((it) => !itemMenuIds.includes(it.menuId)) : [];
      if (!chargedItems.length) return;
      const { subtotal, discountAmount, total } = computeTotal(chargedItems);
      const sale = { id: Date.now(), folio: nextFolio(salesLog), kind: "mesa", ref: `Mesa ${t.id}${splitting ? " (parte)" : ""}`, items: chargedItems, subtotal, discountAmount, discountLabel: disc ? (disc.type === "percent" ? `${disc.value}%` : money(disc.value)) : null, total, tip: tipAmount, method, bank: bankInfo, ...fiadoInfo, ...cashInfoFor(total + tipAmount), time: new Date().toISOString() };
      const invResult = deductInventoryForSale(chargedItems);
      const next = {
        ...state,
        sales: [...sales, sale],
        salesLog: [...salesLog, sale],
        tables: tables.map((x) => (x.id === id ? (remainingItems.length ? { ...x, items: remainingItems } : { ...x, status: "libre", kitchenStatus: null, items: [], kitchenSentAt: null, occupiedAt: null }) : x)),
        ...(invResult || {}),
      };
      persist(next);
      if (!remainingItems.length) setActiveTable(null);
      setReceiptFor(sale);
    } else {
      const d = deliveries.find((d) => d.id === id);
      if (!d.items.length) return;
      const { subtotal, discountAmount, total } = computeTotal(itemsWithFee(d));
      const sale = { id: Date.now(), folio: nextFolio(salesLog), kind: "delivery", ref: d.customer, phone: d.phone, address: d.address || "", dType: d.type, deliveryFee: d.type === "pickup" ? 0 : (Number(d.deliveryFee) || 0), items: itemsWithFee(d), subtotal, discountAmount, discountLabel: disc ? (disc.type === "percent" ? `${disc.value}%` : money(disc.value)) : null, total, tip: tipAmount, method, bank: bankInfo, ...fiadoInfo, ...cashInfoFor(total + tipAmount), time: new Date().toISOString() };
      const invResult = deductInventoryForSale(d.items);
      const next = {
        ...state,
        sales: [...sales, sale],
        salesLog: [...salesLog, sale],
        deliveries: deliveries.map((x) => (x.id === id ? { ...x, kitchenStatus: "entregado" } : x)),
        ...(invResult || {}),
      };
      persist(next);
      setActiveDelivery(null);
      setReceiptFor(sale);
    }
  }
  function setDeliveryFee(id, fee) {
    persist({ ...state, deliveries: deliveries.map((x) => (x.id === id ? { ...x, deliveryFee: Math.max(0, Number(fee) || 0) } : x)) });
  }
  function addExpense(exp) {
    const record = { id: Date.now(), ...exp, time: exp.time || new Date().toISOString() };
    persist({ ...state, expenses: [...expenses, record], expensesLog: [...expensesLog, record] });
  }
  function addEmployee(name, dailyWage, role, phone) {
    if (!name.trim()) return;
    persist({ ...state, employees: [...employees, { id: Date.now(), name: name.trim(), dailyWage: Number(dailyWage) || 0, role: role || "Personal", phone: phone || "", hireDate: new Date().toISOString(), active: true }] });
  }
  function toggleEmployeeActive(id) {
    persist({ ...state, employees: employees.map((e) => (e.id === id ? { ...e, active: !e.active } : e)) });
  }
  function deleteEmployee(id) {
    persist({ ...state, employees: employees.filter((e) => e.id !== id) });
  }
  function updateEmployee(id, patch) {
    persist({ ...state, employees: employees.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }
  function clockIn(employeeName) {
    const now = new Date();
    const todayKey = now.toDateString();
    // Evita marcar entrada dos veces el mismo día (y pagarle doble por accidente).
    const already = clockRecords.find((r) => r.employee === employeeName && new Date(r.time).toDateString() === todayKey);
    if (already) return;
    const [sh, sm] = SHIFT_START.split(":").map(Number);
    const shiftMinutes = sh * 60 + sm;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const late = nowMinutes > shiftMinutes + LATE_GRACE_MIN;
    const minsLate = late ? nowMinutes - shiftMinutes : 0;
    persist({
      ...state,
      clockRecords: [
        ...clockRecords,
        { id: Date.now(), employee: employeeName, time: now.toISOString(), late, minsLate },
      ],
    });
  }
  // Registra explícitamente que el empleado faltó un día (por defecto hoy). Esto es lo que
  // le permite al sistema distinguir "faltó" de "nadie marcó nada todavía".
  function markAbsence(employeeName, dateStr) {
    const d = dateStr ? new Date(dateStr + "T12:00:00") : new Date();
    const dayKey = d.toDateString();
    const already = clockRecords.find((r) => r.employee === employeeName && new Date(r.time).toDateString() === dayKey);
    if (already) return;
    persist({
      ...state,
      clockRecords: [
        ...clockRecords,
        { id: Date.now(), employee: employeeName, time: d.toISOString(), absent: true },
      ],
    });
  }
  function deleteClockRecord(id) {
    persist({ ...state, clockRecords: clockRecords.filter((r) => r.id !== id) });
  }
  function addMenuItem(item) {
    persist({ ...state, menuItems: [...menuItems, { id: `m${Date.now()}`, active: true, ...item }] });
  }
  function updateMenuItem(id, patch) {
    persist({ ...state, menuItems: menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  }
  function deleteMenuItem(id) {
    persist({ ...state, menuItems: menuItems.filter((m) => m.id !== id) });
  }
  function addMenuCategory(name, icon) {
    const clean = (name || "").trim();
    if (!clean) return;
    if (menuCats.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return;
    persist({ ...state, menuCats: [...menuCats, { name: clean, icon: icon || "🍽️" }] });
  }
  function updateMenuCategory(name, patch) {
    persist({ ...state, menuCats: menuCats.map((c) => (c.name === name ? { ...c, ...patch } : c)) });
  }
  function setTvShowPromos(v) {
    persist({ ...state, tvShowPromos: v });
  }
  function addInventoryItem(item) {
    persist({ ...state, inventory: [...inventory, { id: `inv${Date.now()}`, stock: 0, minStock: 0, ...item }] });
  }
  function updateInventoryItem(id, patch) {
    persist({ ...state, inventory: inventory.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  }
  function deleteInventoryItem(id) {
    persist({ ...state, inventory: inventory.filter((i) => i.id !== id) });
  }
  function adjustStock(id, qty, type, note, effectiveDate) {
    const item = inventory.find((i) => i.id === id);
    if (!item) return;
    const dir = (MOVEMENT_TYPES[type] && MOVEMENT_TYPES[type].dir) || (type === "salida" ? -1 : 1);
    const delta = dir * Math.abs(qty);
    const time = effectiveDate ? new Date(effectiveDate + "T12:00:00").toISOString() : new Date().toISOString();
    const logEntry = { id: Date.now(), itemId: id, itemName: item.name, type, qty: Math.abs(qty), note: note || "", time };
    persist({
      ...state,
      inventory: inventory.map((i) => (i.id === id ? { ...i, stock: Math.max(0, (i.stock || 0) + delta) } : i)),
      inventoryLog: [...inventoryLog, logEntry],
    });
  }
  function setItemRecipe(menuItemId, recipe) {
    persist({ ...state, menuItems: menuItems.map((m) => (m.id === menuItemId ? { ...m, recipe } : m)) });
  }
  function deductInventoryForSale(items) {
    let nextInventory = inventory;
    const newLogs = [];
    items.forEach((soldItem) => {
      const menuDef = menuItems.find((m) => m.id === soldItem.menuId || String(soldItem.menuId).startsWith(String(m.id) + "-"));
      if (!menuDef || !menuDef.recipe || !menuDef.recipe.length) return;
      menuDef.recipe.forEach((r) => {
        const invItem = nextInventory.find((i) => i.id === r.invId);
        if (!invItem) return;
        const consumed = r.qty * soldItem.qty;
        nextInventory = nextInventory.map((i) => (i.id === r.invId ? { ...i, stock: Math.max(0, (i.stock || 0) - consumed) } : i));
        newLogs.push({ id: Date.now() + Math.random(), itemId: r.invId, itemName: invItem.name, type: "venta", qty: consumed, note: `Venta: ${soldItem.name}`, time: new Date().toISOString() });
      });
    });
    if (newLogs.length) {
      return { inventory: nextInventory, inventoryLog: [...inventoryLog, ...newLogs] };
    }
    return null;
  }
  function addPromotion(promo) {
    persist({ ...state, promotions: [...promotions, { id: Date.now(), ...promo }] });
  }
  function deletePromotion(id) {
    persist({ ...state, promotions: promotions.filter((p) => p.id !== id) });
  }
  function addPayment(employeeName, amount, note, extra) {
    persist({ ...state, payments: [...payments, { id: Date.now(), employeeName, amount: Number(amount), note: note || "", time: new Date().toISOString(), ...(extra || {}) }] });
  }
  function deletePayment(id) {
    persist({ ...state, payments: payments.filter((p) => p.id !== id) });
  }
  function openCashSession(openedBy, openingAmount) {
    persist({ ...state, cashSessions: [...cashSessions, { id: Date.now(), openedBy, openingAmount: Number(openingAmount) || 0, openedAt: new Date().toISOString(), closedAt: null }] });
  }
  function closeCashSession(sessionId, countedCash, expectedCash, notes) {
    persist({
      ...state,
      cashSessions: cashSessions.map((s) => (s.id === sessionId ? { ...s, closedAt: new Date().toISOString(), countedCash: Number(countedCash), expectedCash, difference: Number(countedCash) - expectedCash, notes: notes || "" } : s)),
    });
  }
  function setSalesGoal(amount) {
    persist({ ...state, salesGoal: Number(amount) || 0 });
  }
  // Una venta vive en dos listas (turno/reportes e historial permanente): al borrarla se quita de las dos,
  // así desaparece también de la Meta, el Corte de caja, Reportes, Historial y el total de hoy.
  function voidSales(ids) {
    if (adminUnlocked !== "Dueño/Administrador") {
      window.alert("Solo el Dueño/Administrador puede borrar ventas.");
      return;
    }
    const set = new Set((ids || []).map((x) => String(x)));
    persist({
      ...state,
      sales: sales.filter((x) => !set.has(String(x.id))),
      salesLog: salesLog.filter((x) => !set.has(String(x.id))),
    });
  }
  function deleteSale(id) {
    voidSales([id]);
  }
  function markFiadoAsPaid(id, method, bank) {
    persist(markFiadoPaid(state, id, method, bank));
  }
  function deleteSalesLogEntry(id) {
    voidSales([id]);
  }
  function deleteExpensesLogEntry(id) {
    persist({ ...state, expenses: expenses.filter((e) => e.id !== id), expensesLog: expensesLog.filter((e) => e.id !== id) });
  }
  function deleteExpense(id) {
    persist({ ...state, expenses: expenses.filter((e) => e.id !== id), expensesLog: expensesLog.filter((e) => e.id !== id) });
  }
  function clearDay(dayStr) {
    persist({
      ...state,
      sales: sales.filter((s) => new Date(s.time).toDateString() !== dayStr),
      expenses: expenses.filter((e) => new Date(e.time).toDateString() !== dayStr),
    });
  }
  function clearMonth(monthKey) {
    persist({
      ...state,
      sales: sales.filter((s) => s.time.slice(0, 7) !== monthKey),
      expenses: expenses.filter((e) => e.time.slice(0, 7) !== monthKey),
    });
  }
  const nav = [
    { id: "mesas", label: "Mesas", icon: UtensilsCrossed },
    { id: "cocina", label: "Cocina", icon: ChefHat },
    { id: "caja", label: "Caja", icon: Receipt },
    { id: "delivery", label: "Delivery", icon: Bike },
    { id: "encargos", label: "Encargos", icon: CalendarClock },
    { id: "promos", label: "Promos", icon: Tag },
    { id: "clientes", label: "Clientes", icon: Users },
    { id: "empleados", label: "Empleados", icon: UserCheck },
    { id: "inventario", label: "Inventario", icon: ClipboardList },
    { id: "reportes", label: "Reportes", icon: BarChart3 },
    ...(branches.length > 1 ? [{ id: "global", label: "Global", icon: BarChart3 }] : []),
    { id: "historial", label: "Historial", icon: Archive },
    { id: "menutv", label: "Menú TV", icon: Tv },
  ];
  const kiosk = !!new URLSearchParams(window.location.search).get("pantalla");
  if (!branchesLoaded) {
    return <SplashScreen />;
  }
  if (!branchId) {
    return <BranchPicker branches={branches} onPick={pickBranch} onCreate={createBranch} />;
  }
  if (!loaded) {
    return <SplashScreen />;
  }
  const SHELL_INK = "#F2ECD8";
  const SHELL_CARD = "#FBF7EA";
  const SHELL_GOLD = "#12A100";
  const SHELL_EMBER = "#D1453A";
  const SHELL_AMBER = "#E8862E";
  const SHELL_CREAM = "#000000";
  const SHELL_MUTED = "#5C7A3D";
  const navBadgeCount = (navId) => {
    if (navId === "cocina") {
      const act = (x) => x.kitchenStatus === "pendiente" || x.kitchenStatus === "preparando";
      return tables.filter(act).length + deliveries.filter(act).length;
    }
    if (navId === "caja") {
      return tables.filter((t) => t.items.length > 0).length + deliveries.filter((d) => d.items.length > 0 && d.kitchenStatus !== "entregado").length;
    }
    return 0;
  };
  const SHELL_LINE = "rgba(18,161,0,0.14)";
  const currentBranchName = (branches.find((b) => b.id === branchId) || {}).name || RESTAURANT_NAME;
  const handleSoundClick = () => {
    if (!audioCtxRef.current) {
      try { audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)(); setAudioReady(true); } catch (e) {}
    } else if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    playReadyBeep();
  };
  return (
    <div className={!kiosk && view !== "menutv" ? "shell-outer" : ""} style={{
      fontFamily: "'Plus Jakarta Sans', Arial, sans-serif",
      background: view === "menutv" ? "#FFF8ED" : "linear-gradient(160deg, #F7F2E6 0%, #EEF4E8 50%, #F7F2E6 100%)",
      color: view === "menutv" ? "#000000" : SHELL_CREAM,
      ...(view === "menutv" ? { position: "fixed", inset: 0, overflow: "hidden", display: "flex", flexDirection: "column" } : { minHeight: "100vh" }),
    }}>
      {view !== "menutv" && (
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
          .shell-nav-btn { transition: transform 0.12s ease, box-shadow 0.15s ease; white-space: nowrap; }
          .shell-nav-btn:hover { transform: translateY(-1px); }
          .shell-nav-scroll::-webkit-scrollbar { height: 5px; }
          .shell-nav-scroll::-webkit-scrollbar-thumb { background: rgba(18,161,0,0.25); border-radius: 10px; }
          /* Pulido global 2026 para TODOS los botones del sistema: rebote al presionar,
             brillo al pasar el mouse, sin tocar el color/forma que ya tiene cada uno. */
          button:not(:disabled) {
            transition: transform 0.12s cubic-bezier(.34,1.56,.64,1), filter 0.15s ease, opacity 0.15s ease;
            -webkit-tap-highlight-color: transparent;
          }
          button:not(:disabled):hover { filter: brightness(1.07); }
          button:not(:disabled):active { transform: scale(0.95); filter: brightness(0.97); }
          button:disabled { cursor: default; }
          /* --- Pulido premium global --- */
          html { scroll-behavior: smooth; }
          body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility; }
          ::selection { background: rgba(18,161,0,0.22); }
          * { scrollbar-width: thin; scrollbar-color: rgba(18,161,0,0.35) transparent; }
          *::-webkit-scrollbar { width: 8px; height: 8px; }
          *::-webkit-scrollbar-thumb { background: rgba(18,161,0,0.3); border-radius: 10px; }
          *::-webkit-scrollbar-track { background: transparent; }
          input, select, textarea { transition: border-color 0.15s ease, box-shadow 0.15s ease; }
          input:focus, select:focus, textarea:focus { outline: none; border-color: #12A100 !important; box-shadow: 0 0 0 3px rgba(18,161,0,0.18); }
          button:focus-visible { outline: 2px solid #12A100; outline-offset: 2px; }
          button { touch-action: manipulation; }
          input[type=number]::-webkit-outer-spin-button, input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
          input[type=number] { -moz-appearance: textfield; }
          @keyframes shellViewIn { from { opacity: 0; } to { opacity: 1; } }
          .shell-view { animation: shellViewIn 0.3s ease; }
          @keyframes shellBadgePop { 0% { transform: scale(0.6); } 60% { transform: scale(1.18); } 100% { transform: scale(1); } }
          .shell-badge { animation: shellBadgePop 0.35s ease; }
          @keyframes confettiFall { to { transform: translateY(108vh) rotate(760deg); } }
          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
          }
        `}</style>
      )}
      {readyToast && (
        <div
          onClick={() => setReadyToast(null)}
          style={{
            position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", zIndex: 100,
            background: "linear-gradient(135deg, #00E676, #00A152)", color: "#fff", fontWeight: 800, fontSize: 14,
            padding: "12px 22px", borderRadius: 30, boxShadow: "0 6px 20px rgba(0,161,82,0.5)", cursor: "pointer",
          }}
        >
          🔔 {readyToast}
        </div>
      )}
      <button
        onClick={() => {
          if (!audioCtxRef.current) {
            try { audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)(); setAudioReady(true); } catch (e) {}
          } else if (audioCtxRef.current.state === "suspended") {
            audioCtxRef.current.resume();
          }
          playReadyBeep();
        }}
        title="Tocar para activar/probar el sonido"
        style={{
          position: "fixed", bottom: 16, right: 16, zIndex: 100, width: 52, height: 52, borderRadius: "50%",
          border: "none", cursor: "pointer", fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center",
          background: audioReady ? "linear-gradient(135deg, #2E7D32, #26A65B)" : `linear-gradient(135deg, ${SHELL_EMBER}, ${SHELL_AMBER})`, color: "#fff",
          boxShadow: audioReady ? "0 4px 16px rgba(38,166,91,0.4)" : "0 4px 16px rgba(193,39,45,0.4)",
        }}
      >
        {audioReady ? "🔊" : "🔇"}
      </button>
      {!kiosk && view !== "menutv" && (
        <ShellChrome
          nav={nav}
          view={view}
          onNav={setView}
          badgeCount={navBadgeCount}
          connError={connError}
          connStatus={connStatus}
          lastSync={lastSync}
          audioReady={audioReady}
          onSound={handleSoundClick}
          notifPermission={notifPermission}
          onNotif={requestNotifPermission}
          adminUnlocked={adminUnlocked}
          onBackup={downloadBackup}
          onPrinter={() => setPrinterModalOpen(true)}
          branchName={currentBranchName}
          showBranch={branches.length > 1}
          salesLog={salesLog}
        />
      )}
      <div key={view} className="shell-view" style={view === "menutv" ? { padding: 0, flex: 1, minHeight: 0, width: "100%", boxSizing: "border-box", overflow: "hidden" } : { padding: "24px 28px 70px", maxWidth: 1280, margin: "0 auto", color: "#000000" }}>
        {view === "mesas" && (
          <MesasView
            tables={tables}
            sections={sections}
            onOpen={(id) => setActiveTable(id)}
            onManageMenu={() => setMenuManagerOpen(true)}
            onAddTable={addTable}
            onRemoveTable={removeTable}
            onSetTableSection={setTableSection}
            onAddSection={addSection}
            onRenameSection={renameSection}
            onDeleteSection={deleteSection}
          />
        )}
        {view === "cocina" && <CocinaView tables={tables} deliveries={deliveries} onAdvance={advanceKitchen} onToggleItem={toggleKitchenItemDone} kiosk={kiosk} />}
        {view === "caja" &&
          (adminUnlocked ? (
            <>
              <LockNowButton onLock={() => setAdminUnlocked(null)} unlockedBy={adminUnlocked} />
              <CajaView canVoid={adminUnlocked === "Dueño/Administrador"} onVoidSales={voidSales} salesLog={salesLog} tables={tables} deliveries={deliveries} sales={sales} expenses={expenses} employees={employees} cashSessions={cashSessions} onOpenSession={openCashSession} onCloseSession={closeCashSession} onCharge={closeTicket} onAddExpense={addExpense} onDeleteExpense={deleteExpense} pin={pin} onChangePin={(p) => persist({ ...state, pin: p })} salesGoal={salesGoal} onSetGoal={setSalesGoal} />
            </>
          ) : (
            <PinGate pin={pin} employees={employees} onUnlock={(name) => setAdminUnlocked(name)} title="Caja protegida" subtitle="Ingresá el PIN para abrir la caja" />
          ))}
        {view === "delivery" && (
          <DeliveryView deliveries={deliveries} onNew={() => setShowNewDelivery(true)} onOpen={(id) => setActiveDelivery(id)} />
        )}
        {view === "encargos" && (
          <EncargosView
            encargos={encargos}
            menuItems={menuItems}
            menuCats={menuCats}
            onAdd={addEncargo}
            onUpdate={updateEncargo}
            onDelete={deleteEncargo}
            onAddItem={addEncargoItem}
            onChangeItemQty={changeEncargoItemQty}
            onAddPayment={addEncargoPayment}
            onDeletePayment={deleteEncargoPayment}
            onCompleteDelivery={completeEncargoDelivery}
          />
        )}
        {view === "promos" && <PromoView promotions={promotions} onAdd={addPromotion} onDelete={deletePromotion} />}
        {view === "clientes" && <ClientesView salesLog={salesLog} />}
        {view === "empleados" && (
          <EmpleadosView employees={employees} clockRecords={clockRecords} payments={payments} onAdd={addEmployee} onClockIn={clockIn} onMarkAbsence={markAbsence} onDeleteClockRecord={deleteClockRecord} onAddPayment={addPayment} onDeletePayment={deletePayment} onToggleActive={toggleEmployeeActive} onDeleteEmployee={deleteEmployee} onUpdateEmployee={updateEmployee} />
        )}
        {view === "inventario" && (
          <InventoryView
            inventory={inventory}
            inventoryLog={inventoryLog}
            menuItems={menuItems}
            onAdd={addInventoryItem}
            onUpdate={updateInventoryItem}
            onDelete={deleteInventoryItem}
            onAdjust={adjustStock}
            onSetRecipe={setItemRecipe}
          />
        )}
        {view === "reportes" &&
          (adminUnlocked ? (
            <>
              <LockNowButton onLock={() => setAdminUnlocked(null)} unlockedBy={adminUnlocked} />
              <ReportesView sales={sales} expenses={expenses} payments={payments} salesLog={salesLog} expensesLog={expensesLog} onAddExpense={addExpense} onDeleteSale={deleteSale} onDeleteExpense={deleteExpense} onClearDay={clearDay} onClearMonth={clearMonth} clockRecords={clockRecords} onMarkFiadoPaid={markFiadoAsPaid} />
            </>
          ) : (
            <PinGate pin={pin} employees={employees} onUnlock={(name) => setAdminUnlocked(name)} title="Reportes protegidos" subtitle="Ingresá el PIN para ver los reportes" />
          ))}
        {view === "historial" &&
          (adminUnlocked ? (
            <>
              <LockNowButton onLock={() => setAdminUnlocked(null)} unlockedBy={adminUnlocked} />
              <HistorialView salesLog={salesLog} expensesLog={expensesLog} payments={payments} onDeleteSale={deleteSalesLogEntry} onDeleteExpense={deleteExpensesLogEntry} />
            </>
          ) : (
            <PinGate pin={pin} employees={employees} onUnlock={(name) => setAdminUnlocked(name)} title="Historial protegido" subtitle="Ingresá el PIN para ver el historial" />
          ))}
        {view === "global" &&
          (adminUnlocked ? (
            <>
              <LockNowButton onLock={() => setAdminUnlocked(null)} unlockedBy={adminUnlocked} />
              <ReportesGlobalesView branches={branches} currentBranchId={branchId} />
            </>
          ) : (
            <PinGate pin={pin} employees={employees} onUnlock={(name) => setAdminUnlocked(name)} title="Reportes globales" subtitle="Ingresá el PIN para ver todas las sucursales" />
          ))}
        {view === "menutv" && <MenuBoardView promotions={promotions} menuItems={menuItems} menuCats={menuCats} kiosk={kiosk} tvShowPromos={state.tvShowPromos} onManage={() => setTvManagerOpen(true)} />}
      </div>
      {activeTable && (
        <OrderModal
          title={`Mesa ${activeTable}`}
          items={tables.find((t) => t.id === activeTable).items}
          kitchenStatus={tables.find((t) => t.id === activeTable).kitchenStatus}
          promotions={promotions}
          menuItems={menuItems}
          menuCats={menuCats}
          onAdd={(item) => addItemToOrder("table", activeTable, item)}
          onQty={(menuId, d) => changeQty("table", activeTable, menuId, d)}
          onNote={(menuId, note) => setNote("table", activeTable, menuId, note)}
          onSend={() => sendToKitchen("table", activeTable)}
          onCancelOrder={() => { cancelOrder("table", activeTable); setActiveTable(null); }}
          onClose={() => setActiveTable(null)}
        />
      )}
      {activeDelivery && (
        <OrderModal
          title={`Delivery — ${deliveries.find((d) => d.id === activeDelivery).customer}`}
          items={deliveries.find((d) => d.id === activeDelivery).items}
          kitchenStatus={deliveries.find((d) => d.id === activeDelivery).kitchenStatus}
          promotions={promotions}
          menuItems={menuItems}
          menuCats={menuCats}
          onAdd={(item) => addItemToOrder("delivery", activeDelivery, item)}
          onQty={(menuId, d) => changeQty("delivery", activeDelivery, menuId, d)}
          onNote={(menuId, note) => setNote("delivery", activeDelivery, menuId, note)}
          onSend={() => sendToKitchen("delivery", activeDelivery)}
          onCancelOrder={() => { cancelOrder("delivery", activeDelivery); setActiveDelivery(null); }}
          extraBar={(() => {
            const dd = deliveries.find((x) => x.id === activeDelivery);
            return dd ? <DeliveryFeeBar showFee={dd.type !== "pickup"} fee={dd.deliveryFee || 0} itemsTotal={orderTotal(dd.items)} onSet={(v) => setDeliveryFee(dd.id, v)} canPrint={dd.items.length > 0} onPrint={() => printDeliveryTicket(dd)} /> : null;
          })()}
          onClose={() => setActiveDelivery(null)}
        />
      )}
      {showNewDelivery && (
        <NewDeliveryModal
          pickupCount={deliveries.filter((d) => d.type === "pickup").length}
          onCreate={(data) => {
            const id = Date.now();
            persist({ ...state, deliveries: [...deliveries, { id, ...data, items: [], kitchenStatus: null }] });
            setShowNewDelivery(false);
            setActiveDelivery(id);
          }}
          onClose={() => setShowNewDelivery(false)}
        />
      )}
      {receiptFor && <ReceiptModal sale={receiptFor} onClose={() => setReceiptFor(null)} />}
      {printerModalOpen && <PrinterSettingsModal onClose={() => setPrinterModalOpen(false)} />}
      {menuManagerOpen && (
        <MenuManagerModal
          menuItems={menuItems}
          menuCats={menuCats}
          onAddItem={addMenuItem}
          onUpdateItem={updateMenuItem}
          onDeleteItem={deleteMenuItem}
          onAddCategory={addMenuCategory}
          onClose={() => setMenuManagerOpen(false)}
        />
      )}
      {tvManagerOpen && (
        <TvMenuManagerModal
          menuItems={menuItems}
          menuCats={menuCats}
          tvShowPromos={state.tvShowPromos}
          onUpdateCategory={updateMenuCategory}
          onUpdateItem={updateMenuItem}
          onSetShowPromos={setTvShowPromos}
          onClose={() => setTvManagerOpen(false)}
        />
      )}
    </div>
  );
}
function statusStyle(kitchenStatus, hasItems) {
  if (!hasItems) return { grad: "linear-gradient(135deg, #26A65B, #158A4A)", text: "#fff", label: "Libre", icon: "🟢", glow: "rgba(38,166,91,0.4)" };
  if (!kitchenStatus) return { grad: "linear-gradient(135deg, #FFC107, #FF8F00)", text: "#000000", label: "Armando orden", icon: "📝", glow: "rgba(255,143,0,0.4)" };
  if (kitchenStatus === "pendiente") return { grad: "linear-gradient(135deg, #FF5722, #D84315)", text: "#fff", label: "En cocina", icon: "🆕", glow: "rgba(216,67,21,0.45)" };
  if (kitchenStatus === "preparando") return { grad: "linear-gradient(135deg, #E53935, #B71C1C)", text: "#fff", label: "Preparando", icon: "🔥", glow: "rgba(183,28,28,0.5)" };
  if (kitchenStatus === "listo") return { grad: "linear-gradient(135deg, #00E676, #00A152)", text: "#fff", label: "¡Listo!", icon: "✅", glow: "rgba(0,161,82,0.55)" };
  return { grad: "linear-gradient(135deg, #26A65B, #158A4A)", text: "#fff", label: "Libre", icon: "🟢", glow: "rgba(38,166,91,0.4)" };
}
function ReportesGlobalesView({ branches, currentBranchId }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const GOLD = "#12A100";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CARD = "#FBF7EA";
  const CARD2 = "#F5EEDC";
  const INK = "#F2ECD8";
  const LINE = "rgba(18,161,0,0.14)";
  async function loadAll() {
    setLoading(true);
    const dayStart = new Date(selectedDate + "T00:00:00");
    const dayEnd = new Date(selectedDate + "T23:59:59");
    const results = await Promise.all(
      branches.map(async (b) => {
        const { data, error } = await supabase.from("pos_state").select("value").eq("id", b.id).maybeSingle();
        if (error || !data) return { ...b, error: true };
        let parsed;
        try { parsed = JSON.parse(data.value); } catch (e) { return { ...b, error: true }; }
        const sales = Array.isArray(parsed.salesLog) ? parsed.salesLog : (Array.isArray(parsed.sales) ? parsed.sales : []);
        const expenses = Array.isArray(parsed.expensesLog) ? parsed.expensesLog : (Array.isArray(parsed.expenses) ? parsed.expenses : []);
        const daySales = sales.filter((s) => new Date(s.time) >= dayStart && new Date(s.time) <= dayEnd);
        const dayExpenses = expenses.filter((e) => new Date(e.time) >= dayStart && new Date(e.time) <= dayEnd);
        const income = daySales.reduce((sum, s) => sum + s.total, 0);
        const fiadoPending = daySales.filter((s) => s.method === "Fiado" && !s.fiadoPaid).reduce((sum, s) => sum + s.total, 0);
        const expensesTotal = dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
        return { ...b, income, expensesTotal, fiadoPending, salesCount: daySales.length, net: income - expensesTotal };
      })
    );
    setRows(results);
    setLoading(false);
  }
  useEffect(() => { loadAll(); }, [selectedDate, branches]);
  const totals = rows ? rows.reduce((acc, r) => ({
    income: acc.income + (r.income || 0),
    expensesTotal: acc.expensesTotal + (r.expensesTotal || 0),
    fiadoPending: acc.fiadoPending + (r.fiadoPending || 0),
    salesCount: acc.salesCount + (r.salesCount || 0),
    net: acc.net + (r.net || 0),
  }), { income: 0, expensesTotal: 0, fiadoPending: 0, salesCount: 0, net: 0 }) : null;
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');`}</style>
      <div style={{
        background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`, borderRadius: 22, padding: "24px 26px", marginBottom: 22,
        border: `1px solid ${LINE}`, boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: AMBER, textTransform: "uppercase", marginBottom: 4 }}>Todas las sucursales</div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 25, margin: 0, color: CREAM }}>🌐 Reportes globales</h2>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ padding: 9, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.05)", color: CREAM, colorScheme: "dark" }} />
            <button onClick={loadAll} style={{ padding: "9px 14px", borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.05)", color: CREAM, cursor: "pointer", fontWeight: 700, fontSize: 12.5 }}>🔄 Actualizar</button>
          </div>
        </div>
        {totals && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 20 }}>
            <div style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: "3px solid #27AE60" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>INGRESOS (TODAS)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: CREAM }}>{money(totals.income)}</div>
            </div>
            <div style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${EMBER}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>GASTOS (TODAS)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: CREAM }}>{money(totals.expensesTotal)}</div>
            </div>
            <div style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${GOLD}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>NETO DEL DÍA</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: CREAM }}>{money(totals.net)}</div>
            </div>
            <div style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: "3px solid #E8862E" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>FIADO PENDIENTE</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: CREAM }}>{money(totals.fiadoPending)}</div>
            </div>
          </div>
        )}
      </div>
      {loading && <p style={{ color: MUTED, fontSize: 13 }}>Consultando todas las sucursales…</p>}
      {!loading && rows && (
        <div style={{ display: "grid", gap: 12 }}>
          {rows.map((r) => (
            <div key={r.id} style={{
              background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: r.id === currentBranchId ? `2px solid ${GOLD}` : `1px solid ${LINE}`,
              borderRadius: 16, padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12,
            }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: CREAM, fontFamily: "'Fraunces', serif", display: "flex", alignItems: "center", gap: 8 }}>
                  📍 {r.name} {r.id === currentBranchId && <span style={{ fontSize: 10, background: "rgba(18,161,0,0.15)", color: GOLD, borderRadius: 8, padding: "2px 8px", fontWeight: 700 }}>este dispositivo</span>}
                </div>
                {r.error ? (
                  <div style={{ fontSize: 12, color: "#C0392B", marginTop: 4 }}>⚠️ No se pudo cargar esta sucursal.</div>
                ) : (
                  <div style={{ fontSize: 11.5, color: MUTED, marginTop: 4 }}>{r.salesCount} ventas registradas ese día</div>
                )}
              </div>
              {!r.error && (
                <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
                  <div><div style={{ fontSize: 9.5, color: MUTED, fontWeight: 700 }}>INGRESOS</div><div style={{ fontWeight: 800, color: "#27AE60" }}>{money(r.income)}</div></div>
                  <div><div style={{ fontSize: 9.5, color: MUTED, fontWeight: 700 }}>GASTOS</div><div style={{ fontWeight: 800, color: "#C0392B" }}>{money(r.expensesTotal)}</div></div>
                  <div><div style={{ fontSize: 9.5, color: MUTED, fontWeight: 700 }}>NETO</div><div style={{ fontWeight: 800, color: CREAM }}>{money(r.net)}</div></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
function BranchPicker({ branches, onPick, onCreate }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const GOLD = "#12A100";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const INK = "#F2ECD8";
  const LINE = "rgba(18,161,0,0.14)";
  return (
    <div style={{ minHeight: "100vh", background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');
        button:not(:disabled) { transition: transform 0.12s cubic-bezier(.34,1.56,.64,1), filter 0.15s ease; -webkit-tap-highlight-color: transparent; }
        button:not(:disabled):hover { filter: brightness(1.07); }
        button:not(:disabled):active { transform: scale(0.95); filter: brightness(0.97); }
      `}</style>
      <div style={{ maxWidth: 380, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <div style={{ fontSize: 40, marginBottom: 6 }}>🍔🍗</div>
          <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 22, color: CREAM, margin: 0 }}>¿En qué sucursal estás?</h2>
          <p style={{ fontSize: 12.5, color: MUTED, marginTop: 6 }}>Este dispositivo va a quedar asignado a esa sucursal.</p>
        </div>
        <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => onPick(b.id)}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderRadius: 14, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.03)", color: CREAM, cursor: "pointer", textAlign: "left" }}
            >
              <span style={{ width: 38, height: 38, borderRadius: "50%", background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, color: "#fff", flexShrink: 0 }}>
                {b.name.charAt(0).toUpperCase()}
              </span>
              <span style={{ fontWeight: 700, fontSize: 14.5 }}>{b.name}</span>
            </button>
          ))}
        </div>
        {adding ? (
          <div style={{ background: "rgba(18,161,0,0.03)", border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: GOLD, marginBottom: 8 }}>Nombre de la nueva sucursal</div>
            <input
              value={name} onChange={(e) => setName(e.target.value)} autoFocus
              placeholder='Ej: "El Sabor de lo Nuestro Granada"'
              style={{ width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 10, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 13, marginBottom: 10 }}
            />
            <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 12 }}>⚠️ Se crea con su propia caja, mesas e inventario vacíos — no comparte nada con las demás sucursales.</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => { setAdding(false); setName(""); }} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1px solid ${LINE}`, background: "transparent", color: MUTED, fontWeight: 700, cursor: "pointer" }}>Cancelar</button>
              <button
                disabled={!name.trim()}
                onClick={() => onCreate(name.trim())}
                style={{ flex: 1, padding: 10, borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: name.trim() ? 1 : 0.5 }}
              >
                Crear sucursal
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            style={{ width: "100%", padding: 12, borderRadius: 14, border: `1px dashed ${LINE}`, background: "transparent", color: MUTED, fontWeight: 700, fontSize: 13, cursor: "pointer" }}
          >
            + Agregar nueva sucursal
          </button>
        )}
      </div>
    </div>
  );
}
function LockNowButton({ onLock, unlockedBy }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
      <div style={{ fontSize: 11.5, color: "#8a7a63", fontWeight: 700 }}>🔓 Sesión abierta: <span style={{ color: "#2E7D32" }}>{unlockedBy || "—"}</span></div>
      <button
        onClick={() => { if (window.confirm("¿Bloquear esta sección ahora? Vas a necesitar el PIN de nuevo para volver a entrar.")) onLock(); }}
        style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: "#8a7a63", background: "rgba(0,0,0,0.04)", border: "1px solid #E5D9C3", borderRadius: 20, padding: "6px 14px", cursor: "pointer" }}
      >
        <Lock size={12} /> Bloquear ahora
      </button>
    </div>
  );
}
function PinGate({ pin, employees, onUnlock, title, subtitle }) {
  const [val, setVal] = useState("");
  const [err, setErr] = useState(false);
  const [shake, setShake] = useState(false);
  function tryUnlock(v) {
    const matchedEmployee = (employees || []).find((emp) => emp.accessPin && emp.accessPin === v);
    if (v === pin) {
      onUnlock("Dueño/Administrador");
    } else if (matchedEmployee) {
      onUnlock(matchedEmployee.name);
    } else {
      setErr(true);
      setShake(true);
      setTimeout(() => { setVal(""); setShake(false); }, 380);
    }
  }
  function press(d) {
    setErr(false);
    setVal((v) => (v.length >= 8 ? v : v + d));
  }
  function backspace() {
    setErr(false);
    setVal((v) => v.slice(0, -1));
  }
  const GOLD = "#12A100";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const INK = "#F2ECD8";
  const LINE = "rgba(18,161,0,0.14)";
  return (
    <div style={{
      maxWidth: 340, margin: "40px auto", textAlign: "center", fontFamily: "'Plus Jakarta Sans', Arial, sans-serif",
      background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`, borderRadius: 24, padding: "32px 26px",
      border: `1px solid ${LINE}`, boxShadow: "0 20px 44px rgba(0,0,0,0.4)", position: "relative", overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');
        @keyframes pgShake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-8px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(6px); } }
        @keyframes pgPop { from { transform: scale(0.7); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .pg-dot { transition: all 0.15s ease; }
        .pg-key { transition: transform 0.1s ease, background 0.15s ease; }
        .pg-key:active { transform: scale(0.92); background: rgba(18,161,0,0.18) !important; }
      `}</style>
      <div style={{ position: "absolute", top: -70, right: -70, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
      <div style={{ position: "relative" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", boxShadow: "0 8px 20px rgba(193,39,45,0.35)" }}>
          <Lock size={24} color="#fff" />
        </div>
        <h3 style={{ margin: 0, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 19, color: CREAM }}>{title || "Acceso restringido"}</h3>
        <p style={{ fontSize: 12.5, color: MUTED, margin: "6px 0 22px" }}>{subtitle || "Ingresá el PIN para continuar"}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 22, animation: shake ? "pgShake 0.38s ease" : "none" }}>
          {Array.from({ length: Math.max(pin ? pin.length : 4, 4) }).map((_, i) => (
            <div key={i} className="pg-dot" style={{
              width: 14, height: 14, borderRadius: "50%",
              background: val.length > i ? (err ? EMBER : GOLD) : "rgba(18,161,0,0.08)",
              border: `1px solid ${val.length > i ? (err ? EMBER : GOLD) : LINE}`,
              animation: val.length === i + 1 && !shake ? "pgPop 0.15s ease" : "none",
            }} />
          ))}
        </div>
        {err && <p style={{ color: EMBER, fontSize: 12, fontWeight: 700, marginTop: -14, marginBottom: 16 }}>❌ PIN incorrecto, intentá de nuevo</p>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 8 }}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} className="pg-key" onClick={() => press(d)} style={{ padding: "14px 0", fontSize: 18, fontWeight: 700, borderRadius: 12, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.03)", color: CREAM, cursor: "pointer" }}>
              {d}
            </button>
          ))}
          <button className="pg-key" onClick={() => setVal("")} style={{ padding: "14px 0", fontSize: 12, fontWeight: 700, borderRadius: 12, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.03)", color: MUTED, cursor: "pointer" }}>
            Borrar
          </button>
          <button className="pg-key" onClick={() => press("0")} style={{ padding: "14px 0", fontSize: 18, fontWeight: 700, borderRadius: 12, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.03)", color: CREAM, cursor: "pointer" }}>
            0
          </button>
          <button className="pg-key" onClick={backspace} style={{ padding: "14px 0", fontSize: 16, fontWeight: 700, borderRadius: 12, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.03)", color: MUTED, cursor: "pointer" }}>
            ⌫
          </button>
        </div>
        <button
          onClick={() => tryUnlock(val)}
          disabled={val.length < (pin ? pin.length : 4)}
          style={{
            marginTop: 8, width: "100%", padding: 13, border: "none", borderRadius: 12, fontSize: 14,
            background: val.length >= (pin ? pin.length : 4) ? `linear-gradient(135deg, ${EMBER}, ${AMBER})` : "rgba(18,161,0,0.06)",
            color: val.length >= (pin ? pin.length : 4) ? "#fff" : MUTED, fontWeight: 800, cursor: val.length >= (pin ? pin.length : 4) ? "pointer" : "default",
            boxShadow: val.length >= (pin ? pin.length : 4) ? "0 8px 20px rgba(193,39,45,0.3)" : "none",
          }}
        >
          🔓 Desbloquear
        </button>
      </div>
    </div>
  );
}
// ===== Diseño moderno compartido (Mesas, Pedidos, Empleados) =====
const UI = {
  text: "#14210F", muted: "#6B7A63", line: "rgba(20,33,15,0.09)", card: "#FFFFFF", soft: "#F5F7F2",
  green: "#12A100", greenDark: "#0B7A00", greenTint: "rgba(18,161,0,0.10)",
  amber: "#E8862E", amberTint: "rgba(232,134,46,0.15)",
  red: "#D1453A", redTint: "rgba(209,69,58,0.10)",
  shadow: "0 1px 2px rgba(20,33,15,0.05), 0 10px 28px rgba(20,33,15,0.07)",
  font: "'Plus Jakarta Sans', Arial, sans-serif",
};
const UI_FONT_IMPORT = "@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');";
function useIsNarrow(px = 760) {
  const [narrow, setNarrow] = useState(typeof window !== "undefined" ? window.innerWidth < px : false);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < px);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [px]);
  return narrow;
}
// Color/estado de cada mesa según su pedido en cocina
function tableTone(kitchenStatus, hasItems) {
  if (!hasItems) return { key: "libre", label: "Libre", dot: UI.green, bg: UI.greenTint, fg: UI.greenDark, ring: UI.line };
  if (!kitchenStatus) return { key: "armando", label: "Armando orden", dot: UI.amber, bg: UI.amberTint, fg: "#9A5A12", ring: "rgba(232,134,46,0.5)" };
  if (kitchenStatus === "pendiente") return { key: "cocina", label: "En cocina", dot: "#E2572B", bg: "rgba(226,87,43,0.12)", fg: "#B23E16", ring: "rgba(226,87,43,0.5)" };
  if (kitchenStatus === "preparando") return { key: "cocina", label: "Preparando", dot: UI.red, bg: UI.redTint, fg: "#A5302A", ring: "rgba(209,69,58,0.55)" };
  if (kitchenStatus === "listo") return { key: "listo", label: "¡Listo!", dot: UI.green, bg: "rgba(18,161,0,0.16)", fg: UI.greenDark, ring: UI.green };
  return { key: "libre", label: "Libre", dot: UI.green, bg: UI.greenTint, fg: UI.greenDark, ring: UI.line };
}
function TableElapsed({ occupiedAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);
  if (!occupiedAt) return null;
  const mins = Math.max(0, Math.floor((now - new Date(occupiedAt).getTime()) / 60000));
  return <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>⏱ {mins} min ocupada</span>;
}
function MesasView({ tables, sections, onOpen, onManageMenu, onAddTable, onRemoveTable, onSetTableSection, onAddSection, onRenameSection, onDeleteSection }) {
  const [manageMode, setManageMode] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [sectionManagerOpen, setSectionManagerOpen] = useState(false);
  const [movingTableId, setMovingTableId] = useState(null);
  const [filter, setFilter] = useState("todas");
  const libres = tables.filter((t) => t.items.length === 0).length;
  const ocupadas = tables.length - libres;
  const floorTotal = tables.reduce((sum, t) => sum + orderTotal(t.items), 0);
  const occPct = tables.length ? Math.round((ocupadas / tables.length) * 100) : 0;
  const tableToRemove = tables.find((t) => t.id === confirmRemoveId);
  const fallbackSection = sections[0]?.name || "Salón Principal";
  const toneOf = (t) => tableTone(t.kitchenStatus, t.items.length > 0);
  const enCocina = tables.filter((t) => toneOf(t).key === "cocina").length;
  const listas = tables.filter((t) => toneOf(t).key === "listo").length;
  const matchesFilter = (t) => {
    const k = toneOf(t).key;
    if (filter === "libres") return k === "libre";
    if (filter === "ocupadas") return k !== "libre";
    if (filter === "cocina") return k === "cocina";
    if (filter === "listas") return k === "listo";
    return true;
  };
  const ghostBtn = { display: "flex", alignItems: "center", gap: 7, padding: "9px 15px", borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 12.5, border: `1px solid ${UI.line}`, background: "#fff", color: UI.text, fontFamily: "inherit" };
  const stats = [
    { label: "Mesas", num: tables.length, icon: "🍽️", dot: "#14210F" },
    { label: "Ocupadas", num: ocupadas, icon: "🔥", dot: UI.red },
    { label: "Libres", num: libres, icon: "✅", dot: UI.green },
    { label: "En mesa ahora", num: floorTotal, fmt: money, icon: "💰", dot: UI.amber },
  ];
  const chips = [
    { id: "todas", label: "Todas", n: tables.length },
    { id: "libres", label: "Libres", n: libres },
    { id: "ocupadas", label: "Ocupadas", n: ocupadas },
    { id: "cocina", label: "En cocina", n: enCocina },
    { id: "listas", label: "Listas", n: listas },
  ];
  return (
    <div style={{ fontFamily: UI.font, color: UI.text }}>
      <style>{`
        ${UI_FONT_IMPORT}
        @keyframes mzPulse { 0% { box-shadow: 0 0 0 0 rgba(18,161,0,0.45); } 70% { box-shadow: 0 0 0 12px rgba(18,161,0,0); } 100% { box-shadow: 0 0 0 0 rgba(18,161,0,0); } }
        .mz-card { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .mz-card:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(20,33,15,0.13) !important; }
        .mz-card:active { transform: scale(0.985); }
        .mz-ready { animation: mzPulse 1.8s infinite; }
        .mz-btn:hover { background: #F5F7F2 !important; }
      `}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <svg width="62" height="62" viewBox="0 0 60 60" style={{ flexShrink: 0 }}>
            <circle cx="30" cy="30" r="25" fill="none" stroke={UI.soft} strokeWidth="7" />
            <circle cx="30" cy="30" r="25" fill="none" stroke={occPct > 80 ? UI.red : occPct > 50 ? UI.amber : UI.green} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(occPct / 100) * 157.08} 157.08`} transform="rotate(-90 30 30)" style={{ transition: "stroke-dasharray 0.7s ease, stroke 0.4s ease" }} />
            <text x="30" y="34.5" textAnchor="middle" fontSize="13" fontWeight="800" fill={UI.text}>{occPct}%</text>
          </svg>
          <div>
            <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>Mesas</h2>
            <div style={{ fontSize: 13, color: UI.muted, marginTop: 2 }}>{RESTAURANT_NAME} · {ocupadas} de {tables.length} ocupadas</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="mz-btn" onClick={() => setManageMode((m) => !m)} style={{ ...ghostBtn, ...(manageMode ? { background: UI.greenTint, borderColor: UI.green, color: UI.greenDark } : {}) }}>
            {manageMode ? "✓ Listo" : "Editar mesas"}
          </button>
          <button className="mz-btn" onClick={() => setSectionManagerOpen(true)} style={ghostBtn}>Secciones</button>
          <button onClick={onManageMenu} style={{ ...ghostBtn, background: UI.green, borderColor: UI.green, color: "#fff", boxShadow: "0 6px 16px rgba(18,161,0,0.28)" }}>
            Gestionar menú
          </button>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 16 }}>
        {stats.map((s) => (
          <div key={s.label} style={{ position: "relative", overflow: "hidden", background: "#fff", border: `1px solid ${UI.line}`, borderRadius: 18, padding: "14px 16px", boxShadow: UI.shadow }}>
            <div style={{ position: "absolute", right: -22, top: -22, width: 90, height: 90, borderRadius: "50%", background: s.dot, opacity: 0.09 }} />
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 11 }}>
              <span style={{ width: 38, height: 38, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, background: `linear-gradient(135deg, ${s.dot}22, ${s.dot}44)`, flexShrink: 0 }}>{s.icon}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: UI.muted }}>{s.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.5, lineHeight: 1.15 }}><CountUp value={s.num} format={s.fmt} /></div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 18 }}>
        {chips.map((c) => {
          const on = filter === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              style={{
                flexShrink: 0, display: "flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit",
                fontWeight: 700, fontSize: 12.5, border: `1px solid ${on ? UI.green : UI.line}`,
                background: on ? UI.green : "#fff", color: on ? "#fff" : UI.text,
              }}
            >
              {c.label}
              <span style={{ fontSize: 11, fontWeight: 800, background: on ? "rgba(255,255,255,0.25)" : UI.soft, color: on ? "#fff" : UI.muted, borderRadius: 999, padding: "1px 7px" }}>{c.n}</span>
            </button>
          );
        })}
      </div>
      {manageMode && (
        <div style={{ background: UI.greenTint, border: `1px solid ${UI.green}`, borderRadius: 14, padding: "10px 14px", marginBottom: 16, fontSize: 12.5 }}>
          Modo edición: toca la ✕ en una mesa libre para eliminarla, o 🗂️ para moverla de sección. Las mesas ocupadas no se pueden eliminar ni mover.
        </div>
      )}
      {sections.map((sec) => {
        const allSecTables = tables.filter((t) => (t.section || fallbackSection) === sec.name);
        const secTables = allSecTables.filter(matchesFilter);
        if (filter !== "todas" && secTables.length === 0) return null;
        return (
          <div key={sec.name} style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span style={{ fontSize: 18 }}>{sec.icon}</span>
                <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: -0.2 }}>{sec.name}</span>
                <span style={{ fontSize: 11, color: UI.muted, fontWeight: 700, background: "#fff", border: `1px solid ${UI.line}`, borderRadius: 999, padding: "2px 9px" }}>{secTables.length} mesa{secTables.length !== 1 ? "s" : ""}</span>
              </div>
              <button className="mz-btn" onClick={() => onAddTable(sec.name)} style={{ ...ghostBtn, padding: "6px 12px", fontSize: 12 }}>+ Agregar mesa</button>
            </div>
            {secTables.length === 0 ? (
              <div style={{ border: `1px dashed ${UI.line}`, borderRadius: 16, padding: 18, textAlign: "center", color: UI.muted, fontSize: 12.5, background: "#fff" }}>
                Esta sección todavía no tiene mesas.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))", gap: 12 }}>
                {secTables.map((t) => {
                  const tone = toneOf(t);
                  const total = orderTotal(t.items);
                  const itemCount = t.items.reduce((s, it) => s + it.qty, 0);
                  const canRemove = manageMode && t.items.length === 0;
                  const canMove = manageMode && t.items.length === 0 && sections.length > 1;
                  return (
                    <button
                      key={t.id}
                      className={`mz-card${tone.key === "listo" && !manageMode ? " mz-ready" : ""}`}
                      onClick={() => (manageMode ? null : onOpen(t.id))}
                      style={{
                        display: "flex", flexDirection: "column", gap: 10, minHeight: 138, padding: 14, textAlign: "left", position: "relative", overflow: "hidden",
                        background: t.items.length > 0 ? `linear-gradient(160deg, #fff 52%, ${tone.bg})` : "#fff", color: UI.text, fontFamily: "inherit", borderRadius: 18, cursor: manageMode ? "default" : "pointer",
                        border: `1.5px solid ${tone.ring}`, boxShadow: UI.shadow,
                      }}
                    >
                      <span style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: tone.dot, opacity: t.items.length > 0 ? 1 : 0.35 }} />
                      <span style={{ position: "absolute", right: 10, bottom: -16, fontSize: 88, fontWeight: 900, lineHeight: 1, color: tone.dot, opacity: 0.07, pointerEvents: "none" }}>{t.id}</span>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, background: tone.bg, color: tone.fg, borderRadius: 999, padding: "4px 10px", fontSize: 11, fontWeight: 800 }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: tone.dot }} /> {tone.label}
                        </span>
                        {canRemove && (
                          <span style={{ display: "flex", gap: 6, position: "relative", zIndex: 2 }}>
                            {canMove && (
                              <span
                                onClick={(e) => { e.stopPropagation(); setMovingTableId(movingTableId === t.id ? null : t.id); }}
                                title="Mover a otra sección"
                                style={{ width: 26, height: 26, borderRadius: "50%", background: UI.soft, border: `1px solid ${UI.line}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, cursor: "pointer" }}
                              >🗂️</span>
                            )}
                            <span
                              onClick={(e) => { e.stopPropagation(); setConfirmRemoveId(t.id); }}
                              title="Eliminar mesa"
                              style={{ width: 26, height: 26, borderRadius: "50%", background: UI.redTint, color: UI.red, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, cursor: "pointer" }}
                            >✕</span>
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: UI.muted, letterSpacing: 0.8 }}>MESA</span>
                        <span style={{ fontSize: 34, fontWeight: 800, lineHeight: 1, letterSpacing: -1 }}>{t.id}</span>
                      </div>
                      {t.items.length > 0 ? (
                        <div style={{ marginTop: "auto" }}>
                          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: -0.3 }}>{money(total)}</div>
                          <div style={{ fontSize: 11.5, color: UI.muted, marginTop: 2, display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <span>{itemCount} ítem{itemCount !== 1 ? "s" : ""}</span>
                            <TableElapsed occupiedAt={t.occupiedAt} />
                          </div>
                        </div>
                      ) : (
                        <div style={{ marginTop: "auto", fontSize: 12, color: UI.muted }}>Toca para abrir</div>
                      )}
                      {movingTableId === t.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.97)", display: "flex", flexDirection: "column", padding: 12, gap: 6, zIndex: 3, overflowY: "auto" }}
                        >
                          <div style={{ fontSize: 10.5, fontWeight: 800, color: UI.greenDark, letterSpacing: 0.5, marginBottom: 2 }}>MOVER A:</div>
                          {sections.filter((s) => s.name !== (t.section || fallbackSection)).map((s) => (
                            <div
                              key={s.name}
                              onClick={() => { onSetTableSection(t.id, s.name); setMovingTableId(null); }}
                              style={{ background: UI.soft, borderRadius: 10, padding: "7px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                            >
                              {s.icon} {s.name}
                            </div>
                          ))}
                          <div onClick={() => setMovingTableId(null)} style={{ fontSize: 11, color: UI.muted, textAlign: "center", marginTop: 4, cursor: "pointer" }}>Cancelar</div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {tableToRemove && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(20,33,15,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 80, padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 20, width: "100%", maxWidth: 360, padding: 22, boxShadow: "0 20px 50px rgba(0,0,0,0.3)", fontFamily: UI.font }}>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>¿Eliminar Mesa {tableToRemove.id}?</div>
            <div style={{ fontSize: 13, color: UI.muted, marginBottom: 20 }}>Esta acción no se puede deshacer. La mesa se quitará del piso del restaurante.</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button onClick={() => setConfirmRemoveId(null)} style={{ ...ghostBtn, padding: "9px 16px" }}>Cancelar</button>
              <button
                onClick={() => { onRemoveTable(tableToRemove.id); setConfirmRemoveId(null); }}
                style={{ padding: "9px 16px", borderRadius: 12, border: "none", background: UI.red, color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
              >Eliminar</button>
            </div>
          </div>
        </div>
      )}
      {sectionManagerOpen && (
        <SectionManagerModal
          sections={sections}
          tables={tables}
          onAdd={onAddSection}
          onRename={onRenameSection}
          onDelete={onDeleteSection}
          onClose={() => setSectionManagerOpen(false)}
        />
      )}
    </div>
  );
}
function SectionManagerModal({ sections, tables, onAdd, onRename, onDelete, onClose }) {
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("🍽️");
  const [editingName, setEditingName] = useState(null);
  const [editVal, setEditVal] = useState("");
  const [editIcon, setEditIcon] = useState("🍽️");
  const SECTION_ICON_IDEAS = ["🍽️", "🍸", "❄️", "☀️", "🌟", "🌿", "🎉", "🔥", "🛋️"];
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 85, padding: 16 }}>
      <div style={{ background: "#FFF8ED", borderRadius: 18, width: "100%", maxWidth: 480, maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }}>
        <div style={{ background: "linear-gradient(135deg, #000000, #3d2f22)", color: "#FFF8ED", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>🗂️ Secciones del restaurante</h3>
          <button onClick={onClose} style={{ background: "rgba(18,161,0,0.15)", border: "none", borderRadius: 8, color: "#FFF8ED", cursor: "pointer", padding: 6 }}><X size={20} /></button>
        </div>
        <div style={{ padding: 18, overflow: "auto" }}>
          <div style={{ fontSize: 12.5, color: "#8a7a63", marginBottom: 14 }}>
            Organizá tu piso en zonas: por ejemplo Barra, Salón VIP, Sala con aire, Terraza. Cada mesa pertenece a una sección.
          </div>
          <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, padding: 14, marginBottom: 18 }}>
            <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 8 }}>➕ Nueva sección</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
              {SECTION_ICON_IDEAS.map((ic) => (
                <button key={ic} onClick={() => setNewIcon(ic)} style={{ fontSize: 16, padding: "5px 9px", borderRadius: 8, border: newIcon === ic ? "2px solid #D1453A" : "1px solid #E5D9C3", background: newIcon === ic ? "rgba(193,39,45,0.08)" : "#fff", cursor: "pointer" }}>{ic}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input placeholder="Nombre (ej: Salón VIP, Barra, Sala con aire)" value={newName} onChange={(e) => setNewName(e.target.value)} style={{ ...inp, maxWidth: 260 }} />
              <button
                disabled={!newName.trim()}
                onClick={() => { onAdd(newName, newIcon); setNewName(""); setNewIcon("🍽️"); }}
                style={{ padding: "0 16px", border: "none", borderRadius: 8, background: "#000000", color: "#12A100", fontWeight: 800, cursor: "pointer", opacity: newName.trim() ? 1 : 0.5 }}
              >
                Crear
              </button>
            </div>
          </div>
          <div style={{ fontSize: 12, textTransform: "uppercase", color: "#8a7a63", fontWeight: 700, marginBottom: 8 }}>Secciones actuales ({sections.length})</div>
          <div style={{ display: "grid", gap: 8 }}>
            {sections.map((s) => {
              const count = tables.filter((t) => (t.section || sections[0]?.name) === s.name).length;
              const isEditing = editingName === s.name;
              return (
                <div key={s.name} style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 10, padding: "10px 12px" }}>
                  {isEditing ? (
                    <div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                        {SECTION_ICON_IDEAS.map((ic) => (
                          <button key={ic} onClick={() => setEditIcon(ic)} style={{ fontSize: 15, padding: "4px 8px", borderRadius: 7, border: editIcon === ic ? "2px solid #D1453A" : "1px solid #E5D9C3", background: editIcon === ic ? "rgba(193,39,45,0.08)" : "#fff", cursor: "pointer" }}>{ic}</button>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <input value={editVal} onChange={(e) => setEditVal(e.target.value)} style={{ ...inp, padding: 7 }} autoFocus />
                        <button onClick={() => { onRename(s.name, editVal, editIcon); setEditingName(null); }} style={{ fontSize: 11, background: "#2E7D32", color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>Guardar</button>
                        <button onClick={() => setEditingName(null)} style={{ fontSize: 11, background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "6px 10px", cursor: "pointer" }}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <div>
                        <span style={{ fontSize: 15 }}>{s.icon}</span> <span style={{ fontWeight: 700, fontSize: 13.5 }}>{s.name}</span>
                        <span style={{ fontSize: 11, color: "#5C7A3D", marginLeft: 8 }}>{count} mesa{count !== 1 ? "s" : ""}</span>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => { setEditingName(s.name); setEditVal(s.name); setEditIcon(s.icon); }} style={{ fontSize: 11, background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "5px 9px", cursor: "pointer", color: "#5a4c3a", fontWeight: 700 }}>✏️ Editar</button>
                        {sections.length > 1 && (
                          <button
                            onClick={() => { if (window.confirm(`¿Eliminar la sección "${s.name}"? Las mesas ahí pasarán a otra sección.`)) onDelete(s.name); }}
                            style={{ fontSize: 11, background: "none", border: "1px solid #D1453A", borderRadius: 6, padding: "5px 9px", cursor: "pointer", color: "#D1453A", fontWeight: 700 }}
                          >Eliminar</button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ padding: 14, borderTop: "1px solid #E5D9C3", background: "#fff" }}>
          <button onClick={onClose} style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #E5D9C3", background: "#fff", fontWeight: 700, cursor: "pointer" }}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
function MenuManagerModal({ menuItems, menuCats, onAddItem, onUpdateItem, onDeleteItem, onAddCategory, onClose }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [price12, setPrice12] = useState("");
  const [cat, setCat] = useState(menuCats[0]?.name || "");
  const [newCatMode, setNewCatMode] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🍽️");
  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState("");
  const [newPhotoFile, setNewPhotoFile] = useState(null);
  const [newPhotoPreview, setNewPhotoPreview] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  async function uploadPhoto(file, keyHint) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${keyHint}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("menu-fotos").upload(path, file, { upsert: true, cacheControl: "3600" });
    if (error) { alert("No se pudo subir la foto: " + error.message + "\n\nAsegúrate de haber creado el bucket público 'menu-fotos' en Supabase Storage."); return null; }
    const { data } = supabase.storage.from("menu-fotos").getPublicUrl(path);
    return data?.publicUrl || null;
  }
  async function handleAdd() {
    if (!name.trim() || !price) return;
    let photoUrl = null;
    if (newPhotoFile) {
      setUploadingNew(true);
      photoUrl = await uploadPhoto(newPhotoFile, "item");
      setUploadingNew(false);
    }
    onAddItem({ name: name.trim(), price: Number(price), ...(price12 ? { price12: Number(price12) } : {}), cat, ...(photoUrl ? { photoUrl } : {}) });
    setName(""); setPrice(""); setPrice12(""); setNewPhotoFile(null); setNewPhotoPreview(null);
  }
  async function handlePhotoChange(m, file) {
    if (!file) return;
    setUploadingId(m.id);
    const photoUrl = await uploadPhoto(file, `item-${m.id}`);
    setUploadingId(null);
    if (photoUrl) onUpdateItem(m.id, { photoUrl });
  }
  function handleAddCat() {
    if (!newCatName.trim()) return;
    onAddCategory(newCatName.trim(), newCatIcon);
    setCat(newCatName.trim());
    setNewCatName(""); setNewCatMode(false);
  }
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 70, padding: 16 }}>
      <div style={{ background: "#FFF8ED", borderRadius: 18, width: "100%", maxWidth: 640, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }}>
        <div style={{ background: "linear-gradient(135deg, #000000, #3d2f22)", color: "#FFF8ED", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>🍔 Gestionar menú</h3>
          <button onClick={onClose} style={{ background: "rgba(18,161,0,0.15)", border: "none", borderRadius: 8, color: "#FFF8ED", cursor: "pointer", padding: 6 }}><X size={20} /></button>
        </div>
        <div style={{ padding: 18, overflow: "auto" }}>
          <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, padding: 16, marginBottom: 18 }}>
            <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>➕ Agregar platillo nuevo</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <input placeholder="Nombre del platillo" value={name} onChange={(e) => setName(e.target.value)} style={{ ...inp, maxWidth: 200 }} />
              <input placeholder="Precio (C$)" type="number" value={price} onChange={(e) => setPrice(e.target.value)} style={{ ...inp, maxWidth: 120 }} />
              <input placeholder="Precio alterno (opcional)" type="number" value={price12} onChange={(e) => setPrice12(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 700, color: "#5a4c3a", border: "1px dashed #D1453A", borderRadius: 8, padding: "8px 12px", cursor: "pointer" }}>
                📷 {newPhotoFile ? "Cambiar foto" : "Subir foto para Menú TV"}
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) { setNewPhotoFile(f); setNewPhotoPreview(URL.createObjectURL(f)); } }} />
              </label>
              {newPhotoPreview && <img src={newPhotoPreview} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 8, border: "1px solid #E5D9C3" }} />}
              {uploadingNew && <span style={{ fontSize: 11, color: "#8a7a63" }}>Subiendo...</span>}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {!newCatMode ? (
                <>
                  <select value={cat} onChange={(e) => setCat(e.target.value)} style={{ ...inp, maxWidth: 200 }}>
                    {menuCats.map((c) => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
                  </select>
                  <button onClick={() => setNewCatMode(true)} style={{ fontSize: 12, background: "none", border: "1px dashed #D1453A", color: "#D1453A", borderRadius: 8, padding: "8px 12px", cursor: "pointer", fontWeight: 700 }}>
                    + Nueva categoría
                  </button>
                  <button onClick={handleAdd} disabled={!name || !price || uploadingNew} style={{ marginLeft: "auto", padding: "0 18px", height: 38, border: "none", borderRadius: 8, background: "#2E7D32", color: "#fff", fontWeight: 800, cursor: "pointer", opacity: name && price && !uploadingNew ? 1 : 0.5 }}>
                    Agregar platillo
                  </button>
                </>
              ) : (
                <>
                  <input placeholder="Emoji" value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)} style={{ ...inp, maxWidth: 60, textAlign: "center" }} />
                  <input placeholder="Nombre de la categoría (ej: Postres)" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} style={{ ...inp, maxWidth: 220 }} />
                  <button onClick={handleAddCat} disabled={!newCatName.trim()} style={{ padding: "0 16px", height: 38, border: "none", borderRadius: 8, background: "#000000", color: "#12A100", fontWeight: 800, cursor: "pointer", opacity: newCatName.trim() ? 1 : 0.5 }}>
                    Crear categoría
                  </button>
                  <button onClick={() => setNewCatMode(false)} style={{ padding: "0 12px", height: 38, border: "1px solid #E5D9C3", borderRadius: 8, background: "#fff", cursor: "pointer" }}>
                    Cancelar
                  </button>
                </>
              )}
            </div>
          </div>
          {menuCats.map((c) => {
            const items = menuItems.filter((m) => m.cat === c.name);
            if (!items.length) return null;
            return (
              <div key={c.name} style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#5a4c3a", marginBottom: 8, letterSpacing: 0.3 }}>{c.icon} {c.name.toUpperCase()}</div>
                <div style={{ display: "grid", gap: 6 }}>
                  {items.map((m) => (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #F0E8D8", borderRadius: 10, padding: "8px 12px", opacity: m.active === false ? 0.5 : 1 }}>
                      {m.photoUrl ? (
                        <img src={m.photoUrl} alt="" style={{ width: 32, height: 32, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                      ) : (
                        <label title="Subir foto para Menú TV" style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 6, border: "1px dashed #C9BBA3", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 13 }}>
                          {uploadingId === m.id ? "…" : "📷"}
                          <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handlePhotoChange(m, e.target.files?.[0])} />
                        </label>
                      )}
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{m.name}{m.price12 ? ` (x12: ${money(m.price12)})` : ""}</span>
                      {m.photoUrl && (
                        <label title="Cambiar foto" style={{ fontSize: 11, color: "#8a7a63", cursor: "pointer", textDecoration: "underline" }}>
                          {uploadingId === m.id ? "…" : "cambiar foto"}
                          <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handlePhotoChange(m, e.target.files?.[0])} />
                        </label>
                      )}
                      {editingId === m.id ? (
                        <>
                          <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} style={{ ...inp, maxWidth: 90, padding: 6 }} />
                          <button onClick={() => { onUpdateItem(m.id, { price: Number(editPrice) }); setEditingId(null); }} style={{ fontSize: 11, background: "#2E7D32", color: "#fff", border: "none", borderRadius: 6, padding: "6px 10px", cursor: "pointer", fontWeight: 700 }}>Guardar</button>
                        </>
                      ) : (
                        <span onClick={() => { setEditingId(m.id); setEditPrice(String(m.price)); }} style={{ fontSize: 13, fontWeight: 800, color: "#D1453A", cursor: "pointer" }} title="Click para editar precio">{money(m.price)} ✏️</span>
                      )}
                      <button onClick={() => onUpdateItem(m.id, { active: m.active === false ? true : false })} title={m.active === false ? "Activar" : "Desactivar"} style={{ background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "4px 8px", cursor: "pointer", fontSize: 11, color: "#8a7a63" }}>
                        {m.active === false ? "Activar" : "Ocultar"}
                      </button>
                      <button onClick={() => { if (window.confirm(`¿Eliminar "${m.name}" del menú?`)) onDeleteItem(m.id); }} style={{ background: "none", border: "none", color: "#8a7a63", cursor: "pointer" }}><X size={16} /></button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ padding: 14, borderTop: "1px solid #E5D9C3", background: "#fff" }}>
          <button onClick={onClose} style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #E5D9C3", background: "#fff", fontWeight: 700, cursor: "pointer" }}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
function TvMenuManagerModal({ menuItems, menuCats, tvShowPromos, onUpdateCategory, onUpdateItem, onSetShowPromos, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 75, padding: 16 }}>
      <div style={{ background: "#FFF8ED", borderRadius: 18, width: "100%", maxWidth: 640, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }}>
        <div style={{ background: "linear-gradient(135deg, #000000, #3d2f22)", color: "#FFF8ED", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>📺 Editar Menú TV</h3>
          <button onClick={onClose} style={{ background: "rgba(18,161,0,0.15)", border: "none", borderRadius: 8, color: "#FFF8ED", cursor: "pointer", padding: 6 }}><X size={20} /></button>
        </div>
        <div style={{ padding: 18, overflow: "auto" }}>
          <div style={{ fontSize: 12.5, color: "#8a7a63", marginBottom: 16 }}>
            Por cada categoría elegí cómo aparece en el Menú TV: solo como lista de precios, solo como video con fotos, ambas cosas, o que no aparezca.
          </div>
          <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, padding: "12px 16px", marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 700, fontSize: 13.5 }}>🏷️ Mostrar diapositiva de promociones</span>
            <label style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={tvShowPromos !== false} onChange={(e) => onSetShowPromos(e.target.checked)} style={{ width: 18, height: 18 }} />
            </label>
          </div>
          {menuCats.map((c) => {
            const items = menuItems.filter((m) => m.cat === c.name);
            if (!items.length) return null;
            const itemsWithPhoto = items.filter((m) => m.photoUrl);
            const mode = c.tvHidden === true ? "oculta" : (c.tvMode || "ambos");
            const modeOptions = [
              { id: "ambos", label: "Lista + Video", icon: "📋🎬" },
              { id: "lista", label: "Solo lista", icon: "📋" },
              { id: "video", label: "Solo video", icon: "🎬", disabled: itemsWithPhoto.length === 0 },
              { id: "oculta", label: "Ocultar", icon: "🚫" },
            ];
            return (
              <div key={c.name} style={{ marginBottom: 18, opacity: mode === "oculta" ? 0.55 : 1 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#5a4c3a", letterSpacing: 0.3, marginBottom: 8 }}>{c.icon} {c.name.toUpperCase()}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {modeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      disabled={opt.disabled}
                      onClick={() => onUpdateCategory(c.name, opt.id === "oculta" ? { tvHidden: true } : { tvHidden: false, tvMode: opt.id })}
                      title={opt.disabled ? "Esta categoría no tiene platillos con foto todavía" : ""}
                      style={{
                        padding: "7px 12px", borderRadius: 10, cursor: opt.disabled ? "not-allowed" : "pointer", fontSize: 11.5, fontWeight: 800,
                        border: mode === opt.id ? "2px solid #D1453A" : "1px solid #E5D9C3",
                        background: mode === opt.id ? "rgba(193,39,45,0.08)" : "#fff",
                        color: mode === opt.id ? "#D1453A" : opt.disabled ? "#5C7A3D" : "#5a4c3a",
                        opacity: opt.disabled ? 0.6 : 1,
                      }}
                    >
                      {opt.icon} {opt.label}
                    </button>
                  ))}
                </div>
                {mode !== "oculta" && (
                  <div style={{ display: "grid", gap: 6 }}>
                    {items.map((m) => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #F0E8D8", borderRadius: 10, padding: "8px 12px" }}>
                        {m.photoUrl ? (
                          <img src={m.photoUrl} alt="" style={{ width: 30, height: 30, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: 30, height: 30, flexShrink: 0, borderRadius: 6, background: "#F0E8D8" }} />
                        )}
                        <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{m.name}</span>
                        {m.photoUrl && mode !== "lista" ? (
                          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: m.tvSpotlightHidden ? "#8a7a63" : "#2E7D32", cursor: "pointer" }}>
                            {m.tvSpotlightHidden ? "Video oculto" : "Video activo"}
                            <input type="checkbox" checked={m.tvSpotlightHidden !== true} onChange={(e) => onUpdateItem(m.id, { tvSpotlightHidden: !e.target.checked })} style={{ width: 15, height: 15 }} />
                          </label>
                        ) : !m.photoUrl ? (
                          <span style={{ fontSize: 10.5, color: "#5C7A3D" }}>sin foto</span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ padding: 14, borderTop: "1px solid #E5D9C3", background: "#fff" }}>
          <button onClick={onClose} style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #E5D9C3", background: "#fff", fontWeight: 700, cursor: "pointer" }}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
function StockBar({ stock, minStock }) {
  const low = minStock > 0 && stock <= minStock;
  const pct = minStock > 0 ? Math.min(100, Math.round((stock / (minStock * 2 || 1)) * 100)) : 100;
  return (
    <div style={{ background: "#F0E8D8", borderRadius: 6, height: 8, overflow: "hidden", marginTop: 4 }}>
      <div style={{ width: `${pct}%`, height: "100%", background: low ? "linear-gradient(90deg, #E53935, #D1453A)" : "linear-gradient(90deg, #26A65B, #158A4A)", borderRadius: 6 }} />
    </div>
  );
}
function StockAdjustForm({ item, onAdjust }) {
  const [mode, setMode] = useState(null); // "compra" | "consumo" | "merma" | "ajuste_mas" | "ajuste_menos"
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const requiresNote = mode === "merma" || mode === "ajuste_mas" || mode === "ajuste_menos";
  const canConfirm = qty && Number(qty) > 0 && (!requiresNote || note.trim());
  function confirm() {
    if (!canConfirm) return;
    onAdjust(item.id, Number(qty), mode, note.trim(), date);
    setQty(""); setNote(""); setMode(null);
  }
  const buttons = [
    { id: "compra", label: "Compra", sub: "Entrada de mercadería" },
    { id: "consumo", label: "Consumo", sub: "Uso manual / cocina" },
    { id: "merma", label: "Merma", sub: "Se dañó o se perdió" },
    { id: "ajuste_mas", label: "Ajuste +", sub: "Conteo físico" },
    { id: "ajuste_menos", label: "Ajuste −", sub: "Conteo físico" },
  ];
  return (
    <div style={{ marginTop: 10, background: "#FBF6EC", border: "1px solid #F0E8D8", borderRadius: 10, padding: 10 }}>
      <div style={{ fontSize: 10.5, fontWeight: 800, color: "#8a7a63", letterSpacing: 0.6, marginBottom: 8 }}>REGISTRAR MOVIMIENTO</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: mode ? 10 : 0 }}>
        {buttons.map((b) => {
          const mt = MOVEMENT_TYPES[b.id];
          const active = mode === b.id;
          return (
            <button
              key={b.id}
              onClick={() => setMode(active ? null : b.id)}
              style={{
                display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 1, padding: "6px 11px", borderRadius: 9, cursor: "pointer",
                border: active ? `2px solid ${mt.color}` : "1px solid #E5D9C3",
                background: active ? mt.bg : "#fff",
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 800, color: mt.color }}>{mt.icon} {b.label}</span>
              <span style={{ fontSize: 9.5, color: "#5C7A3D" }}>{b.sub}</span>
            </button>
          );
        })}
      </div>
      {mode && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <input type="number" placeholder={`Cantidad (${item.unit})`} value={qty} onChange={(e) => setQty(e.target.value)} style={{ ...inp, maxWidth: 130, padding: 7 }} autoFocus />
          <input
            placeholder={requiresNote ? "Motivo (obligatorio)" : "Nota (opcional)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ ...inp, maxWidth: 200, padding: 7, border: requiresNote && !note.trim() ? "1px solid #D1453A" : inp.border }}
          />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} title="Fecha del movimiento" style={{ ...inp, maxWidth: 145, padding: 7 }} />
          <button
            disabled={!canConfirm}
            onClick={confirm}
            style={{
              fontSize: 12, background: MOVEMENT_TYPES[mode].color, color: "#fff", border: "none", borderRadius: 6, padding: "7px 14px",
              cursor: canConfirm ? "pointer" : "not-allowed", fontWeight: 700, opacity: canConfirm ? 1 : 0.5,
            }}
          >
            Confirmar {MOVEMENT_TYPES[mode].dir > 0 ? "(+)" : "(−)"}{qty ? ` ${qty} ${item.unit}` : ""}
          </button>
          <button onClick={() => { setMode(null); setQty(""); setNote(""); }} style={{ fontSize: 12, background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "7px 12px", cursor: "pointer", color: "#8a7a63" }}>
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
function InventoryView({ inventory, inventoryLog, menuItems, onAdd, onUpdate, onDelete, onAdjust, onSetRecipe }) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState(INVENTORY_UNITS[0]);
  const [category, setCategory] = useState(INVENTORY_CATEGORIES[0]);
  const [stock, setStock] = useState("");
  const [minStock, setMinStock] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [supplier, setSupplier] = useState("");
  const [recipeFor, setRecipeFor] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [logFilterType, setLogFilterType] = useState("all");
  const [logFilterItem, setLogFilterItem] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [editCostId, setEditCostId] = useState(null);
  const [editCostVal, setEditCostVal] = useState("");
  const lowStock = inventory.filter((i) => i.minStock > 0 && i.stock <= i.minStock);
  const totalValue = inventory.reduce((sum, i) => sum + (Number(i.unitCost) || 0) * (i.stock || 0), 0);
  const todayStr = new Date().toDateString();
  const movementsToday = inventoryLog.filter((l) => new Date(l.time).toDateString() === todayStr);
  const mermaToday = movementsToday.filter((l) => l.type === "merma").reduce((s, l) => s + l.qty, 0);
  const catsPresent = [...new Set(inventory.map((i) => i.category || "Otros"))];
  const visibleInventory = catFilter === "all" ? inventory : inventory.filter((i) => (i.category || "Otros") === catFilter);
  const grouped = catsPresent
    .filter((cat) => catFilter === "all" || cat === catFilter)
    .map((cat) => ({ cat, items: visibleInventory.filter((i) => (i.category || "Otros") === cat) }))
    .filter((g) => g.items.length > 0);
  const filteredLog = inventoryLog
    .filter((l) => logFilterType === "all" || l.type === logFilterType)
    .filter((l) => logFilterItem === "all" || l.itemId === logFilterItem)
    .slice()
    .reverse();
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>📦 Inventario de insumos</h2>
      <p style={{ fontSize: 12, color: "#8a7a63", marginTop: 0, marginBottom: 16 }}>
        Control detallado de insumos: costo, categoría, movimientos y mermas. Ligalos a los platillos para que el stock se descuente solo con cada venta.
      </p>
      {/* Resumen ejecutivo */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 }}>
        <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, padding: 14, borderLeft: "4px solid #000000" }}>
          <div style={{ fontSize: 10.5, color: "#8a7a63", fontWeight: 700, letterSpacing: 0.4 }}>INSUMOS REGISTRADOS</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>{inventory.length}</div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, padding: 14, borderLeft: "4px solid #2E7D32" }}>
          <div style={{ fontSize: 10.5, color: "#8a7a63", fontWeight: 700, letterSpacing: 0.4 }}>VALOR TOTAL EN STOCK</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#2E7D32" }}>{money(totalValue)}</div>
        </div>
        <div style={{ background: "#fff", border: `1px solid ${lowStock.length ? "#E8862E" : "#E5D9C3"}`, borderRadius: 12, padding: 14, borderLeft: `4px solid ${lowStock.length ? "#E8862E" : "#5C7A3D"}` }}>
          <div style={{ fontSize: 10.5, color: "#8a7a63", fontWeight: 700, letterSpacing: 0.4 }}>STOCK BAJO</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: lowStock.length ? "#E8862E" : "#000000" }}>{lowStock.length}</div>
        </div>
        <div style={{ background: "#fff", border: `1px solid ${mermaToday > 0 ? "#D1453A" : "#E5D9C3"}`, borderRadius: 12, padding: 14, borderLeft: `4px solid ${mermaToday > 0 ? "#D1453A" : "#5C7A3D"}` }}>
          <div style={{ fontSize: 10.5, color: "#8a7a63", fontWeight: 700, letterSpacing: 0.4 }}>MERMA DE HOY</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: mermaToday > 0 ? "#D1453A" : "#000000" }}>{mermaToday > 0 ? mermaToday.toFixed(1) : "0"}</div>
        </div>
      </div>
      {lowStock.length > 0 && (
        <div style={{ background: "linear-gradient(135deg, #D1453A, #E8862E)", borderRadius: 14, padding: 16, marginBottom: 20, color: "#fff", boxShadow: "0 6px 18px rgba(193,39,45,0.3)" }}>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>⚠️ Stock bajo — hay que comprar pronto</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {lowStock.map((i) => (
              <span key={i.id} style={{ background: "rgba(18,161,0,0.22)", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>
                {i.name}: {i.stock} {i.unit} (mín. {i.minStock})
              </span>
            ))}
          </div>
        </div>
      )}
      <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, padding: 16, marginBottom: 20 }}>
        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>➕ Agregar insumo nuevo</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input placeholder="Nombre (ej: Pechuga de pollo)" value={name} onChange={(e) => setName(e.target.value)} style={{ ...inp, maxWidth: 220 }} />
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ ...inp, maxWidth: 170 }}>
            {INVENTORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} style={{ ...inp, maxWidth: 110 }}>
            {INVENTORY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <input placeholder="Stock inicial" type="number" value={stock} onChange={(e) => setStock(e.target.value)} style={{ ...inp, maxWidth: 130 }} />
          <input placeholder="Stock mínimo (alerta)" type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} style={{ ...inp, maxWidth: 150 }} />
          <input placeholder="Costo por unidad (C$)" type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
          <input placeholder="Proveedor (opcional)" value={supplier} onChange={(e) => setSupplier(e.target.value)} style={{ ...inp, maxWidth: 170 }} />
        </div>
        <button
          disabled={!name}
          onClick={() => {
            onAdd({ name: name.trim(), unit, category, stock: Number(stock) || 0, minStock: Number(minStock) || 0, unitCost: Number(unitCost) || 0, supplier: supplier.trim() });
            setName(""); setStock(""); setMinStock(""); setUnitCost(""); setSupplier("");
          }}
          style={{ padding: "9px 18px", border: "none", borderRadius: 8, background: "#000000", color: "#fff", fontWeight: 700, cursor: "pointer", opacity: name ? 1 : 0.5 }}
        >
          Agregar insumo
        </button>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#8a7a63", margin: 0 }}>Insumos ({visibleInventory.length})</h3>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ ...inp, maxWidth: 190, padding: 7, fontSize: 12 }}>
          <option value="all">Todas las categorías</option>
          {catsPresent.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {inventory.length === 0 && <p style={{ color: "#8a7a63" }}>Todavía no agregás ningún insumo.</p>}
      {grouped.map((g) => (
        <div key={g.cat} style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#5a4c3a", letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>
            {g.cat} <span style={{ color: "#5C7A3D", fontWeight: 600 }}>({g.items.length})</span>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {g.items.map((item) => {
              const low = item.minStock > 0 && item.stock <= item.minStock;
              const linkedItems = menuItems.filter((m) => (m.recipe || []).some((r) => r.invId === item.id));
              const itemValue = (Number(item.unitCost) || 0) * (item.stock || 0);
              const itemMoves = inventoryLog.filter((l) => l.itemId === item.id);
              const lastMove = itemMoves.length ? itemMoves[itemMoves.length - 1] : null;
              return (
                <div key={item.id} style={{ background: "#fff", border: low ? "2px solid #E8862E" : "1px solid #E5D9C3", borderRadius: 14, padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>{item.name}</div>
                        {item.supplier && <span style={{ fontSize: 10, background: "#F0E8D8", color: "#5a4c3a", borderRadius: 8, padding: "2px 8px", fontWeight: 700 }}>🚚 {item.supplier}</span>}
                      </div>
                      <div style={{ fontSize: 11, color: "#8a7a63", marginTop: 2 }}>
                        Mínimo: {item.minStock} {item.unit}{linkedItems.length > 0 ? ` · ligado a ${linkedItems.length} platillo${linkedItems.length !== 1 ? "s" : ""}` : ""}
                        {lastMove && <> · último movimiento: {MOVEMENT_TYPES[lastMove.type]?.short || lastMove.type} el {new Date(lastMove.time).toLocaleDateString("es-NI")}</>}
                      </div>
                      <StockBar stock={item.stock} minStock={item.minStock} />
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, fontSize: 18, color: low ? "#D1453A" : "#000000" }}>{item.stock} {item.unit}</div>
                      {low && <div style={{ fontSize: 10, color: "#D1453A", fontWeight: 700 }}>⚠️ Stock bajo</div>}
                      <div style={{ fontSize: 11, color: "#8a7a63", marginTop: 3 }}>
                        {editCostId === item.id ? (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
                            <input type="number" value={editCostVal} onChange={(e) => setEditCostVal(e.target.value)} style={{ ...inp, maxWidth: 80, padding: 4, fontSize: 11 }} autoFocus />
                            <button onClick={() => { onUpdate(item.id, { unitCost: Number(editCostVal) || 0 }); setEditCostId(null); }} style={{ fontSize: 10, background: "#2E7D32", color: "#fff", border: "none", borderRadius: 4, padding: "3px 7px", cursor: "pointer", fontWeight: 700 }}>OK</button>
                          </span>
                        ) : (
                          <span onClick={() => { setEditCostId(item.id); setEditCostVal(String(item.unitCost || 0)); }} style={{ cursor: "pointer" }} title="Click para editar costo unitario">
                            costo: {money(item.unitCost || 0)}/{item.unit} ✏️
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: "#5a4c3a", marginTop: 2 }}>valor: {money(itemValue)}</div>
                    </div>
                  </div>
                  <StockAdjustForm item={item} onAdjust={onAdjust} />
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button onClick={() => setRecipeFor(recipeFor === item.id ? null : item.id)} style={{ fontSize: 11, background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "5px 10px", cursor: "pointer", color: "#5a4c3a", fontWeight: 700 }}>
                      🔗 Ligar a platillos
                    </button>
                    <button onClick={() => { if (window.confirm(`¿Eliminar "${item.name}" del inventario?`)) onDelete(item.id); }} style={{ fontSize: 11, background: "none", border: "1px solid #D1453A", borderRadius: 6, padding: "5px 10px", cursor: "pointer", color: "#D1453A", fontWeight: 700 }}>
                      Eliminar insumo
                    </button>
                  </div>
                  {recipeFor === item.id && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#8a7a63", marginBottom: 6 }}>Platillos que usan este insumo:</div>
                      {menuItems.map((m) => {
                        const line = (m.recipe || []).find((r) => r.invId === item.id);
                        return (
                          <MenuRecipeLine key={m.id} menuItem={m} inventoryItem={item} qty={line?.qty || ""} onSetRecipe={onSetRecipe} />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {inventoryLog.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <button onClick={() => setShowLog((s) => !s)} style={{ fontSize: 12, background: "none", border: "1px solid #E5D9C3", borderRadius: 8, padding: "8px 14px", cursor: "pointer", color: "#8a7a63", fontWeight: 700 }}>
            📜 {showLog ? "Ocultar" : "Ver"} historial de movimientos ({inventoryLog.length})
          </button>
          {showLog && (
            <div style={{ marginTop: 10 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <select value={logFilterType} onChange={(e) => setLogFilterType(e.target.value)} style={{ ...inp, maxWidth: 190, padding: 7, fontSize: 12 }}>
                  <option value="all">Todos los tipos de movimiento</option>
                  {Object.keys(MOVEMENT_TYPES).filter((t) => !["entrada", "salida"].includes(t)).map((t) => (
                    <option key={t} value={t}>{MOVEMENT_TYPES[t].icon} {MOVEMENT_TYPES[t].label}</option>
                  ))}
                </select>
                <select value={logFilterItem} onChange={(e) => setLogFilterItem(e.target.value)} style={{ ...inp, maxWidth: 190, padding: 7, fontSize: 12 }}>
                  <option value="all">Todos los insumos</option>
                  {inventory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "100px 1fr 110px 90px 1fr", gap: 8, padding: "8px 14px", background: "#F5EEE0", fontSize: 10.5, fontWeight: 800, color: "#8a7a63", letterSpacing: 0.4 }}>
                  <span>FECHA</span><span>INSUMO</span><span>TIPO</span><span style={{ textAlign: "right" }}>CANTIDAD</span><span>MOTIVO / NOTA</span>
                </div>
                <div style={{ maxHeight: 340, overflowY: "auto" }}>
                  {filteredLog.length === 0 && <div style={{ padding: 16, fontSize: 12, color: "#8a7a63", textAlign: "center" }}>No hay movimientos con este filtro.</div>}
                  {filteredLog.map((l) => {
                    const mt = MOVEMENT_TYPES[l.type] || { label: l.type, icon: "•", color: "#8a7a63", bg: "#F5EEE0", dir: 1 };
                    return (
                      <div key={l.id} style={{ display: "grid", gridTemplateColumns: "100px 1fr 110px 90px 1fr", gap: 8, padding: "9px 14px", borderTop: "1px solid #F5EEE0", fontSize: 12, alignItems: "center" }}>
                        <span style={{ color: "#8a7a63" }}>{new Date(l.time).toLocaleDateString("es-NI")}</span>
                        <span style={{ fontWeight: 700 }}>{l.itemName}</span>
                        <span style={{ display: "inline-block", background: mt.bg, color: mt.color, borderRadius: 8, padding: "2px 8px", fontWeight: 800, fontSize: 10.5, width: "fit-content" }}>
                          {mt.icon} {mt.short || mt.label}
                        </span>
                        <span style={{ textAlign: "right", fontWeight: 800, color: mt.color }}>{mt.dir > 0 ? "+" : "−"}{l.qty}</span>
                        <span style={{ color: "#8a7a63" }}>{l.note || "—"}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
function MenuRecipeLine({ menuItem, inventoryItem, qty, onSetRecipe }) {
  const [val, setVal] = useState(qty);
  const linked = qty !== "";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 12 }}>
      <span style={{ flex: 1 }}>{linked ? "✅" : "⬜"} {menuItem.name}</span>
      <input
        type="number"
        placeholder="cant."
        value={val}
        onChange={(e) => setVal(e.target.value)}
        style={{ ...inp, maxWidth: 70, padding: 5 }}
      />
      <button
        onClick={() => {
          const recipe = menuItem.recipe || [];
          const next = val
            ? (recipe.some((r) => r.invId === inventoryItem.id) ? recipe.map((r) => (r.invId === inventoryItem.id ? { ...r, qty: Number(val) } : r)) : [...recipe, { invId: inventoryItem.id, qty: Number(val) }])
            : recipe.filter((r) => r.invId !== inventoryItem.id);
          onSetRecipe(menuItem.id, next);
        }}
        style={{ fontSize: 11, background: "#000000", color: "#12A100", border: "none", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontWeight: 700 }}
      >
        Guardar
      </button>
    </div>
  );
}
function WingOptionsModal({ item, onConfirm, onClose }) {
  const needsQty = !!item.price12;
  const [qty, setQty] = useState(6);
  const [sauce, setSauce] = useState(WING_SAUCES[0]);
  const [pres, setPres] = useState("Bañadas");
  const finalPrice = needsQty && qty === 12 ? item.price12 : item.price;
  const finalName = needsQty ? `${item.name} x${qty}` : item.name;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 360, padding: 20 }}>
        <h3 style={{ marginTop: 0, marginBottom: 4 }}>🍗 {item.name}</h3>
        <p style={{ fontSize: 12, color: "#8a7a63", marginTop: 0 }}>Elige {needsQty ? "cantidad, salsa y presentación" : "la salsa y cómo las quieren"}</p>
        {needsQty && (
          <>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#5a4c3a", marginBottom: 6 }}>Cantidad</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {[6, 12].map((q) => (
                <button
                  key={q}
                  onClick={() => setQty(q)}
                  style={{
                    flex: 1, padding: 10, borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                    background: qty === q ? "linear-gradient(135deg, #D1453A, #E8862E)" : "#F3ECE0",
                    color: qty === q ? "#fff" : "#5a4c3a",
                  }}
                >
                  {q} pzas · {money(q === 12 ? item.price12 : item.price)}
                </button>
              ))}
            </div>
          </>
        )}
        <div style={{ fontSize: 12, fontWeight: 700, color: "#5a4c3a", marginBottom: 6 }}>Salsa</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
          {WING_SAUCES.map((s) => (
            <button
              key={s.id}
              onClick={() => setSauce(s)}
              style={{
                padding: 10, borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                background: sauce.id === s.id ? "linear-gradient(135deg, #D1453A, #E8862E)" : "#F3ECE0",
                color: sauce.id === s.id ? "#fff" : "#5a4c3a",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#5a4c3a", marginBottom: 6 }}>Presentación</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {["Bañadas", "Salsa aparte"].map((p) => (
            <button
              key={p}
              onClick={() => setPres(p)}
              style={{
                flex: 1, padding: 10, borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                background: pres === p ? "linear-gradient(135deg, #D1453A, #E8862E)" : "#F3ECE0",
                color: pres === p ? "#fff" : "#5a4c3a",
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #E5D9C3", background: "#fff", cursor: "pointer" }}>Cancelar</button>
          <button
            onClick={() => onConfirm({ id: `${item.id}-${qty}-${sauce.id}-${pres === "Bañadas" ? "banadas" : "aparte"}`, name: `${finalName} · ${sauce.label} (${pres})`, price: finalPrice })}
            style={{ flex: 1, padding: 10, borderRadius: 8, border: "none", background: "#D1453A", color: "#fff", fontWeight: 700, cursor: "pointer" }}
          >
            Agregar
          </button>
        </div>
      </div>
    </div>
  );
}
function OrderModal({ title, items, kitchenStatus, promotions, menuItems, menuCats, onAdd, onQty, onNote, onSend, onCancelOrder, onClose, extraBar }) {
  const activeItems = menuItems.filter((m) => m.active !== false);
  const catsWithItems = menuCats.filter((c) => activeItems.some((m) => m.cat === c.name));
  const allCatNames = promotions && promotions.length > 0 ? [...catsWithItems.map((c) => c.name), "Promociones"] : catsWithItems.map((c) => c.name);
  const [cat, setCat] = useState(allCatNames[0] || "Promociones");
  const [search, setSearch] = useState("");
  const [wingItem, setWingItem] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const narrow = useIsNarrow(820);
  const total = orderTotal(items);
  const itemCount = items.reduce((s, it) => s + it.qty, 0);
  const baseList = cat === "Promociones" ? promotions : activeItems.filter((m) => m.cat === cat);
  const listForCat = search ? baseList.filter((m) => m.name.toLowerCase().includes(search.toLowerCase())) : baseList;
  const cartQtyFor = (menuId) => items.filter((it) => it.menuId === menuId || String(it.menuId).startsWith(String(menuId) + "-")).reduce((s, it) => s + it.qty, 0);
  const catIconOf = (c) => (c === "Promociones" ? "🏷️" : (menuCats.find((mc) => mc.name === c)?.icon || "🍽️"));
  const catCount = (c) => (c === "Promociones" ? (promotions || []).length : activeItems.filter((m) => m.cat === c).length);
  // Cuántos productos de cada categoría ya están en el pedido (para no perderse)
  const cartByCat = {};
  items.forEach((it) => {
    const mi = menuItems.find((m) => it.menuId === m.id || String(it.menuId).startsWith(String(m.id) + "-"));
    if (mi && mi.cat) cartByCat[mi.cat] = (cartByCat[mi.cat] || 0) + it.qty;
  });
  const prodRef = useRef(null);
  useEffect(() => { if (prodRef.current) prodRef.current.scrollTop = 0; }, [cat]);
  function handleItemClick(m) {
    if (m.cat === "Chicken Mood" && m.name.toLowerCase().includes("alita")) {
      setWingItem(m);
    } else {
      onAdd(m);
    }
  }
  function confirmCancel() {
    if (window.confirm(kitchenStatus
      ? "¿Cancelar este pedido? Ya se había enviado a cocina — avisa a la cocina antes de cancelar. Esto lo borra por completo y no se puede deshacer."
      : "¿Cancelar este pedido? Se van a borrar todos los productos agregados y no se puede deshacer.")) {
      onCancelOrder();
    }
  }
  const stepBtn = { width: 28, height: 28, borderRadius: "50%", border: `1px solid ${UI.line}`, background: "#fff", color: UI.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 };
  const sendBtn = (
    <button
      onClick={onSend}
      disabled={!items.length}
      style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "13px 0", borderRadius: 14, border: "none",
        cursor: items.length ? "pointer" : "not-allowed", background: items.length ? UI.green : "rgba(20,33,15,0.12)", color: "#fff",
        fontWeight: 800, fontSize: 14, fontFamily: "inherit", boxShadow: items.length ? "0 8px 20px rgba(18,161,0,0.3)" : "none",
      }}
    >
      <Send size={15} /> {kitchenStatus ? "Actualizar cocina" : "Enviar a cocina"}
    </button>
  );
  const cartPanel = (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ padding: "16px 18px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>Pedido actual</div>
          <div style={{ fontSize: 12, color: UI.muted, marginTop: 1 }}>{itemCount} ítem{itemCount !== 1 ? "s" : ""}</div>
        </div>
        {narrow && (
          <button onClick={() => setCartOpen(false)} style={{ ...stepBtn, width: 34, height: 34 }}><X size={16} /></button>
        )}
      </div>
      <div style={{ flex: 1, overflow: "auto", padding: "0 14px 10px", minHeight: 0 }}>
        {items.length === 0 && (
          <div style={{ textAlign: "center", padding: "36px 10px", color: UI.muted, fontSize: 13, background: UI.soft, borderRadius: 16 }}>
            Toca un producto<br />para agregarlo aquí.
          </div>
        )}
        {items.map((it) => (
          <div key={it.menuId} style={{ marginBottom: 8, background: UI.soft, borderRadius: 16, padding: "11px 12px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{it.name}</span>
              <span style={{ fontSize: 13.5, fontWeight: 800, whiteSpace: "nowrap" }}>{money(it.price * it.qty)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
              <button onClick={() => onQty(it.menuId, -1)} style={stepBtn}><Minus size={13} /></button>
              <span style={{ minWidth: 16, textAlign: "center", fontSize: 13.5, fontWeight: 800 }}>{it.qty}</span>
              <button onClick={() => onQty(it.menuId, 1)} style={stepBtn}><Plus size={13} /></button>
              <span style={{ fontSize: 11.5, color: UI.muted, marginLeft: "auto" }}>{money(it.price)} c/u</span>
            </div>
            <input
              placeholder="Nota (ej: sin cebolla)"
              value={it.notes}
              onChange={(e) => onNote(it.menuId, e.target.value)}
              style={{ marginTop: 8, width: "100%", boxSizing: "border-box", fontSize: 12, padding: "8px 10px", borderRadius: 10, border: `1px solid ${UI.line}`, background: "#fff", fontFamily: "inherit", color: UI.text }}
            />
          </div>
        ))}
      </div>
      <div style={{ padding: "14px 18px 18px", borderTop: `1px solid ${UI.line}`, background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: UI.muted, textTransform: "uppercase", letterSpacing: 0.8 }}>Total</span>
          <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>{money(total)}</span>
        </div>
        {sendBtn}
      </div>
    </div>
  );
  return (
    <>
    <style>{`
      ${UI_FONT_IMPORT}
      @keyframes soModalIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes soSheetIn { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      .so-elite { transition: transform 0.12s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
      .so-elite:hover { box-shadow: 0 10px 24px rgba(20,33,15,0.12) !important; }
      .so-elite:active { transform: scale(0.975); }
      .so-scroll::-webkit-scrollbar { height: 0; }
    `}</style>
    <div style={{ position: "fixed", inset: 0, background: "rgba(20,33,15,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: narrow ? 0 : 16 }}>
      <div style={{
        fontFamily: UI.font, color: UI.text, background: UI.soft, borderRadius: narrow ? 0 : 26, width: "100%", maxWidth: 1060, height: narrow ? "100%" : "90vh",
        display: "flex", flexDirection: "column", overflow: "hidden", position: "relative",
        boxShadow: "0 24px 60px rgba(20,33,15,0.3)", animation: "soModalIn 0.3s cubic-bezier(.2,.9,.3,1)",
      }}>
        {/* Encabezado */}
        <div style={{ background: "#fff", padding: narrow ? "12px 14px" : "16px 22px", borderBottom: `1px solid ${UI.line}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <span style={{ display: "inline-block", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.8, textTransform: "uppercase", color: kitchenStatus ? UI.amber : UI.greenDark, background: kitchenStatus ? UI.amberTint : UI.greenTint, borderRadius: 999, padding: "3px 10px", marginBottom: 5 }}>
              {kitchenStatus ? "Actualizando pedido" : "Armando pedido"}
            </span>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: narrow ? 20 : 24, letterSpacing: -0.5, lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h3>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {items.length > 0 && (
              <button
                onClick={confirmCancel}
                style={{ background: UI.redTint, border: "none", borderRadius: 999, color: UI.red, cursor: "pointer", padding: narrow ? "9px 11px" : "9px 15px", fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit" }}
              >
                <X size={13} /> {!narrow && "Cancelar pedido"}
              </button>
            )}
            <button onClick={onClose} style={{ ...stepBtn, width: 38, height: 38 }}><X size={17} /></button>
          </div>
        </div>
        {extraBar}
        {/* Categorías en celular: todas visibles, en varias filas */}
        {narrow && (
          <div style={{ background: "#fff", borderBottom: `1px solid ${UI.line}`, padding: "10px 12px", display: "flex", flexWrap: "wrap", gap: 6, flexShrink: 0, maxHeight: "34%", overflowY: "auto" }}>
            {allCatNames.map((c) => {
              const active = cat === c;
              return (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  style={{
                    display: "flex", alignItems: "center", gap: 5, padding: "7px 11px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit",
                    fontWeight: 700, fontSize: 12, border: `1px solid ${active ? UI.green : UI.line}`,
                    background: active ? UI.green : UI.soft, color: active ? "#fff" : UI.text,
                  }}
                >
                  <span style={{ fontSize: 13 }}>{catIconOf(c)}</span> {c}
                  {cartByCat[c] > 0 && (
                    <span style={{ background: active ? "#fff" : UI.green, color: active ? UI.greenDark : "#fff", borderRadius: 999, minWidth: 16, height: 16, padding: "0 4px", fontSize: 10, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{cartByCat[c]}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {/* Cuerpo */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>
          {!narrow && (
            <div style={{ width: 208, flexShrink: 0, background: "#fff", borderRight: `1px solid ${UI.line}`, padding: "12px 10px", overflowY: "auto" }}>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: UI.muted, letterSpacing: 1, textTransform: "uppercase", padding: "2px 8px 8px" }}>Categorías</div>
              {allCatNames.map((c) => {
                const active = cat === c;
                return (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    style={{
                      display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "9px 10px", borderRadius: 14, marginBottom: 4,
                      border: "none", cursor: "pointer", fontFamily: "inherit", background: active ? UI.greenTint : "transparent", color: active ? UI.greenDark : UI.text,
                    }}
                  >
                    <span style={{ width: 34, height: 34, borderRadius: 11, background: active ? "#fff" : UI.soft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0, boxShadow: active ? "0 2px 8px rgba(18,161,0,0.2)" : "none" }}>
                      {catIconOf(c)}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 13, fontWeight: active ? 800 : 600, lineHeight: 1.2 }}>{c}</span>
                      <span style={{ display: "block", fontSize: 11, color: UI.muted, marginTop: 1 }}>{catCount(c)} producto{catCount(c) !== 1 ? "s" : ""}</span>
                    </span>
                    {cartByCat[c] > 0 && (
                      <span style={{ background: UI.green, color: "#fff", borderRadius: 999, minWidth: 20, height: 20, padding: "0 6px", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{cartByCat[c]}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <div ref={prodRef} style={{ flex: 1, padding: narrow ? 14 : 20, overflow: "auto", minWidth: 0 }}>
            <div style={{ position: "relative", marginBottom: 14, maxWidth: narrow ? "none" : 320 }}>
              <Search size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: UI.muted }} />
              <input
                placeholder="Buscar producto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: "100%", padding: "11px 14px 11px 38px", borderRadius: 999, border: `1px solid ${UI.line}`, fontSize: 13, boxSizing: "border-box", background: "#fff", fontFamily: "inherit", color: UI.text }}
              />
            </div>
            {cat === "Promociones" && listForCat.length === 0 && !search && (
              <p style={{ fontSize: 13, color: UI.muted }}>No hay promociones activas. Agrégalas en la pestaña "Promos".</p>
            )}
            {search && listForCat.length === 0 && (
              <p style={{ fontSize: 13, color: UI.muted }}>Sin resultados para "{search}".</p>
            )}
            <div style={{ display: "grid", gridTemplateColumns: narrow ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fill, minmax(148px, 1fr))", gap: 12, paddingBottom: narrow ? 70 : 0 }}>
              {listForCat.map((m) => {
                const inCart = cartQtyFor(m.id);
                return (
                  <button
                    key={m.id}
                    className="so-elite"
                    onClick={() => handleItemClick(m)}
                    style={{
                      display: "flex", flexDirection: "column", alignItems: "stretch", padding: 0, borderRadius: 18, cursor: "pointer", textAlign: "left", position: "relative",
                      background: "#fff", overflow: "hidden", fontFamily: "inherit", color: UI.text,
                      border: `1.5px solid ${inCart > 0 ? UI.green : UI.line}`, boxShadow: UI.shadow,
                    }}
                  >
                    {inCart > 0 && (
                      <span style={{ position: "absolute", top: 8, right: 8, color: "#fff", background: UI.green, borderRadius: 999, minWidth: 24, height: 24, padding: "0 6px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, zIndex: 2, boxShadow: "0 3px 8px rgba(18,161,0,0.4)" }}>
                        {inCart}
                      </span>
                    )}
                    <div style={{
                      width: "100%", height: narrow ? 78 : 92, flexShrink: 0,
                      ...(m.photoUrl
                        ? { backgroundImage: `url(${m.photoUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : { background: UI.soft, display: "flex", alignItems: "center", justifyContent: "center" }),
                    }}>
                      {!m.photoUrl && <span style={{ fontSize: 30, opacity: 0.55 }}>{catIconOf(cat)}</span>}
                    </div>
                    <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 5 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.25 }}>{m.name}</span>
                      <span style={{ fontWeight: 800, color: UI.greenDark, fontSize: 14.5 }}>{money(m.price)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          {!narrow && (
            <div style={{ width: 320, flexShrink: 0, borderLeft: `1px solid ${UI.line}`, background: "#fff", display: "flex", flexDirection: "column", minHeight: 0 }}>
              {cartPanel}
            </div>
          )}
        </div>
        {/* Móvil: barra inferior con el pedido */}
        {narrow && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: "#fff", borderTop: `1px solid ${UI.line}`, padding: "10px 14px calc(10px + env(safe-area-inset-bottom, 0px))", display: "flex", alignItems: "center", gap: 10, zIndex: 5, boxShadow: "0 -8px 24px rgba(20,33,15,0.08)" }}>
            <button onClick={() => setCartOpen(true)} style={{ flex: 1, textAlign: "left", background: UI.soft, border: "none", borderRadius: 14, padding: "9px 12px", cursor: "pointer", fontFamily: "inherit", color: UI.text }}>
              <div style={{ fontSize: 11, color: UI.muted, fontWeight: 700 }}>{itemCount} ítem{itemCount !== 1 ? "s" : ""} · Ver pedido</div>
              <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: -0.3 }}>{money(total)}</div>
            </button>
            <div style={{ flex: 1 }}>{sendBtn}</div>
          </div>
        )}
        {/* Móvil: hoja del pedido */}
        {narrow && cartOpen && (
          <div onClick={() => setCartOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(20,33,15,0.45)", zIndex: 10, display: "flex", alignItems: "flex-end" }}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxHeight: "88%", height: "88%", background: "#fff", borderRadius: "24px 24px 0 0", animation: "soSheetIn 0.25s ease", overflow: "hidden" }}>
              {cartPanel}
            </div>
          </div>
        )}
      </div>
    </div>
    {wingItem && (
      <WingOptionsModal
        item={wingItem}
        onConfirm={(customItem) => { onAdd(customItem); setWingItem(null); }}
        onClose={() => setWingItem(null)}
      />
    )}
    </>
  );
}
const iconBtn = { width: 24, height: 24, borderRadius: 6, border: "1px solid #E5D9C3", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
function ElapsedBadge({ sentAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(iv);
  }, []);
  if (!sentAt) return null;
  const mins = Math.max(0, Math.floor((now - new Date(sentAt).getTime()) / 60000));
  const urgent = mins >= 10;
  return (
    <span style={{
      fontSize: 12, fontWeight: 800, padding: "3px 10px", borderRadius: 20,
      background: urgent ? "#D1453A" : "rgba(18,161,0,0.25)", color: "#fff",
      animation: urgent ? "pulseBadge 1.2s infinite" : "none",
    }}>
      ⏱ {mins} min
    </span>
  );
}
function CocinaView({ tables, deliveries, onAdvance, onToggleItem }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(iv);
  }, []);
  function ticketMeta(o) {
    if (o.kind === "table") return { accent: "#FFB300", icon: "🍽️", label: `Mesa ${o.id}`, sub: null };
    if (o.type === "pickup") return { accent: "#FF5252", icon: "🥡", label: "Para llevar", sub: o.customer };
    return { accent: "#26A65B", icon: "🛵", label: "Delivery", sub: o.customer };
  }
  const active = [
    ...tables.filter((t) => t.kitchenStatus === "pendiente" || t.kitchenStatus === "preparando").map((t) => ({ kind: "table", id: t.id, ...t })),
    ...deliveries.filter((d) => d.kitchenStatus === "pendiente" || d.kitchenStatus === "preparando").map((d) => ({ kind: "delivery", id: d.id, ...d })),
  ].sort((a, b) => new Date(a.kitchenSentAt || 0) - new Date(b.kitchenSentAt || 0));
  const listos = [
    ...tables.filter((t) => t.kitchenStatus === "listo").map((t) => ({ kind: "table", id: t.id, ...t })),
    ...deliveries.filter((d) => d.kitchenStatus === "listo").map((d) => ({ kind: "delivery", id: d.id, ...d })),
  ];
  return (
    <div style={{ background: "radial-gradient(circle at top, #F2ECD8, #FBF7EA)", borderRadius: 20, padding: "22px 20px", margin: "-4px", boxShadow: "0 10px 30px rgba(18,161,0,0.15)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes pulseBadge { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes cardIn { from { transform: scale(0.94) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
        @keyframes liveDot { 0%,100% { opacity: 1; box-shadow: 0 0 0 0 rgba(0,230,118,0.5); } 50% { opacity: 0.6; box-shadow: 0 0 0 6px rgba(0,230,118,0); } }
        .kds-ticket-row::-webkit-scrollbar { height: 6px; }
        .kds-ticket-row::-webkit-scrollbar-thumb { background: rgba(18,161,0,0.25); border-radius: 10px; }
        .kds-item-row:active { transform: scale(0.98); }
      `}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22, flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#00E676", animation: "liveDot 1.6s infinite" }} />
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, color: "#00E676" }}>EN VIVO</span>
          </div>
          <h2 style={{ fontFamily: "'Anton', sans-serif", fontSize: 28, margin: 0, color: "#12A100", letterSpacing: 0.5, textTransform: "uppercase" }}>Pantalla de Cocina</h2>
          <div style={{ fontSize: 11, color: "#9a8a6f", letterSpacing: 1 }}>{RESTAURANT_NAME.toUpperCase()}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#000000", fontFamily: "'Anton', sans-serif" }}>{now.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}</div>
          <div style={{ fontSize: 11, color: "#8a7a63", textTransform: "capitalize" }}>{now.toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long" })}</div>
        </div>
      </div>
      {active.length === 0 && listos.length === 0 && (
        <div style={{ textAlign: "center", padding: "70px 20px", color: "#7a6c56" }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>🍽️</div>
          <p style={{ fontSize: 15 }}>Todo tranquilo — no hay pedidos en cocina.</p>
        </div>
      )}
      {active.length > 0 && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.5, color: "#12A100" }}>🎫 TICKETS ACTIVOS</span>
            <span style={{ background: "#12A100", color: "#FFFFFF", borderRadius: 20, padding: "1px 10px", fontSize: 12, fontWeight: 800 }}>{active.length}</span>
          </div>
          <div className="kds-ticket-row" style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 12, alignItems: "stretch" }}>
            {active.map((o) => {
              const meta = ticketMeta(o);
              const doneCount = o.items.filter((it) => it.kitchenDone).length;
              const allDone = o.items.length > 0 && doneCount === o.items.length;
              return (
                <div
                  key={o.kind + o.id}
                  style={{
                    minWidth: 260, maxWidth: 270, flexShrink: 0, display: "flex", flexDirection: "column",
                    background: "linear-gradient(160deg, #262019, #1d1712)", borderRadius: 16, overflow: "hidden",
                    animation: "cardIn 0.3s ease", border: `1px solid ${meta.accent}55`,
                    fontFamily: "'Plus Jakarta Sans', Arial, sans-serif", boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                  }}
                >
                  <div style={{ padding: "12px 14px", borderBottom: `2px solid ${meta.accent}`, background: `${meta.accent}1E` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 17, letterSpacing: 0.4, color: meta.accent }}>
                        {meta.icon} {meta.label}
                      </span>
                      <ElapsedBadge sentAt={o.kitchenSentAt} />
                    </div>
                    {meta.sub && <div style={{ fontSize: 11.5, color: "#5C7A3D", marginTop: 2 }}>{meta.sub}</div>}
                  </div>
                  <div style={{ padding: "10px 10px", flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                    {o.items.map((it) => (
                      <div
                        key={it.menuId}
                        className="kds-item-row"
                        onClick={() => onToggleItem(o.kind, o.id, it.menuId)}
                        style={{
                          display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", padding: "7px 8px", borderRadius: 10,
                          background: it.kitchenDone ? "rgba(74,222,128,0.08)" : "transparent", transition: "background 0.15s ease, transform 0.1s ease",
                        }}
                      >
                        <span style={{
                          width: 21, height: 21, borderRadius: "50%", flexShrink: 0, marginTop: 1,
                          border: `2px solid ${it.kitchenDone ? "#27AE60" : meta.accent}`, background: it.kitchenDone ? "#27AE60" : "transparent",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          {it.kitchenDone && <span style={{ color: "#000000", fontSize: 12, fontWeight: 900 }}>✓</span>}
                        </span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13.5, lineHeight: 1.35, color: it.kitchenDone ? "#7a9282" : "#000000", textDecoration: it.kitchenDone ? "line-through" : "none" }}>
                            <strong style={{ color: it.kitchenDone ? "#5f8a6c" : "#12A100" }}>{it.qty}x</strong> {it.name}
                          </div>
                          {it.notes && <div style={{ fontSize: 11.5, color: "#E8862E", fontStyle: "italic" }}>↳ {it.notes}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: "10px 14px 14px" }}>
                    {o.items.length > 0 && (
                      <div style={{ fontSize: 10.5, color: allDone ? "#27AE60" : "#9a8a6f", textAlign: "center", marginBottom: 8, fontWeight: 700 }}>
                        {doneCount}/{o.items.length} platillos listos
                      </div>
                    )}
                    <button
                      onClick={() => onAdvance(o.kind, o.id, "listo")}
                      style={{
                        width: "100%", padding: "11px 0", border: "none", borderRadius: 12, cursor: "pointer",
                        background: meta.accent, color: "#1a1410", fontFamily: "'Anton', sans-serif", fontSize: 13.5, letterSpacing: 0.3,
                        boxShadow: `0 6px 14px ${meta.accent}55`,
                      }}
                    >
                      ✅ Marcar completado
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {listos.length > 0 && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "22px 0 12px", fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.5, color: "#27AE60" }}>✅ LISTOS PARA ENTREGAR</span>
            <span style={{ background: "#27AE60", color: "#000000", borderRadius: 20, padding: "1px 10px", fontSize: 12, fontWeight: 800 }}>{listos.length}</span>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {listos.map((o) => {
              const meta = ticketMeta(o);
              return (
                <div key={o.kind + o.id} style={{ background: "rgba(74,222,128,0.08)", border: "1px solid #27AE60", borderRadius: 12, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
                  <span style={{ fontWeight: 800, color: "#000000", fontSize: 13 }}>{meta.icon} {meta.label}{meta.sub ? ` — ${meta.sub}` : ""}</span>
                  <span style={{ fontSize: 10.5, color: "#27AE60", fontWeight: 700 }}>🔔 AVISAR AL MESERO</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
function CorteCaja({ sales, expenses, employees, cashSessions, onOpenSession, onCloseSession, onAddExpense, onDeleteExpense }) {
  const active = cashSessions.find((s) => !s.closedAt);
  const [openedBy, setOpenedBy] = useState("");
  const [openingAmount, setOpeningAmount] = useState("");
  const [counted, setCounted] = useState("");
  const [notes, setNotes] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState("Insumos");
  const EXPENSE_CATS_CAJA = EXPENSE_CATEGORIES;
  function catMeta(catId) {
    return expenseCatMeta(catId);
  }
  const closedSessions = cashSessions.filter((s) => s.closedAt).slice().reverse();
  if (!active) {
    return (
      <div style={{ background: "linear-gradient(160deg, #fff, #FFF8ED)", border: "2px dashed #D1453A", borderRadius: 16, padding: 22, marginBottom: 22, boxShadow: "0 6px 18px rgba(193,39,45,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, #D1453A, #E8862E)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🔓</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Abrir caja</div>
            <div style={{ fontSize: 11, color: "#8a7a63" }}>Necesario para empezar a cobrar en este turno</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select value={openedBy} onChange={(e) => setOpenedBy(e.target.value)} style={{ ...inp, maxWidth: 200 }}>
            <option value="">¿Quién abre la caja?</option>
            {employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
          </select>
          <input placeholder="Fondo inicial (C$)" type="number" value={openingAmount} onChange={(e) => setOpeningAmount(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
          <button
            disabled={!openedBy || !openingAmount}
            onClick={() => { onOpenSession(openedBy, openingAmount); setOpenedBy(""); setOpeningAmount(""); }}
            style={{ padding: "0 20px", border: "none", borderRadius: 10, background: "linear-gradient(135deg, #D1453A, #E8862E)", color: "#fff", fontWeight: 800, cursor: "pointer", opacity: openedBy && openingAmount ? 1 : 0.5, boxShadow: "0 3px 10px rgba(193,39,45,0.3)" }}
          >
            🔓 Abrir caja
          </button>
        </div>
        {closedSessions.length > 0 && (
          <button onClick={() => setShowHistory((s) => !s)} style={{ marginTop: 14, fontSize: 12, background: "none", border: "none", color: "#8a7a63", cursor: "pointer", textDecoration: "underline", fontWeight: 700 }}>
            📜 {showHistory ? "Ocultar" : "Ver"} historial de cortes anteriores ({closedSessions.length})
          </button>
        )}
        {showHistory && <SessionHistory sessions={closedSessions} sales={sales} expenses={expenses} />}
      </div>
    );
  }
  const cashSalesDirect = sales.filter((s) => new Date(s.time) >= new Date(active.openedAt)).reduce((sum, s) => sum + saleAmountByMethod(s, "Efectivo"), 0);
  const cardSalesDirect = sales.filter((s) => new Date(s.time) >= new Date(active.openedAt)).reduce((sum, s) => sum + saleAmountByMethod(s, "Tarjeta"), 0);
  const transferSalesDirect = sales.filter((s) => new Date(s.time) >= new Date(active.openedAt)).reduce((sum, s) => sum + saleAmountByMethod(s, "Transferencia"), 0);
  const fiadoCollected = fiadoCollections(sales, new Date(active.openedAt), new Date());
  const cashSales = cashSalesDirect + fiadoCollected.efectivo;
  const cardSales = cardSalesDirect + fiadoCollected.tarjeta;
  const transferSales = transferSalesDirect + fiadoCollected.transferencia;
  const sessionSalesCount = sales.filter((s) => new Date(s.time) >= new Date(active.openedAt)).length;
  const sessionExpensesAll = expenses.filter((e) => new Date(e.time) >= new Date(active.openedAt));
  const sessionExpenses = sessionExpensesAll.reduce((sum, e) => sum + Number(e.amount), 0);
  const sessionExpensesList = sessionExpensesAll.slice().reverse();
  const sessionByCat = EXPENSE_CATEGORIES
    .map((c) => ({ ...c, amount: sessionExpensesAll.filter((e) => (e.category || "Otro") === c.id).reduce((sum, e) => sum + Number(e.amount), 0) }))
    .filter((c) => c.amount > 0);
  const expectedCash = active.openingAmount + cashSales - sessionExpenses;
  const diff = counted !== "" ? Number(counted) - expectedCash : null;
  return (
    <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 18, padding: 22, marginBottom: 22, color: "#000000", boxShadow: "0 10px 24px rgba(0,0,0,0.25)", border: "1px solid rgba(18,161,0,0.2)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(18,161,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🔐</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#12A100" }}>Caja abierta — {active.openedBy}</div>
            <div style={{ fontSize: 11, color: "#5C7A3D" }}>Desde: {new Date(active.openedAt).toLocaleString("es-NI")}</div>
          </div>
        </div>
        <div style={{ textAlign: "right", background: "rgba(18,161,0,0.06)", borderRadius: 10, padding: "8px 14px" }}>
          <div style={{ fontSize: 10, color: "#5C7A3D", letterSpacing: 0.5 }}>FONDO INICIAL</div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{money(active.openingAmount)}</div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, margin: "12px 0" }}>
        <div style={{ background: "rgba(18,161,0,0.06)", borderRadius: 10, padding: 12, borderLeft: "3px solid #26A65B" }}>
          <div style={{ fontSize: 10, color: "#5C7A3D" }}>💵 Ventas efectivo{fiadoCollected.efectivo > 0 ? " + cobros fiado" : ""}</div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{money(cashSales)}</div>
          {fiadoCollected.efectivo > 0 && <div style={{ fontSize: 9.5, color: "#8a5a00" }}>incluye {money(fiadoCollected.efectivo)} de fiados cobrados</div>}
        </div>
        <div style={{ background: "rgba(18,161,0,0.06)", borderRadius: 10, padding: 12, borderLeft: "3px solid #1565C0" }}>
          <div style={{ fontSize: 10, color: "#5C7A3D" }}>💳 Ventas tarjeta{fiadoCollected.tarjeta > 0 ? " + cobros fiado" : ""}</div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{money(cardSales)}</div>
        </div>
        <div style={{ background: "rgba(18,161,0,0.06)", borderRadius: 10, padding: 12, borderLeft: "3px solid #6A4FB6" }}>
          <div style={{ fontSize: 10, color: "#5C7A3D" }}>🏦 Ventas transferencia{fiadoCollected.transferencia > 0 ? " + cobros fiado" : ""}</div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{money(transferSales)}</div>
        </div>
        {sessionByCat.map((c) => (
          <div key={c.id} style={{ background: "rgba(18,161,0,0.06)", borderRadius: 10, padding: 12, borderLeft: `3px solid ${c.color}` }}>
            <div style={{ fontSize: 10, color: "#5C7A3D" }}>{c.icon} {c.label}</div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#D1453A" }}>-{money(c.amount)}</div>
          </div>
        ))}
        <div style={{ background: "#12A100", borderRadius: 10, padding: 12 }}>
          <div style={{ fontSize: 10, color: "#FFFFFF", fontWeight: 700 }}>💰 EFECTIVO ESPERADO</div>
          <div style={{ fontWeight: 800, fontSize: 17, color: "#FFFFFF" }}>{money(expectedCash)}</div>
        </div>
      </div>
      <div style={{ background: "rgba(18,161,0,0.04)", border: "1px solid rgba(18,161,0,0.15)", borderRadius: 10, padding: "10px 14px", marginBottom: 4, fontSize: 11.5 }}>
        <div style={{ fontWeight: 800, color: "#12A100", marginBottom: 6, letterSpacing: 0.5 }}>📋 DESGLOSE DEL EFECTIVO ESPERADO</div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", color: "#5C7A3D" }}><span>Fondo inicial</span><span style={{ color: "#fff" }}>{money(active.openingAmount)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", color: "#5C7A3D" }}><span>+ Ventas en efectivo</span><span style={{ color: "#26A65B" }}>{money(cashSalesDirect)}</span></div>
        {fiadoCollected.efectivo > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", color: "#5C7A3D" }}><span>+ Cobros de fiados (efectivo)</span><span style={{ color: "#26A65B" }}>{money(fiadoCollected.efectivo)}</span></div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", color: "#5C7A3D" }}><span>− Gastos del turno</span><span style={{ color: "#D1453A" }}>{money(sessionExpenses)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0 0", marginTop: 4, borderTop: "1px dashed rgba(18,161,0,0.15)", fontWeight: 800, color: "#12A100" }}><span>= Efectivo esperado en caja</span><span>{money(expectedCash)}</span></div>
      </div>
      <div style={{ fontSize: 11, color: "#5C7A3D", marginBottom: 16 }}>📋 {sessionSalesCount} venta{sessionSalesCount !== 1 ? "s" : ""} en este turno · Total general: <strong style={{ color: "#12A100" }}>{money(cashSales + cardSales + transferSales)}</strong> · Gastado en total: <strong style={{ color: "#D1453A" }}>-{money(sessionExpenses)}</strong></div>
      <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 14, padding: 18, border: "1px solid rgba(18,161,0,0.08)", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(18,161,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>📤</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#12A100" }}>Registrar gasto del turno</div>
            <div style={{ fontSize: 10.5, color: "#8A7A62" }}>Elegí la categoría correcta para tener reportes de gastos más claros</div>
          </div>
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#8A7A62", letterSpacing: 0.5, marginBottom: 6 }}>TIPO DE GASTO</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {EXPENSE_CATS_CAJA.map((c) => (
            <button
              key={c.id}
              onClick={() => setExpCategory(c.id)}
              className="caja-chip"
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12,
                background: expCategory === c.id ? c.color : "rgba(18,161,0,0.06)",
                color: expCategory === c.id ? (c.id === "Otro" ? "#000000" : "#fff") : "#5C7A3D",
                boxShadow: expCategory === c.id ? `0 4px 12px ${c.color}44` : "none",
              }}
            >
              {c.icon} {c.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: sessionExpensesList.length > 0 ? 14 : 0 }}>
          <input placeholder={expCategory === "Insumos" ? "Ej: pollo, papas, aceite" : expCategory === "Luz" ? "Ej: factura ENEL" : expCategory === "Agua" ? "Ej: factura ENACAL" : "Descripción del gasto"} value={expDesc} onChange={(e) => setExpDesc(e.target.value)} style={{ ...inp, maxWidth: 230, color: "#000000" }} />
          <input placeholder="Monto (C$)" type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} style={{ ...inp, maxWidth: 110, color: "#000000" }} />
          <button
            disabled={!expDesc || !expAmount}
            onClick={() => {
              onAddExpense({ description: expDesc, amount: Number(expAmount), category: expCategory });
              setExpDesc(""); setExpAmount("");
            }}
            className="caja-chip"
            style={{ padding: "10px 18px", border: "none", borderRadius: 10, background: "linear-gradient(135deg, #D1453A, #E8862E)", color: "#fff", fontWeight: 800, cursor: "pointer", opacity: expDesc && expAmount ? 1 : 0.5, boxShadow: "0 6px 16px rgba(193,39,45,0.3)" }}
          >
            + Agregar
          </button>
        </div>
        {sessionExpensesList.length > 0 && (
          <div style={{ borderTop: "1px solid rgba(18,161,0,0.08)", paddingTop: 4 }}>
            {sessionExpensesList.map((e) => {
              const meta = catMeta(e.category);
              return (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: "1px solid rgba(18,161,0,0.06)", fontSize: 12.5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 8, background: `${meta.color}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0 }}>{meta.icon}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: "#000000", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.description}</div>
                      <div style={{ fontSize: 9.5, color: "#8A7A62" }}>{meta.label}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                    <strong style={{ color: "#D1453A" }}>-{money(e.amount)}</strong>
                    {onDeleteExpense && (
                      <button onClick={() => { if (window.confirm("¿Borrar este gasto?")) onDeleteExpense(e.id); }} style={{ background: "none", border: "none", color: "#5C7A3D", cursor: "pointer", padding: 2 }}><X size={13} /></button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 16, border: "1px solid rgba(18,161,0,0.08)" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", marginBottom: 10, letterSpacing: 0.5 }}>🧮 CONTEO FÍSICO PARA CERRAR</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input placeholder="Efectivo contado" type="number" value={counted} onChange={(e) => setCounted(e.target.value)} style={{ ...inp, maxWidth: 190, color: "#000000", fontWeight: 700 }} />
          <input placeholder="Notas (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ ...inp, maxWidth: 180, color: "#000000" }} />
        </div>
        {counted !== "" && (
          <div style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 10, fontWeight: 800, fontSize: 14, textAlign: "center",
            background: diff === 0 ? "rgba(0,230,118,0.15)" : diff > 0 ? "rgba(18,161,0,0.15)" : "rgba(255,82,82,0.15)",
            color: diff === 0 ? "#00E676" : diff > 0 ? "#12A100" : "#FF5252",
            border: `1px solid ${diff === 0 ? "#00E676" : diff > 0 ? "#12A100" : "#FF5252"}44`,
          }}>
            {diff === 0 ? "✅ Cuadra exacto" : diff > 0 ? `📈 Sobran ${money(diff)}` : `📉 Faltan ${money(Math.abs(diff))}`}
          </div>
        )}
        <button
          disabled={counted === ""}
          onClick={() => { if (window.confirm("¿Cerrar la caja con estos datos?")) onCloseSession(active.id, counted, expectedCash, notes); }}
          style={{ marginTop: 14, width: "100%", padding: 13, border: "none", borderRadius: 10, background: counted !== "" ? "linear-gradient(135deg, #D1453A, #E8862E)" : "rgba(18,161,0,0.1)", color: "#fff", fontWeight: 800, cursor: counted !== "" ? "pointer" : "not-allowed", fontSize: 14, letterSpacing: 0.3 }}
        >
          🔒 Cerrar caja
        </button>
      </div>
    </div>
  );
}
function printSessionReport(session, sales, expenses) {
  const start = new Date(session.openedAt);
  const end = session.closedAt ? new Date(session.closedAt) : new Date();
  const sessionSales = sales.filter((s) => new Date(s.time) >= start && new Date(s.time) <= end);
  const sessionExpenses = expenses.filter((e) => new Date(e.time) >= start && new Date(e.time) <= end);
  const cashDirect = sessionSales.reduce((sum, s) => sum + saleAmountByMethod(s, "Efectivo"), 0);
  const card = sessionSales.reduce((sum, s) => sum + saleAmountByMethod(s, "Tarjeta"), 0);
  const transfer = sessionSales.reduce((sum, s) => sum + saleAmountByMethod(s, "Transferencia"), 0);
  const fiadoCollected = fiadoCollections(sales, start, end);
  const cash = cashDirect + fiadoCollected.efectivo;
  const expensesTotal = sessionExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const rows = sessionSales.map((s) => `
    <tr><td>#${String(s.folio || s.id).padStart(5, "0")} ${s.ref}</td><td style="text-align:right">${money(s.total)}</td></tr>
    <tr><td colspan="2" class="mut">${methodLabel(s)}</td></tr>`).join("");
  const expenseRows = sessionExpenses.map((e) => `
    <tr><td colspan="3">${e.description}</td><td style="text-align:right">-${money(e.amount)}</td></tr>`).join("");
  const html = `
    <html><head><title>Corte de Caja</title><style>
      body { font-family: 'Courier New', monospace; font-size: 12px; padding: 16px; color: #000000; }
      h1 { font-size: 16px; text-align: center; margin-bottom: 2px; }
      .sub { text-align: center; font-size: 11px; color: #555; margin-bottom: 14px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      td, th { padding: 4px 2px; border-bottom: 1px dashed #ccc; text-align: left; }
      .totals td { border: none; font-weight: bold; }
      .big { font-size: 15px; }
      hr { border: none; border-top: 2px dashed #333; margin: 10px 0; }
      @page { margin: 10mm; }
    </style></head><body>
      <h1>🍔🍗 ${RESTAURANT_NAME}</h1>
      <div class="sub">CORTE DE CAJA · MASATEPE, MASAYA</div>
      <div>Abierta por: <strong>${session.openedBy}</strong></div>
      <div>Desde: ${start.toLocaleString("es-NI")}</div>
      <div>Hasta: ${end.toLocaleString("es-NI")}</div>
      <hr/>
      <table>
        <tr><th>Ticket / Ref</th><th style="text-align:right">Total</th></tr>
        ${rows || '<tr><td colspan="4">Sin ventas registradas</td></tr>'}
      </table>
      <hr/>
      <table class="totals">
        <tr><td>Fondo inicial</td><td colspan="2"></td><td style="text-align:right">${money(session.openingAmount)}</td></tr>
        <tr><td>Ventas efectivo</td><td colspan="2"></td><td style="text-align:right">${money(cashDirect)}</td></tr>
        ${fiadoCollected.efectivo > 0 ? `<tr><td>Cobros de fiados (efectivo)</td><td colspan="2"></td><td style="text-align:right">${money(fiadoCollected.efectivo)}</td></tr>` : ""}
        <tr><td>Ventas tarjeta</td><td colspan="2"></td><td style="text-align:right">${money(card)}</td></tr>
        <tr><td>Ventas transferencia</td><td colspan="2"></td><td style="text-align:right">${money(transfer)}</td></tr>
        <tr><td>Gastos</td><td colspan="2"></td><td style="text-align:right">-${money(expensesTotal)}</td></tr>
        <tr class="big"><td>EFECTIVO ESPERADO</td><td colspan="2"></td><td style="text-align:right">${money(session.expectedCash != null ? session.expectedCash : session.openingAmount + cash - expensesTotal)}</td></tr>
        ${session.countedCash != null ? `<tr class="big"><td>EFECTIVO CONTADO</td><td colspan="2"></td><td style="text-align:right">${money(session.countedCash)}</td></tr>
        <tr class="big"><td>DIFERENCIA</td><td colspan="2"></td><td style="text-align:right">${session.difference >= 0 ? "+" : ""}${money(session.difference)}</td></tr>` : ""}
      </table>
      ${sessionExpenses.length ? `<hr/><div style="font-weight:bold;margin-bottom:4px;">Gastos del turno</div><table>${expenseRows}</table>` : ""}
      <hr/>
      <div style="text-align:center;margin-top:10px;">${sessionSales.length} ventas registradas · Generado ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  printHtml58(html);
}
function SessionHistory({ sessions, sales, expenses }) {
  return (
    <div style={{ marginTop: 12, background: "#fff", borderRadius: 12, padding: "6px 14px", border: "1px solid #F0E8D8" }}>
      {sessions.map((s) => (
        <div key={s.id} style={{ padding: "10px 0", borderBottom: "1px solid #F5EEE0", fontSize: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span><strong>{s.openedBy}</strong> · {new Date(s.openedAt).toLocaleDateString("es-NI")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{
                fontWeight: 800, padding: "2px 10px", borderRadius: 20,
                background: s.difference === 0 ? "#E8F5E9" : s.difference > 0 ? "#FFF8E1" : "#FCE8E8",
                color: s.difference === 0 ? "#2E7D32" : s.difference > 0 ? "#C99A1E" : "#D1453A",
              }}>
                {s.difference === 0 ? "Cuadró" : s.difference > 0 ? `+${money(s.difference)}` : `-${money(Math.abs(s.difference))}`}
              </span>
              <button onClick={() => printSessionReport(s, sales, expenses)} title="Imprimir corte" style={{ background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "3px 8px", cursor: "pointer", color: "#8a7a63" }}>
                <Printer size={13} />
              </button>
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#8a7a63", marginTop: 3 }}>Fondo: {money(s.openingAmount)} · Esperado: {money(s.expectedCash)} · Contado: {money(s.countedCash)}{s.notes ? ` · ${s.notes}` : ""}</div>
        </div>
      ))}
    </div>
  );
}
function GoalBar({ sales, salesGoal, onSetGoal }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(salesGoal || "");
  const today = todayStr();
  const todayTotal = sales.filter((s) => new Date(s.time).toDateString() === today).reduce((sum, s) => sum + s.total, 0);
  const pct = salesGoal > 0 ? Math.min(100, Math.round((todayTotal / salesGoal) * 100)) : 0;
  const reached = salesGoal > 0 && todayTotal >= salesGoal;
  const prevReachedRef = useRef(reached);
  useEffect(() => {
    if (reached && !prevReachedRef.current) fireConfetti();
    prevReachedRef.current = reached;
  }, [reached]);
  if (!salesGoal || editing) {
    return (
      <div style={{ background: "#fff", border: "2px dashed #E8862E", borderRadius: 14, padding: 16, marginBottom: 18, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 20 }}>🎯</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#5a4c3a" }}>Meta de ventas de hoy:</span>
        <input type="number" placeholder="Ej: 5000" value={val} onChange={(e) => setVal(e.target.value)} style={{ ...inp, maxWidth: 130 }} />
        <button
          disabled={!val}
          onClick={() => { onSetGoal(val); setEditing(false); }}
          style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "linear-gradient(135deg, #D1453A, #E8862E)", color: "#fff", fontWeight: 800, cursor: "pointer", opacity: val ? 1 : 0.5 }}
        >
          Guardar meta
        </button>
      </div>
    );
  }
  return (
    <div style={{ background: reached ? "linear-gradient(135deg, #00C853, #009624)" : "linear-gradient(135deg, #000000, #3d2f22)", borderRadius: 14, padding: 16, marginBottom: 18, color: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: 0.5 }}>{reached ? "🎉 ¡META ALCANZADA!" : "🎯 META DE VENTAS DE HOY"}</span>
        <button onClick={() => { setVal(salesGoal); setEditing(true); }} style={{ fontSize: 11, background: "rgba(18,161,0,0.15)", border: "none", borderRadius: 6, padding: "3px 10px", cursor: "pointer", color: "#fff" }}>✏️ Cambiar</button>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <span style={{ fontWeight: 800, fontSize: 22 }}>{money(todayTotal)}</span>
        <span style={{ fontSize: 13, opacity: 0.85 }}>de {money(salesGoal)} ({pct}%)</span>
      </div>
      <div style={{ background: "rgba(18,161,0,0.2)", borderRadius: 20, height: 14, overflow: "hidden" }}>
        <div style={{ background: reached ? "#fff" : "linear-gradient(90deg, #E8862E, #12A100)", height: "100%", width: `${pct}%`, borderRadius: 20, transition: "width 0.5s ease" }} />
      </div>
      {!reached && salesGoal > todayTotal && (
        <div style={{ fontSize: 11, marginTop: 6, opacity: 0.85 }}>Faltan {money(salesGoal - todayTotal)} para la meta</div>
      )}
    </div>
  );
}
function changeBreakdown(amount) {
  const denoms = [1000, 500, 200, 100, 50, 20, 10, 5, 1];
  let remaining = Math.round(amount);
  const result = [];
  for (const d of denoms) {
    const count = Math.floor(remaining / d);
    if (count > 0) {
      result.push({ denom: d, count });
      remaining -= count * d;
    }
  }
  return result;
}
function playChaChing() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [[1568, 0], [2093, 0.08]].forEach(([freq, offset]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.3, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.3);
      osc.start(now + offset);
      osc.stop(now + offset + 0.32);
    });
  } catch (e) {}
}
function CashKeypad({ value, onChange }) {
  function press(k) {
    if (k === "C") return onChange("");
    if (k === "⌫") return onChange(String(value).slice(0, -1));
    onChange(String(value) + k);
  }
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 10 }}>
      {keys.map((k) => (
        <button
          key={k}
          onClick={() => press(k)}
          style={{
            padding: "14px 0", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 17,
            background: k === "C" ? "#FCE8E8" : k === "⌫" ? "#FFF3E0" : "#fff",
            color: k === "C" ? "#D1453A" : k === "⌫" ? "#C1531F" : "#000000",
            boxShadow: "0 2px 4px rgba(0,0,0,0.08)",
          }}
        >
          {k}
        </button>
      ))}
    </div>
  );
}
function CajaView({ canVoid, onVoidSales, salesLog, tables, deliveries, sales, expenses, employees, cashSessions, onOpenSession, onCloseSession, onCharge, onAddExpense, onDeleteExpense, pin, onChangePin, salesGoal, onSetGoal }) {
  const abiertas = [
    ...tables.filter((t) => t.items.length > 0).map((t) => ({ kind: "table", id: t.id, label: `Mesa ${t.id}`, ...t })),
    ...deliveries.filter((d) => d.items.length > 0 && d.kitchenStatus !== "entregado").map((d) => ({ kind: "delivery", id: d.id, label: `${d.customer}`, ...d, items: itemsWithFee(d) })),
  ];
  const [method, setMethod] = useState({});
  const [bank, setBank] = useState({});
  const [fiadoPerson, setFiadoPerson] = useState({});
  const [discountOpen, setDiscountOpen] = useState({});
  const [discountType, setDiscountType] = useState({});
  const [discountValue, setDiscountValue] = useState({});
  const [tipValue, setTipValue] = useState({});
  const [cashGiven, setCashGiven] = useState({});
  const [splitMode, setSplitMode] = useState({});
  const [splitSelected, setSplitSelected] = useState({});
  const [evenSplitN, setEvenSplitN] = useState({});
  const [showPinSettings, setShowPinSettings] = useState(false);
  const [accountTab, setAccountTab] = useState("todas");
  const [cuentaOpen, setCuentaOpen] = useState(null); // key de la cuenta que se está mostrando al cliente (solo pantalla)
  const [cuentaShown, setCuentaShown] = useState({}); // cuentas que ya se le mostraron al cliente
  const [reprintSale, setReprintSale] = useState(null); // recibo anterior abierto desde "Últimos recibos"
  const grandTotal = abiertas.reduce((sum, o) => sum + orderTotal(o.items), 0);
  const INK = "#F2ECD8";
  const CARD = "#FBF7EA";
  const CARD2 = "#F5EEDC";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.14)";
  const BLUE = "#3E7FD9";
  function getDiscount(key) {
    const val = Number(discountValue[key] || 0);
    if (!val) return null;
    return { type: discountType[key] || "percent", value: val };
  }
  function discountedTotal(items, key) {
    const sub = orderTotal(items);
    const disc = getDiscount(key);
    if (!disc) return sub;
    const amt = disc.type === "percent" ? Math.round(sub * (disc.value / 100)) : Math.min(disc.value, sub);
    return Math.max(0, sub - amt);
  }
  const mesasAbiertas = abiertas.filter((o) => o.kind === "table").length;
  const deliveryAbiertos = abiertas.filter((o) => o.kind === "delivery").length;
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:wght@500;600&display=swap');
        @keyframes cajaFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes cajaShine { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        @keyframes cajaPulseDot { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        @keyframes cajaSweep { 0% { left: -30%; } 100% { left: 130%; } }
        @keyframes cajaNumGlow { 0%,100% { text-shadow: 0 0 12px rgba(18,161,0,0.25); } 50% { text-shadow: 0 0 20px rgba(18,161,0,0.55); } }
        @keyframes cajaCornerGlow { 0%,100% { opacity: 0.35; } 50% { opacity: 0.85; } }
        .caja-card { animation: cajaFadeUp 0.35s ease; transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .caja-card:hover { transform: translateY(-3px); box-shadow: 0 16px 34px rgba(0,0,0,0.4); }
        .caja-tab { transition: all 0.18s ease; }
        .caja-tab:hover { transform: translateY(-1px); }
        .caja-pay-btn { transition: all 0.15s ease; }
        .caja-pay-btn:hover { transform: translateY(-2px); }
        .caja-charge-btn { position: relative; overflow: hidden; transition: transform 0.12s ease; }
        .caja-charge-btn:hover { transform: translateY(-2px); }
        .caja-charge-btn::after {
          content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(120deg, transparent 30%, rgba(18,161,0,0.15) 50%, transparent 70%);
          background-size: 200% 100%; animation: cajaShine 3.5s linear infinite;
        }
        .caja-chip { transition: all 0.15s ease; }
        .caja-chip:hover { transform: translateY(-1px); filter: brightness(1.08); }
        .caja-stat-num { animation: cajaNumGlow 2.6s ease-in-out infinite; }
      `}</style>
      <div style={{
        background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`,
        borderRadius: 22, padding: "26px 28px", marginBottom: 22, position: "relative", overflow: "hidden",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)", border: `1px solid ${LINE}`,
      }}>
        {/* Rejilla tecnológica de fondo */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 0, opacity: 0.045, pointerEvents: "none",
          backgroundImage: `linear-gradient(${GOLD}99 1px, transparent 1px), linear-gradient(90deg, ${GOLD}99 1px, transparent 1px)`,
          backgroundSize: "36px 36px",
        }} />
        {/* Barrido de luz superior */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, width: "26%", height: "100%", background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, animation: "cajaSweep 6s ease-in-out infinite" }} />
        </div>
        {/* Esquinas HUD */}
        {[["top", "left"], ["top", "right"], ["bottom", "left"], ["bottom", "right"]].map(([v, h], i) => (
          <div key={i} style={{
            position: "absolute", [v]: 10, [h]: 14, width: 22, height: 22,
            borderTop: v === "top" ? `2px solid ${GOLD}` : "none",
            borderBottom: v === "bottom" ? `2px solid ${GOLD}` : "none",
            borderLeft: h === "left" ? `2px solid ${GOLD}` : "none",
            borderRight: h === "right" ? `2px solid ${GOLD}` : "none",
            opacity: 0.4, animation: "cajaCornerGlow 3s ease-in-out infinite", pointerEvents: "none", zIndex: 1,
          }} />
        ))}
        <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
        <div style={{ position: "absolute", bottom: -80, left: -40, width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(193,39,45,0.10), transparent 70%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, position: "relative", zIndex: 2 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#27AE60", animation: "cajaPulseDot 1.6s infinite" }} />
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: "#8FD9A8", textTransform: "uppercase" }}>Terminal en vivo</span>
            </div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 30, margin: 0, color: CREAM, letterSpacing: 0.2 }}>Caja</h2>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 3 }}>{RESTAURANT_NAME}</div>
          </div>
          <button
            onClick={() => setShowPinSettings((s) => !s)}
            className="caja-chip"
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, border: `1px solid ${LINE}`, cursor: "pointer", fontWeight: 700, fontSize: 12.5, background: "rgba(18,161,0,0.04)", color: GOLD }}
          >
            <Lock size={14} /> Cambiar PIN
          </button>
        </div>
        {abiertas.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 22, position: "relative", zIndex: 2 }}>
            {[
              { label: "CUENTAS ABIERTAS", value: abiertas.length, accent: GOLD },
              { label: "MESAS", value: mesasAbiertas, accent: "#E8846B" },
              { label: "DELIVERY", value: deliveryAbiertos, accent: BLUE },
              { label: "TOTAL A COBRAR", value: money(grandTotal), accent: "#27AE60", big: true },
            ].map((s, i) => (
              <div key={i} style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${s.accent}`, backdropFilter: "blur(2px)" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>{s.label}</div>
                <div className={s.big ? "caja-stat-num" : ""} style={{ fontSize: s.big ? 22 : 24, fontWeight: 800, color: s.big ? "#27AE60" : CREAM, fontFamily: s.big ? "'Anton', sans-serif" : "inherit" }}>{s.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showPinSettings && (
        <div style={{ marginBottom: 18 }}>
          <ChangePin current={pin} onChange={(p) => { onChangePin(p); setShowPinSettings(false); }} />
        </div>
      )}
      <GoalBar sales={sales} salesGoal={salesGoal} onSetGoal={onSetGoal} />
      <RecentReceiptsPanel sales={sales} salesLog={salesLog} canVoid={canVoid} onVoid={onVoidSales} onView={(sale) => setReprintSale({ ...sale, reprint: true })} />
      <CorteCaja sales={sales} expenses={expenses} employees={employees} cashSessions={cashSessions} onOpenSession={onOpenSession} onCloseSession={onCloseSession} onAddExpense={onAddExpense} onDeleteExpense={onDeleteExpense} />
      {abiertas.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px", color: MUTED, background: CARD, borderRadius: 20, border: `1px dashed ${LINE}` }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🧾</div>
          <p style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: CREAM, margin: 0 }}>No hay cuentas abiertas</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>Las mesas y pedidos con productos aparecerán aquí para cobrar.</p>
        </div>
      )}
      {abiertas.length > 0 && (() => {
        const mesasList = abiertas.filter((o) => o.kind === "table");
        const deliveryList = abiertas.filter((o) => o.kind === "delivery" && o.type !== "pickup");
        const pickupList = abiertas.filter((o) => o.kind === "delivery" && o.type === "pickup");
        const tabs = [
          { id: "todas", label: "Todas", icon: "📋", list: abiertas },
          { id: "mesas", label: "Mesas", icon: "🍽️", list: mesasList },
          { id: "delivery", label: "Delivery", icon: "🛵", list: deliveryList },
          { id: "pickup", label: "Para llevar", icon: "🥡", list: pickupList },
        ].filter((t) => t.id === "todas" || t.list.length > 0);
        const activeList = (tabs.find((t) => t.id === accountTab) || tabs[0]).list;
        return (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAccountTab(t.id)}
                  className="caja-tab"
                  style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "11px 18px", borderRadius: 30, cursor: "pointer", fontWeight: 700, fontSize: 13,
                    background: accountTab === t.id ? `linear-gradient(135deg, ${EMBER}, ${AMBER})` : CARD,
                    color: accountTab === t.id ? "#fff" : MUTED,
                    boxShadow: accountTab === t.id ? "0 6px 16px rgba(193,39,45,0.35)" : "none",
                    border: accountTab === t.id ? "none" : `1px solid ${LINE}`,
                  }}
                >
                  {t.icon} {t.label}
                  <span style={{
                    background: accountTab === t.id ? "rgba(18,161,0,0.25)" : "rgba(18,161,0,0.12)",
                    color: accountTab === t.id ? "#fff" : GOLD,
                    borderRadius: 20, padding: "1px 9px", fontSize: 11, fontWeight: 800,
                  }}>{t.list.length}</span>
                </button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
              {activeList.map((o) => {
          const total = orderTotal(o.items);
          const key = o.kind + o.id;
          const m = method[key] || "Efectivo";
          const isSplitting = splitMode[key] === "items";
          const selectedIds = splitSelected[key] || [];
          const chargeItems = isSplitting ? o.items.filter((it) => selectedIds.includes(it.menuId)) : o.items;
          const chargeTotal = orderTotal(chargeItems);
          const finalTotal = isSplitting ? chargeTotal : discountedTotal(o.items, key);
          const hasDiscount = !isSplitting && finalTotal < total;
          const typeAccent = o.kind === "table" ? "#E8846B" : (o.type === "pickup" ? AMBER : BLUE);
          const typeIcon = o.kind === "table" ? "🍽️" : (o.type === "pickup" ? "🥡" : "🛵");
          const dueForCash = finalTotal + (isSplitting ? 0 : (Number(tipValue[key]) || 0));
          const cashShort = m === "Efectivo" && cashGiven[key] !== undefined && cashGiven[key] !== "" && Number(cashGiven[key]) < dueForCash;
          function toggleItem(menuId) {
            setSplitSelected((s) => {
              const cur = s[key] || [];
              return { ...s, [key]: cur.includes(menuId) ? cur.filter((x) => x !== menuId) : [...cur, menuId] };
            });
          }
          return (
            <div key={key} className="caja-card" style={{ background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, borderRadius: 20, overflow: "hidden", border: `1px solid ${LINE}`, gridColumn: o.items.length > 6 ? "span 2" : "span 1" }}>
              <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${LINE}`, background: "rgba(18,161,0,0.02)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: `${typeAccent}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{typeIcon}</span>
                  <span style={{ color: CREAM, fontWeight: 700, fontSize: 15.5, fontFamily: "'Fraunces', serif" }}>{o.label}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <button
                    onClick={() => { setCuentaOpen(key); setCuentaShown((st) => ({ ...st, [key]: true })); }}
                    title="Mostrar la cuenta al cliente (no imprime ni cobra)"
                    style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 800, cursor: "pointer", padding: "5px 12px", borderRadius: 20, border: `1.5px solid ${cuentaShown[key] ? GOLD : AMBER}`, background: cuentaShown[key] ? "rgba(18,161,0,0.12)" : "rgba(232,134,46,0.10)", color: cuentaShown[key] ? GOLD : AMBER }}
                  >
                    {cuentaShown[key] ? "✓ Precuenta mostrada" : "🧾 Ver precuenta"}
                  </button>
                  <button
                    onClick={() => { printCuentaTicket(o, getDiscount(key), tipValue[key]); setCuentaShown((st) => ({ ...st, [key]: true })); }}
                    title="Imprimir la cuenta para el cliente (no cobra ni cierra la mesa)"
                    style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 800, cursor: "pointer", padding: "5px 12px", borderRadius: 20, border: `1.5px solid ${GOLD}`, background: "rgba(18,161,0,0.10)", color: GOLD }}
                  >
                    🖨️ Imprimir precuenta
                  </button>
                  <span style={{ color: GOLD, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, background: "rgba(18,161,0,0.10)", padding: "4px 11px", borderRadius: 20 }}>{o.items.reduce((s, it) => s + it.qty, 0)} ítems</span>
                </div>
              </div>
              <div style={{ padding: 20 }}>
                {o.kind === "table" && o.items.length > 1 && (
                  <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                    <button
                      onClick={() => { setSplitMode((s) => ({ ...s, [key]: s[key] === "items" ? false : "items" })); setEvenSplitN((s) => ({ ...s, [key]: 0 })); }}
                      className="caja-chip"
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, background: splitMode[key] === "items" ? BLUE : "rgba(62,127,217,0.10)", border: `1px solid ${BLUE}55`, color: splitMode[key] === "items" ? "#fff" : BLUE, borderRadius: 10, padding: "7px 12px", cursor: "pointer", fontWeight: 700 }}
                    >
                      ✂️ {splitMode[key] === "items" ? "Cancelar división" : "Dividir por productos"}
                    </button>
                    <button
                      onClick={() => { setSplitMode((s) => ({ ...s, [key]: s[key] === "even" ? false : "even" })); setSplitSelected((s) => ({ ...s, [key]: [] })); }}
                      className="caja-chip"
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, background: splitMode[key] === "even" ? "#9C63D8" : "rgba(156,99,216,0.10)", border: "1px solid #9C63D855", color: splitMode[key] === "even" ? "#fff" : "#C9A8ED", borderRadius: 10, padding: "7px 12px", cursor: "pointer", fontWeight: 700 }}
                    >
                      🧮 {splitMode[key] === "even" ? "Cancelar" : "Partes iguales"}
                    </button>
                  </div>
                )}
                {splitMode[key] === "even" && (
                  <div style={{ background: "rgba(156,99,216,0.08)", border: "1px solid #9C63D855", borderRadius: 14, padding: 16, marginBottom: 16 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: "#C9A8ED", marginBottom: 10, letterSpacing: 0.5 }}>¿ENTRE CUÁNTAS PERSONAS?</div>
                    <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
                      {[2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          onClick={() => setEvenSplitN((s) => ({ ...s, [key]: n }))}
                          className="caja-chip"
                          style={{
                            width: 40, height: 40, borderRadius: "50%", border: "none", cursor: "pointer", fontWeight: 800, fontSize: 15,
                            background: evenSplitN[key] === n ? "linear-gradient(135deg, #9C63D8, #7A3FC0)" : "rgba(18,161,0,0.06)",
                            color: evenSplitN[key] === n ? "#fff" : "#C9A8ED",
                          }}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    {evenSplitN[key] > 0 && (
                      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(3, evenSplitN[key])}, 1fr)`, gap: 10 }}>
                        {Array.from({ length: evenSplitN[key] }, (_, i) => (
                          <div key={i} style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: "10px 8px", textAlign: "center", border: "1px solid rgba(18,161,0,0.08)" }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", background: AVATAR_COLORS[i % AVATAR_COLORS.length], color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 12, margin: "0 auto 6px" }}>{i + 1}</div>
                            <div style={{ fontWeight: 800, fontSize: 14, color: "#C9A8ED" }}>{money(total / evenSplitN[key])}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div style={{
                  fontFamily: "'Plus Jakarta Sans', monospace",
                  columnCount: o.items.length > 6 ? 2 : 1,
                  columnGap: 20,
                  maxHeight: o.items.length > 16 ? 260 : "none",
                  overflowY: o.items.length > 16 ? "auto" : "visible",
                }}>
                  {o.items.map((it) => (
                    <div key={it.menuId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 13, padding: "5px 0", color: "#D9CBB4", breakInside: "avoid" }}>
                      {isSplitting && (<input type="checkbox" checked={selectedIds.includes(it.menuId)} onChange={() => toggleItem(it.menuId)} style={{ marginRight: 8 }} />)}
                      <span style={{ flex: 1 }}>{it.qty}× {it.name}</span>
                      <span style={{ color: MUTED }}>{money(it.price * it.qty)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: `1px dashed ${LINE}`, margin: "14px 0" }} />
                {isSplitting ? (
                  <div style={{ background: "rgba(62,127,217,0.08)", border: `1px solid ${BLUE}55`, borderRadius: 14, padding: 16, marginBottom: 16 }}>
                    <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                      <button onClick={() => setSplitSelected((s) => ({ ...s, [key]: o.items.map((it) => it.menuId) }))} className="caja-chip" style={{ fontSize: 11, background: "rgba(18,161,0,0.05)", border: `1px solid ${BLUE}`, color: BLUE, borderRadius: 8, padding: "5px 10px", cursor: "pointer", fontWeight: 700 }}>Seleccionar todo</button>
                      <button onClick={() => setSplitSelected((s) => ({ ...s, [key]: [] }))} className="caja-chip" style={{ fontSize: 11, background: "rgba(18,161,0,0.05)", border: `1px solid ${MUTED}`, color: MUTED, borderRadius: 8, padding: "5px 10px", cursor: "pointer", fontWeight: 700 }}>Limpiar</button>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: BLUE }}>SELECCIONADO ({selectedIds.length}/{o.items.length})</span>
                      <span style={{ fontWeight: 800, fontSize: 20, color: BLUE }}>{money(chargeTotal)}</span>
                    </div>
                    {selectedIds.length > 0 && selectedIds.length < o.items.length && (
                      <div style={{ fontSize: 11, color: "#D9CBB4", marginTop: 8, borderTop: `1px dashed ${BLUE}55`, paddingTop: 8 }}>
                        Quedará pendiente: <strong>{money(total - chargeTotal)}</strong> ({o.items.length - selectedIds.length} producto{o.items.length - selectedIds.length !== 1 ? "s" : ""})
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => setDiscountOpen((s) => ({ ...s, [key]: !s[key] }))}
                      className="caja-chip"
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, background: discountOpen[key] ? EMBER : "rgba(193,39,45,0.10)", border: `1px solid ${EMBER}55`, color: discountOpen[key] ? "#fff" : "#F09090", borderRadius: 10, padding: "7px 12px", cursor: "pointer", fontWeight: 700, marginBottom: 12 }}
                    >
                      <Percent size={12} /> {discountOpen[key] ? "Ocultar descuento" : "Aplicar descuento"}
                    </button>
                    {discountOpen[key] && (
                      <div style={{ display: "flex", gap: 6, marginBottom: 12, alignItems: "center" }}>
                        <select value={discountType[key] || "percent"} onChange={(e) => setDiscountType((s) => ({ ...s, [key]: e.target.value }))} style={{ ...cajaInp(LINE, CREAM), maxWidth: 80 }}>
                          <option value="percent">%</option>
                          <option value="amount">C$</option>
                        </select>
                        <input type="number" placeholder="0" value={discountValue[key] || ""} onChange={(e) => setDiscountValue((s) => ({ ...s, [key]: e.target.value }))} style={cajaInp(LINE, CREAM)} />
                      </div>
                    )}
                    {hasDiscount ? (
                      <div style={{ marginBottom: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: MUTED, textDecoration: "line-through" }}>
                          <span>Subtotal</span><span>{money(total)}</span>
                        </div>
                        <div style={{ background: `linear-gradient(135deg, ${INK}, #2a1f16)`, borderRadius: 12, padding: "12px 16px", fontWeight: 800, fontSize: 20, color: GOLD, display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, border: `1px solid ${LINE}` }}>
                          <span style={{ fontSize: 10.5, color: MUTED, fontWeight: 700, letterSpacing: 1 }}>TOTAL</span><span>{money(finalTotal)}</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ background: `linear-gradient(135deg, ${INK}, #2a1f16)`, borderRadius: 12, padding: "12px 16px", fontWeight: 800, fontSize: 20, color: GOLD, display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, border: `1px solid ${LINE}` }}>
                        <span style={{ fontSize: 10.5, color: MUTED, fontWeight: 700, letterSpacing: 1 }}>TOTAL</span><span>{money(total)}</span>
                      </div>
                    )}
                  </>
                )}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 8 }}>MÉTODO DE PAGO</div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {[{ id: "Efectivo", icon: "💵" }, { id: "Tarjeta", icon: "💳" }, { id: "Transferencia", icon: "🏦" }, { id: "Fiado", icon: "📓" }].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setMethod((s) => ({ ...s, [key]: opt.id }))}
                        className="caja-pay-btn"
                        style={{
                          flex: "1 1 21%", minWidth: 78, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, padding: "13px 10px", borderRadius: 14, cursor: "pointer",
                          border: m === opt.id ? `2px solid ${opt.id === "Fiado" ? "#E8862E" : GOLD}` : `1px solid ${LINE}`,
                          background: m === opt.id ? (opt.id === "Fiado" ? "rgba(232,163,61,0.12)" : "rgba(18,161,0,0.10)") : "rgba(18,161,0,0.02)",
                          boxShadow: m === opt.id ? `0 6px 16px ${opt.id === "Fiado" ? "rgba(232,163,61,0.2)" : "rgba(18,161,0,0.15)"}` : "none",
                        }}
                      >
                        <span style={{ fontSize: 21 }}>{opt.icon}</span>
                        <span style={{ fontWeight: 800, fontSize: 12.5, color: m === opt.id ? (opt.id === "Fiado" ? "#E8862E" : GOLD) : CREAM }}>{opt.id}</span>
                      </button>
                    ))}
                  </div>
                </div>
                {(m === "Tarjeta" || m === "Transferencia") && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 8 }}>¿EN QUÉ BANCO?</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {["BAC", "Lafise", "BanPro"].map((bk) => (
                        <button
                          key={bk}
                          onClick={() => setBank((s) => ({ ...s, [key]: bk }))}
                          className="caja-chip"
                          style={{
                            flex: "1 1 auto", padding: "10px 12px", borderRadius: 12, cursor: "pointer", fontWeight: 800, fontSize: 12.5,
                            border: (bank[key] || "") === bk ? `2px solid ${GOLD}` : `1px solid ${LINE}`,
                            background: (bank[key] || "") === bk ? "rgba(18,161,0,0.10)" : "rgba(18,161,0,0.02)",
                            color: (bank[key] || "") === bk ? GOLD : CREAM,
                          }}
                        >
                          🏦 {bk}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {m === "Fiado" && (
                  <div style={{ marginBottom: 16, background: "rgba(232,163,61,0.08)", border: "1px solid rgba(232,163,61,0.3)", borderRadius: 14, padding: 14 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: "#E8862E", letterSpacing: 1, marginBottom: 8 }}>¿A NOMBRE DE QUIÉN QUEDA FIADO?</div>
                    <input
                      placeholder="Nombre del empleado o familiar"
                      value={fiadoPerson[key] || ""}
                      onChange={(ev) => setFiadoPerson((s) => ({ ...s, [key]: ev.target.value }))}
                      style={{ ...cajaInp(LINE, CREAM), width: "100%", boxSizing: "border-box" }}
                    />
                    <div style={{ fontSize: 11, color: MUTED, marginTop: 8 }}>Esta venta no se contará como efectivo recibido — queda pendiente de cobro hasta que la marques como pagada en Reportes.</div>
                  </div>
                )}
                {!isSplitting && (
                  <div style={{ marginBottom: 12 }}>
                    <input type="number" placeholder="🙌 Propina (opcional)" value={tipValue[key] || ""} onChange={(e) => setTipValue((s) => ({ ...s, [key]: e.target.value }))} style={{ ...cajaInp(LINE, CREAM), width: "100%", boxSizing: "border-box" }} />
                  </div>
                )}
                {m === "Efectivo" && (() => {
                  const dueTotal = finalTotal + (isSplitting ? 0 : (Number(tipValue[key]) || 0));
                  return (
                    <div style={{ background: "rgba(18,161,0,0.06)", border: `1.5px solid ${GOLD}55`, borderRadius: 14, padding: 16, marginBottom: 12 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 800, color: GOLD, marginBottom: 10 }}>¿CON CUÁNTO PAGA EL CLIENTE?</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                        {[dueTotal, 100, 200, 500, 1000].filter((v, i, arr) => arr.indexOf(v) === i && v > 0).map((v) => (
                          <button
                            key={v}
                            onClick={() => setCashGiven((s) => ({ ...s, [key]: v }))}
                            className="caja-chip"
                            style={{
                              padding: "8px 13px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 12,
                              background: v === dueTotal ? "linear-gradient(135deg, #34D399, #059669)" : "rgba(18,161,0,0.06)",
                              color: v === dueTotal ? "#fff" : CREAM,
                            }}
                          >
                            {v === dueTotal ? "✓ Exacto" : money(v)}
                          </button>
                        ))}
                      </div>
                      <input type="number" placeholder="O escribe otro monto" value={cashGiven[key] || ""} onChange={(e) => setCashGiven((s) => ({ ...s, [key]: e.target.value }))} style={{ ...cajaInp(LINE, CREAM), width: "100%", boxSizing: "border-box", marginBottom: 10, fontSize: 16, fontWeight: 700, textAlign: "center" }} />
                      <CashKeypad value={cashGiven[key] || ""} onChange={(v) => setCashGiven((s) => ({ ...s, [key]: v }))} />
                      {cashGiven[key] !== undefined && cashGiven[key] !== "" && (() => {
                        const change = Number(cashGiven[key]) - dueTotal;
                        const breakdown = change > 0 ? changeBreakdown(change) : [];
                        return (
                          <>
                            <div style={{
                              textAlign: "center", padding: "14px 0", borderRadius: 12, fontWeight: 800,
                              background: change >= 0 ? "linear-gradient(135deg, #34D399, #059669)" : "linear-gradient(135deg, #C0392B, #DC2626)",
                              color: "#fff", boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
                            }}>
                              <div style={{ fontSize: 10.5, opacity: 0.9, letterSpacing: 1 }}>{change >= 0 ? "VUELTO A ENTREGAR" : "AÚN FALTA"}</div>
                              <div style={{ fontSize: 26 }}>{money(Math.abs(change))}</div>
                            </div>
                            {breakdown.length > 0 && (
                              <div style={{ marginTop: 10, background: "rgba(18,161,0,0.04)", borderRadius: 10, padding: 12, border: `1px solid ${LINE}` }}>
                                <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, marginBottom: 8, letterSpacing: 0.5 }}>ENTREGAR:</div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                  {breakdown.map((b) => (
                                    <span key={b.denom} style={{ fontSize: 12, background: "rgba(18,161,0,0.10)", borderRadius: 8, padding: "5px 11px", fontWeight: 700, color: GOLD }}>{b.count}× {money(b.denom)}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  );
                })()}
                {isSplitting ? (
                  <button
                    disabled={selectedIds.length === 0 || cashShort || ((m === "Tarjeta" || m === "Transferencia") && !bank[key]) || (m === "Fiado" && !fiadoPerson[key]?.trim())}
                    onClick={() => { playChaChing(); onCharge(o.kind, o.id, m, null, null, selectedIds, bank[key], fiadoPerson[key], cashGiven[key]); setCashGiven((s) => ({ ...s, [key]: "" })); setCuentaShown((s) => ({ ...s, [key]: false })); setSplitSelected((s) => ({ ...s, [key]: [] })); setSplitMode((s) => ({ ...s, [key]: false })); }}
                    className="caja-charge-btn"
                    style={{ width: "100%", padding: 15, border: "none", borderRadius: 14, background: selectedIds.length ? `linear-gradient(135deg, ${BLUE}, #2A5FB0)` : "rgba(18,161,0,0.08)", color: "#fff", fontWeight: 800, cursor: selectedIds.length ? "pointer" : "not-allowed", fontSize: 14.5, letterSpacing: 0.3 }}
                  >
                    ✂️ Cobrar seleccionados ({money(chargeTotal)})
                  </button>
                ) : (
                  <button
                    disabled={cashShort || ((m === "Tarjeta" || m === "Transferencia") && !bank[key]) || (m === "Fiado" && !fiadoPerson[key]?.trim())}
                    onClick={() => { playChaChing(); onCharge(o.kind, o.id, m, getDiscount(key), tipValue[key], undefined, bank[key], fiadoPerson[key], cashGiven[key]); setCashGiven((s) => ({ ...s, [key]: "" })); setCuentaShown((s) => ({ ...s, [key]: false })); }}
                    className="caja-charge-btn"
                    style={{
                      width: "100%", padding: 15, border: "none", borderRadius: 14, color: "#fff", fontWeight: 800, fontSize: 14.5, letterSpacing: 0.3,
                      background: (cashShort || ((m === "Tarjeta" || m === "Transferencia") && !bank[key]) || (m === "Fiado" && !fiadoPerson[key]?.trim())) ? "rgba(18,161,0,0.08)" : (m === "Fiado" ? "linear-gradient(135deg, #E8862E, #D1453A)" : `linear-gradient(135deg, ${EMBER}, ${AMBER})`),
                      cursor: (cashShort || ((m === "Tarjeta" || m === "Transferencia") && !bank[key]) || (m === "Fiado" && !fiadoPerson[key]?.trim())) ? "not-allowed" : "pointer",
                      boxShadow: "0 8px 20px rgba(193,39,45,0.3)",
                    }}
                  >
                    {cashShort ? `Faltan ${money(dueForCash - Number(cashGiven[key]))} para cobrar` : ((m === "Tarjeta" || m === "Transferencia") && !bank[key]) ? "Selecciona el banco" : (m === "Fiado" && !fiadoPerson[key]?.trim()) ? "Escribí a nombre de quién" : m === "Fiado" ? `📓 Dejar fiado${tipValue[key] ? ` (+${money(Number(tipValue[key]))} propina)` : ""}` : `✓ Cobrar y cerrar${tipValue[key] ? ` (+${money(Number(tipValue[key]))} propina)` : ""}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
            </div>
          </>
        );
      })()}
      {reprintSale && <ReceiptModal sale={reprintSale} onClose={() => setReprintSale(null)} />}
      {(() => {
        const cuentaOrder = cuentaOpen ? abiertas.find((x) => x.kind + x.id === cuentaOpen) : null;
        if (!cuentaOrder) return null;
        return <CuentaPreviewModal o={cuentaOrder} discount={getDiscount(cuentaOpen)} tip={tipValue[cuentaOpen]} onClose={() => setCuentaOpen(null)} />;
      })()}
    </div>
  );
}
// Últimos recibos: ver / reimprimir una venta y, solo el Dueño/Administrador, anular ventas (p. ej. pruebas).
// Anular borra la venta de TODO el sistema: Caja, Meta, Reportes, Historial y total de hoy.
function RecentReceiptsPanel({ sales, salesLog, canVoid, onVoid, onView }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState({});
  const [confirming, setConfirming] = useState(false);
  const INK = "#1a1410";
  const ORANGE = "#E8862E";
  const RED = "#D1453A";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.18)";
  const merged = {};
  [...(salesLog || []), ...(sales || [])].forEach((x) => { merged[x.id] = x; });
  const recent = Object.values(merged).sort((a2, b2) => new Date(b2.time) - new Date(a2.time)).slice(0, 25);
  if (recent.length === 0) return null;
  const chosen = recent.filter((x) => picked[x.id]);
  const chosenTotal = chosen.reduce((sum, x) => sum + (Number(x.total) || 0), 0);
  const todayKey = new Date().toDateString();
  function pickToday() {
    const next = {};
    recent.forEach((x) => { if (new Date(x.time).toDateString() === todayKey) next[x.id] = true; });
    setPicked(next);
  }
  function doVoid() {
    onVoid(chosen.map((x) => x.id));
    setPicked({});
    setConfirming(false);
  }
  const smallBtn = { padding: "6px 12px", borderRadius: 20, fontWeight: 800, fontSize: 11.5, cursor: "pointer" };
  return (
    <div style={{ marginBottom: 18 }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, border: `1px solid ${LINE}`, cursor: "pointer", fontWeight: 800, fontSize: 12.5, background: "#FBF7EA", color: INK }}
      >
        🧾 Últimos recibos ({recent.length}) <span style={{ color: MUTED, fontWeight: 700 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{ marginTop: 8, background: "#FBF7EA", border: `1px solid ${LINE}`, borderRadius: 14, padding: "8px 14px" }}>
          {canVoid ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "4px 0 10px", borderBottom: `1px dashed ${LINE}` }}>
              <button onClick={pickToday} style={{ ...smallBtn, border: `1.5px solid ${MUTED}`, background: "#fff", color: INK }}>Seleccionar las de hoy</button>
              {chosen.length > 0 && <button onClick={() => setPicked({})} style={{ ...smallBtn, border: `1px solid ${LINE}`, background: "#fff", color: MUTED }}>Quitar selección</button>}
              <button
                disabled={chosen.length === 0}
                onClick={() => setConfirming(true)}
                style={{ ...smallBtn, marginLeft: "auto", border: "none", color: "#fff", background: `linear-gradient(135deg, ${RED}, ${ORANGE})`, opacity: chosen.length ? 1 : 0.4 }}
              >
                🗑️ Anular seleccionadas{chosen.length ? ` (${chosen.length} · ${money(chosenTotal)})` : ""}
              </button>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: MUTED, fontWeight: 700, padding: "2px 0 8px" }}>🔒 Solo el Dueño/Administrador puede anular ventas.</div>
          )}
          {recent.map((sale, i) => (
            <div key={sale.id || i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i === recent.length - 1 ? "none" : `1px dashed ${LINE}`, flexWrap: "wrap", background: picked[sale.id] ? "rgba(209,69,58,0.07)" : "transparent" }}>
              {canVoid && (
                <input type="checkbox" checked={!!picked[sale.id]} onChange={(e) => setPicked((p) => ({ ...p, [sale.id]: e.target.checked }))} style={{ width: 18, height: 18, cursor: "pointer" }} />
              )}
              <div style={{ flex: 1, minWidth: 150 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: INK }}>
                  {sale.folio ? `#${String(sale.folio).padStart(5, "0")} · ` : ""}{sale.ref}
                </div>
                <div style={{ fontSize: 11, color: MUTED }}>
                  {new Date(sale.time).toLocaleDateString("es-NI")} {new Date(sale.time).toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })} · {methodLabel(sale)}
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: 14, color: INK }}>{money(sale.total)}</div>
              <button onClick={() => onView(sale)} style={{ ...smallBtn, border: `1.5px solid ${ORANGE}`, background: "rgba(232,134,46,0.10)", color: ORANGE }}>
                Ver / Reimprimir
              </button>
            </div>
          ))}
        </div>
      )}
      {confirming && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(20,14,8,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 70, padding: 14 }}>
          <div style={{ background: "#FBF7EA", borderRadius: 18, maxWidth: 380, width: "100%", padding: 22, textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
            <div style={{ fontSize: 38 }}>🗑️</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: INK, marginTop: 4 }}>¿Anular {chosen.length} {chosen.length === 1 ? "venta" : "ventas"}?</div>
            <div style={{ fontSize: 13, color: INK, marginTop: 8, lineHeight: 1.45 }}>
              Se borrarán por <b>{money(chosenTotal)}</b> de todo el sistema: Caja, Meta de ventas, Reportes e Historial. <b>No se puede deshacer.</b>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <button onClick={() => setConfirming(false)} style={{ flex: 1, padding: 12, borderRadius: 12, border: `1px solid ${LINE}`, background: "#fff", fontWeight: 800, cursor: "pointer" }}>Cancelar</button>
              <button onClick={doVoid} style={{ flex: 1, padding: 12, borderRadius: 12, border: "none", background: `linear-gradient(135deg, ${RED}, ${ORANGE})`, color: "#fff", fontWeight: 800, cursor: "pointer" }}>Sí, borrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// Cuenta para que el cliente revise su consumo ANTES de pagar.
// Solo se ve en pantalla: no imprime, no genera factura/folio, no cobra ni cierra la mesa.
function CuentaPreviewModal({ o, discount, tip, onClose }) {
  const INK = "#1a1410";
  const ORANGE = "#E8862E";
  const MUTED = "#8a7a63";
  const LINE = "#E5D9C3";
  const subtotal = orderTotal(o.items);
  const dv = discount && discount.value > 0 ? discount : null;
  const discountAmt = dv ? (dv.type === "percent" ? Math.round(subtotal * (dv.value / 100)) : Math.min(dv.value, subtotal)) : 0;
  const tipAmt = Number(tip) || 0;
  const total = Math.max(0, subtotal - discountAmt) + tipAmt;
  const itemCount = o.items.reduce((s, it) => s + it.qty, 0);
  const now = new Date();
  const fecha = `${now.toLocaleDateString("es-NI")} ${now.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}`;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(20,14,8,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 12 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');`}</style>
      <div style={{ background: "#FBF7EA", borderRadius: 18, width: "100%", maxWidth: 420, maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,0.45)", border: `1px solid ${LINE}`, fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "8px 10px 0", flexShrink: 0 }}>
          <button onClick={onClose} title="Cerrar" style={{ width: 30, height: 30, borderRadius: "50%", border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: INK }}>
            <X size={15} />
          </button>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "0 16px 14px" }}>
          <div style={{ textAlign: "center", marginBottom: 12 }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 21, color: ORANGE, lineHeight: 1.15 }}>El Sabor de lo Nuestro</div>
            <div style={{ fontSize: 10, letterSpacing: 4, fontWeight: 800, color: INK, marginTop: 3 }}>MASATEPE</div>
            <div style={{ margin: "10px auto 0", display: "inline-block", background: INK, color: "#fff", fontWeight: 800, fontSize: 11, letterSpacing: 2, padding: "4px 14px", borderRadius: 20 }}>PRECUENTA</div>
            <div style={{ fontSize: 12.5, color: INK, fontWeight: 800, marginTop: 8 }}>{o.label}</div>
            <div style={{ fontSize: 11, color: MUTED, marginTop: 1 }}>{fecha} · {itemCount} {itemCount === 1 ? "artículo" : "artículos"}</div>
          </div>
          <div style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "6px 14px" }}>
            {o.items.map((it, i) => (
              <div key={`${it.menuId}-${i}`} style={{ padding: "8px 0", borderBottom: i === o.items.length - 1 ? "none" : `1px dashed ${LINE}` }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8, color: INK }}>
                  <span style={{ fontWeight: 800, color: ORANGE, minWidth: 26, fontSize: 14 }}>{it.qty}×</span>
                  <span style={{ flex: 1, fontWeight: 700, fontSize: 14, lineHeight: 1.25 }}>{it.name}</span>
                  <span style={{ fontWeight: 800, fontSize: 14, whiteSpace: "nowrap" }}>{money(it.price * it.qty)}</span>
                </div>
                {it.qty > 1 && <div style={{ fontSize: 10.5, color: MUTED, marginLeft: 34 }}>{money(it.price)} c/u</div>}
                {it.notes && <div style={{ fontSize: 11, color: ORANGE, fontStyle: "italic", marginLeft: 34 }}>↳ {it.notes}</div>}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 13, color: INK }}>
            {(discountAmt > 0 || tipAmt > 0) && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 2px" }}><span>Subtotal</span><span style={{ fontWeight: 700 }}>{money(subtotal)}</span></div>
            )}
            {discountAmt > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 2px", color: "#D1453A" }}>
                <span>Descuento ({dv.type === "percent" ? `${dv.value}%` : money(dv.value)})</span><span style={{ fontWeight: 700 }}>-{money(discountAmt)}</span>
              </div>
            )}
            {tipAmt > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "3px 2px" }}><span>Propina</span><span style={{ fontWeight: 700 }}>{money(tipAmt)}</span></div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, padding: "12px 16px", borderRadius: 12, background: INK, color: "#fff" }}>
              <span style={{ fontWeight: 800, letterSpacing: 2, fontSize: 12 }}>TOTAL A PAGAR</span>
              <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 24 }}>{money(total)}</span>
            </div>
          </div>
          <div style={{ textAlign: "center", fontSize: 10.5, color: MUTED, fontStyle: "italic", marginTop: 12 }}>
            Precuenta para revisión del cliente.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, padding: 10, borderTop: `1px solid ${LINE}`, flexShrink: 0, background: "#FBF7EA" }}>
          <button onClick={onClose} style={{ flex: 1, padding: 12, borderRadius: 10, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontWeight: 800, fontSize: 14 }}>Cerrar</button>
          <button
            onClick={() => printCuentaTicket(o, discount, tip)}
            style={{ flex: 1.4, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: 12, borderRadius: 10, border: "none", background: `linear-gradient(135deg, #D1453A, ${ORANGE})`, color: "#fff", fontWeight: 800, fontSize: 14, cursor: "pointer" }}
          >
            <Printer size={16} /> Imprimir precuenta
          </button>
        </div>
      </div>
    </div>
  );
}
function cajaInp(line, cream) {
  return { padding: 9, borderRadius: 9, border: `1px solid ${line}`, background: "rgba(18,161,0,0.03)", color: cream, fontSize: 13, fontFamily: "inherit" };
}
function ChangePin({ current, onChange }) {
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [err, setErr] = useState("");
  return (
    <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 10, padding: 12, marginBottom: 16, maxWidth: 320 }}>
      <p style={{ fontSize: 12, fontWeight: 700, margin: "0 0 8px" }}>Cambiar PIN de caja</p>
      <input placeholder="PIN actual" type="password" value={oldPin} onChange={(e) => setOldPin(e.target.value)} style={inp} />
      <input placeholder="PIN nuevo" type="password" value={newPin} onChange={(e) => setNewPin(e.target.value)} style={{ ...inp, marginTop: 6 }} />
      {err && <p style={{ color: "#D1453A", fontSize: 12 }}>{err}</p>}
      <button
        onClick={() => {
          if (oldPin !== current) return setErr("El PIN actual no coincide.");
          if (newPin.length < 4) return setErr("El PIN nuevo debe tener al menos 4 dígitos.");
          onChange(newPin);
        }}
        style={{ marginTop: 8, width: "100%", padding: 8, border: "none", borderRadius: 6, background: "#000000", color: "#fff", fontWeight: 700, cursor: "pointer" }}
      >
        Guardar
      </button>
    </div>
  );
}
function DeliveryElapsed({ createdAtMs }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(iv);
  }, []);
  const mins = Math.max(0, Math.floor((now - createdAtMs) / 60000));
  const urgent = mins >= 25;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 800, padding: "3px 10px", borderRadius: 20,
      background: urgent ? "rgba(248,113,113,0.18)" : "rgba(18,161,0,0.08)", color: urgent ? "#C0392B" : "#5C7A3D",
    }}>
      ⏱ {mins} min
    </span>
  );
}
const ENCARGO_STATUS = {
  pendiente: { label: "Pendiente", icon: "🕓", color: "#E8862E", bg: "rgba(232,163,61,0.14)" },
  confirmado: { label: "Confirmado", icon: "✅", color: "#3E7FD9", bg: "rgba(62,127,217,0.14)" },
  listo: { label: "Listo para entregar", icon: "📦", color: "#27AE60", bg: "rgba(74,222,128,0.14)" },
  entregado: { label: "Entregado", icon: "🏁", color: "#5C7A3D", bg: "rgba(168,151,126,0.14)" },
  cancelado: { label: "Cancelado", icon: "🚫", color: "#C0392B", bg: "rgba(248,113,113,0.14)" },
};
function printEncargoReceipt(e, total, balance) {
  const deposit = Number(e.deposit) || 0;
  const eventDateObj = new Date(e.eventDate + "T12:00:00");
  const fechaLabel = eventDateObj.toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const itemsHtml = e.items && e.items.length
    ? e.items.map((it) => `<div class="row"><span>${it.special ? "⭐ " : ""}${it.qty}x ${it.name}</span><span>${money(it.price * it.qty)}</span></div>`).join("")
    : `<div class="row"><span>Total estimado del encargo</span><span>${money(total)}</span></div>`;
  const html = `
    <html><head><title>Comprobante de Encargo</title><style>
      body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; padding: 26px; color: #000000; }
      .header { text-align: center; margin-bottom: 2px; }
      .logo { font-size: 36px; }
      .name { font-size: 18px; font-weight: 800; color: #D1453A; margin-top: 4px; }
      .sub { text-align: center; font-size: 11px; color: #666; letter-spacing: 1px; margin-bottom: 18px; }
      .title { text-align: center; background: #000000; color: #12A100; font-weight: 800; padding: 9px; border-radius: 8px; letter-spacing: 1px; margin-bottom: 18px; font-size: 13px; }
      .row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px dashed #ddd; font-size: 13px; }
      .row strong { font-weight: 800; }
      .section-title { font-weight: 800; font-size: 11px; text-transform: uppercase; color: #8a7a63; margin: 18px 0 4px; letter-spacing: 0.5px; }
      .pos { color: #2E7D32; font-weight: 700; }
      .neg { color: #D1453A; font-weight: 700; }
      .big { font-size: 20px; font-weight: 800; text-align: center; margin: 18px 0; background: #12A100; padding: 16px; border-radius: 10px; letter-spacing: 0.5px; }
      .note { margin-top: 14px; font-size: 12px; color: #5a4c3a; background: #FBF6EC; border-radius: 8px; padding: 10px 12px; }
      .sign { margin-top: 55px; display: flex; justify-content: space-between; gap: 24px; }
      .sign div { flex: 1; text-align: center; border-top: 1px solid #333; padding-top: 6px; font-size: 11px; color: #5a4c3a; }
      @page { margin: 14mm; }
    </style></head><body>
      <div class="header">
        <div class="logo">🍔🍗</div>
        <div class="name">${RESTAURANT_NAME}</div>
      </div>
      <div class="sub">MASATEPE · MASAYA · NICARAGUA</div>
      <div class="title">COMPROBANTE DE ENCARGO</div>
      <div class="row"><span>Cliente</span><strong>${e.customer}</strong></div>
      ${e.phone ? `<div class="row"><span>Teléfono</span><span>${e.phone}</span></div>` : ""}
      <div class="row"><span>Fecha del encargo</span><span>${fechaLabel}${e.eventTime ? ` · ${e.eventTime}` : ""}</span></div>
      <div class="row"><span>Entrega</span><span>${e.fulfillment === "entrega" ? `Se entrega${e.address ? ` — ${e.address}` : ""}` : "Cliente recoge"}</span></div>
      <div class="section-title">Pedido</div>
      ${itemsHtml}
      ${e.description ? `<div class="note">📝 ${e.description}</div>` : ""}
      <div class="section-title">Pago</div>
      <div class="row"><span>Total</span><strong>${money(total)}</strong></div>
      <div class="row"><span>Anticipo recibido</span><span class="pos">${money(deposit)}</span></div>
      <div class="row"><span>Saldo pendiente</span><span class="${balance > 0 ? "neg" : "pos"}">${money(balance)}</span></div>
      <div class="big">SALDO A COBRAR: ${money(balance)}</div>
      ${e.notes ? `<div class="note">Notas internas: ${e.notes}</div>` : ""}
      <div class="sign">
        <div>Firma del cliente</div>
        <div>Firma del negocio</div>
      </div>
      <div style="text-align:center;font-size:10px;color:#888;margin-top:26px;">Generado el ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  printHtml58(html);
}
function printEncargoCancelReceipt(e, total, paid, refunded) {
  const eventDateObj = new Date(e.eventDate + "T12:00:00");
  const fechaLabel = eventDateObj.toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const html = `
    <html><head><title>Comprobante de Cancelación</title><style>
      body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; padding: 26px; color: #000000; }
      .header { text-align: center; margin-bottom: 2px; }
      .logo { font-size: 36px; }
      .name { font-size: 18px; font-weight: 800; color: #D1453A; margin-top: 4px; }
      .sub { text-align: center; font-size: 11px; color: #666; letter-spacing: 1px; margin-bottom: 18px; }
      .title { text-align: center; background: #8a1010; color: #fff; font-weight: 800; padding: 9px; border-radius: 8px; letter-spacing: 1px; margin-bottom: 18px; font-size: 13px; }
      .row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px dashed #ddd; font-size: 13px; }
      .row strong { font-weight: 800; }
      .section-title { font-weight: 800; font-size: 11px; text-transform: uppercase; color: #8a7a63; margin: 18px 0 4px; letter-spacing: 0.5px; }
      .pos { color: #2E7D32; font-weight: 700; }
      .neg { color: #D1453A; font-weight: 700; }
      .big { font-size: 18px; font-weight: 800; text-align: center; margin: 18px 0; background: #000000; padding: 16px; border-radius: 10px; letter-spacing: 0.3px; }
      .note { margin-top: 14px; font-size: 12px; color: #5a4c3a; background: #FBF6EC; border-radius: 8px; padding: 10px 12px; }
      .sign { margin-top: 55px; display: flex; justify-content: space-between; gap: 24px; }
      .sign div { flex: 1; text-align: center; border-top: 1px solid #333; padding-top: 6px; font-size: 11px; color: #5a4c3a; }
      @page { margin: 14mm; }
    </style></head><body>
      <div class="header">
        <div class="logo">🍔🍗</div>
        <div class="name">${RESTAURANT_NAME}</div>
      </div>
      <div class="sub">MASATEPE · MASAYA · NICARAGUA</div>
      <div class="title">⚠️ COMPROBANTE DE CANCELACIÓN</div>
      <div class="row"><span>Cliente</span><strong>${e.customer}</strong></div>
      ${e.phone ? `<div class="row"><span>Teléfono</span><span>${e.phone}</span></div>` : ""}
      <div class="row"><span>Fecha que tenía el encargo</span><span>${fechaLabel}${e.eventTime ? ` · ${e.eventTime}` : ""}</span></div>
      <div class="row"><span>Total del pedido</span><span>${money(total)}</span></div>
      <div class="row"><span>Anticipo pagado</span><span class="pos">${money(paid)}</span></div>
      ${e.cancelReason ? `<div class="note">Motivo de cancelación: ${e.cancelReason}</div>` : ""}
      <div class="big">${paid > 0 ? (refunded ? `ANTICIPO DEVUELTO AL CLIENTE: ${money(paid)}` : `ANTICIPO RETENIDO POR EL NEGOCIO: ${money(paid)}`) : "SIN ANTICIPO PAGADO"}</div>
      <div class="sign">
        <div>Firma del cliente</div>
        <div>Firma del negocio</div>
      </div>
      <div style="text-align:center;font-size:10px;color:#888;margin-top:26px;">Generado el ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  printHtml58(html);
}
function EncargoMenuItemRow({ menuItem, onAdd }) {
  const [qty, setQty] = useState(1);
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.14)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(18,161,0,0.03)", border: `1px solid ${LINE}`, borderRadius: 10, padding: "7px 10px" }}>
      <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: CREAM }}>{menuItem.name}</span>
      <span style={{ fontSize: 11.5, color: MUTED }}>{money(menuItem.price)} c/u</span>
      <input
        type="number" min="1" value={qty}
        onChange={(ev) => setQty(ev.target.value)}
        style={{ width: 52, padding: "5px 6px", borderRadius: 7, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 12, textAlign: "center" }}
      />
      <button
        onClick={() => { onAdd(qty); setQty(1); }}
        style={{ fontSize: 11.5, background: "linear-gradient(135deg, #2E7D32, #26A65B)", color: "#fff", border: "none", borderRadius: 7, padding: "6px 12px", cursor: "pointer", fontWeight: 700, whiteSpace: "nowrap" }}
      >
        + Agregar
      </button>
    </div>
  );
}
function EncargoPaymentForm({ onAdd }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Efectivo");
  const CREAM = "#000000";
  const LINE = "rgba(18,161,0,0.14)";
  const fs = { padding: 7, fontSize: 12, borderRadius: 7, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, boxSizing: "border-box" };
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <input placeholder="Monto" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ ...fs, maxWidth: 100 }} />
      <select value={method} onChange={(e) => setMethod(e.target.value)} style={{ ...fs, maxWidth: 130 }}>
        <option>Efectivo</option>
        <option>Tarjeta</option>
        <option>Transferencia</option>
      </select>
      <button
        disabled={!amount || Number(amount) <= 0}
        onClick={() => { onAdd(amount, method); setAmount(""); }}
        style={{ fontSize: 11.5, background: "linear-gradient(135deg, #2E7D32, #26A65B)", color: "#fff", border: "none", borderRadius: 7, padding: "7px 12px", cursor: "pointer", fontWeight: 700, opacity: amount && Number(amount) > 0 ? 1 : 0.5 }}
      >
        + Registrar abono
      </button>
    </div>
  );
}
function EncargoSpecialItemForm({ onAdd }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState(1);
  const CREAM = "#000000";
  const LINE = "rgba(18,161,0,0.14)";
  const fs = { padding: 7, fontSize: 12, borderRadius: 7, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, boxSizing: "border-box" };
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <input placeholder="Nombre (ej: torta 3 leches x40)" value={name} onChange={(e) => setName(e.target.value)} style={{ ...fs, maxWidth: 180 }} />
      <input placeholder="Precio" type="number" value={price} onChange={(e) => setPrice(e.target.value)} style={{ ...fs, maxWidth: 90 }} />
      <input placeholder="Cant." type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} style={{ ...fs, maxWidth: 65 }} />
      <button
        disabled={!name.trim() || !price}
        onClick={() => { onAdd(name.trim(), Number(price), qty); setName(""); setPrice(""); setQty(1); }}
        style={{ fontSize: 11.5, background: "linear-gradient(135deg, #D1453A, #E8862E)", color: "#fff", border: "none", borderRadius: 7, padding: "7px 12px", cursor: "pointer", fontWeight: 700, opacity: name.trim() && price ? 1 : 0.5 }}
      >
        + Agregar especial
      </button>
    </div>
  );
}
const ENCARGO_MIN_DEPOSIT_PCT = 30;
const ENCARGO_FILTER_DESCRIPTIONS = {
  activos: "Encargos en curso: todavía no se entregan ni se cancelan.",
  pendiente: "Encargos nuevos que faltan confirmar con el cliente.",
  confirmado: "Ya confirmados con el cliente, en preparación.",
  listo: "Listos para entregar o para que el cliente los recoja.",
  entregado: "Ya entregados y cobrados por completo.",
  cancelado: "El cliente canceló el pedido.",
  all: "Todos los encargos registrados, sin filtrar.",
};
function EncargosView({ encargos, menuItems, menuCats, onAdd, onUpdate, onDelete, onAddItem, onChangeItemQty, onAddPayment, onDeletePayment, onCompleteDelivery }) {
  const [formOpen, setFormOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [eventDate, setEventDate] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const [eventTime, setEventTime] = useState("");
  const [fulfillment, setFulfillment] = useState("recoge");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [manualTotal, setManualTotal] = useState("");
  const [deposit, setDeposit] = useState("");
  const [depositMethod, setDepositMethod] = useState("Efectivo");
  const [notes, setNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState("activos");
  const [itemPickerFor, setItemPickerFor] = useState(null);
  const [customItemFor, setCustomItemFor] = useState(null);
  const [paymentFormFor, setPaymentFormFor] = useState(null);
  const [deliverFor, setDeliverFor] = useState(null);
  const [deliverMethod, setDeliverMethod] = useState("Efectivo");
  const [cancelFor, setCancelFor] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [refundDeposit, setRefundDeposit] = useState(false);
  // Carrito del nuevo encargo (se arma con el menú antes de guardar)
  const [newItems, setNewItems] = useState([]);
  const [specialName, setSpecialName] = useState("");
  const [specialPrice, setSpecialPrice] = useState("");
  const [specialQty, setSpecialQty] = useState(1);
  const INK = "#F2ECD8";
  const CARD = "#FBF7EA";
  const CARD2 = "#F5EEDC";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.14)";
  const BLUE = "#3E7FD9";
  const fieldStyle = { padding: 9, fontSize: 13, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, boxSizing: "border-box" };
  const todayStr = new Date().toDateString();
  const in7days = new Date(); in7days.setDate(in7days.getDate() + 7);
  function encargoTotal(e) {
    return e.items && e.items.length ? orderTotal(e.items) : (Number(e.manualTotal) || 0);
  }
  function paidAmount(e) {
    return (e.payments && e.payments.length) ? e.payments.reduce((s, p) => s + p.amount, 0) : (Number(e.deposit) || 0);
  }
  function addToNewCart(menuItem, qty) {
    const addQty = Math.max(1, Number(qty) || 1);
    setNewItems((items) => {
      const existing = items.find((it) => it.menuId === menuItem.id);
      if (existing) return items.map((it) => (it.menuId === menuItem.id ? { ...it, qty: it.qty + addQty } : it));
      return [...items, { menuId: menuItem.id, name: menuItem.name, price: menuItem.price, qty: addQty, special: !!menuItem.special }];
    });
  }
  function changeNewCartQty(menuId, delta) {
    setNewItems((items) => items.map((it) => (it.menuId === menuId ? { ...it, qty: it.qty + delta } : it)).filter((it) => it.qty > 0));
  }
  function addSpecialToNewCart() {
    if (!specialName.trim() || !specialPrice) return;
    addToNewCart({ id: `special-${Date.now()}`, name: specialName.trim(), price: Number(specialPrice), special: true }, specialQty);
    setSpecialName(""); setSpecialPrice(""); setSpecialQty(1);
  }
  const newCartTotal = orderTotal(newItems);
  const activeList = encargos.filter((e) => e.status !== "entregado" && e.status !== "cancelado");
  const pendientesCount = encargos.filter((e) => e.status === "pendiente").length;
  const hoyCount = encargos.filter((e) => e.status !== "cancelado" && new Date(e.eventDate + "T12:00:00").toDateString() === todayStr).length;
  const semanaCount = encargos.filter((e) => {
    if (e.status === "cancelado" || e.status === "entregado") return false;
    const d = new Date(e.eventDate + "T12:00:00");
    return d >= new Date(new Date().toDateString()) && d <= in7days;
  }).length;
  const pendingBalance = activeList.reduce((sum, e) => sum + Math.max(0, encargoTotal(e) - paidAmount(e)), 0);
  const in3days = new Date(); in3days.setDate(in3days.getDate() + 3); in3days.setHours(23, 59, 59, 999);
  const proximosPorCobrar = activeList
    .filter((e) => Math.max(0, encargoTotal(e) - paidAmount(e)) > 0 && new Date(e.eventDate + "T12:00:00") <= in3days)
    .slice()
    .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  const filtered = encargos
    .filter((e) => {
      if (statusFilter === "activos") return e.status !== "entregado" && e.status !== "cancelado";
      if (statusFilter === "all") return true;
      return e.status === statusFilter;
    })
    .slice()
    .sort((a, b) => new Date(a.eventDate + "T" + (a.eventTime || "00:00")) - new Date(b.eventDate + "T" + (b.eventTime || "00:00")));
  const filterCounts = {
    activos: encargos.filter((e) => e.status !== "entregado" && e.status !== "cancelado").length,
    pendiente: encargos.filter((e) => e.status === "pendiente").length,
    confirmado: encargos.filter((e) => e.status === "confirmado").length,
    listo: encargos.filter((e) => e.status === "listo").length,
    entregado: encargos.filter((e) => e.status === "entregado").length,
    cancelado: encargos.filter((e) => e.status === "cancelado").length,
    all: encargos.length,
  };
  function submitNew() {
    if (!customer.trim() || !eventDate) return;
    onAdd({ customer: customer.trim(), phone: phone.trim(), eventDate, eventTime, fulfillment, address: address.trim(), description: description.trim(), items: newItems, manualTotal, deposit, depositMethod, notes: notes.trim() });
    setCustomer(""); setPhone(""); setEventTime(""); setAddress(""); setDescription(""); setManualTotal(""); setDeposit(""); setDepositMethod("Efectivo"); setNotes(""); setNewItems([]); setFormOpen(false);
  }
  const newFormTotal = newItems.length ? newCartTotal : (Number(manualTotal) || 0);
  const suggestedMinDeposit = Math.ceil((newFormTotal * ENCARGO_MIN_DEPOSIT_PCT) / 100);
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes encFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .enc-card { animation: encFadeUp 0.35s ease; transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .enc-card:hover { transform: translateY(-2px); box-shadow: 0 16px 34px rgba(0,0,0,0.4); }
        .enc-filter-btn { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .enc-filter-btn:hover { transform: translateY(-1px); }
      `}</style>
      <div style={{
        background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`,
        borderRadius: 22, padding: "26px 28px", marginBottom: 22, position: "relative", overflow: "hidden",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)", border: `1px solid ${LINE}`,
      }}>
        <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, position: "relative" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: AMBER, textTransform: "uppercase" }}>Reservas y catering</span>
            </div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 28, margin: 0, color: CREAM, letterSpacing: 0.2 }}>📅 Encargos y pedidos anticipados</h2>
            <div style={{ fontSize: 12.5, color: MUTED, marginTop: 5, maxWidth: 480 }}>Pedidos que un cliente reserva con anticipación: cumpleaños, eventos, catering, o retiros para otro día.</div>
          </div>
          <button
            onClick={() => setFormOpen((f) => !f)}
            style={{ padding: "12px 20px", borderRadius: 12, cursor: "pointer", fontWeight: 800, fontSize: 13.5, background: formOpen ? "rgba(18,161,0,0.06)" : `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: formOpen ? CREAM : "#fff", boxShadow: formOpen ? "none" : "0 8px 20px rgba(193,39,45,0.3)", border: formOpen ? `1px solid ${LINE}` : "none" }}
          >
            {formOpen ? "✕ Cerrar" : "➕ Nuevo encargo"}
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginTop: 22, position: "relative" }}>
          {[
            { label: "PENDIENTES DE CONFIRMAR", value: pendientesCount, accent: AMBER },
            { label: "PARA HOY", value: hoyCount, accent: EMBER },
            { label: "PRÓXIMOS 7 DÍAS", value: semanaCount, accent: BLUE },
            { label: "SALDO POR COBRAR (ACTIVOS)", value: money(pendingBalance), accent: "#27AE60" },
          ].map((s, i) => (
            <div key={i} style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${s.accent}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: CREAM }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
      {proximosPorCobrar.length > 0 && (
        <div style={{ background: "rgba(232,163,61,0.08)", border: `1px solid ${AMBER}`, borderRadius: 16, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: AMBER, marginBottom: 8 }}>🔔 Saldos por cobrar — evento en 3 días o menos</div>
          <div style={{ display: "grid", gap: 6 }}>
            {proximosPorCobrar.map((e) => {
              const bal = Math.max(0, encargoTotal(e) - paidAmount(e));
              const d = new Date(e.eventDate + "T12:00:00");
              return (
                <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, flexWrap: "wrap", gap: 6 }}>
                  <span style={{ color: CREAM }}><strong>{e.customer}</strong> · {d.toLocaleDateString("es-NI", { day: "numeric", month: "short" })}{e.eventTime ? ` · ${e.eventTime}` : ""}{e.phone ? ` · 📞 ${e.phone}` : ""}</span>
                  <span style={{ fontWeight: 800, color: "#C0392B" }}>{money(bal)} pendiente</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {formOpen && (
        <div style={{ background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: `1px solid ${LINE}`, borderRadius: 18, padding: 20, marginBottom: 22, boxShadow: "0 12px 30px rgba(0,0,0,0.3)" }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 14, color: CREAM, fontFamily: "'Fraunces', serif" }}>➕ Registrar nuevo encargo</div>
          <div style={{ fontSize: 11, textTransform: "uppercase", fontWeight: 800, color: GOLD, letterSpacing: 1, marginBottom: 8 }}>1. Datos del cliente</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <input placeholder="Nombre del cliente" value={customer} onChange={(e) => setCustomer(e.target.value)} style={{ ...fieldStyle, maxWidth: 200 }} />
            <input placeholder="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ ...fieldStyle, maxWidth: 150 }} />
            <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} title="Fecha del encargo" style={{ ...fieldStyle, maxWidth: 150, colorScheme: "dark" }} />
            <input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} title="Hora aproximada" style={{ ...fieldStyle, maxWidth: 120, colorScheme: "dark" }} />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18, alignItems: "center" }}>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => setFulfillment("recoge")} style={{ padding: "9px 14px", borderRadius: 10, border: fulfillment === "recoge" ? `2px solid ${GOLD}` : `1px solid ${LINE}`, background: fulfillment === "recoge" ? "rgba(18,161,0,0.10)" : "rgba(18,161,0,0.03)", cursor: "pointer", fontWeight: 700, fontSize: 12.5, color: fulfillment === "recoge" ? GOLD : CREAM }}>🏪 Cliente recoge</button>
              <button onClick={() => setFulfillment("entrega")} style={{ padding: "9px 14px", borderRadius: 10, border: fulfillment === "entrega" ? `2px solid ${GOLD}` : `1px solid ${LINE}`, background: fulfillment === "entrega" ? "rgba(18,161,0,0.10)" : "rgba(18,161,0,0.03)", cursor: "pointer", fontWeight: 700, fontSize: 12.5, color: fulfillment === "entrega" ? GOLD : CREAM }}>🛵 Se entrega</button>
            </div>
            {fulfillment === "entrega" && (
              <input placeholder="Dirección de entrega" value={address} onChange={(e) => setAddress(e.target.value)} style={{ ...fieldStyle, maxWidth: 240 }} />
            )}
          </div>
          <div style={{ fontSize: 11, textTransform: "uppercase", fontWeight: 800, color: GOLD, letterSpacing: 1, marginBottom: 8 }}>2. Armá el pedido con el menú</div>
          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 14, marginBottom: 18 }}>
            <div style={{ background: "rgba(18,161,0,0.02)", border: `1px solid ${LINE}`, borderRadius: 12, padding: 12, maxHeight: 320, overflowY: "auto" }}>
              {menuCats.map((cat) => {
                const items = menuItems.filter((m) => m.cat === cat.name && m.active !== false);
                if (!items.length) return null;
                return (
                  <div key={cat.name} style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: MUTED, marginBottom: 5 }}>{cat.icon} {cat.name}</div>
                    <div style={{ display: "grid", gap: 6 }}>
                      {items.map((m) => (
                        <EncargoMenuItemRow key={m.id} menuItem={m} onAdd={(qty) => addToNewCart(m, qty)} />
                      ))}
                    </div>
                  </div>
                );
              })}
              <div style={{ marginTop: 8, paddingTop: 12, borderTop: `1px dashed ${LINE}` }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: EMBER, marginBottom: 8 }}>⭐ COMIDA ESPECIAL (fuera del menú)</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <input placeholder="Nombre (ej: torta 3 leches x40)" value={specialName} onChange={(e) => setSpecialName(e.target.value)} style={{ ...fieldStyle, maxWidth: 180, padding: 7, fontSize: 12 }} />
                  <input placeholder="Precio" type="number" value={specialPrice} onChange={(e) => setSpecialPrice(e.target.value)} style={{ ...fieldStyle, maxWidth: 90, padding: 7, fontSize: 12 }} />
                  <input placeholder="Cant." type="number" min="1" value={specialQty} onChange={(e) => setSpecialQty(e.target.value)} style={{ ...fieldStyle, maxWidth: 65, padding: 7, fontSize: 12 }} />
                  <button
                    disabled={!specialName.trim() || !specialPrice}
                    onClick={addSpecialToNewCart}
                    style={{ fontSize: 11.5, background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", border: "none", borderRadius: 7, padding: "7px 12px", cursor: "pointer", fontWeight: 700, opacity: specialName.trim() && specialPrice ? 1 : 0.5 }}
                  >
                    + Agregar especial
                  </button>
                </div>
              </div>
            </div>
            <div style={{ background: `linear-gradient(175deg, ${INK}, #1a140e)`, border: `1px solid ${LINE}`, borderRadius: 12, padding: 14, color: CREAM, display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: GOLD, letterSpacing: 0.5, marginBottom: 10 }}>🧾 PEDIDO DEL ENCARGO</div>
              {newItems.length === 0 ? (
                <div style={{ fontSize: 12, color: MUTED, flex: 1 }}>Todavía no agregaste platillos. Elegí del menú a la izquierda, o metelé un especial.</div>
              ) : (
                <div style={{ flex: 1, overflowY: "auto", maxHeight: 220 }}>
                  {newItems.map((it) => (
                    <div key={it.menuId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, padding: "6px 0", borderBottom: `1px solid ${LINE}` }}>
                      <span>{it.special ? "⭐ " : ""}{it.qty}x {it.name}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontWeight: 700, color: GOLD }}>{money(it.price * it.qty)}</span>
                        <button onClick={() => changeNewCartQty(it.menuId, -1)} style={{ background: "rgba(18,161,0,0.08)", border: "none", borderRadius: 6, width: 20, height: 20, cursor: "pointer", color: "#fff", fontSize: 12, lineHeight: 1 }}>−</button>
                        <button onClick={() => changeNewCartQty(it.menuId, 1)} style={{ background: "rgba(18,161,0,0.08)", border: "none", borderRadius: 6, width: 20, height: 20, cursor: "pointer", color: "#fff", fontSize: 12, lineHeight: 1 }}>+</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 10, paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: MUTED }}>TOTAL DEL MENÚ</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: GOLD }}>{money(newCartTotal)}</span>
              </div>
            </div>
          </div>
          <div style={{ fontSize: 11, textTransform: "uppercase", fontWeight: 800, color: GOLD, letterSpacing: 1, marginBottom: 8 }}>3. Detalles adicionales (opcional)</div>
          <textarea
            placeholder="Notas del pedido, aclaraciones, decoración, etc."
            value={description} onChange={(e) => setDescription(e.target.value)}
            style={{ ...fieldStyle, minHeight: 55, marginBottom: 10, fontFamily: "inherit", width: "100%" }}
          />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
            {newItems.length === 0 && (
              <input placeholder="Total estimado (C$) — si no usás el menú" type="number" value={manualTotal} onChange={(e) => setManualTotal(e.target.value)} style={{ ...fieldStyle, maxWidth: 240 }} />
            )}
            <input placeholder="Anticipo recibido (C$)" type="number" value={deposit} onChange={(e) => setDeposit(e.target.value)} style={{ ...fieldStyle, maxWidth: 160 }} />
            {Number(deposit) > 0 && (
              <select value={depositMethod} onChange={(e) => setDepositMethod(e.target.value)} style={{ ...fieldStyle, maxWidth: 150 }}>
                <option>Efectivo</option>
                <option>Tarjeta</option>
                <option>Transferencia</option>
              </select>
            )}
            <input placeholder="Notas internas" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ ...fieldStyle, maxWidth: 240 }} />
          </div>
          {newFormTotal > 0 && (
            <div style={{ fontSize: 11.5, marginBottom: 14, color: Number(deposit) >= suggestedMinDeposit ? "#27AE60" : AMBER, fontWeight: 700 }}>
              {Number(deposit) >= suggestedMinDeposit ? "✅" : "⚠️"} Anticipo mínimo sugerido ({ENCARGO_MIN_DEPOSIT_PCT}% del total): {money(suggestedMinDeposit)}
            </div>
          )}
          <button
            disabled={!customer.trim() || !eventDate}
            onClick={submitNew}
            style={{ padding: "12px 24px", border: "none", borderRadius: 10, background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: customer.trim() && eventDate ? 1 : 0.5, fontSize: 14, boxShadow: "0 8px 20px rgba(193,39,45,0.3)" }}
          >
            Guardar encargo{(newItems.length > 0 || manualTotal) ? ` — ${money(newFormTotal)}` : ""}
          </button>
        </div>
      )}
      <div style={{ background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: `1px solid ${LINE}`, borderRadius: 16, padding: "14px 16px", marginBottom: 18 }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: MUTED, letterSpacing: 1, marginBottom: 10, textTransform: "uppercase" }}>Filtrar por estado</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "activos", label: "Activos", icon: "🟢", color: AMBER },
            { id: "pendiente", label: "Pendientes", icon: ENCARGO_STATUS.pendiente.icon, color: ENCARGO_STATUS.pendiente.color },
            { id: "confirmado", label: "Confirmados", icon: ENCARGO_STATUS.confirmado.icon, color: ENCARGO_STATUS.confirmado.color },
            { id: "listo", label: "Listos", icon: ENCARGO_STATUS.listo.icon, color: ENCARGO_STATUS.listo.color },
            { id: "entregado", label: "Entregados", icon: ENCARGO_STATUS.entregado.icon, color: ENCARGO_STATUS.entregado.color },
            { id: "cancelado", label: "Cancelados", icon: ENCARGO_STATUS.cancelado.icon, color: ENCARGO_STATUS.cancelado.color },
            { id: "all", label: "Todos", icon: "📋", color: GOLD },
          ].map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                className="enc-filter-btn"
                onClick={() => setStatusFilter(f.id)}
                title={ENCARGO_FILTER_DESCRIPTIONS[f.id]}
                style={{
                  display: "flex", alignItems: "center", gap: 7, padding: "6px 14px 6px 6px", borderRadius: 24, cursor: "pointer",
                  border: active ? `1px solid ${f.color}` : `1px solid ${LINE}`,
                  background: active ? `linear-gradient(135deg, ${f.color}2E, ${f.color}14)` : "rgba(18,161,0,0.02)",
                  boxShadow: active ? `0 4px 14px ${f.color}40` : "none",
                }}
              >
                <span style={{ width: 22, height: 22, borderRadius: "50%", background: active ? f.color : "rgba(18,161,0,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>{f.icon}</span>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: active ? CREAM : MUTED }}>{f.label}</span>
                <span style={{ fontSize: 10.5, fontWeight: 800, minWidth: 18, textAlign: "center", padding: "1px 6px", borderRadius: 10, background: active ? "rgba(18,161,0,0.2)" : "rgba(18,161,0,0.05)", color: active ? CREAM : MUTED }}>{filterCounts[f.id]}</span>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 10, fontStyle: "italic" }}>ℹ️ {ENCARGO_FILTER_DESCRIPTIONS[statusFilter]}</div>
      </div>
      {filtered.length === 0 && <p style={{ color: MUTED, fontSize: 13 }}>No hay encargos en esta categoría.</p>}
      <div style={{ display: "grid", gap: 14 }}>
        {filtered.map((e) => {
          const st = ENCARGO_STATUS[e.status] || ENCARGO_STATUS.pendiente;
          const total = encargoTotal(e);
          const paid = paidAmount(e);
          const balance = Math.max(0, total - paid);
          const belowMinDeposit = e.status !== "entregado" && e.status !== "cancelado" && total > 0 && paid < Math.ceil((total * ENCARGO_MIN_DEPOSIT_PCT) / 100);
          const eventDateObj = new Date(e.eventDate + "T12:00:00");
          const isToday = eventDateObj.toDateString() === todayStr;
          const isPast = eventDateObj < new Date(new Date().toDateString()) && e.status !== "entregado" && e.status !== "cancelado";
          return (
            <div key={e.id} className="enc-card" style={{
              background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: isPast ? `2px solid ${EMBER}` : `1px solid ${LINE}`,
              borderRadius: 18, overflow: "hidden", boxShadow: "0 10px 24px rgba(0,0,0,0.25)",
            }}>
              <div style={{ height: 4, background: `linear-gradient(90deg, ${st.color}, ${AMBER})` }} />
              <div style={{ padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 800, fontSize: 16, color: CREAM, fontFamily: "'Fraunces', serif" }}>{e.customer}</span>
                      {e.phone && <span style={{ fontSize: 11.5, color: MUTED }}>📞 {e.phone}</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 5 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: isToday ? "#C0392B" : MUTED }}>
                        📅 {eventDateObj.toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long" })}{e.eventTime ? ` · ${e.eventTime}` : ""}
                        {isToday && " (HOY)"}{isPast && " — ¡ya pasó!"}
                      </span>
                      <span style={{ fontSize: 11, background: "rgba(18,161,0,0.05)", border: `1px solid ${LINE}`, borderRadius: 8, padding: "2px 8px", fontWeight: 700, color: CREAM }}>
                        {e.fulfillment === "entrega" ? `🛵 Entrega${e.address ? `: ${e.address}` : ""}` : "🏪 Cliente recoge"}
                      </span>
                    </div>
                  </div>
                  <span style={{ background: st.bg, color: st.color, borderRadius: 10, padding: "6px 13px", fontWeight: 800, fontSize: 11.5, whiteSpace: "nowrap" }}>
                    {st.icon} {st.label}
                  </span>
                </div>
                {e.description && <div style={{ fontSize: 13, color: CREAM, background: "rgba(18,161,0,0.03)", border: `1px solid ${LINE}`, borderRadius: 10, padding: "9px 13px", marginBottom: 12 }}>{e.description}</div>}
                {e.items.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    {e.items.map((it) => (
                      <div key={it.menuId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, padding: "5px 0", borderBottom: `1px solid ${LINE}`, color: CREAM }}>
                        <span>{it.special ? "⭐ " : ""}{it.qty}x {it.name}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontWeight: 700, color: GOLD }}>{money(it.price * it.qty)}</span>
                          <button onClick={() => onChangeItemQty(e.id, it.menuId, -1)} style={{ background: "rgba(18,161,0,0.06)", border: `1px solid ${LINE}`, borderRadius: 6, width: 20, height: 20, cursor: "pointer", fontSize: 12, lineHeight: 1, color: CREAM }}>−</button>
                          <button onClick={() => onChangeItemQty(e.id, it.menuId, 1)} style={{ background: "rgba(18,161,0,0.06)", border: `1px solid ${LINE}`, borderRadius: 6, width: 20, height: 20, cursor: "pointer", fontSize: 12, lineHeight: 1, color: CREAM }}>+</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                  <button onClick={() => setItemPickerFor(itemPickerFor === e.id ? null : e.id)} style={{ fontSize: 11.5, background: "rgba(18,161,0,0.04)", border: `1px solid ${LINE}`, borderRadius: 8, padding: "6px 11px", cursor: "pointer", color: CREAM, fontWeight: 700 }}>
                    🍽️ {itemPickerFor === e.id ? "Cerrar menú" : "Agregar platillos del menú"}
                  </button>
                </div>
                {itemPickerFor === e.id && (
                  <div style={{ background: "rgba(18,161,0,0.02)", border: `1px solid ${LINE}`, borderRadius: 12, padding: 12, marginBottom: 14, maxHeight: 260, overflowY: "auto" }}>
                    <div style={{ fontSize: 11, color: MUTED, marginBottom: 10 }}>Poné la cantidad que encargaron de cada platillo y tocá "Agregar" — el sistema calcula el total con el precio del menú.</div>
                    {menuCats.map((cat) => {
                      const items = menuItems.filter((m) => m.cat === cat.name && m.active !== false);
                      if (!items.length) return null;
                      return (
                        <div key={cat.name} style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 800, color: MUTED, marginBottom: 5 }}>{cat.icon} {cat.name}</div>
                          <div style={{ display: "grid", gap: 6 }}>
                            {items.map((m) => (
                              <EncargoMenuItemRow key={m.id} menuItem={m} onAdd={(qty) => onAddItem(e.id, m, qty)} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    <div style={{ marginTop: 8, paddingTop: 12, borderTop: `1px dashed ${LINE}` }}>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: EMBER, marginBottom: 8 }}>⭐ COMIDA ESPECIAL (fuera del menú)</div>
                      <EncargoSpecialItemForm onAdd={(name, price, qty) => onAddItem(e.id, { id: `special-${Date.now()}`, name, price, special: true }, qty)} />
                    </div>
                  </div>
                )}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: MUTED, letterSpacing: 0.5 }}>💰 ABONOS REGISTRADOS</div>
                    {e.status !== "entregado" && e.status !== "cancelado" && (
                      <button onClick={() => setPaymentFormFor(paymentFormFor === e.id ? null : e.id)} style={{ fontSize: 10.5, background: "rgba(74,222,128,0.1)", border: "1px solid #27AE60", borderRadius: 7, padding: "4px 9px", cursor: "pointer", color: "#27AE60", fontWeight: 700 }}>
                        {paymentFormFor === e.id ? "✕ Cancelar" : "+ Registrar abono"}
                      </button>
                    )}
                  </div>
                  {(e.payments && e.payments.length > 0) ? (
                    <div style={{ marginBottom: paymentFormFor === e.id ? 8 : 0 }}>
                      {e.payments.map((p) => (
                        <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, padding: "4px 0", color: MUTED }}>
                          <span>{new Date(p.time).toLocaleDateString("es-NI", { day: "numeric", month: "short" })} · {p.method}{p.note ? ` · ${p.note}` : ""}</span>
                          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontWeight: 700, color: "#27AE60" }}>{money(p.amount)}</span>
                            {e.status !== "entregado" && (
                              <button onClick={() => onDeletePayment(e.id, p.id)} style={{ background: "none", border: "none", color: "#C0392B", cursor: "pointer", fontSize: 12, padding: 0 }}>✕</button>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (paymentFormFor !== e.id && <div style={{ fontSize: 11.5, color: MUTED, marginBottom: paymentFormFor === e.id ? 8 : 0 }}>Sin abonos todavía.</div>)}
                  {paymentFormFor === e.id && (
                    <EncargoPaymentForm onAdd={(amount, method) => { onAddPayment(e.id, amount, method); setPaymentFormFor(null); }} />
                  )}
                  {belowMinDeposit && total > 0 && (
                    <div style={{ fontSize: 11, color: AMBER, fontWeight: 700, marginTop: 6 }}>
                      ⚠️ Anticipo bajo el mínimo sugerido ({ENCARGO_MIN_DEPOSIT_PCT}%): faltan {money(Math.ceil((total * ENCARGO_MIN_DEPOSIT_PCT) / 100) - paid)} para llegar a {money(Math.ceil((total * ENCARGO_MIN_DEPOSIT_PCT) / 100))}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, borderTop: `1px solid ${LINE}`, paddingTop: 14 }}>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ fontSize: 10, color: MUTED, fontWeight: 700, letterSpacing: 0.5 }}>TOTAL</div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: CREAM }}>{money(total)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: MUTED, fontWeight: 700, letterSpacing: 0.5 }}>ABONADO</div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: "#27AE60" }}>{money(paid)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: MUTED, fontWeight: 700, letterSpacing: 0.5 }}>SALDO PENDIENTE</div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: balance > 0 ? "#C0392B" : "#27AE60" }}>{money(balance)}</div>
                    </div>
                    {!e.items.length && (
                      <div>
                        <div style={{ fontSize: 10, color: MUTED, fontWeight: 700, letterSpacing: 0.5 }}>AJUSTAR TOTAL</div>
                        <input
                          type="number" defaultValue={e.manualTotal || ""} placeholder="0"
                          onBlur={(ev) => onUpdate(e.id, { manualTotal: Number(ev.target.value) || 0 })}
                          style={{ width: 90, fontSize: 12, padding: 5, borderRadius: 6, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM }}
                        />
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {Object.keys(ENCARGO_STATUS).filter((s) => s !== e.status && s !== "cancelado").map((s) => {
                      if (s === "entregado") {
                        return (
                          <button
                            key={s}
                            onClick={() => (balance > 0 ? setDeliverFor(deliverFor === e.id ? null : e.id) : onCompleteDelivery(e.id))}
                            style={{ fontSize: 11, background: ENCARGO_STATUS[s].bg, color: ENCARGO_STATUS[s].color, border: "none", borderRadius: 8, padding: "6px 11px", cursor: "pointer", fontWeight: 700 }}
                          >
                            {ENCARGO_STATUS[s].icon} {ENCARGO_STATUS[s].label}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={s}
                          onClick={() => onUpdate(e.id, { status: s })}
                          style={{ fontSize: 11, background: ENCARGO_STATUS[s].bg, color: ENCARGO_STATUS[s].color, border: "none", borderRadius: 8, padding: "6px 11px", cursor: "pointer", fontWeight: 700 }}
                        >
                          {ENCARGO_STATUS[s].icon} {ENCARGO_STATUS[s].label}
                        </button>
                      );
                    })}
                    <button onClick={() => printEncargoReceipt(e, total, balance)} style={{ fontSize: 11, background: "rgba(18,161,0,0.1)", border: `1px solid ${GOLD}`, borderRadius: 8, padding: "6px 11px", cursor: "pointer", color: GOLD, fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                      <Printer size={12} /> Imprimir comprobante
                    </button>
                    {e.status !== "cancelado" && e.status !== "entregado" && (
                      <button onClick={() => { setCancelFor(cancelFor === e.id ? null : e.id); setCancelReason(""); setRefundDeposit(false); }} style={{ fontSize: 11, background: ENCARGO_STATUS.cancelado.bg, border: `1px solid ${ENCARGO_STATUS.cancelado.color}`, borderRadius: 8, padding: "6px 11px", cursor: "pointer", color: ENCARGO_STATUS.cancelado.color, fontWeight: 700 }}>
                        🚫 Cancelar pedido
                      </button>
                    )}
                    <button onClick={() => { if (window.confirm(`¿Eliminar por completo el registro del encargo de ${e.customer}? Esto no se puede deshacer.`)) onDelete(e.id); }} style={{ fontSize: 11, background: "rgba(248,113,113,0.1)", border: "1px solid #C0392B", borderRadius: 8, padding: "6px 11px", cursor: "pointer", color: "#C0392B", fontWeight: 700 }}>
                      Eliminar registro
                    </button>
                  </div>
                </div>
                {deliverFor === e.id && (
                  <div style={{ marginTop: 12, padding: 12, background: "rgba(232,163,61,0.08)", border: `1px solid ${AMBER}`, borderRadius: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: AMBER, marginBottom: 8 }}>
                      Quedan {money(balance)} pendientes de este encargo. Al entregar, esto se registra como venta real y descuenta inventario. ¿Con qué método se liquida el saldo?
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      {["Efectivo", "Tarjeta", "Transferencia"].map((m) => (
                        <button key={m} onClick={() => setDeliverMethod(m)} style={{ padding: "6px 12px", borderRadius: 8, border: deliverMethod === m ? `2px solid ${GOLD}` : `1px solid ${LINE}`, background: deliverMethod === m ? "rgba(18,161,0,0.12)" : "transparent", color: deliverMethod === m ? GOLD : CREAM, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}>{m}</button>
                      ))}
                      <button
                        onClick={() => { onCompleteDelivery(e.id, deliverMethod); setDeliverFor(null); }}
                        style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
                      >
                        Confirmar entrega y cobro
                      </button>
                    </div>
                  </div>
                )}
                {cancelFor === e.id && (
                  <div style={{ marginTop: 12, padding: 12, background: ENCARGO_STATUS.cancelado.bg, border: `1px solid ${ENCARGO_STATUS.cancelado.color}`, borderRadius: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: ENCARGO_STATUS.cancelado.color, marginBottom: 8 }}>
                      🚫 Cancelar el encargo de {e.customer}{paid > 0 ? ` — tiene ${money(paid)} de anticipo pagado.` : "."}
                    </div>
                    <input
                      placeholder="Motivo de la cancelación (opcional)"
                      value={cancelReason} onChange={(ev) => setCancelReason(ev.target.value)}
                      style={{ width: "100%", boxSizing: "border-box", padding: 8, fontSize: 12, borderRadius: 8, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, marginBottom: 10 }}
                    />
                    {paid > 0 && (
                      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                        <button onClick={() => setRefundDeposit(false)} style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: !refundDeposit ? `2px solid ${ENCARGO_STATUS.cancelado.color}` : `1px solid ${LINE}`, background: !refundDeposit ? "rgba(248,113,113,0.12)" : "transparent", color: !refundDeposit ? ENCARGO_STATUS.cancelado.color : CREAM, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}>
                          Se retiene el anticipo
                        </button>
                        <button onClick={() => setRefundDeposit(true)} style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: refundDeposit ? "2px solid #27AE60" : `1px solid ${LINE}`, background: refundDeposit ? "rgba(74,222,128,0.12)" : "transparent", color: refundDeposit ? "#27AE60" : CREAM, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}>
                          Se devuelve al cliente
                        </button>
                      </div>
                    )}
                    <button
                      onClick={() => {
                        onUpdate(e.id, { status: "cancelado", cancelReason: cancelReason.trim(), depositRefunded: refundDeposit });
                        printEncargoCancelReceipt(e, total, paid, refundDeposit);
                        setCancelFor(null);
                      }}
                      style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: `linear-gradient(135deg, ${ENCARGO_STATUS.cancelado.color}, #8a1010)`, color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
                    >
                      Confirmar cancelación{paid > 0 ? " e imprimir comprobante" : ""}
                    </button>
                  </div>
                )}
                {e.notes && <div style={{ fontSize: 11, color: MUTED, marginTop: 10 }}>📝 {e.notes}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
function DeliveryView({ deliveries, onNew, onOpen }) {
  const [search, setSearch] = useState("");
  const [sortOldest, setSortOldest] = useState(true);
  const INK = "#F2ECD8";
  const CARD = "#FBF7EA";
  const CARD2 = "#F5EEDC";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.14)";
  const BLUE = "#3E7FD9";
  const activos = deliveries.filter((d) => d.kitchenStatus !== "entregado");
  const filtered = activos.filter((d) => d.customer.toLowerCase().includes(search.toLowerCase()));
  const sorted = filtered.slice().sort((a, b) => sortOldest ? a.id - b.id : b.id - a.id);
  const delivery = sorted.filter((d) => d.type !== "pickup");
  const pickup = sorted.filter((d) => d.type === "pickup");
  const listos = activos.filter((d) => d.kitchenStatus === "listo").length;
  function sendDispatchWhatsapp(d, e) {
    e.stopPropagation();
    const digits = (d.phone || "").replace(/[^0-9]/g, "");
    const msg = `¡Hola ${d.customer}! 🛵 Tu pedido de ${RESTAURANT_NAME} ya va en camino. ¡Que lo disfrutes! 🍔`;
    const url = digits ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  }
  function callCustomer(d, e) {
    e.stopPropagation();
    const digits = (d.phone || "").replace(/[^0-9]/g, "");
    if (digits) window.open(`tel:${digits}`, "_self");
  }
  function Section({ title, icon, list, showDispatch, accent }) {
    return (
      <div style={{ marginBottom: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 15 }}>{icon}</span>
          <h3 style={{ fontSize: 12.5, fontWeight: 800, color: CREAM, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>{title}</h3>
          <span style={{ fontSize: 11, fontWeight: 700, color: accent, background: `${accent}22`, borderRadius: 20, padding: "2px 9px" }}>{list.length}</span>
        </div>
        {list.length === 0 && <p style={{ color: MUTED, fontSize: 12.5 }}>Sin pedidos activos.</p>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
          {list.map((d) => {
            const st = statusStyle(d.kitchenStatus, d.items.length > 0);
            const canDispatch = showDispatch && d.kitchenStatus === "listo" && d.phone;
            const orderTotalAmt = orderTotal(itemsWithFee(d));
            return (
              <div key={d.id} onClick={() => onOpen(d.id)} style={{
                cursor: "pointer", background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: `1px solid ${LINE}`,
                borderRadius: 18, overflow: "hidden", transition: "transform 0.15s ease, box-shadow 0.15s ease",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 16px 34px rgba(0,0,0,0.4)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
              >
                <div style={{ height: 4, background: `linear-gradient(90deg, ${st.icon === "✅" ? "#27AE60" : accent}, ${AMBER})` }} />
                <div style={{ padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                    <strong style={{ fontSize: 15.5, color: CREAM, fontFamily: "'Fraunces', serif" }}>{d.customer}</strong>
                    <DeliveryElapsed createdAtMs={d.id} />
                  </div>
                  {d.address && <p style={{ margin: "0 0 4px", fontSize: 12, color: MUTED }}>📍 {d.address}</p>}
                  {d.phone && <p style={{ margin: "0 0 8px", fontSize: 12, color: MUTED }}>📞 {d.phone}</p>}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <span style={{
                      fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5,
                      background: `${st.icon === "✅" ? "#27AE60" : st.icon === "🔥" || st.icon === "🆕" ? EMBER : AMBER}22`,
                      color: st.icon === "✅" ? "#27AE60" : st.icon === "🔥" || st.icon === "🆕" ? "#C0392B" : AMBER,
                      padding: "3px 10px", borderRadius: 20,
                    }}>{st.icon} {st.label}</span>
                    {d.items.length > 0 && <span style={{ fontSize: 13, fontWeight: 800, color: GOLD }}>{money(orderTotalAmt)}</span>}
                  </div>
                  {(d.phone || canDispatch) && (
                    <div style={{ display: "flex", gap: 8 }}>
                      {d.phone && (
                        <button onClick={(e) => callCustomer(d, e)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "rgba(62,127,217,0.12)", border: `1px solid ${BLUE}55`, color: "#7FA8E8", fontWeight: 700, fontSize: 12, padding: "8px 10px", borderRadius: 10, cursor: "pointer" }}>
                          📞 Llamar
                        </button>
                      )}
                      {canDispatch && (
                        <button onClick={(e) => sendDispatchWhatsapp(d, e)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "#25D366", border: "none", color: "#fff", fontWeight: 700, fontSize: 12, padding: "8px 10px", borderRadius: 10, cursor: "pointer" }}>
                          📱 Avisar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:wght@500;600&display=swap');
        @keyframes delFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes delPulseDot { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
      {/* HERO */}
      <div style={{
        background: `linear-gradient(160deg, ${INK}, #211710 60%, ${INK})`,
        borderRadius: 22, padding: "26px 28px", marginBottom: 22, position: "relative", overflow: "hidden",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)", border: `1px solid ${LINE}`,
      }}>
        <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, position: "relative" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#27AE60", animation: "delPulseDot 1.6s infinite" }} />
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: "#8FD9A8", textTransform: "uppercase" }}>Pedidos en curso</span>
            </div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 30, margin: 0, color: CREAM, letterSpacing: 0.2 }}>Delivery &amp; Para llevar</h2>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 3 }}>{RESTAURANT_NAME}</div>
          </div>
          <button onClick={onNew} style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px", border: "none", borderRadius: 12, background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", fontWeight: 800, cursor: "pointer", boxShadow: "0 8px 20px rgba(193,39,45,0.3)" }}>
            <Plus size={16} /> Nuevo pedido
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 22, position: "relative" }}>
          {[
            { label: "PEDIDOS ACTIVOS", value: activos.length, accent: GOLD },
            { label: "🛵 EN CAMINO", value: delivery.length, accent: BLUE },
            { label: "🥡 PARA LLEVAR", value: pickup.length, accent: AMBER },
            { label: "✅ LISTOS", value: listos, accent: "#27AE60" },
          ].map((s, i) => (
            <div key={i} style={{ background: "rgba(18,161,0,0.035)", border: `1px solid ${LINE}`, borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${s.accent}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: CREAM }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
      {activos.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20, alignItems: "center" }}>
          <input placeholder="🔍 Buscar por cliente..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ padding: 9, borderRadius: 9, border: `1px solid ${LINE}`, background: CARD, color: CREAM, fontSize: 13, maxWidth: 220 }} />
          <button onClick={() => setSortOldest((s) => !s)} style={{ fontSize: 12, background: CARD, border: `1px solid ${LINE}`, borderRadius: 9, padding: "9px 14px", cursor: "pointer", color: MUTED, fontWeight: 700 }}>
            {sortOldest ? "⏱ Más antiguos primero" : "🕐 Más recientes primero"}
          </button>
        </div>
      )}
      {activos.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px", color: MUTED, background: CARD, borderRadius: 20, border: `1px dashed ${LINE}` }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🛵</div>
          <p style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: CREAM, margin: 0 }}>No hay pedidos activos</p>
        </div>
      )}
      {activos.length > 0 && (
        <>
          <Section title="Delivery" icon="🛵" list={delivery} showDispatch accent={BLUE} />
          <Section title="Para llevar" icon="🥡" list={pickup} accent={AMBER} />
        </>
      )}
    </div>
  );
}
function NewDeliveryModal({ onCreate, onClose, pickupCount }) {
  const [type, setType] = useState("delivery");
  const [customer, setCustomer] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [fee, setFee] = useState("");
  const valid = type === "delivery" ? customer && address : true;
  const INK = "#F2ECD8";
  const CARD = "#FBF7EA";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CREAM = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.14)";
  function handleCreate() {
    if (type === "pickup") {
      onCreate({ type: "pickup", customer: `Para llevar #${pickupCount + 1}`, phone: "", address: "" });
    } else {
      onCreate({ type: "delivery", customer, phone, address, deliveryFee: Math.max(0, Number(fee) || 0) });
    }
  }
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16, fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&display=swap');`}</style>
      <div style={{ background: `linear-gradient(175deg, ${CARD}, ${INK})`, border: `1px solid ${LINE}`, borderRadius: 20, width: "100%", maxWidth: 380, padding: 24, boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }}>
        <h3 style={{ marginTop: 0, marginBottom: 16, fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 22, color: CREAM }}>Nuevo pedido</h3>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button onClick={() => setType("delivery")} style={{ flex: 1, padding: 12, borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, background: type === "delivery" ? `linear-gradient(135deg, ${EMBER}, ${AMBER})` : "rgba(18,161,0,0.05)", color: type === "delivery" ? "#fff" : MUTED }}>🛵 Delivery</button>
          <button onClick={() => setType("pickup")} style={{ flex: 1, padding: 12, borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, background: type === "pickup" ? `linear-gradient(135deg, ${EMBER}, ${AMBER})` : "rgba(18,161,0,0.05)", color: type === "pickup" ? "#fff" : MUTED }}>🥡 Para llevar</button>
        </div>
        {type === "delivery" ? (
          <>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: MUTED, marginBottom: 5 }}>Nombre del cliente</label>
            <input value={customer} onChange={(e) => setCustomer(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 14, boxSizing: "border-box", marginBottom: 12 }} />
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: MUTED, marginBottom: 5 }}>Teléfono (opcional, para WhatsApp/llamada)</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 8888 8888" style={{ width: "100%", padding: 10, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 14, boxSizing: "border-box", marginBottom: 12 }} />
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: MUTED, marginBottom: 5 }}>Dirección</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 14, boxSizing: "border-box" }} />
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: MUTED, margin: "12px 0 5px" }}>Costo del envío (C$) — déjalo vacío si no se cobra</label>
            <input type="number" inputMode="decimal" min="0" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Ej: 30" style={{ width: "100%", padding: 10, borderRadius: 9, border: `1px solid ${LINE}`, background: "rgba(18,161,0,0.04)", color: CREAM, fontSize: 14, boxSizing: "border-box" }} />
          </>
        ) : (
          <p style={{ fontSize: 13, color: MUTED, margin: "10px 0" }}>No se necesita ningún dato — solo confirma para crear el pedido.</p>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 11, borderRadius: 10, border: `1px solid ${LINE}`, background: "transparent", color: MUTED, cursor: "pointer", fontWeight: 700 }}>Cancelar</button>
          <button disabled={!valid} onClick={handleCreate} style={{ flex: 1, padding: 11, borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${EMBER}, ${AMBER})`, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: valid ? 1 : 0.5 }}>
            Crear
          </button>
        </div>
      </div>
    </div>
  );
}
// Barra del pedido de Delivery: costo del envío (se suma al total) y botón para imprimir el pedido
function DeliveryFeeBar({ showFee, fee, itemsTotal, onSet, canPrint, onPrint }) {
  const [txt, setTxt] = useState(fee ? String(fee) : "");
  useEffect(() => { setTxt(fee ? String(fee) : ""); }, [fee]);
  const commit = (v) => {
    const n = Math.max(0, Number(v) || 0);
    setTxt(n ? String(n) : "");
    if (n !== (Number(fee) || 0)) onSet(n);
  };
  const chip = { padding: "6px 12px", borderRadius: 999, border: `1px solid ${UI.line}`, background: "#fff", color: UI.text, fontWeight: 800, fontSize: 12, cursor: "pointer", fontFamily: "inherit" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 18px", background: UI.soft, borderBottom: `1px solid ${UI.line}`, flexShrink: 0 }}>
      {showFee ? (
        <>
          <span style={{ fontWeight: 800, fontSize: 13 }}>🛵 Costo del envío</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#fff", border: `1.5px solid ${UI.line}`, borderRadius: 12, padding: "4px 10px" }}>
            <span style={{ fontWeight: 800, color: UI.muted }}>C$</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              placeholder="0"
              value={txt}
              onChange={(e) => setTxt(e.target.value)}
              onBlur={() => commit(txt)}
              onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }}
              style={{ width: 78, border: "none", outline: "none", fontSize: 16, fontWeight: 800, background: "transparent", fontFamily: "inherit", boxShadow: "none" }}
            />
          </div>
          {[20, 30, 50].map((v) => <button key={v} onClick={() => commit(v)} style={chip}>C$ {v}</button>)}
          <button onClick={() => commit(0)} style={{ ...chip, color: UI.muted }}>Sin envío</button>
        </>
      ) : (
        <span style={{ fontWeight: 800, fontSize: 13 }}>🥡 Para llevar</span>
      )}
      <button
        onClick={onPrint}
        disabled={!canPrint}
        title={canPrint ? "Imprimir el pedido" : "Agrega productos para poder imprimir"}
        style={{ ...chip, marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, background: canPrint ? UI.green : UI.soft, color: canPrint ? "#fff" : UI.muted, border: "none", opacity: canPrint ? 1 : 0.6 }}
      >
        <Printer size={14} /> Imprimir pedido
      </button>
      {showFee && <span style={{ fontSize: 12.5, fontWeight: 800 }}>Total con envío: {money(itemsTotal + (Number(fee) || 0))}</span>}
    </div>
  );
}
function ClientesView({ salesLog }) {
  const [expanded, setExpanded] = useState(null);
  const customers = useMemo(() => {
    const map = {};
    salesLog.filter((s) => s.kind === "delivery" && s.ref).forEach((s) => {
      const key = s.ref;
      if (!map[key]) map[key] = { name: s.ref, orders: [], total: 0 };
      map[key].orders.push(s);
      map[key].total += s.total;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [salesLog]);
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>👥 Historial de Clientes</h2>
      <p style={{ fontSize: 12, color: "#8a7a63", marginTop: 0, marginBottom: 16 }}>
        Agrupa automáticamente los pedidos de Delivery y Para llevar por nombre de cliente, con lo que ha comprado cada vez.
      </p>
      {customers.length === 0 && (
        <div style={{ textAlign: "center", padding: "50px 20px", color: "#8a7a63" }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>👥</div>
          <p>Aún no hay pedidos de delivery o para llevar registrados.</p>
        </div>
      )}
      <div style={{ display: "grid", gap: 10 }}>
        {customers.map((c) => {
          const isOpen = expanded === c.name;
          return (
            <div key={c.name} style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, overflow: "hidden", boxShadow: "0 3px 8px rgba(0,0,0,0.06)" }}>
              <button
                onClick={() => setExpanded(isOpen ? null : c.name)}
                style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: 14, border: "none", background: "none", cursor: "pointer", textAlign: "left" }}
              >
                <div style={{ width: 40, height: 40, borderRadius: "50%", background: avatarColor(c.name), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                  {initials(c.name)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: "#8a7a63" }}>{c.orders.length} pedido{c.orders.length !== 1 ? "s" : ""}</div>
                </div>
                <div style={{ fontWeight: 800, color: "#D1453A", fontSize: 15 }}>{money(c.total)}</div>
              </button>
              {isOpen && (
                <div style={{ padding: "0 14px 14px", borderTop: "1px solid #F0E8D8" }}>
                  {c.orders.slice().reverse().map((o) => (
                    <div key={o.id} style={{ padding: "10px 0", borderBottom: "1px solid #F5EEE0", fontSize: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700 }}>{new Date(o.time).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric" })}</span>
                        <span style={{ fontWeight: 800 }}>{money(o.total)}</span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 16, color: "#8a7a63" }}>
                        {o.items.map((it) => <li key={it.menuId}>{it.qty}x {it.name}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
function PromoView({ promotions, onAdd, onDelete }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  return (
    <div>
      <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Promociones</h2>
      <p style={{ fontSize: 12, color: "#8a7a63", marginTop: 0 }}>Agrega ofertas o combos temporales — aparecen en una pestaña extra al armar pedidos, sin tocar el menú fijo.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
        <input placeholder="Nombre de la promoción (ej: Combo Familiar)" value={name} onChange={(e) => setName(e.target.value)} style={{ ...inp, maxWidth: 260 }} />
        <input placeholder="Precio" type="number" value={price} onChange={(e) => setPrice(e.target.value)} style={{ ...inp, maxWidth: 120 }} />
        <button
          disabled={!name || !price}
          onClick={() => { onAdd({ name, price: Number(price) }); setName(""); setPrice(""); }}
          style={{ padding: "0 16px", border: "none", borderRadius: 6, background: "#D1453A", color: "#fff", fontWeight: 700, cursor: "pointer", opacity: name && price ? 1 : 0.5 }}
        >
          Agregar promoción
        </button>
      </div>
      {promotions.length === 0 && <p style={{ color: "#8a7a63" }}>No hay promociones activas por ahora.</p>}
      {promotions.map((p) => (
        <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", marginBottom: 8, background: "#fff", border: "1px solid #F0997B", borderRadius: 8 }}>
          <span style={{ fontWeight: 700 }}>🏷️ {p.name}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontWeight: 700, color: "#D1453A" }}>{money(p.price)}</span>
            <button onClick={() => onDelete(p.id)} style={{ background: "none", border: "none", color: "#8a7a63", cursor: "pointer" }}><X size={18} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}
function MenuBoardView({ promotions, menuItems, menuCats, kiosk, tvShowPromos, onManage }) {
  const activeItems = menuItems.filter((m) => m.active !== false);
  const catsWithItems = menuCats.filter((c) => c.tvHidden !== true && activeItems.some((m) => m.cat === c.name));
  const GOLD = "#12A100";
  const CREAM = "#F7F0E4";
  const INK = "#0A0806";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const tickerMsgs = ["HECHO AL MOMENTO", "PÍDELO PICANTE", "DELIVERY DISPONIBLE", "MASATEPE · MASAYA", "SABOR CASERO DE VERDAD"];
  const itemsWithPhotos = activeItems.filter((m) => m.photoUrl && m.tvSpotlightHidden !== true);
  const slides = [];
  catsWithItems.forEach((cat) => {
    const mode = cat.tvMode || "ambos";
    if (mode !== "video") slides.push({ type: "cat", cat });
    if (mode !== "lista") itemsWithPhotos.filter((m) => m.cat === cat.name).forEach((m) => slides.push({ type: "spotlight", item: m, cat }));
  });
  if (promotions && promotions.length > 0 && tvShowPromos !== false) slides.push({ type: "promo" });
  const SLIDE_SECONDS = 9;
  const [slide, setSlide] = useState(0);
  const [tick, setTick] = useState(0);
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    if (slides.length <= 1) return;
    const iv = setInterval(() => { setSlide((s) => (s + 1) % slides.length); setTick(0); }, SLIDE_SECONDS * 1000);
    return () => clearInterval(iv);
  }, [slides.length]);
  useEffect(() => {
    const iv = setInterval(() => setTick((t) => Math.min(100, t + (100 / (SLIDE_SECONDS * 10)))), 100);
    return () => clearInterval(iv);
  }, [slide]);
  useEffect(() => {
    const iv = setInterval(() => setClock(new Date()), 1000 * 15);
    return () => clearInterval(iv);
  }, []);
  const current = slides[Math.min(slide, slides.length - 1)] || null;
  const c = current && current.type === "cat" ? current.cat : null;
  const isPromoSlide = current && current.type === "promo";
  const isSpotlightSlide = current && current.type === "spotlight";
  const spotlightItem = isSpotlightSlide ? current.item : null;
  const spotlightCat = isSpotlightSlide ? current.cat : null;
  const KB_VARIANTS = ["mbKB1", "mbKB2", "mbKB3", "mbKB4"];
  const spotlightVariant = isSpotlightSlide
    ? KB_VARIANTS[String(spotlightItem.id).split("").reduce((a, ch) => a + ch.charCodeAt(0), 0) % KB_VARIANTS.length]
    : "mbKB1";
  const ENTER_VARIANTS = ["mbSlideEnter", "mbEnterSlideRight", "mbEnterZoomCenter", "mbEnterSlideLeft", "mbEnterWipeDown", "mbEnterRise"];
  const enterVariant = ENTER_VARIANTS[slide % ENTER_VARIANTS.length];
  const accent = (c || spotlightCat) ? avatarColor((c || spotlightCat).name) : GOLD;
  const items = c ? activeItems.filter((m) => m.cat === c.name) : [];
  return (
    <div style={{
      background: INK,
      borderRadius: kiosk ? 0 : 16,
      height: "100%", width: "100%",
      display: "flex", flexDirection: "column",
      overflow: "hidden", boxSizing: "border-box",
      fontFamily: "'Plus Jakarta Sans', Arial, sans-serif",
      position: "relative",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap');
        @keyframes mbBgFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes mbKickerIn { from { opacity: 0; letter-spacing: 8px; } to { opacity: 1; letter-spacing: 4px; } }
        @keyframes mbTitleIn { from { opacity: 0; transform: translateY(24px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes mbRuleIn { from { width: 0; opacity: 0; } to { width: var(--rule-w, 90px); opacity: 1; } }
        @keyframes mbRowIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes mbWatermarkDrift { 0% { transform: translate(0,0) rotate(-6deg) scale(1); } 100% { transform: translate(-1.5%,-1%) rotate(-4deg) scale(1.03); } }
        @keyframes mbCardIn { from { opacity: 0; transform: translateY(18px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes mbTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes mbPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }
        @keyframes mbShine { 0% { background-position: -150% 0; } 100% { background-position: 250% 0; } }
        @keyframes mbBadgeGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(18,161,0,0.4), 0 0 22px 2px rgba(18,161,0,0.15); } 50% { box-shadow: 0 0 0 10px rgba(18,161,0,0), 0 0 30px 6px rgba(18,161,0,0.3); } }
        @keyframes mbTitleShimmer { 0% { background-position: -120% 0; } 100% { background-position: 220% 0; } }
        @keyframes mbScanline { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
        @keyframes mbCornerGlow { 0%,100% { opacity: 0.35; } 50% { opacity: 0.85; } }
        @keyframes mbSweep { 0% { left: -30%; } 100% { left: 130%; } }
        @keyframes mbKenBurns { 0% { transform: scale(1.04) translate(0%, 0%); } 50% { transform: scale(1.1) translate(-1%, -0.7%); } 100% { transform: scale(1.06) translate(0.7%, 0.4%); } }
        @keyframes mbKB1 { 0% { transform: scale(1.03) translate(0%, 0%); } 50% { transform: scale(1.1) translate(-1.1%, -0.5%); } 100% { transform: scale(1.06) translate(0.6%, 0.3%); } }
        @keyframes mbKB2 { 0% { transform: scale(1.1) translate(0.8%, 0.4%); } 50% { transform: scale(1.04) translate(-0.6%, -0.4%); } 100% { transform: scale(1.08) translate(0%, 0.2%); } }
        @keyframes mbKB3 { 0% { transform: scale(1.05) translate(-1%, 0.3%); } 50% { transform: scale(1.11) translate(0.8%, -0.5%); } 100% { transform: scale(1.06) translate(-0.4%, 0.4%); } }
        @keyframes mbKB4 { 0% { transform: scale(1.1) translate(0.7%, -0.5%); } 50% { transform: scale(1.04) translate(-0.7%, 0.4%); } 100% { transform: scale(1.08) translate(-0.2%, -0.2%); } }
        @keyframes mbSpotIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes mbSparkle { 0%,100% { opacity: 0; transform: translateY(0) scale(0.6); } 50% { opacity: 1; transform: translateY(-14px) scale(1); } }
        @keyframes mbNameReveal { 0% { opacity: 0; transform: translateY(38px) scale(0.92); } 65% { opacity: 1; transform: translateY(-4px) scale(1.015); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes mbTextShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes mbPricePop { 0% { opacity: 0; transform: scale(0.3) rotate(-6deg); } 55% { opacity: 1; transform: scale(1.14) rotate(2deg); } 78% { transform: scale(0.96) rotate(-1deg); } 100% { opacity: 1; transform: scale(1) rotate(0deg); } }
        @keyframes mbRingSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes mbRibbonIn { 0% { opacity: 0; transform: translateX(-40px) rotate(-8deg); } 100% { opacity: 1; transform: translateX(0) rotate(0deg); } }
        @keyframes mbBracketIn { from { opacity: 0; } to { opacity: 0.85; } }
        @keyframes mbVignettePulse { 0%,100% { opacity: 0.85; } 50% { opacity: 1; } }
        @keyframes mbKickerSlide { from { opacity: 0; transform: translateX(-16px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes mbBadgeShine { 0% { transform: translateX(-120%) skewX(-18deg); } 100% { transform: translateX(220%) skewX(-18deg); } }
        @keyframes mbOrbFloat1 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(3%, -4%) scale(1.08); } }
        @keyframes mbOrbFloat2 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-4%, 3%) scale(1.06); } }
        @keyframes mbChipIn { from { opacity: 0; transform: translateY(14px) scale(0.94); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes mbPillIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes mbSlideEnter { 0% { opacity: 0; transform: translateY(18px) scale(0.98); filter: blur(8px); } 100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); } }
        @keyframes mbEnterSlideRight { 0% { opacity: 0; transform: translateX(70px) scale(0.99); filter: blur(4px); } 100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); } }
        @keyframes mbEnterSlideLeft { 0% { opacity: 0; transform: translateX(-70px) scale(0.99); filter: blur(4px); } 100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); } }
        @keyframes mbEnterZoomCenter { 0% { opacity: 0; transform: scale(0.88); filter: blur(6px); } 100% { opacity: 1; transform: scale(1); filter: blur(0); } }
        @keyframes mbEnterWipeDown { 0% { clip-path: inset(0 0 100% 0); opacity: 0.4; } 55% { opacity: 1; } 100% { clip-path: inset(0 0 0% 0); opacity: 1; } }
        @keyframes mbEnterRise { 0% { opacity: 0; transform: translateY(48px); filter: blur(5px); } 100% { opacity: 1; transform: translateY(0); filter: blur(0); } }
      `}</style>
      {/* Rejilla tecnológica de fondo */}
      <div style={{
        position: "absolute", inset: 0, zIndex: 0, opacity: 0.05, pointerEvents: "none",
        backgroundImage: "linear-gradient(rgba(18,161,0,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(18,161,0,0.6) 1px, transparent 1px)",
        backgroundSize: "42px 42px",
      }} />
      {/* Orbes de degradado flotantes — look moderno tipo glass 2026 */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", width: "42vw", height: "42vw", borderRadius: "50%", top: "-14%", left: "-8%", background: `radial-gradient(circle, ${accent}2E, transparent 70%)`, filter: "blur(40px)", animation: "mbOrbFloat1 14s ease-in-out infinite" }} />
        <div style={{ position: "absolute", width: "36vw", height: "36vw", borderRadius: "50%", bottom: "-16%", right: "-6%", background: `radial-gradient(circle, ${GOLD}22, transparent 70%)`, filter: "blur(40px)", animation: "mbOrbFloat2 17s ease-in-out infinite" }} />
      </div>
      {/* Barrido de luz superior */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, zIndex: 3, overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: 0, width: "30%", height: "100%", background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, animation: "mbSweep 6s ease-in-out infinite" }} />
      </div>
      {/* Fondo ambientado con el color de la categoría actual */}
      <div key={"bg" + slide} style={{
        position: "absolute", inset: 0, zIndex: 0, animation: "mbBgFade 0.9s ease",
        background: `radial-gradient(ellipse 90% 60% at 50% 0%, ${accent}38, transparent 65%), radial-gradient(ellipse 70% 50% at 100% 100%, ${accent}1E, transparent 60%), ${INK}`,
      }} />
      {/* Marca de agua grande del ícono de la categoría */}
      {c && (
        <div key={"wm" + slide} style={{
          position: "absolute", right: "-6%", top: "8%", fontSize: "min(46vh, 40vw)", opacity: 0.045, zIndex: 0,
          animation: "mbWatermarkDrift 9s ease-in-out infinite alternate, mbBgFade 1s ease",
          filter: "grayscale(1) brightness(2)",
        }}>{c.icon}</div>
      )}
      {/* Barra superior — panel de vidrio moderno */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "clamp(14px, 2vh, 22px) clamp(24px, 3.2vw, 48px) clamp(6px, 1vh, 10px)", flexShrink: 0, position: "relative", zIndex: 2 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 12, background: "rgba(18,161,0,0.04)", backdropFilter: "blur(10px)",
          border: "1px solid rgba(18,161,0,0.08)", borderRadius: 30, padding: "clamp(6px,0.9vh,10px) clamp(14px,1.8vw,20px)",
          animation: "mbPillIn 0.5s ease both",
        }}>
          <span style={{ fontSize: "clamp(19px, 2vw, 27px)" }}>🍔🍗</span>
          <div>
            <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "clamp(14px, 1.5vw, 20px)", color: CREAM, letterSpacing: 0.2 }}>{RESTAURANT_NAME}</div>
            <div style={{ fontSize: "clamp(7.5px, 0.7vw, 9.5px)", color: "#8A7A62", letterSpacing: 2.5, fontWeight: 700 }}>MASATEPE · MASAYA · NICARAGUA</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 14, background: "rgba(18,161,0,0.04)", backdropFilter: "blur(10px)",
            border: "1px solid rgba(18,161,0,0.08)", borderRadius: 30, padding: "clamp(6px,0.9vh,10px) clamp(14px,1.8vw,20px)",
            animation: "mbPillIn 0.5s ease 0.08s both",
          }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Anton', sans-serif", fontSize: "clamp(15px, 1.5vw, 20px)", color: GOLD, letterSpacing: 1, lineHeight: 1 }}>
                {clock.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}
              </div>
              <div style={{ fontSize: "clamp(7px, 0.65vw, 9px)", color: "#8A7A62", letterSpacing: 1, textTransform: "capitalize" }}>
                {clock.toLocaleDateString("es-NI", { weekday: "short", day: "numeric", month: "short" })}
              </div>
            </div>
            <div style={{ width: 1, height: 22, background: "rgba(18,161,0,0.1)" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#27AE60", animation: "mbPulse 1.6s infinite" }} />
              <span style={{ fontSize: "clamp(8px, 0.72vw, 10px)", color: "#7FCB93", fontWeight: 700, letterSpacing: 1.5 }}>EN VIVO</span>
            </div>
          </div>
          {!kiosk && onManage && (
            <button
              onClick={onManage}
              title="Editar qué se muestra en el Menú TV"
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", width: "clamp(28px,2.4vw,34px)", height: "clamp(28px,2.4vw,34px)",
                borderRadius: "50%", border: `1px solid ${GOLD}55`, background: "rgba(18,161,0,0.08)", color: GOLD, cursor: "pointer", fontSize: "clamp(13px,1.2vw,16px)",
              }}
            >⚙️</button>
          )}
        </div>
      </div>
      {/* Contenido principal con marco tipo HUD */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(10px,1.6vh,18px) clamp(24px, 4vw, 64px)", position: "relative", zIndex: 2 }}>
        {/* Esquinas estilo HUD */}
        {[["top","left"],["top","right"],["bottom","left"],["bottom","right"]].map(([v, h], i) => (
          <div key={i} style={{
            position: "absolute", [v]: "clamp(4px,0.8vh,10px)", [h]: "clamp(10px,1.6vw,26px)",
            width: "clamp(18px,2vw,30px)", height: "clamp(18px,2vh,30px)",
            borderTop: v === "top" ? `2px solid ${accent}` : "none",
            borderBottom: v === "bottom" ? `2px solid ${accent}` : "none",
            borderLeft: h === "left" ? `2px solid ${accent}` : "none",
            borderRight: h === "right" ? `2px solid ${accent}` : "none",
            opacity: 0.5, animation: "mbCornerGlow 3s ease-in-out infinite", pointerEvents: "none", zIndex: 1,
          }} />
        ))}
        <div key={"slide-wrap" + slide} style={{ animation: `${enterVariant} 0.65s cubic-bezier(0.22,1,0.36,1) both`, height: isSpotlightSlide ? "100%" : "auto" }}>
        {isSpotlightSlide ? (
          <div key={"spot" + slide} style={{ position: "relative", height: "100%", width: "100%", borderRadius: "clamp(14px,1.6vw,22px)", overflow: "hidden", boxShadow: `0 24px 60px ${accent}40` }}>
            <img
              src={spotlightItem.photoUrl}
              alt={spotlightItem.name}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", animation: `${spotlightVariant} ${SLIDE_SECONDS + 1}s ease-in-out both`, transformOrigin: "center center" }}
            />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(10,8,6,0.10) 20%, rgba(10,8,6,0.5) 60%, rgba(10,8,6,0.94) 100%)", animation: "mbVignettePulse 5s ease-in-out infinite" }} />
            <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 clamp(40px,8vw,120px) rgba(0,0,0,0.55)", pointerEvents: "none" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, transparent 42%, rgba(18,161,0,0.08) 50%, transparent 58%)", backgroundSize: "260% 100%", animation: "mbShine 5.5s linear infinite" }} />
            {/* Marco de esquinas doradas estilo "toma destacada" */}
            {[["top","left"],["top","right"],["bottom","left"],["bottom","right"]].map(([v, h], i) => (
              <div key={i} style={{
                position: "absolute", [v]: "clamp(12px,1.6vh,22px)", [h]: "clamp(12px,1.8vw,26px)",
                width: "clamp(22px,2.6vw,38px)", height: "clamp(22px,2.6vh,38px)",
                borderTop: v === "top" ? `2px solid ${GOLD}` : "none",
                borderBottom: v === "bottom" ? `2px solid ${GOLD}` : "none",
                borderLeft: h === "left" ? `2px solid ${GOLD}` : "none",
                borderRight: h === "right" ? `2px solid ${GOLD}` : "none",
                animation: "mbBracketIn 0.8s ease 0.2s both", pointerEvents: "none",
              }} />
            ))}
            {/* Listón "Recomendado" */}
            <div style={{
              position: "absolute", top: "clamp(16px,2.4vh,28px)", left: "clamp(16px,2.6vw,32px)",
              display: "flex", alignItems: "center", gap: 7, background: "linear-gradient(120deg, #7A1216, #D1453A)",
              padding: "clamp(5px,0.8vh,8px) clamp(12px,1.6vw,18px) clamp(5px,0.8vh,8px) clamp(10px,1.4vw,14px)",
              borderRadius: "3px 12px 12px 3px", boxShadow: "0 8px 18px rgba(0,0,0,0.4)",
              animation: "mbRibbonIn 0.6s ease 0.1s both",
            }}>
              <span style={{ fontSize: "clamp(11px,1.1vw,15px)" }}>⭐</span>
              <span style={{ fontSize: "clamp(9px,0.8vw,11.5px)", fontWeight: 800, color: "#fff", letterSpacing: 2 }}>RECOMENDADO</span>
            </div>
            {/* Sello de la casa, esquina superior derecha */}
            <div style={{
              position: "absolute", top: "clamp(16px,2.4vh,28px)", right: "clamp(16px,2.6vw,32px)",
              display: "flex", alignItems: "center", gap: 6, background: "rgba(10,8,6,0.45)", backdropFilter: "blur(4px)",
              border: `1px solid ${GOLD}55`, borderRadius: 20, padding: "clamp(5px,0.7vh,7px) clamp(10px,1.4vw,14px)",
              animation: "mbBracketIn 0.8s ease 0.3s both",
            }}>
              <span style={{ fontSize: "clamp(10px,1vw,13px)" }}>🔥</span>
              <span style={{ fontSize: "clamp(8px,0.72vw,10px)", fontWeight: 800, color: GOLD, letterSpacing: 1.5 }}>SABOR DE LO NUESTRO</span>
            </div>
            <div style={{ position: "absolute", left: "clamp(20px,4vw,56px)", right: "clamp(20px,4vw,56px)", bottom: "clamp(22px,3.6vh,46px)" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: "clamp(9px, 0.85vw, 12px)", fontWeight: 800, color: GOLD, letterSpacing: 3.5, marginBottom: 10, animation: "mbKickerSlide 0.6s ease 0.25s both" }}>
                <span style={{ fontSize: "clamp(14px, 1.4vw, 19px)" }}>{spotlightCat.icon}</span> ESPECIALIDAD DE LA CASA
              </div>
              <div style={{
                fontFamily: "'Anton', sans-serif", fontSize: "clamp(30px, 4.8vw, 66px)", letterSpacing: 0.5, textTransform: "uppercase", lineHeight: 1.02,
                animation: "mbNameReveal 0.75s cubic-bezier(0.22,1,0.36,1) 0.15s both",
                backgroundImage: `linear-gradient(100deg, ${CREAM} 25%, ${GOLD} 50%, ${CREAM} 75%)`, backgroundSize: "250% 100%",
                WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
                filter: "drop-shadow(0 6px 22px rgba(0,0,0,0.6))",
                animationName: "mbNameReveal, mbTextShimmer", animationDuration: "0.75s, 6s", animationTimingFunction: "cubic-bezier(0.22,1,0.36,1), linear",
                animationDelay: "0.15s, 1s", animationIterationCount: "1, infinite", animationFillMode: "both, none",
              }}>
                {spotlightItem.name}
              </div>
              <div style={{ position: "relative", display: "inline-block", marginTop: 16, animation: "mbPricePop 0.7s cubic-bezier(0.34,1.56,0.64,1) 0.55s both" }}>
                <div style={{
                  position: "relative", overflow: "hidden", fontFamily: "'Anton', sans-serif", fontSize: "clamp(18px, 2.2vw, 28px)", color: "#fff",
                  background: `linear-gradient(135deg, ${AMBER}, ${EMBER})`, padding: "clamp(8px,1vh,12px) clamp(20px,2.4vw,30px)", borderRadius: 14,
                  boxShadow: `0 10px 26px rgba(0,0,0,0.4), 0 0 0 1px ${GOLD}66`,
                }}>
                  {money(spotlightItem.price)}
                  <div style={{ position: "absolute", top: 0, left: 0, width: "40%", height: "100%", background: "linear-gradient(100deg, transparent, rgba(18,161,0,0.5), transparent)", animation: "mbBadgeShine 3s ease-in-out infinite" }} />
                </div>
              </div>
            </div>
            {[["18%", "10%"], ["30%", "78%"], ["66%", "16%"]].map(([top, left], i) => (
              <span key={i} style={{ position: "absolute", top, left, fontSize: "clamp(10px,1.1vw,16px)", color: GOLD, animation: `mbSparkle ${2.8 + i * 0.5}s ease-in-out ${i * 0.6}s infinite` }}>✦</span>
            ))}
          </div>
        ) : isPromoSlide ? (
          <div key="promo-slide">
            <div style={{ textAlign: "center", marginBottom: "clamp(18px, 3vh, 36px)" }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 8, fontSize: "clamp(9px, 0.85vw, 12px)", fontWeight: 800, color: GOLD, letterSpacing: 3,
                background: "rgba(18,161,0,0.1)", border: "1px solid rgba(18,161,0,0.25)", borderRadius: 30, padding: "clamp(5px,0.7vh,7px) clamp(14px,1.6vw,18px)",
                animation: "mbPillIn 0.55s ease both",
              }}>🏷️ OFERTAS ESPECIALES</div>
              <div style={{
                fontFamily: "'Anton', sans-serif", fontSize: "clamp(28px, 4.2vw, 58px)", letterSpacing: 1, textTransform: "uppercase", lineHeight: 1.02, marginTop: 10,
                animation: "mbTitleIn 0.6s ease 0.08s both",
                backgroundImage: `linear-gradient(100deg, ${CREAM} 30%, ${GOLD} 45%, ${CREAM} 60%)`, backgroundSize: "250% 100%",
                WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
                animationName: "mbTitleIn, mbTitleShimmer", animationDuration: "0.6s, 4s", animationTimingFunction: "ease, linear", animationIterationCount: "1, infinite", animationFillMode: "both, none", animationDelay: "0.08s, 0.6s",
              }}>
                Combos <span style={{ WebkitTextFillColor: EMBER, color: EMBER }}>de Hoy</span>
              </div>
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: promotions.length > 3 ? "repeat(2, 1fr)" : "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "clamp(12px, 1.8vw, 20px)",
              maxWidth: 1080, margin: "0 auto", width: "100%",
            }}>
              {promotions.map((p, i) => (
                <div key={p.id} style={{
                  position: "relative", overflow: "hidden",
                  background: "linear-gradient(155deg, rgba(38,32,25,0.92), rgba(14,11,8,0.92))",
                  backdropFilter: "blur(6px)",
                  border: `1px solid ${GOLD}33`, borderRadius: 18,
                  padding: "clamp(16px, 2.1vh, 22px) clamp(18px, 2.2vw, 26px)",
                  animation: `mbCardIn 0.5s ease ${0.15 + i * 0.08}s both`,
                  boxShadow: `0 16px 34px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(18,161,0,0.04)`,
                }}>
                  <div style={{
                    position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none",
                    background: "linear-gradient(100deg, transparent 40%, rgba(18,161,0,0.07) 50%, transparent 60%)",
                    backgroundSize: "250% 100%", animation: "mbShine 5s linear infinite",
                  }} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, position: "relative" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        display: "inline-block", fontSize: "clamp(8.5px, 0.78vw, 10.5px)", fontWeight: 800, letterSpacing: 1.5,
                        color: "#FF9A8B", background: "rgba(193,39,45,0.18)", padding: "3px 11px", borderRadius: 20, marginBottom: 10,
                      }}>COMBO ESPECIAL</div>
                      <div style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: "clamp(16px, 1.9vw, 23px)", color: CREAM, lineHeight: 1.25 }}>{p.name}</div>
                    </div>
                    <div style={{
                      flexShrink: 0, textAlign: "center", background: `linear-gradient(160deg, ${AMBER}, ${EMBER})`,
                      borderRadius: 14, padding: "clamp(9px, 1.1vh, 12px) clamp(13px, 1.4vw, 18px)",
                      animation: "mbBadgeGlow 2.4s infinite",
                    }}>
                      <div style={{ fontFamily: "'Anton', sans-serif", fontSize: "clamp(16px, 1.9vw, 24px)", color: "#fff", lineHeight: 1 }}>{money(p.price)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : c && (
          <div key={c.name}>
            <div style={{ textAlign: "center", marginBottom: "clamp(18px, 3.1vh, 38px)" }}>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 9, fontSize: "clamp(9px, 0.85vw, 12px)", fontWeight: 800, color: accent, letterSpacing: 3,
                background: `${accent}14`, border: `1px solid ${accent}33`, borderRadius: 30, padding: "clamp(5px,0.7vh,7px) clamp(14px,1.6vw,18px)",
                animation: "mbPillIn 0.55s ease both",
              }}>
                <span style={{ fontSize: "clamp(15px, 1.5vw, 20px)" }}>{c.icon}</span> CATEGORÍA DESTACADA
              </div>
              <div style={{
                fontFamily: "'Anton', sans-serif", fontSize: "clamp(30px, 4.6vw, 64px)", letterSpacing: 1, textTransform: "uppercase", lineHeight: 1.02, marginTop: 10,
                backgroundImage: `linear-gradient(100deg, ${CREAM} 30%, ${GOLD} 45%, ${CREAM} 60%)`, backgroundSize: "250% 100%",
                WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
                animationName: "mbTitleIn, mbTitleShimmer", animationDuration: "0.6s, 4.5s", animationTimingFunction: "ease, linear", animationIterationCount: "1, infinite", animationFillMode: "both, none", animationDelay: "0.08s, 0.6s",
                filter: `drop-shadow(0 4px 20px ${accent}55)`,
              }}>
                {c.name}
              </div>
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: `repeat(auto-fit, minmax(${items.length > 6 ? 250 : 300}px, 1fr))`,
              gap: "clamp(10px, 1.3vw, 16px)",
              maxWidth: 1180,
              margin: "0 auto", width: "100%",
            }}>
              {items.map((m, i) => (
                <div key={m.id} style={{
                  position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                  padding: "clamp(12px, 1.7vh, 17px) clamp(14px,1.6vw,18px)",
                  background: "rgba(18,161,0,0.035)", backdropFilter: "blur(8px)",
                  border: "1px solid rgba(18,161,0,0.08)", borderRadius: 14,
                  animation: `mbChipIn 0.5s cubic-bezier(0.22,1,0.36,1) ${0.18 + i * 0.05}s both`,
                }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: `linear-gradient(180deg, ${accent}, transparent)` }} />
                  <span style={{
                    fontFamily: "'Fraunces', serif", fontWeight: 500, fontSize: "clamp(14.5px, 1.55vw, 19px)", color: CREAM,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1,
                  }}>{m.name}</span>
                  <span style={{
                    fontFamily: "'Anton', sans-serif", fontSize: "clamp(13.5px, 1.45vw, 18px)", color: GOLD, whiteSpace: "nowrap", flexShrink: 0,
                    padding: "3px 11px", borderRadius: 8, background: "rgba(18,161,0,0.08)", border: "1px solid rgba(18,161,0,0.18)",
                  }}>{money(m.price)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>
      <div style={{ padding: "clamp(9px, 1.4vh, 16px) clamp(24px, 3.2vw, 48px) clamp(5px, 0.9vh, 9px)", flexShrink: 0, position: "relative", zIndex: 2 }}>
        <div style={{
          display: "flex", gap: 7, maxWidth: 640, margin: "0 auto",
          background: "rgba(18,161,0,0.04)", backdropFilter: "blur(8px)", border: "1px solid rgba(18,161,0,0.07)",
          borderRadius: 20, padding: "8px 12px",
        }}>
          {slides.map((sl, i) => (
            <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: "rgba(18,161,0,0.10)", overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 4, background: sl.type === "promo" ? `linear-gradient(90deg, ${EMBER}, ${AMBER})` : `linear-gradient(90deg, ${GOLD}, #FFE3A0)`,
                width: i < slide ? "100%" : i === slide ? `${tick}%` : "0%",
                transition: i === slide ? "none" : "width 0.3s ease",
                boxShadow: i === slide ? `0 0 10px ${sl.type === "promo" ? EMBER : GOLD}` : "none",
              }} />
            </div>
          ))}
        </div>
      </div>
      {/* Ticker inferior */}
      <div style={{ borderTop: "1px solid rgba(18,161,0,0.12)", background: "rgba(0,0,0,0.45)", padding: "clamp(6px, 1vh, 11px) 0", overflow: "hidden", flexShrink: 0, width: "100%", boxSizing: "border-box", position: "relative", zIndex: 2 }}>
        <div style={{ display: "flex", width: "max-content", animation: "mbTicker 24s linear infinite" }}>
          {[...tickerMsgs, ...tickerMsgs, ...tickerMsgs].map((msg, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: "clamp(16px, 2vw, 34px)", fontSize: "clamp(9.5px, 0.9vw, 12.5px)", color: "#8A7A62", letterSpacing: 2.5, fontWeight: 700, paddingRight: "clamp(16px, 2vw, 34px)", whiteSpace: "nowrap" }}>
              {msg} <span style={{ color: GOLD }}>◆</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
function HistorialView({ salesLog, expensesLog, payments, onDeleteSale, onDeleteExpense }) {
  const localDay = (iso) => { const dt = new Date(iso); return new Date(dt - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const [expDay, setExpDay] = useState(() => localDay(new Date().toISOString()));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [expandedSale, setExpandedSale] = useState(null);
  const [quincenaMonth, setQuincenaMonth] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 7);
  });
  const inRange = (isoTime) => {
    const t = isoTime.slice(0, 10);
    if (from && t < from) return false;
    if (to && t > to) return false;
    return true;
  };
  const filteredSales = salesLog.filter((s) => inRange(s.time)).slice().reverse();
  const filteredExpenses = expensesLog.filter((e) => inRange(e.time)).slice().reverse();
  const totalIncome = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalSpent = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  // Deliverys (sin "para llevar") y lo que se cobró de envío
  const isDeliverySale = (x) => x.kind === "delivery" && x.dType !== "pickup" && !String(x.ref || "").startsWith("Para llevar");
  const feeOf = (x) => (x.deliveryFee != null ? Number(x.deliveryFee) : (x.items || []).filter((i) => i.isFee).reduce((sum, i) => sum + i.price * i.qty, 0));
  const deliverySales = filteredSales.filter(isDeliverySale);
  const deliveryFeesTotal = deliverySales.reduce((sum, x) => sum + feeOf(x), 0);
  const deliveryTotalSold = deliverySales.reduce((sum, x) => sum + x.total, 0);
  // Gastos de un día (hora local)
  const dayExpenses = expensesLog.filter((e) => localDay(e.time) === expDay).slice().sort((a, b) => new Date(b.time) - new Date(a.time));
  const dayExpensesTotal = dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const dayByCat = {};
  dayExpenses.forEach((e) => { const k = e.category || "Otro"; dayByCat[k] = (dayByCat[k] || 0) + Number(e.amount); });
  const todayLocal = localDay(new Date().toISOString());
  const yesterdayLocal = localDay(new Date(Date.now() - 86400000).toISOString());
  const [qYear, qMonth] = quincenaMonth.split("-").map(Number);
  const lastDay = new Date(qYear, qMonth, 0).getDate();
  function sumInDayRange(list, dayStart, dayEnd, key) {
    return (list || [])
      .filter((x) => {
        const t = new Date(x.time);
        if (t.getFullYear() !== qYear || t.getMonth() !== qMonth - 1) return false;
        const day = t.getDate();
        return day >= dayStart && day <= dayEnd;
      })
      .reduce((sum, x) => sum + Number(key === "sale" ? x.total : (key === "pay" ? x.amount : x.amount)), 0);
  }
  function sumExpenseCatInRange(dayStart, dayEnd, catId) {
    return expensesLog
      .filter((e) => {
        const t = new Date(e.time);
        if (t.getFullYear() !== qYear || t.getMonth() !== qMonth - 1) return false;
        const day = t.getDate();
        return day >= dayStart && day <= dayEnd && (e.category || "Otro") === catId;
      })
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }
  const q1Sold = sumInDayRange(salesLog, 1, 15, "sale");
  const q1Spent = sumInDayRange(expensesLog, 1, 15, "exp");
  const q1Payroll = sumInDayRange(payments, 1, 15, "pay");
  const q1Luz = sumExpenseCatInRange(1, 15, "Luz");
  const q1Agua = sumExpenseCatInRange(1, 15, "Agua");
  const q2Sold = sumInDayRange(salesLog, 16, lastDay, "sale");
  const q2Spent = sumInDayRange(expensesLog, 16, lastDay, "exp");
  const q2Payroll = sumInDayRange(payments, 16, lastDay, "pay");
  const q2Luz = sumExpenseCatInRange(16, lastDay, "Luz");
  const q2Agua = sumExpenseCatInRange(16, lastDay, "Agua");
  const monthLabel = new Date(qYear, qMonth - 1, 1).toLocaleDateString("es-NI", { month: "long", year: "numeric" });
  const monthSalesAll = salesLog.filter((s) => { const t = new Date(s.time); return t.getFullYear() === qYear && t.getMonth() === qMonth - 1; });
  const monthExpensesAll = expensesLog.filter((e) => { const t = new Date(e.time); return t.getFullYear() === qYear && t.getMonth() === qMonth - 1; });
  const monthIncomeAll = q1Sold + q2Sold;
  const monthSpentAll = q1Spent + q2Spent;
  const monthInsumosAll = monthExpensesAll.filter((e) => (e.category || "Otro") === "Insumos").reduce((sum, e) => sum + Number(e.amount), 0);
  const monthLuzAll = q1Luz + q2Luz;
  const monthAguaAll = q1Agua + q2Agua;
  const monthOtrosAll = monthSpentAll - monthInsumosAll - monthLuzAll - monthAguaAll;
  const monthPayrollAll = q1Payroll + q2Payroll;
  const monthRealProfitAll = monthIncomeAll - monthSpentAll - monthPayrollAll;
  const monthFoodCostPctAll = monthIncomeAll > 0 ? Math.round((monthInsumosAll / monthIncomeAll) * 100) : 0;
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>🗄️ Historial permanente</h2>
      <p style={{ fontSize: 12, color: "#8a7a63", marginTop: 0, marginBottom: 16 }}>
        Este registro nunca se borra, aunque uses los botones de "Borrar" en Reportes — queda como respaldo completo de todo lo vendido y gastado.
      </p>
      <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, padding: 16, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>📆 Control quincenal — {monthLabel}</div>
          <input type="month" value={quincenaMonth} onChange={(e) => setQuincenaMonth(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <div style={{ background: "linear-gradient(135deg, #000000, #3d2f22)", borderRadius: 12, padding: 16, color: "#fff" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", letterSpacing: 0.5, marginBottom: 8 }}>QUINCENA 1 (día 1 al 15)</div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ opacity: 0.8 }}>Vendido</span><span style={{ fontWeight: 800 }}>{money(q1Sold)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ opacity: 0.8 }}>Gastado</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q1Spent)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 2, paddingLeft: 8 }}>
              <span style={{ opacity: 0.65 }}>💡 Luz</span><span style={{ opacity: 0.85 }}>-{money(q1Luz)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 4, paddingLeft: 8 }}>
              <span style={{ opacity: 0.65 }}>🚰 Agua</span><span style={{ opacity: 0.85 }}>-{money(q1Agua)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
              <span style={{ opacity: 0.8 }}>Nómina</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q1Payroll)}</span>
            </div>
            <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Ganancia real</span>
              <span style={{ fontSize: 17, fontWeight: 800, color: q1Sold - q1Spent - q1Payroll >= 0 ? "#00E676" : "#FF5252" }}>{money(q1Sold - q1Spent - q1Payroll)}</span>
            </div>
          </div>
          <div style={{ background: "linear-gradient(135deg, #000000, #3d2f22)", borderRadius: 12, padding: 16, color: "#fff" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", letterSpacing: 0.5, marginBottom: 8 }}>QUINCENA 2 (día 16 al {lastDay})</div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ opacity: 0.8 }}>Vendido</span><span style={{ fontWeight: 800 }}>{money(q2Sold)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span style={{ opacity: 0.8 }}>Gastado</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q2Spent)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 2, paddingLeft: 8 }}>
              <span style={{ opacity: 0.65 }}>💡 Luz</span><span style={{ opacity: 0.85 }}>-{money(q2Luz)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 4, paddingLeft: 8 }}>
              <span style={{ opacity: 0.65 }}>🚰 Agua</span><span style={{ opacity: 0.85 }}>-{money(q2Agua)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
              <span style={{ opacity: 0.8 }}>Nómina</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q2Payroll)}</span>
            </div>
            <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Ganancia real</span>
              <span style={{ fontSize: 17, fontWeight: 800, color: q2Sold - q2Spent - q2Payroll >= 0 ? "#00E676" : "#FF5252" }}>{money(q2Sold - q2Spent - q2Payroll)}</span>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 12, background: "#FFF3E0", border: "1px solid #12A100", borderRadius: 10, padding: "10px 14px", display: "flex", justifyContent: "space-between", fontSize: 13, flexWrap: "wrap", gap: 6 }}>
          <span style={{ color: "#5a4c3a", fontWeight: 700 }}>Total del mes ({monthLabel})</span>
          <span style={{ fontWeight: 800, color: "#000000" }}>{money(q1Sold + q2Sold)} vendido · -{money(q1Spent + q2Spent)} gastado · -{money(q1Payroll + q2Payroll)} nómina</span>
        </div>
      </div>
      <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 16, padding: 18, marginBottom: 20, color: "#000000" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", letterSpacing: 0.5, marginBottom: 10 }}>💎 BALANCE DETALLADO DEL MES — {monthLabel.toUpperCase()}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 8, marginBottom: 10, fontSize: 11 }}>
          <div><div style={{ color: "#5C7A3D" }}>Ventas</div><div style={{ fontWeight: 800, fontSize: 14 }}>{money(monthIncomeAll)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Insumos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthInsumosAll)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− 💡 Luz</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthLuzAll)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− 🚰 Agua</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthAguaAll)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Otros gastos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthOtrosAll)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Nómina pagada</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthPayrollAll)}</div></div>
        </div>
        <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>= Ganancia real del mes</span>
          <span style={{ fontSize: 22, fontWeight: 800, color: monthRealProfitAll >= 0 ? "#00E676" : "#FF5252" }}>{money(monthRealProfitAll)}</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 10, fontSize: 11, color: "#5C7A3D" }}>
          <span>🧾 {monthSalesAll.length} venta{monthSalesAll.length !== 1 ? "s" : ""}</span>
          <span>🎟️ Ticket promedio: {money(monthSalesAll.length > 0 ? monthIncomeAll / monthSalesAll.length : 0)}</span>
          {monthIncomeAll > 0 && <span>🍗 Costo insumos: {monthFoodCostPctAll}% {monthFoodCostPctAll > 35 ? "⚠️" : "✅"}</span>}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 16 }}>
        <label style={{ fontSize: 12, fontWeight: 700, color: "#8a7a63" }}>Desde</label>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
        <label style={{ fontSize: 12, fontWeight: 700, color: "#8a7a63" }}>Hasta</label>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
        {(from || to) && (
          <button onClick={() => { setFrom(""); setTo(""); }} style={{ fontSize: 12, background: "none", border: "1px solid #E5D9C3", borderRadius: 6, padding: "6px 10px", cursor: "pointer", color: "#8a7a63" }}>Limpiar filtro</button>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 24 }}>
        <div style={statCard}><div style={statLabel}>Ingresos totales</div><div style={statValue}>{money(totalIncome)}</div></div>
        <div style={statCard}><div style={statLabel}>Gastos totales</div><div style={{ ...statValue, color: "#D1453A" }}>{money(totalSpent)}</div></div>
        <div style={statCard}><div style={statLabel}>Neto</div><div style={statValue}>{money(totalIncome - totalSpent)}</div></div>
        <div style={statCard}><div style={statLabel}>Ventas registradas</div><div style={statValue}>{filteredSales.length}</div></div>
      </div>
      <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, padding: 16, marginBottom: 20 }}>
        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>🛵 Historial de deliverys <span style={{ fontWeight: 600, fontSize: 11, color: "#8a7a63" }}>(según el rango de fechas de arriba)</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 12 }}>
          <div style={statCard}><div style={statLabel}>Deliverys</div><div style={statValue}>{deliverySales.length}</div></div>
          <div style={statCard}><div style={statLabel}>Envíos cobrados</div><div style={{ ...statValue, color: "#12A100" }}>{money(deliveryFeesTotal)}</div></div>
          <div style={statCard}><div style={statLabel}>Vendido en delivery</div><div style={statValue}>{money(deliveryTotalSold)}</div></div>
        </div>
        {deliverySales.length === 0 ? (
          <p style={{ color: "#8a7a63", fontSize: 13, margin: 0 }}>Sin deliverys en este rango.</p>
        ) : (
          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {deliverySales.map((x) => (
              <div key={x.id} style={{ padding: "9px 0", borderBottom: "1px dashed #E5D9C3", display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>🛵 {x.ref}</div>
                  <div style={{ fontSize: 11, color: "#8a7a63" }}>{new Date(x.time).toLocaleString("es-NI")}{x.address ? ` · ${x.address}` : ""}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontWeight: 800 }}>{money(x.total)}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: feeOf(x) > 0 ? "#12A100" : "#8a7a63" }}>{feeOf(x) > 0 ? `Envío ${money(feeOf(x))}` : "Sin envío"}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 14, padding: 16, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>💸 Gastos del día</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <button onClick={() => setExpDay(todayLocal)} style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: "6px 12px", cursor: "pointer", border: "1px solid #E5D9C3", background: expDay === todayLocal ? "#12A100" : "#fff", color: expDay === todayLocal ? "#fff" : "#000" }}>Hoy</button>
            <button onClick={() => setExpDay(yesterdayLocal)} style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: "6px 12px", cursor: "pointer", border: "1px solid #E5D9C3", background: expDay === yesterdayLocal ? "#12A100" : "#fff", color: expDay === yesterdayLocal ? "#fff" : "#000" }}>Ayer</button>
            <input type="date" value={expDay} onChange={(e) => e.target.value && setExpDay(e.target.value)} style={{ ...inp, maxWidth: 160 }} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 12 }}>
          <div style={statCard}><div style={statLabel}>Total gastado</div><div style={{ ...statValue, color: "#D1453A" }}>-{money(dayExpensesTotal)}</div></div>
          <div style={statCard}><div style={statLabel}>Gastos registrados</div><div style={statValue}>{dayExpenses.length}</div></div>
        </div>
        {Object.keys(dayByCat).length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {Object.entries(dayByCat).map(([cat, amt]) => {
              const meta = expenseCatMeta(cat);
              return <span key={cat} style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, background: "#F7F2E6", border: "1px solid #E5D9C3" }}>{meta.icon} {meta.label.split(" /")[0]}: {money(amt)}</span>;
            })}
          </div>
        )}
        {dayExpenses.length === 0 ? (
          <p style={{ color: "#8a7a63", fontSize: 13, margin: 0 }}>No hay gastos registrados ese día.</p>
        ) : (
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {dayExpenses.map((e) => {
              const meta = expenseCatMeta(e.category);
              return (
                <div key={e.id} style={{ padding: "9px 0", borderBottom: "1px dashed #E5D9C3", display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{meta.icon} {e.description}</div>
                    <div style={{ fontSize: 11, color: "#8a7a63" }}>{new Date(e.time).toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })} · {meta.label}</div>
                  </div>
                  <strong style={{ color: "#D1453A", flexShrink: 0 }}>-{money(e.amount)}</strong>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#8a7a63" }}>Ventas</h3>
      <p style={{ fontSize: 11, color: "#8a7a63", marginTop: -6, marginBottom: 10 }}>Toca una venta para ver qué consumió exactamente el cliente.</p>
      {filteredSales.length === 0 && <p style={{ color: "#8a7a63" }}>Sin ventas en este rango.</p>}
      {filteredSales.map((s) => {
        const isExpanded = expandedSale === s.id;
        return (
          <div key={s.id} style={{ padding: "8px 0", borderBottom: "1px solid #E5D9C3", fontSize: 13 }}>
            <div onClick={() => setExpandedSale(isExpanded ? null : s.id)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
              <span>{s.kind === "delivery" ? "🛵" : "🍽️"} {s.ref} · {methodLabel(s)}{s.discountAmount > 0 ? ` · 🏷️ -${money(s.discountAmount)}` : ""} <span style={{ color: "#5C7A3D" }}>{isExpanded ? "▲" : "▼"}</span></span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <strong>{money(s.total)}</strong>
                <button onClick={(e) => { e.stopPropagation(); if (window.confirm("¿Borrar esta venta del historial permanente?")) onDeleteSale(s.id); }} style={{ background: "none", border: "none", color: "#8a7a63", cursor: "pointer", padding: 2 }}><X size={14} /></button>
              </div>
            </div>
            <div style={{ fontSize: 11, color: "#8a7a63" }}>{new Date(s.time).toLocaleString("es-NI")}</div>
            {isExpanded && s.items && (
              <div style={{ background: "#FBF2E4", borderRadius: 10, padding: "10px 14px", marginTop: 8 }}>
                {s.items.map((it) => (
                  <div key={it.menuId} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "3px 0", color: "#5a4c3a" }}>
                    <span><strong style={{ color: "#000000" }}>{it.qty}x</strong> {it.name}{it.notes ? <span style={{ color: "#C1531F", fontStyle: "italic" }}> — {it.notes}</span> : ""}</span>
                    <span>{money(it.price * it.qty)}</span>
                  </div>
                ))}
                {s.tip > 0 && <div style={{ fontSize: 11, color: "#2E7D32", fontWeight: 700, marginTop: 4 }}>🙌 Propina: {money(s.tip)}</div>}
              </div>
            )}
          </div>
        );
      })}
      <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#8a7a63", marginTop: 20 }}>Gastos</h3>
      {filteredExpenses.length === 0 && <p style={{ color: "#8a7a63" }}>Sin gastos en este rango.</p>}
      {filteredExpenses.map((e) => (
        <div key={e.id} style={{ padding: "8px 0", borderBottom: "1px solid #E5D9C3", fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{e.description}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <strong style={{ color: "#D1453A" }}>-{money(e.amount)}</strong>
              <button onClick={() => { if (window.confirm("¿Borrar este gasto del historial permanente?")) onDeleteExpense(e.id); }} style={{ background: "none", border: "none", color: "#8a7a63", cursor: "pointer", padding: 2 }}><X size={14} /></button>
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#8a7a63" }}>{new Date(e.time).toLocaleString("es-NI")}</div>
        </div>
      ))}
    </div>
  );
}
const AVATAR_COLORS = ["#D1453A", "#2E7D32", "#E8862E", "#1565C0", "#6A1B9A", "#00838F"];
function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}
function seniorityLabel(hireDate) {
  if (!hireDate) return null;
  const days = Math.floor((Date.now() - new Date(hireDate).getTime()) / 86400000);
  if (days < 30) return `${days} día${days !== 1 ? "s" : ""}`;
  if (days < 365) return `${Math.floor(days / 30)} mes${Math.floor(days / 30) !== 1 ? "es" : ""}`;
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  return `${years} año${years !== 1 ? "s" : ""}${months ? ` ${months} mes${months !== 1 ? "es" : ""}` : ""}`;
}
const ROLES = ["Cocinero/a", "Mesero/a", "Cajero/a", "Repartidor/a", "Personal"];
const ROLE_ICONS = { "Cocinero/a": "👨‍🍳", "Mesero/a": "🧑‍🍽️", "Cajero/a": "💵", "Repartidor/a": "🛵", "Personal": "👤" };
function printPayStub(employee, payment) {
  const bruto = payment.bruto != null ? payment.bruto : payment.amount;
  const bono = payment.bono || 0;
  const deducciones = payment.deducciones || 0;
  const days = payment.days || null;
  const neto = payment.amount;
  const payDate = new Date(payment.time);
  const html = `
    <html><head><title>Recibo de Pago</title><style>
      body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; padding: 26px; color: #000000; }
      .header { text-align: center; margin-bottom: 2px; }
      .logo { font-size: 36px; }
      .name { font-size: 18px; font-weight: 800; color: #D1453A; margin-top: 4px; }
      .sub { text-align: center; font-size: 11px; color: #666; letter-spacing: 1px; margin-bottom: 18px; }
      .title { text-align: center; background: #000000; color: #12A100; font-weight: 800; padding: 9px; border-radius: 8px; letter-spacing: 1px; margin-bottom: 18px; font-size: 13px; }
      .row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px dashed #ddd; font-size: 13px; }
      .row strong { font-weight: 800; }
      .section-title { font-weight: 800; font-size: 11px; text-transform: uppercase; color: #8a7a63; margin: 18px 0 4px; letter-spacing: 0.5px; }
      .neg { color: #D1453A; font-weight: 700; }
      .big { font-size: 22px; font-weight: 800; text-align: center; margin: 18px 0; background: #12A100; padding: 16px; border-radius: 10px; letter-spacing: 0.5px; }
      .sign { margin-top: 55px; display: flex; justify-content: space-between; gap: 24px; }
      .sign div { flex: 1; text-align: center; border-top: 1px solid #333; padding-top: 6px; font-size: 11px; color: #5a4c3a; }
      hr { border: none; border-top: 2px dashed #333; margin: 14px 0; }
      @page { margin: 14mm; }
    </style></head><body>
      <div class="header">
        <div class="logo">🍔🍗</div>
        <div class="name">${RESTAURANT_NAME}</div>
      </div>
      <div class="sub">MASATEPE · MASAYA · NICARAGUA</div>
      <div class="title">RECIBO DE PAGO A EMPLEADO</div>
      <div class="row"><span>Empleado</span><strong>${employee.name}</strong></div>
      <div class="row"><span>Puesto</span><span>${employee.role || "Personal"}</span></div>
      ${employee.phone ? `<div class="row"><span>Teléfono</span><span>${employee.phone}</span></div>` : ""}
      <div class="row"><span>Fecha de pago</span><span>${payDate.toLocaleDateString("es-NI", { day: "numeric", month: "long", year: "numeric" })}</span></div>
      ${payment.periodStart ? `<div class="row"><span>Período pagado</span><span>${new Date(payment.periodStart).toLocaleDateString("es-NI", { day: "numeric", month: "short" })} – ${new Date(payment.periodEnd || payment.time).toLocaleDateString("es-NI", { day: "numeric", month: "short" })}</span></div>` : ""}
      <div class="section-title">Detalle del pago</div>
      ${days ? `<div class="row"><span>Días trabajados</span><span>${days}</span></div>` : ""}
      ${payment.absentDays != null && payment.absentDays > 0 ? `<div class="row"><span>Faltas en el período</span><span class="neg">${payment.absentDays}</span></div>` : ""}
      <div class="row"><span>Pago por día</span><span>${money(employee.dailyWage)}</span></div>
      ${days ? `<div class="row"><span>Subtotal (${days} × ${money(employee.dailyWage)})</span><span>${money(days * employee.dailyWage)}</span></div>` : ""}
      ${bono > 0 ? `<div class="row"><span>Bono / Comisión</span><span>+${money(bono)}</span></div>` : ""}
      <div class="row"><strong>Total bruto</strong><strong>${money(bruto)}</strong></div>
      ${deducciones > 0 ? `<div class="section-title">Deducciones</div><div class="row"><span>INSS / Otras deducciones</span><span class="neg">-${money(deducciones)}</span></div>` : ""}
      ${payment.note ? `<div class="section-title">Concepto</div><div class="row"><span>${payment.note}</span><span></span></div>` : ""}
      <div class="big">NETO A PAGAR: ${money(neto)}</div>
      <div class="sign">
        <div>Firma del empleado</div>
        <div>Firma del empleador</div>
      </div>
      <div style="text-align:center;font-size:10px;color:#888;margin-top:26px;">Generado el ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  printHtml58(html);
}
function PaydayBanner({ employees, payments, clockRecords }) {
  const now = new Date();
  const today = now.getDate();
  const lastDayOfThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const isSecondPayday = today === 30 || (today === lastDayOfThisMonth && lastDayOfThisMonth < 30);
  const isFirstPayday = today === 15;
  if (!isFirstPayday && !isSecondPayday) return null;
  const quincenaLabel = isFirstPayday ? "Quincena 1 (día 1 al 15)" : "Quincena 2 (día 16 al fin de mes)";
  const activeEmployees = employees.filter((e) => e.active !== false);
  function owedFor(emp) {
    const empPayments = payments.filter((p) => p.employeeName === emp.name).slice().sort((a, b) => new Date(a.time) - new Date(b.time));
    const last = empPayments[empPayments.length - 1];
    const cutoff = last ? new Date(last.time) : null;
    const empClock = clockRecords.filter((r) => r.employee === emp.name && !r.absent);
    const seenDays = new Set();
    let pendingDays = 0;
    empClock.filter((r) => !cutoff || new Date(r.time) > cutoff).forEach((r) => {
      const key = new Date(r.time).toDateString();
      if (!seenDays.has(key)) { seenDays.add(key); pendingDays++; }
    });
    return pendingDays * (emp.dailyWage || 0);
  }
  const pending = activeEmployees.map((e) => ({ emp: e, owed: owedFor(e) })).filter((x) => x.owed > 0);
  const total = pending.reduce((s, x) => s + x.owed, 0);
  return (
    <div style={{ background: "linear-gradient(135deg, #D1453A, #E8862E)", borderRadius: 14, padding: 18, marginBottom: 20, color: "#fff", boxShadow: "0 6px 18px rgba(193,39,45,0.35)" }}>
      <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 2 }}>📅 ¡Hoy es día de pago!</div>
      <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.9, marginBottom: 8, letterSpacing: 0.3 }}>{quincenaLabel.toUpperCase()}</div>
      {pending.length === 0 ? (
        <div style={{ fontSize: 13 }}>Todos los empleados activos están al día ✅</div>
      ) : (
        <>
          <div style={{ fontSize: 13, marginBottom: 10 }}>
            {pending.length} empleado{pending.length !== 1 ? "s" : ""} con pago pendiente · Total: <strong>{money(total)}</strong>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {pending.map((x) => (
              <span key={x.emp.id} style={{ background: "rgba(18,161,0,0.22)", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>
                {x.emp.name}: {money(x.owed)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function PaymentForm({ employee, pendingDays, period, cutoff, onPay }) {
  const [days, setDays] = useState(pendingDays || 0);
  const [pago, setPago] = useState(String((pendingDays || 0) * (employee.dailyWage || 0) || employee.dailyWage || ""));
  const [bono, setBono] = useState("");
  const [deducciones, setDeducciones] = useState("");
  const [note, setNote] = useState("");
  const bruto = (Number(pago) || 0) + (Number(bono) || 0);
  const neto = bruto - (Number(deducciones) || 0);
  return (
    <div style={{ background: "#FFF3E0", border: "1px solid #12A100", borderRadius: 12, padding: 14, marginTop: 12, marginBottom: 12 }}>
      <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 10 }}>💵 Registrar pago detallado</div>
      {period && (
        <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: "#8a7a63", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
            📆 Período a pagar: {cutoff ? new Date(cutoff).toLocaleDateString("es-NI", { day: "numeric", month: "short" }) : "inicio"} → hoy
          </div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12 }}>
            <span>✅ <strong>{period.worked}</strong> trabajados</span>
            <span style={{ color: period.absent > 0 ? "#D1453A" : "#8a7a63" }}>🚫 <strong>{period.absent}</strong> faltas</span>
            {period.rest > 0 && <span>💤 <strong>{period.rest}</strong> descanso</span>}
            {period.late > 0 && <span style={{ color: "#E8862E" }}>⏰ <strong>{period.late}</strong> tarde</span>}
            <span style={{ color: "#8a7a63" }}>📅 {period.totalDays} días en el período</span>
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <div>
          <label style={{ ...lbl, marginTop: 0 }}>Días trabajados</label>
          <input
            type="number"
            value={days}
            onChange={(e) => {
              setDays(e.target.value);
              setPago(String((Number(e.target.value) || 0) * (employee.dailyWage || 0)));
            }}
            style={{ ...inp, maxWidth: 100 }}
          />
        </div>
        <div>
          <label style={{ ...lbl, marginTop: 0 }}>💰 Pago / Sueldo (C$)</label>
          <input type="number" value={pago} onChange={(e) => setPago(e.target.value)} style={{ ...inp, maxWidth: 130, fontWeight: 800, border: "1px solid #2E7D32" }} />
        </div>
      </div>
      <div style={{ fontSize: 10, color: "#8a7a63", marginTop: -4, marginBottom: 10 }}>
        Sugerido: {days || 0} día{days !== 1 ? "s" : ""} × {money(employee.dailyWage)}/día. Podés cambiar el monto libremente.
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <div>
          <label style={{ ...lbl, marginTop: 0 }}>Bono (opcional)</label>
          <input type="number" placeholder="0" value={bono} onChange={(e) => setBono(e.target.value)} style={{ ...inp, maxWidth: 120 }} />
        </div>
        <div>
          <label style={{ ...lbl, marginTop: 0 }}>Deducciones (INSS, otros)</label>
          <input type="number" placeholder="0" value={deducciones} onChange={(e) => setDeducciones(e.target.value)} style={{ ...inp, maxWidth: 150 }} />
        </div>
      </div>
      <input placeholder="Nota (ej: quincena 1-15 julio)" value={note} onChange={(e) => setNote(e.target.value)} style={{ ...inp, marginBottom: 10 }} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#8a7a63", marginBottom: 2 }}>
        <span>Pago (sueldo)</span><span>{money(Number(pago) || 0)}</span>
      </div>
      {Number(bono) > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#2E7D32", marginBottom: 2 }}>
          <span>+ Bono</span><span>{money(Number(bono))}</span>
        </div>
      )}
      {Number(deducciones) > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#D1453A", marginBottom: 2 }}>
          <span>− Deducciones</span><span>{money(Number(deducciones))}</span>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 18, marginTop: 8, marginBottom: 12, borderTop: "1px dashed #E5D9C3", paddingTop: 8 }}>
        <span>Neto a pagar</span><span style={{ color: "#2E7D32" }}>{money(neto)}</span>
      </div>
      <button
        disabled={neto <= 0}
        onClick={() => {
          onPay({
            amount: neto, note, days: Number(days) || 0, bruto, bono: Number(bono) || 0, deducciones: Number(deducciones) || 0,
            absentDays: period ? period.absent : null,
            periodStart: cutoff ? new Date(cutoff).toISOString() : null,
            periodEnd: new Date().toISOString(),
          });
          setBono(""); setDeducciones(""); setNote("");
        }}
        style={{ width: "100%", padding: 12, border: "none", borderRadius: 8, background: neto > 0 ? "#2E7D32" : "#C9D6E0", color: "#fff", fontWeight: 800, cursor: neto > 0 ? "pointer" : "not-allowed", fontSize: 14 }}
      >
        💵 Registrar pago ({money(neto)})
      </button>
    </div>
  );
}
function printPayrollSummary(employees, payments, clockRecords) {
  const now = new Date();
  const monthKey = now.toISOString().slice(0, 7);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  function paidInRange(empName, dayStart, dayEnd) {
    return payments
      .filter((p) => p.employeeName === empName && p.time.slice(0, 7) === monthKey)
      .filter((p) => {
        const day = new Date(p.time).getDate();
        return day >= dayStart && day <= dayEnd;
      })
      .reduce((s, p) => s + p.amount, 0);
  }
  const rows = employees.map((emp) => {
    const q1Paid = paidInRange(emp.name, 1, 15);
    const q2Paid = paidInRange(emp.name, 16, lastDay);
    const empClockWorked = clockRecords.filter((r) => r.employee === emp.name && !r.absent);
    const lateCount = empClockWorked.filter((r) => r.late).length;
    const punctuality = empClockWorked.length > 0 ? Math.round(((empClockWorked.length - lateCount) / empClockWorked.length) * 100) : 100;
    const q1Attendance = attendanceBetween(emp.name, new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth(), 15, 23, 59, 59), clockRecords, emp.restDay);
    const q2Attendance = attendanceBetween(emp.name, new Date(now.getFullYear(), now.getMonth(), 16), new Date(now.getFullYear(), now.getMonth(), lastDay, 23, 59, 59), clockRecords, emp.restDay);
    return `<tr>
      <td>${emp.name}</td>
      <td>${emp.role || "Personal"}</td>
      <td style="text-align:right">${money(emp.dailyWage)}</td>
      <td style="text-align:center">${punctuality}%</td>
      <td style="text-align:center">${q1Attendance.worked}✓ / ${q1Attendance.absent}✗</td>
      <td style="text-align:center">${q2Attendance.worked}✓ / ${q2Attendance.absent}✗</td>
      <td style="text-align:right">${money(q1Paid)}</td>
      <td style="text-align:right">${money(q2Paid)}</td>
      <td style="text-align:right"><strong>${money(q1Paid + q2Paid)}</strong></td>
    </tr>`;
  }).join("");
  const totalQ1 = employees.reduce((sum, emp) => sum + paidInRange(emp.name, 1, 15), 0);
  const totalQ2 = employees.reduce((sum, emp) => sum + paidInRange(emp.name, 16, lastDay), 0);
  const html = `
    <html><head><title>Reporte de Nómina</title><style>
      body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; padding: 20px; color: #000000; }
      h1 { font-size: 17px; text-align: center; margin-bottom: 2px; color: #D1453A; }
      .sub { text-align: center; font-size: 11px; color: #666; letter-spacing: 1px; margin-bottom: 18px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      td, th { padding: 8px 6px; border-bottom: 1px solid #eee; text-align: left; }
      th { font-size: 10px; text-transform: uppercase; color: #8a7a63; background: #FBF2E4; }
      .total td { border: none; font-weight: 800; font-size: 14px; padding-top: 14px; background: #12A100; }
      hr { border: none; border-top: 2px dashed #333; margin: 14px 0; }
      @page { margin: 12mm; }
    </style></head><body>
      <h1>🍔🍗 ${RESTAURANT_NAME}</h1>
      <div class="sub">REPORTE DE NÓMINA QUINCENAL · ${now.toLocaleDateString("es-NI", { month: "long", year: "numeric" }).toUpperCase()}</div>
      <hr/>
      <table>
        <tr><th>Empleado</th><th>Puesto</th><th style="text-align:right">Pago/día</th><th style="text-align:center">Puntualidad</th><th style="text-align:center">Q1 trabajó/faltó</th><th style="text-align:center">Q2 trabajó/faltó</th><th style="text-align:right">Quincena 1 (1-15)</th><th style="text-align:right">Quincena 2 (16-${lastDay})</th><th style="text-align:right">Total mes</th></tr>
        ${rows}
        <tr class="total"><td colspan="6">TOTALES</td><td style="text-align:right">${money(totalQ1)}</td><td style="text-align:right">${money(totalQ2)}</td><td style="text-align:right">${money(totalQ1 + totalQ2)}</td></tr>
      </table>
      <hr/>
      <div style="text-align:center;font-size:10px;color:#888;margin-top:10px;">Generado ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  const w = window.open("", "_blank", "width=420,height=650");
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
}
function AttendanceMini({ employeeName, clockRecords, restDay }) {
  const end = new Date();
  const start = new Date(); start.setDate(start.getDate() - 13);
  const period = attendanceBetween(employeeName, start, end, clockRecords, restDay);
  const COLORS = { trabajado: "#26A65B", falta: "#E53935", descanso: "#5B8DEF", pendiente: "#E5D9C3" };
  const LABELS = { trabajado: "Trabajó", falta: "Faltó", descanso: "Descanso", pendiente: "Todavía no llega" };
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#8a7a63", marginBottom: 6 }}>📅 Asistencia (últimos 14 días)</div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 6 }}>
        {period.days.map((d, i) => (
          <div
            key={i}
            title={`${d.date.toLocaleDateString("es-NI")}: ${d.status === "trabajado" ? (d.late ? "Trabajó (tarde)" : "Trabajó a tiempo") : LABELS[d.status]}`}
            style={{
              width: 18, height: 18, borderRadius: 4,
              background: COLORS[d.status],
              border: d.status === "trabajado" && d.late ? "2px solid #E8862E" : "none",
            }}
          />
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: "#8a7a63" }}>
        ✅ {period.worked} trabajados · 🚫 {period.absent} faltas{period.rest > 0 ? ` · 💤 ${period.rest} descanso` : ""}
      </div>
    </div>
  );
}
function EmpleadosView({ employees, clockRecords, payments, onAdd, onClockIn, onMarkAbsence, onDeleteClockRecord, onAddPayment, onDeletePayment, onToggleActive, onDeleteEmployee, onUpdateEmployee }) {
  const [name, setName] = useState("");
  const [wage, setWage] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("Todos");
  const [sortBy, setSortBy] = useState("nombre");
  const [showInactive, setShowInactive] = useState(false);
  const [selected, setSelected] = useState("");
  const [absentSelected, setAbsentSelected] = useState("");
  const [absentDate, setAbsentDate] = useState(() => {
    const d = new Date(); const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const [expanded, setExpanded] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [payNote, setPayNote] = useState({});
  const today = todayStr();
  const monthKey = new Date().toISOString().slice(0, 7);
  const todayRecords = clockRecords.filter((r) => new Date(r.time).toDateString() === today).slice().reverse();
  const alreadyMarkedToday = (empName) => todayRecords.some((r) => r.employee === empName);
  const INK = "#F5F7F2";
  const CARD = "#FFFFFF";
  const CARD2 = "#FFFFFF";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const CREAM = "#14210F";
  const MUTED = "#6B7A63";
  const LINE = "rgba(20,33,15,0.09)";
  const monthPayroll = payments.filter((p) => p.time.slice(0, 7) === monthKey).reduce((sum, p) => sum + p.amount, 0);
  function employeeStats(emp) {
    const empPayments = payments.filter((p) => p.employeeName === emp.name).slice().sort((a, b) => new Date(a.time) - new Date(b.time));
    const lastPayment = empPayments[empPayments.length - 1];
    const cutoff = lastPayment ? new Date(lastPayment.time) : new Date(emp.hireDate || Date.now());
    const empClockAll = clockRecords.filter((r) => r.employee === emp.name);
    const periodEnd = new Date();
    const period = attendanceBetween(emp.name, cutoff, periodEnd, clockRecords, emp.restDay);
    const pendingDays = period.worked;
    const owed = pendingDays * (emp.dailyWage || 0);
    const workedAll = empClockAll.filter((r) => !r.absent);
    const lateCount = workedAll.filter((r) => r.late).length;
    const punctuality = workedAll.length > 0 ? Math.round(((workedAll.length - lateCount) / workedAll.length) * 100) : 100;
    const mtd = monthToDateRange();
    const monthToDate = attendanceBetween(emp.name, mtd.start, new Date(), clockRecords, emp.restDay);
    return {
      empPayments: empPayments.slice().reverse(), lastPayment, pendingDays, owed,
      totalPaid: empPayments.reduce((s, p) => s + p.amount, 0), lateCount, totalDays: workedAll.length, punctuality,
      period, cutoff, monthToDate, monthLabel: mtd.label,
    };
  }
  const activeEmployees = employees.filter((e) => e.active !== false);
  const inactiveEmployees = employees.filter((e) => e.active === false);
  const totalOwedAll = activeEmployees.reduce((sum, emp) => sum + employeeStats(emp).owed, 0);
  const teamPunctuality = useMemo(() => {
    const withRecords = activeEmployees.map((e) => employeeStats(e)).filter((s) => s.totalDays > 0);
    if (withRecords.length === 0) return null;
    return Math.round(withRecords.reduce((sum, s) => sum + s.punctuality, 0) / withRecords.length);
  }, [activeEmployees, clockRecords]);
  const availableRoles = useMemo(() => {
    const set = new Set(employees.map((e) => e.role || "Personal"));
    return ["Todos", ...Array.from(set)];
  }, [employees]);
  const visibleEmployees = useMemo(() => {
    let list = (showInactive ? employees : activeEmployees).filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));
    if (roleFilter !== "Todos") list = list.filter((e) => (e.role || "Personal") === roleFilter);
    list = list.slice();
    if (sortBy === "nombre") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "pendiente") list.sort((a, b) => employeeStats(b).owed - employeeStats(a).owed);
    if (sortBy === "puntualidad") list.sort((a, b) => employeeStats(b).punctuality - employeeStats(a).punctuality);
    return list;
  }, [employees, activeEmployees, showInactive, search, roleFilter, sortBy, payments, clockRecords]);
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:wght@500;600&display=swap');
        @keyframes empFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes empPulseDot { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        .emp-card { animation: empFadeUp 0.35s ease; transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .emp-card:hover { transform: translateY(-3px); box-shadow: 0 14px 30px rgba(20,33,15,0.12); }
        .emp-chip { transition: all 0.15s ease; }
        .emp-chip:hover { transform: translateY(-1px); filter: brightness(1.08); }
      `}</style>
      {/* HERO */}
      <div style={{
        background: "#FFFFFF",
        borderRadius: 24, padding: "24px 26px", marginBottom: 18, position: "relative", overflow: "hidden",
        boxShadow: "0 1px 2px rgba(20,33,15,0.05), 0 10px 28px rgba(20,33,15,0.07)", border: `1px solid ${LINE}`,
      }}>
        <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, position: "relative" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#27AE60", animation: "empPulseDot 1.6s infinite" }} />
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: "#0B7A00", textTransform: "uppercase" }}>Equipo en turno</span>
            </div>
            <h2 style={{ fontWeight: 800, fontSize: 28, margin: 0, color: CREAM, letterSpacing: -0.5 }}>Personal y Nómina</h2>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 3 }}>Turno: {SHIFT_START} a {SHIFT_END} · tolerancia {LATE_GRACE_MIN} min</div>
          </div>
          {employees.length > 0 && (
            <button onClick={() => printPayrollSummary(employees, payments, clockRecords)} className="emp-chip" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, border: `1px solid ${LINE}`, cursor: "pointer", fontWeight: 700, fontSize: 12.5, background: "rgba(18,161,0,0.04)", color: GOLD }}>
              <Printer size={14} /> Imprimir nómina
            </button>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 22, position: "relative" }}>
          {[
            { label: "PAGADO ESTE MES", value: money(monthPayroll), accent: GOLD },
            { label: "PENDIENTE DE PAGAR", value: money(totalOwedAll), accent: totalOwedAll > 0 ? "#C0392B" : "#27AE60" },
            { label: "EQUIPO ACTIVO", value: activeEmployees.length, accent: "#3E7FD9" },
            { label: "PUNTUALIDAD DEL EQUIPO", value: teamPunctuality !== null ? `${teamPunctuality}%` : "—", accent: teamPunctuality !== null && teamPunctuality >= 90 ? "#27AE60" : teamPunctuality !== null && teamPunctuality >= 70 ? AMBER : "#C0392B" },
          ].map((s, i) => (
            <div key={i} style={{ background: "#F5F7F2", border: `1px solid ${LINE}`, borderRadius: 16, padding: "13px 16px", borderLeft: `3px solid ${s.accent}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: 1, marginBottom: 5 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: CREAM }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
      <PaydayBanner employees={employees} payments={payments} clockRecords={clockRecords} />
      {/* Agregar empleado */}
      <div style={{ background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: `1px solid ${LINE}`, borderRadius: 20, padding: 20, marginBottom: 16, boxShadow: "0 1px 2px rgba(20,33,15,0.04), 0 8px 22px rgba(20,33,15,0.05)" }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: CREAM, marginBottom: 12 }}>➕ Agregar nuevo empleado</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {ROLES.map((r) => (
            <button key={r} onClick={() => setRole(r)} className="emp-chip" style={{ padding: "7px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12, background: role === r ? `${GOLD}` : "rgba(18,161,0,0.05)", color: role === r ? "#fff" : MUTED }}>
              {ROLE_ICONS[r]} {r}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input placeholder="Nombre del empleado" value={name} onChange={(e) => setName(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 180 }} />
          <input placeholder="Teléfono (opcional)" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 150 }} />
          <input placeholder="Pago por día (C$)" type="number" value={wage} onChange={(e) => setWage(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 140 }} />
          <button onClick={() => { onAdd(name, wage, role, phone); setName(""); setWage(""); setPhone(""); }} disabled={!name} style={{ padding: "0 18px", border: "none", borderRadius: 10, background: `${GOLD}`, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: name ? 1 : 0.5, boxShadow: "0 6px 16px rgba(193,39,45,0.3)" }}>Agregar</button>
        </div>
      </div>
      {/* Marcar entrada */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24, alignItems: "center", background: `linear-gradient(175deg, ${CARD}, ${CARD2})`, border: `1px solid ${LINE}`, borderRadius: 18, padding: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: MUTED, marginRight: 4 }}>⏱ Marcar entrada:</span>
        <select value={selected} onChange={(e) => setSelected(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 220 }}>
          <option value="">Selecciona un empleado</option>
          {employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
        </select>
        <button
          disabled={!selected || alreadyMarkedToday(selected)}
          onClick={() => onClockIn(selected)}
          className="emp-chip"
          style={{ padding: "10px 18px", border: "none", borderRadius: 10, background: `${GOLD}`, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: selected && !alreadyMarkedToday(selected) ? 1 : 0.5 }}
        >
          Marcar entrada
        </button>
        {selected && alreadyMarkedToday(selected) && (
          <span style={{ fontSize: 11.5, color: "#27AE60", fontWeight: 700 }}>✅ {selected} ya tiene un registro hoy</span>
        )}
      </div>
      {/* Marcar falta */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24, alignItems: "center", background: "#FFF6F5", border: "1px solid #F1C7C3", borderRadius: 18, padding: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#C0392B", marginRight: 4 }}>🚫 Marcar falta:</span>
        <select value={absentSelected} onChange={(e) => setAbsentSelected(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 220 }}>
          <option value="">Selecciona un empleado</option>
          {employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
        </select>
        <input type="date" value={absentDate} onChange={(e) => setAbsentDate(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 150, colorScheme: "light" }} />
        <button
          disabled={!absentSelected}
          onClick={() => onMarkAbsence(absentSelected, absentDate)}
          className="emp-chip"
          style={{ padding: "10px 18px", border: "none", borderRadius: 10, background: "#C0392B", color: "#fff", fontWeight: 800, cursor: "pointer", opacity: absentSelected ? 1 : 0.5 }}
        >
          Marcar falta
        </button>
        <span style={{ fontSize: 10.5, color: MUTED }}>Para días que ya pasaron y el empleado no vino — así el sistema no lo cuenta ni como trabajado ni como "sin marcar".</span>
      </div>
      {/* Filtros */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <input placeholder="🔍 Buscar empleado..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 200, background: CARD }} />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 170, background: CARD }}>
          {availableRoles.map((r) => <option key={r} value={r}>{r === "Todos" ? "Todos los puestos" : r}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ ...empInp(LINE, CREAM), maxWidth: 170, background: CARD }}>
          <option value="nombre">Ordenar: Nombre</option>
          <option value="pendiente">Ordenar: Pendiente de pago</option>
          <option value="puntualidad">Ordenar: Puntualidad</option>
        </select>
        {inactiveEmployees.length > 0 && (
          <button onClick={() => setShowInactive((s) => !s)} className="emp-chip" style={{ fontSize: 12, background: "none", border: `1px solid ${LINE}`, borderRadius: 8, padding: "9px 14px", cursor: "pointer", color: MUTED, fontWeight: 700 }}>
            {showInactive ? "Ocultar" : "Ver"} inactivos ({inactiveEmployees.length})
          </button>
        )}
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {visibleEmployees.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 20px", color: MUTED, background: CARD, borderRadius: 16, border: `1px dashed ${LINE}` }}>
            No se encontraron empleados con esos filtros.
          </div>
        )}
        {visibleEmployees.map((emp) => {
          const st = employeeStats(emp);
          const isOpen = expanded === emp.id;
          const isInactive = emp.active === false;
          const punctColor = st.punctuality >= 90 ? "#27AE60" : st.punctuality >= 70 ? AMBER : "#C0392B";
          return (
            <div key={emp.id} className="emp-card" style={{
              background: `linear-gradient(175deg, ${CARD}, ${CARD2})`,
              border: st.owed > 0 && !isInactive ? `1.5px solid ${AMBER}77` : `1px solid ${LINE}`,
              borderRadius: 20, overflow: "hidden", opacity: isInactive ? 0.55 : 1, boxShadow: "0 1px 2px rgba(20,33,15,0.04), 0 8px 22px rgba(20,33,15,0.05)",
            }}>
              <button
                onClick={() => setExpanded(isOpen ? null : emp.id)}
                style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: 16, border: "none", background: "none", cursor: "pointer", textAlign: "left" }}
              >
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: avatarColor(emp.name), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 16, flexShrink: 0, boxShadow: `0 6px 14px ${avatarColor(emp.name)}55` }}>
                  {initials(emp.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, fontSize: 15.5, color: CREAM }}>{emp.name}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(18,161,0,0.06)", color: MUTED, padding: "2px 9px", borderRadius: 20 }}>{ROLE_ICONS[emp.role] || "👤"} {emp.role || "Personal"}</span>
                    {isInactive && <span style={{ fontSize: 10, fontWeight: 700, background: "rgba(193,39,45,0.15)", color: "#C0392B", padding: "2px 9px", borderRadius: 20 }}>Inactivo</span>}
                  </div>
                  <div style={{ fontSize: 11.5, color: MUTED, marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span>{money(emp.dailyWage)}/día</span>
                    <span>·</span>
                    <span>{st.totalDays} entradas</span>
                    <span>·</span>
                    <span style={{ color: punctColor, fontWeight: 700 }}>{st.punctuality}% puntual</span>
                    {emp.hireDate && <><span>·</span><span>{seniorityLabel(emp.hireDate)}</span></>}
                  </div>
                  <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 4, height: 4, marginTop: 7, overflow: "hidden", maxWidth: 200 }}>
                    <div style={{ width: `${st.punctuality}%`, height: "100%", background: punctColor, borderRadius: 4 }} />
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  {st.owed > 0 ? (
                    <>
                      <div style={{ fontWeight: 800, color: "#C0392B", fontSize: 16 }}>{money(st.owed)}</div>
                      <div style={{ fontSize: 10, color: AMBER, fontWeight: 700 }}>se le debe · {st.pendingDays} día{st.pendingDays !== 1 ? "s" : ""}</div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontWeight: 800, color: "#27AE60", fontSize: 14.5 }}>Al día ✅</div>
                      <div style={{ fontSize: 10, color: MUTED }}>{money(st.totalPaid)} pagado total</div>
                    </>
                  )}
                </div>
              </button>
              {isOpen && (
                <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${LINE}` }}>
                  {editingEmployee === emp.id ? (
                    <EmployeeEditForm
                      employee={emp}
                      onSave={(patch) => { onUpdateEmployee(emp.id, patch); setEditingEmployee(null); }}
                      onCancel={() => setEditingEmployee(null)}
                    />
                  ) : (
                    <>
                      <div style={{ background: "rgba(18,161,0,0.07)", border: `1px solid ${GOLD}55`, borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: GOLD, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                          📅 Control mensual — {st.monthLabel}
                        </div>
                        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12.5, color: CREAM }}>
                          <span>✅ <strong>{st.monthToDate.worked}</strong> trabajados</span>
                          <span style={{ color: st.monthToDate.absent > 0 ? "#C0392B" : MUTED }}>🚫 <strong>{st.monthToDate.absent}</strong> faltas</span>
                          {st.monthToDate.rest > 0 && <span>💤 <strong>{st.monthToDate.rest}</strong> descanso</span>}
                        </div>
                        <div style={{ fontSize: 9.5, color: MUTED, marginTop: 4 }}>Se reinicia solo el día 1 de cada mes.</div>
                      </div>
                      <AttendanceMini employeeName={emp.name} clockRecords={clockRecords} restDay={emp.restDay} />
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                        <button onClick={() => setEditingEmployee(emp.id)} className="emp-chip" style={{ fontSize: 12, background: "rgba(62,127,217,0.10)", border: "1px solid #3E7FD955", color: "#7FA8E8", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>
                          ✏️ Editar datos
                        </button>
                        <button onClick={() => onToggleActive(emp.id)} className="emp-chip" style={{ fontSize: 12, background: isInactive ? "rgba(74,222,128,0.10)" : "rgba(193,39,45,0.10)", border: `1px solid ${isInactive ? "#27AE60" : EMBER}55`, color: isInactive ? "#27AE60" : "#C0392B", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>
                          {isInactive ? "✅ Reactivar empleado" : "🚫 Marcar como inactivo"}
                        </button>
                        <button onClick={() => { if (window.confirm(`¿Eliminar a "${emp.name}" por completo? Esto borra al empleado (no su historial de pagos ya registrado) y no se puede deshacer.`)) onDeleteEmployee(emp.id); }} className="emp-chip" style={{ fontSize: 12, background: "rgba(18,161,0,0.04)", border: `1px solid ${LINE}`, color: MUTED, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>
                          🗑️ Eliminar empleado
                        </button>
                      </div>
                    </>
                  )}
                  {!editingEmployee && st.pendingDays > 0 && (
                    <div style={{ fontSize: 12, color: MUTED, margin: "12px 0 0" }}>
                      <strong style={{ color: CREAM }}>{st.pendingDays} día{st.pendingDays !== 1 ? "s" : ""}</strong> trabajado{st.pendingDays !== 1 ? "s" : ""} desde el último pago
                      {st.lastPayment && <span> · Último pago: {new Date(st.lastPayment.time).toLocaleDateString("es-NI")}</span>}
                    </div>
                  )}
                  {!editingEmployee && (
                    <>
                      <PaymentForm
                        employee={emp}
                        pendingDays={st.pendingDays}
                        period={st.period}
                        cutoff={st.cutoff}
                        onPay={(data) => onAddPayment(emp.name, data.amount, data.note, { bruto: data.bruto, bono: data.bono, deducciones: data.deducciones, days: data.days, absentDays: data.absentDays, periodStart: data.periodStart, periodEnd: data.periodEnd })}
                      />
                      <div style={{ fontSize: 12, fontWeight: 700, color: MUTED, marginBottom: 6 }}>Historial de pagos</div>
                      {st.empPayments.length === 0 && <p style={{ fontSize: 12, color: MUTED }}>Sin pagos registrados todavía.</p>}
                      {st.empPayments.map((p) => (
                        <div key={p.id} style={{ padding: "8px 0", borderBottom: `1px solid ${LINE}`, fontSize: 12 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontWeight: 700, color: CREAM }}>{money(p.amount)} {p.note && <span style={{ fontWeight: 400, color: MUTED }}>· {p.note}</span>}</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <button onClick={() => printPayStub(emp, p)} title="Imprimir recibo" style={{ background: "none", border: `1px solid ${LINE}`, borderRadius: 6, padding: "3px 7px", cursor: "pointer", color: MUTED }}><Printer size={12} /></button>
                              <button onClick={() => { if (window.confirm("¿Borrar este pago?")) onDeletePayment(p.id); }} style={{ background: "none", border: "none", color: MUTED, cursor: "pointer" }}><X size={14} /></button>
                            </div>
                          </div>
                          <div style={{ fontSize: 10, color: MUTED, marginTop: 2 }}>{new Date(p.time).toLocaleString("es-NI")}</div>
                          {(p.days || p.bono || p.deducciones) && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 5 }}>
                              {p.days ? <span style={{ fontSize: 10, background: "rgba(18,161,0,0.06)", color: MUTED, padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>📅 {p.days} día{p.days !== 1 ? "s" : ""} × {money(emp.dailyWage)}</span> : null}
                              {p.bono > 0 ? <span style={{ fontSize: 10, background: "rgba(74,222,128,0.12)", color: "#27AE60", padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>🎁 Bono {money(p.bono)}</span> : null}
                              {p.deducciones > 0 ? <span style={{ fontSize: 10, background: "rgba(193,39,45,0.12)", color: "#C0392B", padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>➖ Deducción {money(p.deducciones)}</span> : null}
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ background: "#fff", borderRadius: 20, padding: "16px 18px", marginTop: 24, border: `1px solid ${LINE}`, boxShadow: "0 1px 2px rgba(20,33,15,0.04), 0 8px 22px rgba(20,33,15,0.05)" }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: CREAM, marginBottom: 6, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: GOLD }} /> Registros de hoy
        </div>
        {todayRecords.length === 0 && <p style={{ color: MUTED, fontSize: 13, margin: "8px 0 2px" }}>Nadie ha marcado entrada ni falta todavía hoy.</p>}
        {todayRecords.map((r) => (
          <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
            <span style={{ fontWeight: 700, flex: 1, minWidth: 0 }}>{r.employee}</span>
            <span style={{ color: MUTED, fontSize: 13 }}>{r.absent ? "—" : new Date(r.time).toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}</span>
            {r.absent ? (
              <span style={{ color: "#A5302A", background: "rgba(209,69,58,0.12)", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 800 }}>Falta</span>
            ) : r.late ? (
              <span style={{ color: "#9A5A12", background: "rgba(232,134,46,0.16)", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 800 }}>Tarde ({r.minsLate} min)</span>
            ) : (
              <span style={{ color: "#0B7A00", background: "rgba(18,161,0,0.12)", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 800 }}>A tiempo</span>
            )}
            <button
              onClick={() => { if (window.confirm(`¿Borrar este registro de ${r.employee}?`)) onDeleteClockRecord(r.id); }}
              style={{ background: "none", border: "none", color: UI.red, cursor: "pointer", fontSize: 13, fontWeight: 800 }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
function empInp(line, cream) {
  return { padding: "10px 12px", borderRadius: 12, border: `1px solid ${line}`, background: "#fff", color: cream, fontSize: 13, fontFamily: "inherit" };
}
function EmployeeEditForm({ employee, onSave, onCancel }) {
  const [name, setName] = useState(employee.name);
  const [role, setRole] = useState(employee.role || ROLES[0]);
  const [phone, setPhone] = useState(employee.phone || "");
  const [wage, setWage] = useState(String(employee.dailyWage || ""));
  const [accessPin, setAccessPin] = useState(employee.accessPin || "");
  const [restDay, setRestDay] = useState(employee.restDay === undefined || employee.restDay === null ? "" : String(employee.restDay));
  return (
    <div style={{ background: "linear-gradient(160deg, #FFF8ED, #FFF3E0)", border: "2px solid #12A100", borderRadius: 12, padding: 16, marginTop: 4 }}>
      <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 12, color: "#000000" }}>✏️ Editar datos del empleado</div>
      <label style={{ ...lbl, marginTop: 0 }}>Nombre completo</label>
      <input value={name} onChange={(e) => setName(e.target.value)} style={inp} />
      <label style={lbl}>Puesto</label>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {ROLES.map((r) => (
          <button
            key={r}
            onClick={() => setRole(r)}
            style={{
              padding: "6px 12px", borderRadius: 20, cursor: "pointer", fontWeight: 700, fontSize: 12,
              background: role === r ? "linear-gradient(135deg, #D1453A, #E8862E)" : "#fff",
              color: role === r ? "#fff" : "#5a4c3a", border: role === r ? "none" : "1px solid #E5D9C3",
            }}
          >
            {ROLE_ICONS[r]} {r}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 140 }}>
          <label style={lbl}>Teléfono</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} style={inp} placeholder="Opcional" />
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <label style={lbl}>Pago por día (C$)</label>
          <input type="number" value={wage} onChange={(e) => setWage(e.target.value)} style={inp} />
        </div>
      </div>
      <label style={lbl}>😴 Día de descanso fijo</label>
      <select value={restDay} onChange={(e) => setRestDay(e.target.value)} style={inp}>
        <option value="">Ninguno (trabaja todos los días)</option>
        {WEEKDAY_NAMES.map((w, i) => <option key={i} value={i}>{w}</option>)}
      </select>
      <div style={{ fontSize: 10.5, color: "#8a7a63", marginTop: 2, marginBottom: 6 }}>
        Ese día no se le cuenta como falta si no marca entrada.
      </div>
      <label style={lbl}>🔐 PIN personal para Caja/Reportes/Historial</label>
      <input
        type="password" inputMode="numeric" value={accessPin}
        onChange={(e) => setAccessPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
        style={inp} placeholder="Dejar vacío = sin acceso a esas secciones"
      />
      <div style={{ fontSize: 10.5, color: "#8a7a63", marginTop: 2 }}>
        Solo dale un PIN a las personas de confianza (dueño, cajero). Un mesero o cocinero sin PIN aquí no puede entrar a Caja, Reportes ni Historial desde ningún dispositivo.
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button
          onClick={onCancel}
          style={{ flex: 1, padding: 11, borderRadius: 8, border: "1px solid #E5D9C3", background: "#fff", cursor: "pointer", fontWeight: 700, color: "#5a4c3a" }}
        >
          Cancelar
        </button>
        <button
          disabled={!name.trim()}
          onClick={() => onSave({ name: name.trim(), role, phone, dailyWage: Number(wage) || 0, accessPin: accessPin.trim(), restDay: restDay === "" ? null : Number(restDay) })}
          style={{ flex: 1, padding: 11, borderRadius: 8, border: "none", background: "#2E7D32", color: "#fff", cursor: "pointer", fontWeight: 800, opacity: name.trim() ? 1 : 0.5 }}
        >
          💾 Guardar cambios
        </button>
      </div>
    </div>
  );
}
function PayCustomButton({ onPay }) {
  const [amt, setAmt] = useState("");
  return (
    <>
      <input placeholder="Monto libre" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} style={{ ...inp, maxWidth: 110 }} />
      <button
        disabled={!amt}
        onClick={() => { onPay(Number(amt)); setAmt(""); }}
        style={{ padding: "0 16px", border: "none", borderRadius: 8, background: "#000000", color: "#12A100", fontWeight: 700, cursor: "pointer", opacity: amt ? 1 : 0.5 }}
      >
        Registrar
      </button>
    </>
  );
}
const lbl = { display: "block", fontSize: 12, fontWeight: 700, marginTop: 10, marginBottom: 4 };
const inp = { width: "100%", padding: 9, borderRadius: 6, border: "1px solid #E5D9C3", fontSize: 14, boxSizing: "border-box" };
function printDayReport(dayStr, dateLabel, sales, expenses, income, spent, insumos, payroll, realProfit) {
  const daySales = sales.filter((s) => new Date(s.time).toDateString() === dayStr);
  const dayExpenses = expenses.filter((e) => new Date(e.time).toDateString() === dayStr);
  const rows = daySales.map((s) => `<tr><td>#${String(s.folio || s.id).padStart(5, "0")} ${s.ref}</td><td style="text-align:right">${money(s.total)}</td></tr><tr><td colspan="2" class="mut">${methodLabel(s)}</td></tr>`).join("");
  const expRows = dayExpenses.map((e) => `<tr><td colspan="3">${(e.category || "Otro") === "Insumos" ? "🍗" : "🧾"} ${e.description}</td><td style="text-align:right">-${money(e.amount)}</td></tr>`).join("");
  const html = `
    <html><head><title>Reporte del Día</title><style>
      body { font-family: 'Courier New', monospace; font-size: 12px; padding: 18px; color: #000000; }
      h1 { font-size: 16px; text-align: center; margin-bottom: 2px; }
      .sub { text-align: center; font-size: 11px; color: #555; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      td, th { padding: 4px 2px; border-bottom: 1px dashed #ccc; text-align: left; }
      .totals td { border: none; font-weight: bold; }
      .big { font-size: 16px; background: #12A100; padding: 10px; border-radius: 8px; text-align: center; margin: 12px 0; }
      hr { border: none; border-top: 2px dashed #333; margin: 10px 0; }
      @page { margin: 10mm; }
    </style></head><body>
      <h1>🍔🍗 ${RESTAURANT_NAME}</h1>
      <div class="sub">REPORTE DIARIO · ${dateLabel.toUpperCase()}</div>
      <hr/>
      <table><tr><th>Ticket / Ref</th><th style="text-align:right">Total</th></tr>
      ${rows || '<tr><td colspan="4">Sin ventas</td></tr>'}</table>
      <hr/>
      <table class="totals">
        <tr><td>Ingresos</td><td colspan="2"></td><td style="text-align:right">${money(income)}</td></tr>
        <tr><td>Insumos</td><td colspan="2"></td><td style="text-align:right">-${money(insumos)}</td></tr>
        <tr><td>Otros gastos</td><td colspan="2"></td><td style="text-align:right">-${money(spent - insumos)}</td></tr>
        <tr><td>Nómina pagada</td><td colspan="2"></td><td style="text-align:right">-${money(payroll)}</td></tr>
      </table>
      <div class="big">GANANCIA NETA REAL: ${money(realProfit)}</div>
      ${dayExpenses.length ? `<hr/><div style="font-weight:bold;">Gastos del día</div><table>${expRows}</table>` : ""}
      <hr/>
      <div style="text-align:center;font-size:10px;color:#888;">Generado ${new Date().toLocaleString("es-NI")}</div>
      ${brandLogoFooterHtml()}
    </body></html>`;
  printHtml58(html);
}
function FiadosPendientesCard({ sales, onMarkPaid }) {
  const [showPaid, setShowPaid] = useState(false);
  const [payingId, setPayingId] = useState(null);
  const [payMethod, setPayMethod] = useState("Efectivo");
  const allFiados = sales.filter((s) => s.method === "Fiado");
  const pending = allFiados.filter((s) => !s.fiadoPaid).sort((a, b) => new Date(a.time) - new Date(b.time));
  const paid = allFiados.filter((s) => s.fiadoPaid).sort((a, b) => new Date(b.fiadoPaidAt || b.time) - new Date(a.fiadoPaidAt || a.time));
  const totalPending = pending.reduce((sum, s) => sum + s.total, 0);
  const byPerson = useMemo(() => {
    const map = {};
    pending.forEach((s) => {
      const name = s.fiadoPerson || "Sin nombre";
      map[name] = (map[name] || 0) + s.total;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [pending]);
  if (allFiados.length === 0) return null;
  return (
    <div style={{ background: "#fff", border: "2px solid #E8862E", borderRadius: 18, padding: 20, marginBottom: 22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: "#8a5a00" }}>📓 FIADOS — VENTAS PENDIENTES DE COBRO</div>
        <div style={{ fontWeight: 800, fontSize: 20, color: "#D1453A" }}>{money(totalPending)}</div>
      </div>
      {byPerson.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          {byPerson.map(([name, amount]) => (
            <div key={name} style={{ background: "rgba(232,163,61,0.1)", border: "1px solid rgba(232,163,61,0.3)", borderRadius: 10, padding: "8px 14px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#8a5a00" }}>👤 {name}</div>
              <div style={{ fontWeight: 800, fontSize: 15, color: "#D1453A" }}>{money(amount)}</div>
            </div>
          ))}
        </div>
      )}
      {pending.length === 0 ? (
        <p style={{ fontSize: 12.5, color: "#2E7D32", fontWeight: 700 }}>✅ No hay fiados pendientes de cobro.</p>
      ) : (
        <div style={{ display: "grid", gap: 6 }}>
          {pending.map((s) => (
            <div key={s.id} style={{ background: "#FBF6EC", borderRadius: 10, padding: "9px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>👤 {s.fiadoPerson || "Sin nombre"}</div>
                  <div style={{ fontSize: 11, color: "#8a7a63" }}>{s.ref} · {new Date(s.time).toLocaleDateString("es-NI", { day: "numeric", month: "short" })}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(s.total)}</span>
                  <button onClick={() => { setPayingId(payingId === s.id ? null : s.id); setPayMethod("Efectivo"); }} style={{ fontSize: 11.5, background: "#2E7D32", color: "#fff", border: "none", borderRadius: 7, padding: "6px 12px", cursor: "pointer", fontWeight: 700 }}>
                    {payingId === s.id ? "✕ Cancelar" : "✓ Marcar pagado"}
                  </button>
                </div>
              </div>
              {payingId === s.id && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #E5D9C3", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#8a7a63", fontWeight: 700 }}>¿Cómo pagó?</span>
                  {["Efectivo", "Tarjeta", "Transferencia"].map((m) => (
                    <button key={m} onClick={() => setPayMethod(m)} style={{ padding: "5px 11px", borderRadius: 7, border: payMethod === m ? "2px solid #E8862E" : "1px solid #E5D9C3", background: payMethod === m ? "rgba(232,163,61,0.12)" : "#fff", color: payMethod === m ? "#8a5a00" : "#5a4c3a", fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}>{m}</button>
                  ))}
                  <button onClick={() => { onMarkPaid(s.id, payMethod); setPayingId(null); }} style={{ fontSize: 11.5, background: "#2E7D32", color: "#fff", border: "none", borderRadius: 7, padding: "6px 14px", cursor: "pointer", fontWeight: 800 }}>
                    Confirmar cobro
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {paid.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <button onClick={() => setShowPaid((s) => !s)} style={{ fontSize: 11.5, background: "none", border: "1px solid #E5D9C3", borderRadius: 7, padding: "6px 12px", cursor: "pointer", color: "#8a7a63", fontWeight: 700 }}>
            {showPaid ? "Ocultar" : "Ver"} fiados ya pagados ({paid.length})
          </button>
          {showPaid && (
            <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
              {paid.map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#8a7a63", padding: "6px 10px", borderBottom: "1px solid #F0E8D8" }}>
                  <span>👤 {s.fiadoPerson || "Sin nombre"} · {s.ref}</span>
                  <span>{money(s.total)} — pagado en {s.fiadoPaidMethod || "Efectivo"} {s.fiadoPaidAt ? new Date(s.fiadoPaidAt).toLocaleDateString("es-NI") : ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
function ReportesView({ sales, expenses, payments, salesLog, expensesLog, onAddExpense, onDeleteSale, onDeleteExpense, onClearDay, onClearMonth, clockRecords, onMarkFiadoPaid }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const dayStr = new Date(selectedDate + "T12:00:00").toDateString();
  const isToday = dayStr === todayStr();
  const todaySales = sales.filter((s) => new Date(s.time).toDateString() === dayStr);
  const dayPermanentSales = (salesLog || sales).filter((s) => new Date(s.time).toDateString() === dayStr);
  const todayExpenses = expenses.filter((e) => new Date(e.time).toDateString() === dayStr);
  const todayPayments = (payments || []).filter((p) => new Date(p.time).toDateString() === dayStr);
  const income = todaySales.reduce((sum, s) => sum + s.total, 0);
  const spent = todayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const insumos = todayExpenses.filter((e) => (e.category || "Otro") === "Insumos").reduce((sum, e) => sum + Number(e.amount), 0);
  const otrosGastos = spent - insumos;
  const payroll = todayPayments.reduce((sum, p) => sum + p.amount, 0);
  const net = income - spent;
  const realProfit = income - spent - payroll;
  const foodCostPct = income > 0 ? Math.round((insumos / income) * 100) : 0;
  const count = todaySales.length;
  const lateToday = clockRecords.filter((r) => new Date(r.time).toDateString() === dayStr && r.late).length;
  const monthKey = selectedDate.slice(0, 7);
  const monthSales = sales.filter((s) => s.time.slice(0, 7) === monthKey);
  const monthExpenses = expenses.filter((e) => e.time.slice(0, 7) === monthKey);
  const monthPayments = (payments || []).filter((p) => p.time.slice(0, 7) === monthKey);
  const monthIncome = monthSales.reduce((sum, s) => sum + s.total, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const monthInsumos = monthExpenses.filter((e) => (e.category || "Otro") === "Insumos").reduce((sum, e) => sum + Number(e.amount), 0);
  const monthLuz = monthExpenses.filter((e) => (e.category || "Otro") === "Luz").reduce((sum, e) => sum + Number(e.amount), 0);
  const monthAgua = monthExpenses.filter((e) => (e.category || "Otro") === "Agua").reduce((sum, e) => sum + Number(e.amount), 0);
  const monthPayroll = monthPayments.reduce((sum, p) => sum + p.amount, 0);
  const monthNet = monthIncome - monthSpent;
  const monthRealProfit = monthIncome - monthSpent - monthPayroll;
  const monthFoodCostPct = monthIncome > 0 ? Math.round((monthInsumos / monthIncome) * 100) : 0;
  const [yy, mm] = monthKey.split("-");
  const monthLabel = new Date(Number(yy), Number(mm) - 1, 1).toLocaleDateString("es-NI", { month: "long", year: "numeric" });
  const prevMonthDate = new Date(Number(yy), Number(mm) - 2, 1);
  const prevMonthKey = prevMonthDate.toISOString().slice(0, 7);
  const prevMonthLabel = prevMonthDate.toLocaleDateString("es-NI", { month: "long", year: "numeric" });
  const prevSalesSrc = salesLog || sales;
  const prevExpensesSrc = expensesLog || expenses;
  const prevMonthSales = prevSalesSrc.filter((s) => s.time.slice(0, 7) === prevMonthKey);
  const prevMonthExpensesList = prevExpensesSrc.filter((e) => e.time.slice(0, 7) === prevMonthKey);
  const prevMonthIncome = prevMonthSales.reduce((sum, s) => sum + s.total, 0);
  const prevMonthSpent = prevMonthExpensesList.reduce((sum, e) => sum + Number(e.amount), 0);
  const prevMonthInsumos = prevMonthExpensesList.filter((e) => (e.category || "Otro") === "Insumos").reduce((sum, e) => sum + Number(e.amount), 0);
  const prevMonthPayroll = (payments || []).filter((p) => p.time.slice(0, 7) === prevMonthKey).reduce((sum, p) => sum + p.amount, 0);
  const prevMonthRealProfit = prevMonthIncome - prevMonthSpent - prevMonthPayroll;
  const monthChangePct = prevMonthIncome > 0 ? Math.round(((monthIncome - prevMonthIncome) / prevMonthIncome) * 100) : null;
  const lastDayOfMonth = new Date(Number(yy), Number(mm), 0).getDate();
  function sumInDayRange(list, dayStart, dayEnd, key) {
    return (list || [])
      .filter((x) => {
        const t = new Date(x.time);
        if (t.getFullYear() !== Number(yy) || t.getMonth() !== Number(mm) - 1) return false;
        const day = t.getDate();
        return day >= dayStart && day <= dayEnd;
      })
      .reduce((sum, x) => sum + Number(key === "sale" ? x.total : x.amount), 0);
  }
  const q1Sold = sumInDayRange(salesLog || sales, 1, 15, "sale");
  const q1Spent = sumInDayRange(expensesLog || expenses, 1, 15, "exp");
  const q2Sold = sumInDayRange(salesLog || sales, 16, lastDayOfMonth, "sale");
  const q2Spent = sumInDayRange(expensesLog || expenses, 16, lastDayOfMonth, "exp");
  function expenseCatInDayRange(dayStart, dayEnd, catId) {
    return (expensesLog || expenses)
      .filter((e) => {
        const t = new Date(e.time);
        if (t.getFullYear() !== Number(yy) || t.getMonth() !== Number(mm) - 1) return false;
        const day = t.getDate();
        return day >= dayStart && day <= dayEnd && (e.category || "Otro") === catId;
      })
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }
  const q1Luz = expenseCatInDayRange(1, 15, "Luz");
  const q1Agua = expenseCatInDayRange(1, 15, "Agua");
  const q2Luz = expenseCatInDayRange(16, lastDayOfMonth, "Luz");
  const q2Agua = expenseCatInDayRange(16, lastDayOfMonth, "Agua");
  function payrollInDayRange(dayStart, dayEnd) {
    return (payments || [])
      .filter((p) => {
        const t = new Date(p.time);
        if (t.getFullYear() !== Number(yy) || t.getMonth() !== Number(mm) - 1) return false;
        const day = t.getDate();
        return day >= dayStart && day <= dayEnd;
      })
      .reduce((sum, p) => sum + p.amount, 0);
  }
  const q1Payroll = payrollInDayRange(1, 15);
  const q2Payroll = payrollInDayRange(16, lastDayOfMonth);
  const dayFiadoCollected = fiadoCollections(salesLog || sales, new Date(selectedDate + "T00:00:00"), new Date(selectedDate + "T23:59:59"));
  const cashToday = todaySales.reduce((sum, s) => sum + saleAmountByMethod(s, "Efectivo"), 0) + dayFiadoCollected.efectivo;
  const cardToday = todaySales.reduce((sum, s) => sum + saleAmountByMethod(s, "Tarjeta"), 0) + dayFiadoCollected.tarjeta;
  const transferToday = todaySales.reduce((sum, s) => sum + saleAmountByMethod(s, "Transferencia"), 0) + dayFiadoCollected.transferencia;
  const avgTicket = count > 0 ? income / count : 0;
  const hourlyMap = {};
  todaySales.forEach((s) => {
    const h = new Date(s.time).getHours();
    hourlyMap[h] = (hourlyMap[h] || 0) + s.total;
  });
  const peakHourEntry = Object.entries(hourlyMap).sort((a, b) => b[1] - a[1])[0];
  const peakHourLabel = peakHourEntry ? `${peakHourEntry[0]}:00 - ${Number(peakHourEntry[0]) + 1}:00` : null;
  function exportCSV() {
    const header = "Ticket,Referencia,Metodo,Subtotal,Descuento,Total,Hora\n";
    const rows = todaySales.map((s) => `${s.folio || s.id},"${s.ref}",${methodLabel(s)},${s.subtotal || s.total},${s.discountAmount || 0},${s.total},${new Date(s.time).toLocaleTimeString("es-NI")}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ventas_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  const EXPENSE_CATS = EXPENSE_CATEGORIES;
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Insumos");
  const [provider, setProvider] = useState("");
  const [expLogFilterCat, setExpLogFilterCat] = useState("all");
  const [expenseDate, setExpenseDate] = useState(() => {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  });
  const todayExpensesByCat = useMemo(() => {
    return EXPENSE_CATS.map((cat) => ({
      ...cat,
      amount: todayExpenses.filter((e) => (e.category || "Otro") === cat.id).reduce((sum, e) => sum + Number(e.amount), 0),
    }));
  }, [todayExpenses]);
  const monthExpensesByCat = useMemo(() => {
    return EXPENSE_CATS.map((cat) => ({
      ...cat,
      amount: monthExpenses.filter((e) => (e.category || "Otro") === cat.id).reduce((sum, e) => sum + Number(e.amount), 0),
      count: monthExpenses.filter((e) => (e.category || "Otro") === cat.id).length,
    }));
  }, [monthExpenses]);
  const maxCatAmount = Math.max(1, ...monthExpensesByCat.map((c) => c.amount));
  const monthExpensesTotal = monthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const todayExpensesTotal = todayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const dayOfMonth = new Date().getDate();
  const avgDailyExpense = monthExpensesTotal / Math.max(1, dayOfMonth);
  const topExpenseCat = monthExpensesByCat.slice().sort((a, b) => b.amount - a.amount)[0];
  const filteredTodayExpenses = expLogFilterCat === "all" ? todayExpenses : todayExpenses.filter((e) => (e.category || "Otro") === expLogFilterCat);
  const byItem = useMemo(() => {
    const map = {};
    todaySales.forEach((s) => s.items.forEach((it) => { if (it.isFee) return; map[it.name] = (map[it.name] || 0) + it.qty; }));
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [todaySales]);
  const maxItemQty = byItem.length > 0 ? byItem[0][1] : 1;
  const last7Days = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toDateString();
      const total = sales.filter((s) => new Date(s.time).toDateString() === ds).reduce((sum, s) => sum + s.total, 0);
      arr.push({ label: d.toLocaleDateString("es-NI", { weekday: "short" }), total });
    }
    return arr;
  }, [sales]);
  const max7 = Math.max(1, ...last7Days.map((d) => d.total));
  const rCard = { background: "linear-gradient(175deg, #FBF7EA, #F5EEDC)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 14, padding: 14 };
  const rLabel = { fontSize: 10.5, color: "#5C7A3D", fontWeight: 700, letterSpacing: 0.5, marginBottom: 5 };
  const rValue = { fontSize: 20, fontWeight: 800, color: "#000000" };
  function shiftDate(days) {
    const d = new Date(selectedDate + "T12:00:00");
    d.setDate(d.getDate() + days);
    const tz = d.getTimezoneOffset() * 60000;
    setSelectedDate(new Date(d - tz).toISOString().slice(0, 10));
  }
  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:wght@500;600&display=swap');
        @keyframes repFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes repPulseDot { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        .rep-chip { transition: all 0.15s ease; }
        .rep-chip:hover { transform: translateY(-1px); filter: brightness(1.1); }
      `}</style>
      {/* HERO */}
      <div style={{
        background: "linear-gradient(160deg, #F2ECD8, #211710 60%, #F2ECD8)",
        borderRadius: 22, padding: "26px 28px", marginBottom: 22, position: "relative", overflow: "hidden",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)", border: "1px solid rgba(18,161,0,0.14)",
      }}>
        <div style={{ position: "absolute", top: -60, right: -60, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(18,161,0,0.10), transparent 70%)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14, position: "relative" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#27AE60", animation: "repPulseDot 1.6s infinite" }} />
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 2.5, color: "#8FD9A8", textTransform: "uppercase" }}>{isToday ? "Reporte de hoy" : "Reporte histórico"}</span>
            </div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontWeight: 600, fontSize: 30, margin: 0, color: "#000000", letterSpacing: 0.2 }}>Reportes</h2>
            <div style={{ fontSize: 12, color: "#5C7A3D", marginTop: 3, textTransform: "capitalize" }}>
              {new Date(selectedDate + "T12:00:00").toLocaleDateString("es-NI", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button onClick={() => shiftDate(-1)} className="rep-chip" style={{ background: "rgba(18,161,0,0.05)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 10, color: "#12A100", cursor: "pointer", width: 36, height: 36, fontSize: 16 }}>‹</button>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ padding: 9, borderRadius: 9, border: "1px solid rgba(18,161,0,0.14)", background: "rgba(18,161,0,0.03)", color: "#000000", fontSize: 13, maxWidth: 150 }} />
            <button onClick={() => shiftDate(1)} className="rep-chip" style={{ background: "rgba(18,161,0,0.05)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 10, color: "#12A100", cursor: "pointer", width: 36, height: 36, fontSize: 16 }}>›</button>
            {!isToday && (
              <button onClick={() => { const d = new Date(); const tz = d.getTimezoneOffset() * 60000; setSelectedDate(new Date(d - tz).toISOString().slice(0, 10)); }} className="rep-chip" style={{ fontSize: 11, background: "rgba(18,161,0,0.10)", border: "1px solid rgba(18,161,0,0.3)", borderRadius: 9, padding: "9px 12px", cursor: "pointer", color: "#12A100", fontWeight: 700 }}>Hoy</button>
            )}
            <button onClick={() => printDayReport(dayStr, selectedDate, sales, expenses, income, spent, insumos, payroll, realProfit)} title="Imprimir reporte del día" className="rep-chip" style={{ background: "rgba(18,161,0,0.05)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 10, padding: "9px 11px", cursor: "pointer", color: "#12A100" }}>
              <Printer size={15} />
            </button>
            {todaySales.length > 0 && (
              <button onClick={exportCSV} title="Exportar a Excel/CSV" className="rep-chip" style={{ background: "rgba(18,161,0,0.05)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 10, padding: "9px 11px", cursor: "pointer", color: "#12A100", fontSize: 15 }}>
                📥
              </button>
            )}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 22, position: "relative" }}>
          {[
            { label: "INGRESOS", value: money(income), accent: "#27AE60" },
            { label: "GASTOS TOTALES", value: money(spent), accent: "#C0392B" },
            { label: "PEDIDOS CERRADOS", value: count, accent: "#3E7FD9" },
            { label: "TICKET PROMEDIO", value: money(avgTicket), accent: "#12A100" },
          ].map((s, i) => (
            <div key={i} style={{ background: "rgba(18,161,0,0.035)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 14, padding: "13px 16px", borderLeft: `3px solid ${s.accent}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#5C7A3D", letterSpacing: 1, marginBottom: 5 }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#000000" }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ ...rCard, marginBottom: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", marginBottom: 12, letterSpacing: 0.5 }}>📈 TENDENCIA DE VENTAS — ÚLTIMOS 7 DÍAS</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100 }}>
          {last7Days.map((d, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
              <div style={{ fontSize: 9.5, color: "#5C7A3D", fontWeight: 700 }}>{d.total > 0 ? money(d.total).replace("C$", "") : ""}</div>
              <div style={{ width: "100%", height: Math.max(4, (d.total / max7) * 66), background: "linear-gradient(180deg, #E8862E, #D1453A)", borderRadius: 5, boxShadow: d.total > 0 ? "0 0 12px rgba(232,163,61,0.3)" : "none" }} />
              <div style={{ fontSize: 10.5, color: "#5C7A3D", textTransform: "capitalize", fontWeight: 600 }}>{d.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 16, padding: 18, marginBottom: 18, color: "#000000" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", letterSpacing: 0.5, marginBottom: 10 }}>💎 GANANCIA NETA REAL (hoy)</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8, marginBottom: 10, fontSize: 11 }}>
          <div><div style={{ color: "#5C7A3D" }}>Ventas</div><div style={{ fontWeight: 800, fontSize: 14 }}>{money(income)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Insumos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(insumos)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Otros gastos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(otrosGastos)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Nómina pagada</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(payroll)}</div></div>
        </div>
        <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>= Te queda realmente</span>
          <span style={{ fontSize: 22, fontWeight: 800, color: realProfit >= 0 ? "#00E676" : "#FF5252" }}>{money(realProfit)}</span>
        </div>
        {income > 0 && <div style={{ fontSize: 11, color: "#5C7A3D", marginTop: 8 }}>🍗 Costo de insumos: {foodCostPct}% de las ventas {foodCostPct > 35 ? "⚠️ (alto, ideal 30-35%)" : "✅"}</div>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        <div style={rCard}><div style={rLabel}>PEDIDOS CERRADOS</div><div style={rValue}>{count}</div></div>
        <div style={rCard}><div style={rLabel}>TICKET PROMEDIO</div><div style={rValue}>{money(avgTicket)}</div></div>
        <div style={rCard}><div style={rLabel}>HORA PICO</div><div style={{ ...rValue, fontSize: 16 }}>{peakHourLabel || "—"}</div></div>
        <div style={rCard}><div style={rLabel}>LLEGADAS TARDE</div><div style={{ ...rValue, color: lateToday > 0 ? "#C0392B" : "#27AE60" }}>{lateToday}</div></div>
      </div>
      {income > 0 && (
        <div style={{ ...rCard, marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", marginBottom: 12, letterSpacing: 0.5 }}>💳 MÉTODO DE PAGO (HOY)</div>
          <div style={{ display: "flex", gap: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6, color: "#000000" }}>
                <span>💵 Efectivo</span><span style={{ fontWeight: 700 }}>{money(cashToday)}</span>
              </div>
              <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 6, height: 10, overflow: "hidden" }}>
                <div style={{ width: `${income > 0 ? (cashToday / income) * 100 : 0}%`, height: "100%", background: "#27AE60", borderRadius: 6 }} />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6, color: "#000000" }}>
                <span>💳 Tarjeta</span><span style={{ fontWeight: 700 }}>{money(cardToday)}</span>
              </div>
              <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 6, height: 10, overflow: "hidden" }}>
                <div style={{ width: `${income > 0 ? (cardToday / income) * 100 : 0}%`, height: "100%", background: "#3E7FD9", borderRadius: 6 }} />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6, color: "#000000" }}>
                <span>🏦 Transferencia</span><span style={{ fontWeight: 700 }}>{money(transferToday)}</span>
              </div>
              <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 6, height: 10, overflow: "hidden" }}>
                <div style={{ width: `${income > 0 ? (transferToday / income) * 100 : 0}%`, height: "100%", background: "#9C63D8", borderRadius: 6 }} />
              </div>
            </div>
          </div>
        </div>
      )}
      <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 16, padding: 18, marginBottom: 18, color: "#000000" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", letterSpacing: 0.5, marginBottom: 10 }}>💎 GANANCIA NETA REAL DEL MES — {monthLabel.toUpperCase()}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 8, marginBottom: 10, fontSize: 11 }}>
          <div><div style={{ color: "#5C7A3D" }}>Ventas</div><div style={{ fontWeight: 800, fontSize: 14 }}>{money(monthIncome)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Insumos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthInsumos)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− 💡 Luz</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthLuz)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− 🚰 Agua</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthAgua)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Otros gastos</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthSpent - monthInsumos - monthLuz - monthAgua)}</div></div>
          <div><div style={{ color: "#5C7A3D" }}>− Nómina pagada</div><div style={{ fontWeight: 800, fontSize: 14, color: "#D1453A" }}>{money(monthPayroll)}</div></div>
        </div>
        <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>= Te queda realmente este mes</span>
          <span style={{ fontSize: 22, fontWeight: 800, color: monthRealProfit >= 0 ? "#00E676" : "#FF5252" }}>{money(monthRealProfit)}</span>
        </div>
        {monthIncome > 0 && <div style={{ fontSize: 11, color: "#5C7A3D", marginTop: 8 }}>🍗 Costo de insumos: {monthFoodCostPct}% de las ventas {monthFoodCostPct > 35 ? "⚠️ (alto, ideal 30-35%)" : "✅"}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#5C7A3D", margin: 0, fontWeight: 700, letterSpacing: 0.5 }}>Balance del mes — {monthLabel}</h3>
        {(monthSales.length > 0 || monthExpenses.length > 0) && (
          <button
            onClick={() => { if (window.confirm(`¿Borrar TODAS las ventas y gastos de ${monthLabel}? Esto no se puede deshacer.`)) onClearMonth(monthKey); }}
            style={{ fontSize: 11, background: "rgba(193,39,45,0.10)", border: "1px solid #D1453A55", color: "#C0392B", borderRadius: 8, padding: "5px 11px", cursor: "pointer", fontWeight: 700 }}
          >
            Borrar mes completo
          </button>
        )}
      </div>
      {prevMonthIncome > 0 || prevMonthSpent > 0 ? (
        <div style={{ ...rCard, margin: "10px 0 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: "#12A100", letterSpacing: 0.3, textTransform: "capitalize" }}>📊 Comparado con {prevMonthLabel}</span>
            {monthChangePct !== null && (
              <span style={{
                fontSize: 12, fontWeight: 800, padding: "3px 10px", borderRadius: 20,
                background: monthChangePct >= 0 ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)",
                color: monthChangePct >= 0 ? "#27AE60" : "#C0392B",
              }}>
                {monthChangePct >= 0 ? "📈 +" : "📉 "}{monthChangePct}% en ventas
              </span>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, color: "#5C7A3D", fontWeight: 700, letterSpacing: 0.3 }}>VENDIDO</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#000000" }}>{money(prevMonthIncome)}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#5C7A3D", fontWeight: 700, letterSpacing: 0.3 }}>INSUMOS</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#C0392B" }}>{money(prevMonthInsumos)}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#5C7A3D", fontWeight: 700, letterSpacing: 0.3 }}>NÓMINA</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#C0392B" }}>{money(prevMonthPayroll)}</div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#5C7A3D", fontWeight: 700, letterSpacing: 0.3 }}>GANANCIA REAL</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: prevMonthRealProfit >= 0 ? "#27AE60" : "#C0392B" }}>{money(prevMonthRealProfit)}</div>
            </div>
          </div>
        </div>
      ) : (
        monthChangePct !== null && (
          <div style={{ fontSize: 12, margin: "6px 0 10px", color: monthChangePct >= 0 ? "#27AE60" : "#C0392B", fontWeight: 700 }}>
            {monthChangePct >= 0 ? "📈" : "📉"} {monthChangePct >= 0 ? "+" : ""}{monthChangePct}% vs. mes anterior ({money(prevMonthIncome)})
          </div>
        )
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        <div style={rCard}><div style={rLabel}>INGRESOS DEL MES</div><div style={rValue}>{money(monthIncome)}</div></div>
        <div style={rCard}><div style={rLabel}>INSUMOS DEL MES</div><div style={{ ...rValue, color: "#C0392B" }}>{money(monthInsumos)}</div></div>
        <div style={rCard}><div style={rLabel}>NÓMINA DEL MES</div><div style={{ ...rValue, color: "#C0392B" }}>{money(monthPayroll)}</div></div>
        <div style={rCard}><div style={rLabel}>VENTAS DEL MES</div><div style={rValue}>{monthSales.length}</div></div>
        <div style={rCard}><div style={rLabel}>TICKET PROMEDIO (MES)</div><div style={rValue}>{money(monthSales.length > 0 ? monthIncome / monthSales.length : 0)}</div></div>
        <div style={rCard}><div style={rLabel}>DÍAS CON VENTAS</div><div style={rValue}>{new Set(monthSales.map((s) => s.time.slice(0, 10))).size}</div></div>
      </div>
      <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 18, padding: 20, marginBottom: 22, border: "1px solid rgba(18,161,0,0.2)", boxShadow: "0 10px 24px rgba(0,0,0,0.25)" }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: "#12A100", letterSpacing: 0.5, marginBottom: 14 }}>📆 CONTROL QUINCENAL — {monthLabel.toUpperCase()}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {[{ label: `QUINCENA 1 (1 al 15)`, sold: q1Sold, spent: q1Spent, payroll: q1Payroll, luz: q1Luz, agua: q1Agua }, { label: `QUINCENA 2 (16 al ${lastDayOfMonth})`, sold: q2Sold, spent: q2Spent, payroll: q2Payroll, luz: q2Luz, agua: q2Agua }].map((q) => (
            <div key={q.label} style={{ background: "rgba(18,161,0,0.06)", borderRadius: 12, padding: 14, border: "1px solid rgba(18,161,0,0.08)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#5C7A3D", letterSpacing: 0.5, marginBottom: 10 }}>{q.label}</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#fff", marginBottom: 4 }}>
                <span style={{ opacity: 0.8 }}>Vendido</span><span style={{ fontWeight: 800 }}>{money(q.sold)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#fff", marginBottom: 4 }}>
                <span style={{ opacity: 0.8 }}>Gastado</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q.spent)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#fff", marginBottom: 2, paddingLeft: 8 }}>
                <span style={{ opacity: 0.6 }}>💡 Luz</span><span style={{ opacity: 0.8 }}>-{money(q.luz)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#fff", marginBottom: 4, paddingLeft: 8 }}>
                <span style={{ opacity: 0.6 }}>🚰 Agua</span><span style={{ opacity: 0.8 }}>-{money(q.agua)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#fff", marginBottom: 8 }}>
                <span style={{ opacity: 0.8 }}>Nómina pagada</span><span style={{ fontWeight: 800, color: "#D1453A" }}>-{money(q.payroll)}</span>
              </div>
              <div style={{ borderTop: "1px solid rgba(18,161,0,0.15)", paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#5C7A3D" }}>Ganancia real</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: q.sold - q.spent - q.payroll >= 0 ? "#00E676" : "#FF5252" }}>{money(q.sold - q.spent - q.payroll)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: "#FFF3E0", border: "1px solid #12A100", borderRadius: 12, padding: "12px 16px", marginBottom: 22, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <span style={{ fontSize: 12, color: "#5a4c3a", fontWeight: 700 }}>💰 Ganancia real del mes completo (suma de ambas quincenas)</span>
        <span style={{ fontWeight: 800, fontSize: 18, color: (q1Sold + q2Sold - q1Spent - q2Spent - q1Payroll - q2Payroll) >= 0 ? "#2E7D32" : "#D1453A" }}>
          {money(q1Sold + q2Sold - q1Spent - q2Spent - q1Payroll - q2Payroll)}
        </span>
      </div>
      <FiadosPendientesCard sales={sales} onMarkPaid={onMarkFiadoPaid} />
      <div style={{ background: "linear-gradient(160deg, #FFFFFF, #F2ECD8)", borderRadius: 18, padding: 20, marginBottom: 22, border: "1px solid rgba(18,161,0,0.2)", boxShadow: "0 10px 24px rgba(0,0,0,0.25)" }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: "#12A100", letterSpacing: 0.5, marginBottom: 14 }}>📊 GASTOS POR CATEGORÍA — {isToday ? "HOY" : new Date(selectedDate + "T12:00:00").toLocaleDateString("es-NI", { day: "numeric", month: "short" }).toUpperCase()}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 }}>
          <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 12, borderLeft: "3px solid #12A100" }}>
            <div style={{ fontSize: 10.5, color: "#5C7A3D" }}>GASTO DE HOY</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: "#fff" }}>{money(todayExpensesTotal)}</div>
          </div>
          <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 12, borderLeft: "3px solid #E8862E" }}>
            <div style={{ fontSize: 10.5, color: "#5C7A3D" }}>ACUMULADO DEL MES</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: "#fff" }}>{money(monthExpensesTotal)}</div>
          </div>
          <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 12, borderLeft: "3px solid #3E7FD9" }}>
            <div style={{ fontSize: 10.5, color: "#5C7A3D" }}>PROMEDIO DIARIO DEL MES</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: "#fff" }}>{money(avgDailyExpense)}</div>
          </div>
          {topExpenseCat && topExpenseCat.amount > 0 && (
            <div style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 12, borderLeft: `3px solid ${topExpenseCat.color}` }}>
              <div style={{ fontSize: 10.5, color: "#5C7A3D" }}>MAYOR GASTO DEL MES</div>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#fff" }}>{topExpenseCat.icon} {topExpenseCat.label}</div>
            </div>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 18 }}>
          {todayExpensesByCat.map((cat) => (
            <div key={cat.id} style={{ background: "rgba(18,161,0,0.05)", borderRadius: 12, padding: 12, borderLeft: `3px solid ${cat.color}` }}>
              <div style={{ fontSize: 11, color: "#5C7A3D", marginBottom: 3 }}>{cat.icon} {cat.label}</div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>{money(cat.amount)}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#5C7A3D", letterSpacing: 0.5, marginBottom: 10, borderTop: "1px solid rgba(18,161,0,0.1)", paddingTop: 14 }}>ACUMULADO DEL MES ({monthLabel.toUpperCase()})</div>
        {monthExpensesByCat.map((cat) => (
          <div key={cat.id} style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#fff", marginBottom: 3 }}>
              <span>{cat.icon} {cat.label} {cat.count > 0 ? <span style={{ color: "#8A7A62" }}>({cat.count})</span> : null}</span><span style={{ fontWeight: 700 }}>{money(cat.amount)}</span>
            </div>
            <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 6, height: 7, overflow: "hidden" }}>
              <div style={{ width: `${(cat.amount / maxCatAmount) * 100}%`, height: "100%", background: cat.color, borderRadius: 6 }} />
            </div>
          </div>
        ))}
      </div>
      <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#8a7a63" }}>Registrar gasto</h3>
      <p style={{ fontSize: 11, color: "#8a7a63", marginTop: -4, marginBottom: 10 }}>
        Podés poner la fecha real de la compra aunque no sea hoy — así los insumos que compraste otro día no se mezclan con la venta de hoy.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        {EXPENSE_CATS.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            style={{
              padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12,
              background: category === c.id ? c.color : "#F3ECE0",
              color: category === c.id ? "#fff" : "#5a4c3a",
            }}
          >
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 20 }}>
        <input placeholder="Descripción (ej: pollo, factura ENEL)" value={desc} onChange={(e) => setDesc(e.target.value)} style={{ ...inp, maxWidth: 220 }} />
        <input placeholder="Proveedor (opcional)" value={provider} onChange={(e) => setProvider(e.target.value)} style={{ ...inp, maxWidth: 170 }} />
        <input placeholder="Monto" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ ...inp, maxWidth: 120 }} />
        <div>
          <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} title="Fecha real del gasto" style={{ ...inp, maxWidth: 150 }} />
        </div>
        <button
          disabled={!desc || !amount}
          onClick={() => {
            onAddExpense({ description: desc, amount: Number(amount), category, provider: provider.trim(), time: new Date(expenseDate + "T12:00:00").toISOString() });
            setDesc(""); setAmount(""); setProvider("");
          }}
          style={{ padding: "0 16px", height: 38, border: "none", borderRadius: 6, background: "#000000", color: "#fff", fontWeight: 700, cursor: "pointer", opacity: desc && amount ? 1 : 0.5 }}
        >
          Agregar gasto
        </button>
      </div>
      {todayExpenses.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#5a4c3a", letterSpacing: 0.4 }}>GASTOS {isToday ? "DE HOY" : "DEL DÍA SELECCIONADO"} ({filteredTodayExpenses.length})</div>
            <select value={expLogFilterCat} onChange={(e) => setExpLogFilterCat(e.target.value)} style={{ ...inp, maxWidth: 190, padding: 6, fontSize: 12 }}>
              <option value="all">Todas las categorías</option>
              {EXPENSE_CATS.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
            </select>
          </div>
          <div style={{ background: "#fff", border: "1px solid #E5D9C3", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "130px 1fr 130px 100px", gap: 8, padding: "8px 14px", background: "#F5EEE0", fontSize: 10.5, fontWeight: 800, color: "#8a7a63", letterSpacing: 0.4 }}>
              <span>CATEGORÍA</span><span>DESCRIPCIÓN / PROVEEDOR</span><span style={{ textAlign: "right" }}>MONTO</span><span></span>
            </div>
            {filteredTodayExpenses.length === 0 && <div style={{ padding: 16, fontSize: 12, color: "#8a7a63", textAlign: "center" }}>No hay gastos con este filtro.</div>}
            {filteredTodayExpenses.slice().reverse().map((e) => {
              const meta = expenseCatMeta(e.category);
              return (
                <div key={e.id} style={{ display: "grid", gridTemplateColumns: "130px 1fr 130px 100px", gap: 8, padding: "9px 14px", borderTop: "1px solid #F5EEE0", fontSize: 12.5, alignItems: "center" }}>
                  <span style={{ display: "inline-block", background: `${meta.color}18`, color: meta.color, borderRadius: 8, padding: "2px 8px", fontWeight: 800, fontSize: 10.5, width: "fit-content" }}>
                    {meta.icon} {meta.label}
                  </span>
                  <span>{e.description}{e.provider ? <span style={{ color: "#8a7a63" }}> — 🚚 {e.provider}</span> : ""}</span>
                  <span style={{ textAlign: "right", fontWeight: 800, color: "#D1453A" }}>-{money(e.amount)}</span>
                  <button onClick={() => onDeleteExpense(e.id)} style={{ background: "none", border: "none", color: "#8a7a63", cursor: "pointer", padding: 2, justifySelf: "end" }}><X size={14} /></button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div style={{ ...rCard, marginBottom: 22 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#12A100", marginBottom: 14, letterSpacing: 0.5 }}>🏆 PRODUCTOS MÁS VENDIDOS {isToday ? "(HOY)" : ""}</div>
        {byItem.length === 0 && <p style={{ color: "#5C7A3D", fontSize: 13 }}>Aún no hay ventas registradas ese día.</p>}
        {byItem.map(([name, qty], i) => (
          <div key={name} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4, color: "#000000" }}>
              <span>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "▫️"} {name}</span><span style={{ fontWeight: 700 }}>{qty}</span>
            </div>
            <div style={{ background: "rgba(18,161,0,0.08)", borderRadius: 6, height: 8, overflow: "hidden" }}>
              <div style={{ width: `${(qty / maxItemQty) * 100}%`, height: "100%", background: "linear-gradient(90deg, #E8862E, #D1453A)", borderRadius: 6 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 12 }}>
        <h3 style={{ fontSize: 13, textTransform: "uppercase", color: "#5C7A3D", margin: 0, fontWeight: 700, letterSpacing: 0.5 }}>🧾 Consumo por pedido — Historial de cobros</h3>
        <span style={{ fontSize: 10, color: "#27AE60", background: "rgba(74,222,128,0.12)", padding: "3px 10px", borderRadius: 20, fontWeight: 700 }}>🔒 Permanente — nunca se borra</span>
      </div>
      {dayPermanentSales.length === 0 && <p style={{ color: "#5C7A3D" }}>Sin cobros ese día.</p>}
      <div style={{ display: "grid", gap: 12 }}>
        {dayPermanentSales.slice().reverse().map((s) => (
          <div key={s.id} style={{ background: "linear-gradient(175deg, #FBF7EA, #F5EEDC)", border: "1px solid rgba(18,161,0,0.14)", borderRadius: 14, overflow: "hidden" }}>
            <div style={{ background: "rgba(18,161,0,0.03)", padding: "11px 15px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, borderBottom: "1px solid rgba(18,161,0,0.1)" }}>
              <div>
                <span style={{ fontWeight: 800, fontSize: 13.5, color: "#000000" }}>{s.kind === "delivery" ? "🛵" : "🍽️"} {s.ref}</span>
                <span style={{ fontSize: 11, color: "#5C7A3D", marginLeft: 8 }}>{new Date(s.time).toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })} · {methodLabel(s)}{s.discountAmount > 0 ? ` · 🏷️ -${money(s.discountAmount)}` : ""}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontWeight: 800, fontSize: 15, color: "#12A100" }}>{money(s.total)}</span>
              </div>
            </div>
            <div style={{ padding: "9px 15px" }}>
              {s.items.map((it) => (
                <div key={it.menuId} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "3px 0", color: "#5C7A3D" }}>
                  <span><strong style={{ color: "#000000" }}>{it.qty}x</strong> {it.name}{it.notes ? <span style={{ color: "#E8846B", fontStyle: "italic" }}> — {it.notes}</span> : ""}</span>
                  <span>{money(it.price * it.qty)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
const statCard = { background: "#fff", border: "1px solid #E5D9C3", borderRadius: 10, padding: 14 };
const statLabel = { fontSize: 12, color: "#8a7a63", marginBottom: 4 };
const statValue = { fontSize: 22, fontWeight: 800 };
// ===== Recibos para impresora térmica de 58 mm =====
// El driver "Generic / Text Only" ignora el diseño (columnas, tamaños, colores) y pega los pedazos de texto.
// Por eso cada recibo se arma como TEXTO PLANO: una línea = una cadena ya alineada con espacios, 32 columnas.
const THERMAL_COLS = 32;
// Solo caracteres que cualquier térmica imprime bien (sin tildes, ñ, ¡, emojis, etc.)
function thermalAscii(s) {
  return String(s == null ? "" : s)
    .replace(/[\u00A0\u202F\u2009]/g, " ")
    .replace(/N°|Nº/g, "No.")
    .replace(/[¡¿]/g, "")
    .replace(/[·•]/g, "-")
    .replace(/[–—]/g, "-")
    .replace(/[‘’´`]/g, "'")
    .replace(/[“”]/g, '"')
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function wrapText(text, cols) {
  const lines = [];
  let cur = "";
  String(text).split(" ").forEach((word) => {
    let w = word;
    while (w.length > cols) {
      if (cur) { lines.push(cur); cur = ""; }
      lines.push(w.slice(0, cols));
      w = w.slice(cols);
    }
    if (!w) return;
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= cols) cur += " " + w;
    else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  return lines;
}
// "izquierda ........ derecha" en una línea (o en dos si no cabe)
function twoCols(left, right, cols) {
  const l = String(left), r = String(right);
  if (!l) return [" ".repeat(Math.max(0, cols - r.length)) + r];
  if (l.length + r.length + 1 <= cols) return [l + " ".repeat(cols - l.length - r.length) + r];
  const ls = wrapText(l, cols);
  const last = ls[ls.length - 1];
  if (last.length + r.length + 1 <= cols) ls[ls.length - 1] = last + " ".repeat(cols - last.length - r.length) + r;
  else ls.push(" ".repeat(Math.max(0, cols - r.length)) + r);
  return ls;
}
function centerLine(t, cols) {
  return " ".repeat(Math.max(0, Math.floor((cols - t.length) / 2))) + t;
}
// Cada línea del recibo = { t: texto, a: "l"|"c" (alineación), b: negrita, s: 0 | "h" (alto doble) | "2" (doble ancho y alto) }
// Piezas comunes de los tickets de 58 mm: encabezado de marca, líneas punteadas y lista de productos
function thermalKit(cols) {
  const O = [];
  const dots = ". ".repeat(Math.floor(cols / 2)).trimEnd();
  const heavy = "=".repeat(cols);
  const add = (t, o = {}) => O.push({ t, a: "l", b: false, s: 0, ...o });
  const ctr = (t, o = {}) => wrapText(thermalAscii(t), o.s === "2" ? Math.floor(cols / 2) : cols).forEach((x) => add(x, { a: "c", ...o }));
  const two = (a2, b2, o = {}) => twoCols(thermalAscii(a2), thermalAscii(b2), cols).forEach((x) => add(x, o));
  const header = () => {
    ctr("EL SABOR", { b: true, s: "2" });
    ctr("DE LO NUESTRO", { b: true, s: "2" });
    ctr("M A S A T E P E", { b: true });
    ctr("Masaya, Nicaragua");
    ctr("-----  *  -----");
  };
  const itemLines = (items) => {
    items.forEach((it) => {
      two(`${it.qty} x ${it.name}`, money(it.price * it.qty));
      if (it.qty > 1) add("    (" + money(it.price) + " c/u)");
      if (it.notes) wrapText(thermalAscii("> " + it.notes), cols - 4).forEach((x) => add("    " + x));
    });
  };
  return { O, add, ctr, two, dots, heavy, header, itemLines };
}
function thermalOpsForSale(sale, cols = THERMAL_COLS) {
  const { O, ctr, two, add, dots, heavy, header, itemLines } = thermalKit(cols);
  const d = new Date(sale.time);
  const fecha = `${d.toLocaleDateString("es-NI")} ${d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}`;
  const tipo = sale.kind === "delivery" ? "DELIVERY" : sale.kind === "encargo" ? "ENCARGO" : "MESA";
  const tip = Number(sale.tip) || 0;
  const grand = (Number(sale.total) || 0) + tip;
  header();
  ctr("RECIBO DE PAGO", { b: true });
  if (sale.folio) ctr("Factura No. " + String(sale.folio).padStart(5, "0"));
  if (sale.reprint) ctr("*** REIMPRESION ***", { b: true });
  add(dots);
  two("Fecha", fecha);
  two(sale.ref || "", tipo === "MESA" ? "" : tipo, { b: true });
  add(dots);
  itemLines(sale.items || []);
  add(dots);
  if (sale.discountAmount > 0 || tip > 0) {
    two("Subtotal", money(sale.subtotal || sale.total));
    if (sale.discountAmount > 0) two("Descuento" + (sale.discountLabel ? " (" + sale.discountLabel + ")" : ""), "-" + money(sale.discountAmount));
    if (tip > 0) two("Propina", money(tip));
  }
  add(heavy);
  two("TOTAL", money(grand), { b: true, s: "h" });
  add(heavy);
  two("Pago", methodLabel(sale));
  if (sale.paidWith != null) {
    two("Efectivo recibido", money(sale.paidWith), { b: true });
    two("VUELTO", money(sale.changeGiven || 0), { b: true, s: "h" });
  }
  add(dots);
  ctr("Gracias por su preferencia", { b: true });
  ctr("Vuelva pronto");
  ctr("-----  *  -----");
  return O;
}
// Texto plano a partir de las ops (vista previa e impresión por navegador)
function linesFromOps(ops, cols = THERMAL_COLS) {
  const L = ops.map((o) => (o.a === "c" ? centerLine(o.t, cols) : o.t));
  L.push("", "", "", "", "");
  return L;
}
function thermalLinesForSale(sale, cols = THERMAL_COLS) {
  return linesFromOps(thermalOpsForSale(sale, cols), cols);
}
// Líneas de los comprobantes HTML -> ops (títulos y totales en negrita)
function opsFromLines(lines) {
  const trimmedEnd = [...lines];
  while (trimmedEnd.length && trimmedEnd[trimmedEnd.length - 1].trim() === "") trimmedEnd.pop();
  let firstDone = false;
  return trimmedEnd.map((l) => {
    const t = l.trim();
    if (!t) return { t: "", a: "l", b: false, s: 0 };
    const centered = /^\s+\S/.test(l) && !/\S\s{2,}\S/.test(l);
    const key = /^(TOTAL|EFECTIVO ESPERADO|NETO A PAGAR|SALDO A COBRAR|GANANCIA NETA REAL|ANTICIPO)/i.test(t);
    const heading = !/^[-=_]+$/.test(t) && t === t.toUpperCase() && /[A-Z]{3}/.test(t) && !/C\$/.test(t);
    let o = { t: centered ? t : l, a: centered ? "c" : "l", b: key || heading, s: key && centered ? "h" : 0 };
    if (!firstDone) { firstDone = true; o = { t, a: "c", b: true, s: "h" }; }
    return o;
  });
}
// Convierte los comprobantes HTML (corte, encargos, pago a empleado, reporte del día) a líneas de texto
function htmlToThermalLines(html, cols = THERMAL_COLS) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const L = [];
  const sep = "-".repeat(cols);
  const txt = (n) => thermalAscii(n.textContent);
  const hasCls = (n, re) => re.test(typeof n.className === "string" ? n.className : "");
  const centered = (n) => {
    for (let p = n; p && p.nodeType === 1; p = p.parentElement) {
      if (/text-align:\s*center/i.test(p.getAttribute("style") || "") || hasCls(p, /\b(header|name|title|big|sub)\b/)) return true;
    }
    return false;
  };
  const pushText = (n) => {
    const t = txt(n);
    if (!t) return;
    wrapText(t, cols).forEach((x) => L.push(centered(n) ? centerLine(x, cols) : x));
  };
  const pushCells = (n) => {
    const cells = [...n.children].map(txt).filter(Boolean);
    if (cells.length === 0) return;
    if (cells.length === 1) return pushText(n.children[0]);
    const mid = cells.slice(1, -1).join(" ");
    twoCols([cells[0], mid].filter(Boolean).join(" "), cells[cells.length - 1], cols).forEach((x) => L.push(x));
  };
  const BLOCKS = "div,p,table,tr,h1,h2,h3,hr,ul,li";
  function walk(el) {
    el.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        const t = thermalAscii(node.textContent);
        if (t) wrapText(t, cols).forEach((x) => L.push(x));
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName;
      if (["STYLE", "SCRIPT", "HEAD", "TITLE", "BR"].includes(tag)) return;
      if (tag === "HR" || hasCls(node, /\bsep\b/)) { L.push(sep); return; }
      if (tag === "TR") { pushCells(node); return; }
      if (hasCls(node, /\b(row|totals)\b/) && !node.querySelector(BLOCKS)) { pushCells(node); return; }
      if (hasCls(node, /\bsection-title\b/)) { const t = txt(node).toUpperCase(); if (t) { L.push(""); wrapText(t, cols).forEach((x) => L.push(x)); L.push(sep); } return; }
      if (hasCls(node, /\bsign\b/)) {
        [...node.children].forEach((c) => { L.push("", "", "_".repeat(cols)); wrapText(txt(c), cols).forEach((x) => L.push(centerLine(x, cols))); });
        return;
      }
      if (hasCls(node, /\blogo\b/)) return;
      if (/border-top/i.test(node.getAttribute("style") || "")) L.push(sep);
      if (tag === "H1" || hasCls(node, /\b(name|title|big)\b/)) {
        if (hasCls(node, /\b(title|big)\b/)) L.push(sep);
        pushText(node);
        if (hasCls(node, /\b(title|big)\b/)) L.push(sep);
        return;
      }
      if (node.querySelector(BLOCKS)) walk(node);
      else pushText(node);
    });
  }
  walk(doc.body);
  // quitar líneas vacías repetidas al inicio/final y dobles
  const out = [];
  L.forEach((x) => {
    if (x === "" && (out.length === 0 || out[out.length - 1] === "")) return;
    if (x === sep && out[out.length - 1] === sep) return;
    out.push(x);
  });
  out.push("", "", "", "", "");
  return out;
}
function thermEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
// --- Respaldo: imprimir con el navegador (solo texto, sin estilos) ---
function printThermalLinesBrowser(lines) {
  const body = lines.map((l) => `<div class="l">${thermEsc(l) || " "}</div>`).join("");
  const fullHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Recibo</title>
    <style>
      @page { size: 58mm auto; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; }
      body { padding: 2mm 1mm 12mm; width: 56mm; box-sizing: border-box; font-family: "Courier New", Courier, monospace; font-size: 9.4px; line-height: 1.25; font-weight: 700; color: #000; }
      .l { white-space: pre; min-height: 1.25em; }
    </style></head><body>${body}</body></html>`;
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(fullHtml);
  doc.close();
  setTimeout(() => {
    try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (e) {}
    setTimeout(() => { try { iframe.remove(); } catch (e) {} }, 60000);
  }, 120);
}
// --- Impresión directa ESC/POS: letras grandes, negrita, centrado ---
function escposFromOps(ops, withCutter) {
  const bytes = [];
  const push = (...b) => b.forEach((x) => bytes.push(x));
  push(0x1B, 0x40); // iniciar impresora
  ops.forEach((o) => {
    push(0x1B, 0x61, o.a === "c" ? 1 : 0);                                   // alineación
    push(0x1B, 0x45, o.b ? 1 : 0);                                            // negrita
    push(0x1D, 0x21, o.s === "2" ? 0x11 : o.s === "h" ? 0x01 : 0x00);        // tamaño
    for (const ch of String(o.t)) bytes.push(ch.charCodeAt(0) & 0x7F);       // texto ASCII
    push(0x0A);
  });
  push(0x1B, 0x61, 0, 0x1B, 0x45, 0, 0x1D, 0x21, 0);                         // volver a normal
  push(0x1B, 0x64, withCutter ? 3 : 5);                                       // avanzar papel
  if (withCutter) push(0x1D, 0x56, 0x42, 0x00);                               // corte parcial
  return Uint8Array.from(bytes);
}
function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
let qzLoadPromise = null;
let qzConfigCache = {}; // impresora -> configuración ya resuelta (no se vuelve a buscar en cada impresión)
let qzDownUntil = 0;    // si QZ falló hace poco, se imprime directo con el navegador sin volver a esperar
function withTimeout(promise, ms, msg) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), ms))]);
}
function loadQZ() {
  if (typeof window !== "undefined" && window.qz) return Promise.resolve(window.qz);
  if (!qzLoadPromise) {
    qzLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/qz-tray@2.2.4/qz-tray.js";
      s.onload = () => resolve(window.qz);
      s.onerror = () => { qzLoadPromise = null; reject(new Error("no se pudo cargar QZ Tray, revisa el internet")); };
      document.head.appendChild(s);
    });
  }
  return qzLoadPromise;
}
async function qzConnect(qz) {
  if (qz.websocket.isActive()) return;
  await withTimeout(qz.websocket.connect({ retries: 0, delay: 0 }), 3500, "QZ Tray no responde");
}
async function qzResolveConfig(qz, printerName) {
  if (qzConfigCache[printerName]) return qzConfigCache[printerName];
  let printer = await withTimeout(qz.printers.find(printerName), 4000, "no se encontró la impresora");
  if (Array.isArray(printer)) printer = printer[0];
  const cfg = qz.configs.create(printer);
  qzConfigCache[printerName] = cfg;
  return cfg;
}
async function printViaQZ(bytes, printerName) {
  const qz = await withTimeout(loadQZ(), 4000, "no se pudo cargar QZ Tray, revisa el internet");
  await qzConnect(qz);
  const cfg = await qzResolveConfig(qz, printerName);
  await withTimeout(qz.print(cfg, [{ type: "raw", format: "command", flavor: "base64", data: bytesToBase64(bytes) }]), 8000, "la impresora tardó demasiado");
}
// Precalienta QZ al abrir el sistema (y lo mantiene vivo) para que la impresión sea instantánea
async function warmUpPrinter() {
  const cfg = getPrinterSettings();
  if (cfg.mode !== "qz") return;
  try {
    const qz = await loadQZ();
    await qzConnect(qz);
    await qzResolveConfig(qz, cfg.printer);
    qzDownUntil = 0;
  } catch (e) {}
}
// Aviso corto que NO bloquea la pantalla (reemplaza al mensaje con botón Aceptar)
function showPrintNotice(msg) {
  try {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:300;max-width:90vw;background:#14210F;color:#fff;padding:12px 18px;border-radius:14px;font:700 13px 'Plus Jakarta Sans',Arial,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.35);text-align:center";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  } catch (e) {}
}
function getPrinterSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem("pos_printer_settings") || "{}"); } catch (e) {}
  return { mode: s.mode === "qz" ? "qz" : "browser", printer: s.printer || "AON 58mm", cut: !!s.cut, style: s.style === "text" ? "text" : "elegant" };
}
function savePrinterSettings(s) {
  try { localStorage.setItem("pos_printer_settings", JSON.stringify(s)); } catch (e) {}
}
// Punto único de impresión: directo por QZ si está activado; si falla, cae al navegador (sin ventanas que bloqueen).
async function printThermalOps(ops, override, opts = {}) {
  if (typeof window !== "undefined" && window.__thermalCapture) { window.__thermalCapture(ops); return { ok: true, via: "test" }; }
  const cfg = override || getPrinterSettings();
  if (cfg.mode === "qz" && (opts.silent || Date.now() >= qzDownUntil)) {
    try {
      await printViaQZ(escposFromOps(ops, cfg.cut), cfg.printer);
      qzDownUntil = 0;
      return { ok: true, via: "qz" };
    } catch (e) {
      qzDownUntil = Date.now() + 45000; // no volver a esperar a QZ por un rato
      qzConfigCache = {};
      const reason = (e && (e.message || String(e))) || "error desconocido";
      if (opts.silent) return { ok: false, via: "qz", error: reason };
      showPrintNotice("Impresión directa no disponible (" + reason + "). Se imprimió con el navegador. Revisa que QZ Tray esté abierto.");
    }
  }
  printThermalLinesBrowser(linesFromOps(ops));
  return { ok: true, via: "browser" };
}
function printHtml58(html) { return printThermalOps(opsFromLines(htmlToThermalLines(html))); }

// ====== Ticket ELEGANTE: se dibuja como imagen (384 puntos = papel de 58 mm) con tipografía fina, sello y recuadros ======
const TICKET_W = 384;
function ticketModelFromSale(sale) {
  const d = new Date(sale.time);
  const tip = Number(sale.tip) || 0;
  return {
    title: "RECIBO DE PAGO",
    folio: sale.folio ? String(sale.folio).padStart(5, "0") : "",
    reprint: !!sale.reprint,
    fecha: `${d.toLocaleDateString("es-NI")}  ${d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}`,
    ref: sale.ref || "",
    tipo: sale.kind === "delivery" ? "DELIVERY" : sale.kind === "encargo" ? "ENCARGO" : "",
    items: sale.items || [],
    subtotal: sale.subtotal || sale.total || 0,
    discountAmount: sale.discountAmount || 0,
    discountLabel: sale.discountLabel || "",
    tip,
    total: (Number(sale.total) || 0) + tip,
    totalLabel: "TOTAL",
    method: methodLabel(sale),
    paidWith: sale.paidWith != null ? sale.paidWith : null,
    changeGiven: sale.changeGiven || 0,
    footer: ["Gracias por su preferencia", "Vuelva pronto"],
  };
}
function ticketModelFromAccount(o, discount, tip, extra = {}) {
  const items = o.items || [];
  const subtotal = orderTotal(items);
  const dv = discount && discount.value > 0 ? discount : null;
  const discountAmt = dv ? (dv.type === "percent" ? Math.round(subtotal * (dv.value / 100)) : Math.min(dv.value, subtotal)) : 0;
  const tipAmt = Number(tip) || 0;
  const d = new Date();
  return {
    title: extra.title || "PRECUENTA",
    extraLines: extra.lines || [],
    folio: "",
    reprint: false,
    fecha: `${d.toLocaleDateString("es-NI")}  ${d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}`,
    ref: o.label || "",
    tipo: o.kind === "delivery" ? (o.type === "pickup" ? "PARA LLEVAR" : "DELIVERY") : "",
    items,
    subtotal,
    discountAmount: discountAmt,
    discountLabel: dv && dv.type === "percent" ? dv.value + "%" : "",
    tip: tipAmt,
    total: Math.max(0, subtotal - discountAmt) + tipAmt,
    totalLabel: extra.totalLabel || "TOTAL A PAGAR",
    method: null,
    paidWith: null,
    changeGiven: 0,
    footer: extra.footer || ["Revise su consumo antes de pagar", "Gracias por su preferencia"],
  };
}
async function renderTicketCanvas(m) {
  try {
    await withTimeout(Promise.all([
      document.fonts.load("600 40px Fraunces"),
      document.fonts.load("500 20px Fraunces"),
      document.fonts.load("500 16px 'Plus Jakarta Sans'"),
      document.fonts.load("700 18px 'Plus Jakarta Sans'"),
    ]), 1200, "fuentes");
  } catch (e) {}
  const SERIF = "Fraunces, Georgia, 'Times New Roman', serif";
  const SANS = "'Plus Jakarta Sans', Arial, Helvetica, sans-serif";
  const W = TICKET_W, PAD = 14, R = W - PAD, CX = W / 2;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = 1100 + m.items.length * 120;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  g.strokeStyle = "#000";
  g.textBaseline = "alphabetic";
  const font = (w, size, fam, italic) => { g.font = `${italic ? "italic " : ""}${w} ${size}px ${fam}`; };
  const spacedW = (t, sp) => { let w = 0; for (const ch of t) w += g.measureText(ch).width + sp; return w - sp; };
  const drawSpaced = (t, x, y, sp) => { let px = x; for (const ch of t) { g.fillText(ch, px, y); px += g.measureText(ch).width + sp; } };
  const center = (t, y, w, size, fam, italic, sp) => {
    font(w, size, fam, italic);
    g.textAlign = "left";
    if (sp) drawSpaced(t, CX - spacedW(t, sp) / 2, y, sp);
    else { g.textAlign = "center"; g.fillText(t, CX, y); g.textAlign = "left"; }
  };
  const put = (t, x, y, w, size, fam, italic) => { font(w, size, fam || SANS, italic); g.textAlign = "left"; g.fillText(t, x, y); };
  const putR = (t, x, y, w, size, fam, italic) => { font(w, size, fam || SANS, italic); g.textAlign = "right"; g.fillText(t, x, y); g.textAlign = "left"; };
  const wrapLines = (t, maxW) => {
    const words = String(t).split(" ");
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      const test = cur ? cur + " " + w : w;
      if (!cur || g.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  };
  const fitSize = (t, w, maxSize, minSize, fam, italic, maxW) => {
    let sz = maxSize;
    while (sz > minSize) { font(w, sz, fam, italic); if (g.measureText(t).width <= maxW) break; sz -= 1; }
    return sz;
  };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const dashed = (y) => { g.save(); g.lineWidth = 1.5; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(PAD, y); g.lineTo(R, y); g.stroke(); g.restore(); };
  const diamond = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); };
  const ornament = (y) => {
    g.save();
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(PAD + 12, y); g.lineTo(CX - 18, y); g.moveTo(CX + 18, y); g.lineTo(R - 12, y); g.stroke();
    diamond(CX, y, 6); diamond(CX - 26, y, 3); diamond(CX + 26, y, 3); diamond(PAD + 5, y, 3); diamond(R - 5, y, 3);
    g.restore();
  };
  const row = (label, value, y, bold) => { put(label, PAD, y, 500, 16, SANS); putR(value, R, y, bold ? 700 : 600, 16, SANS); };

  // ---- Sello de marca ----
  let y = 14;
  const ecy = y + 38;
  g.lineWidth = 2;
  g.beginPath(); g.arc(CX, ecy, 37, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(CX, ecy, 31, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff";
  center("SN", ecy + 9, 600, 27, SERIF, true);
  g.fillStyle = "#000";
  y = ecy + 37 + 12;
  center("El Sabor", y + 32, 600, 44, SERIF);
  y += 44;
  center("de lo Nuestro", y + 20, 500, 27, SERIF, true);
  y += 34;
  center("MASATEPE", y + 14, 700, 15, SANS, false, 8);
  y += 24;
  center("Masaya, Nicaragua", y + 14, 500, 15, SANS);
  y += 28;
  ornament(y);
  y += 20;

  // ---- Título en banda negra ----
  rr(PAD, y, W - PAD * 2, 40, 12);
  g.fill();
  g.fillStyle = "#fff";
  font(700, 17, SANS);
  drawSpaced(m.title, CX - spacedW(m.title, 4) / 2, y + 26, 4);
  g.fillStyle = "#000";
  y += 40 + 8;
  if (m.folio) { center("Factura No. " + m.folio, y + 16, 600, 16, SANS); y += 24; }
  if (m.reprint) { center("- REIMPRESION -", y + 16, 700, 15, SANS, false, 3); y += 24; }
  y += 4;
  row("Fecha", m.fecha, y + 16);
  y += 28;
  put(m.ref, PAD, y + 18, 700, 19, SANS);
  if (m.tipo) putR(m.tipo, R, y + 18, 700, 15, SANS);
  y += 30;
  (m.extraLines || []).forEach((ln) => {
    font(500, 15, SANS);
    wrapLines(ln, W - PAD * 2).forEach((l2) => { put(l2, PAD, y + 12, 500, 15, SANS); y += 20; });
  });
  if ((m.extraLines || []).length) y += 4;
  dashed(y);
  y += 16;

  // ---- Productos ----
  m.items.forEach((it) => {
    const priceTxt = money(it.price * it.qty);
    font(700, 18, SANS);
    const pw = g.measureText(priceTxt).width;
    const nameX = PAD + 40;
    font(600, 18, SANS);
    const lines = wrapLines(it.name, R - nameX - pw - 10);
    put(`${it.qty}×`, PAD, y + 18, 700, 18, SANS);
    lines.forEach((ln, i) => put(ln, nameX, y + 18 + i * 22, 600, 18, SANS));
    putR(priceTxt, R, y + 18, 700, 18, SANS);
    y += 18 + (lines.length - 1) * 22;
    if (it.qty > 1) { y += 19; put(`${money(it.price)} c/u`, nameX, y, 500, 14, SANS); }
    if (it.notes) {
      font(500, 14, SANS, true);
      wrapLines("› " + it.notes, R - nameX).forEach((ln) => { y += 18; put(ln, nameX, y, 500, 14, SANS, true); });
    }
    y += 16;
  });
  dashed(y);
  y += 22;

  // ---- Subtotal / descuento / propina ----
  if (m.discountAmount > 0 || m.tip > 0) {
    row("Subtotal", money(m.subtotal), y);
    y += 26;
    if (m.discountAmount > 0) { row("Descuento" + (m.discountLabel ? " (" + m.discountLabel + ")" : ""), "-" + money(m.discountAmount), y); y += 26; }
    if (m.tip > 0) { row("Propina", money(m.tip), y); y += 26; }
    y += 4;
  }

  // ---- TOTAL en recuadro doble ----
  const bh = 72;
  g.lineWidth = 3;
  rr(PAD + 1.5, y, W - PAD * 2 - 3, bh, 10);
  g.stroke();
  g.lineWidth = 1;
  rr(PAD + 7, y + 6, W - PAD * 2 - 14, bh - 12, 6);
  g.stroke();
  font(700, 17, SANS);
  const lw = g.measureText(m.totalLabel).width;
  const amt = money(m.total);
  const asz = fitSize(amt, 700, 38, 18, SERIF, false, W - PAD * 2 - 36 - lw - 12);
  put(m.totalLabel, PAD + 18, y + bh / 2 + 6, 700, 17, SANS);
  putR(amt, R - 18, y + bh / 2 + asz * 0.34, 700, asz, SERIF);
  y += bh + (m.method ? 34 : 18);

  // ---- Pago / recibido / vuelto ----
  if (m.method) { row("Forma de pago", m.method, y, true); y += 28; }
  if (m.paidWith != null) {
    row("Efectivo recibido", money(m.paidWith), y, true);
    y += 14;
    const vh = 60;
    rr(PAD, y, W - PAD * 2, vh, 12);
    g.fill();
    g.fillStyle = "#fff";
    font(700, 17, SANS);
    drawSpaced("VUELTO", PAD + 18, y + vh / 2 + 6, 3);
    const vamt = money(m.changeGiven);
    const vsz = fitSize(vamt, 700, 34, 18, SERIF, false, W - PAD * 2 - 36 - 110);
    putR(vamt, R - 18, y + vh / 2 + vsz * 0.34, 700, vsz, SERIF);
    g.fillStyle = "#000";
    y += vh + 18;
  } else {
    y += 2;
  }

  // ---- Despedida ----
  ornament(y + 4);
  y += 30;
  const fsz = fitSize(m.footer[0], 600, 25, 14, SERIF, true, W - PAD * 2);
  center(m.footer[0], y + 22, 600, fsz, SERIF, true);
  y += 34;
  const f2 = fitSize(m.footer[1], 500, 16, 11, SANS, false, W - PAD * 2 - 20);
  center(m.footer[1], y + 14, 500, f2, SANS, false, 1);
  y += 34;
  ornament(y);
  y += 26;

  const out = document.createElement("canvas");
  out.width = W;
  out.height = Math.ceil(y + 8);
  const og = out.getContext("2d");
  og.fillStyle = "#fff";
  og.fillRect(0, 0, W, out.height);
  og.drawImage(c, 0, 0);
  return out;
}
// Imagen -> comandos ESC/POS de trama (GS v 0), en franjas para no saturar la memoria de la impresora
function escposRasterBytes(canvas, withCutter) {
  const w = canvas.width, h = canvas.height;
  const px = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const bw = Math.ceil(w / 8);
  const out = [0x1B, 0x40];
  const BAND = 192;
  for (let y0 = 0; y0 < h; y0 += BAND) {
    const rows = Math.min(BAND, h - y0);
    out.push(0x1D, 0x76, 0x30, 0x00, bw & 255, bw >> 8, rows & 255, rows >> 8);
    for (let y = y0; y < y0 + rows; y++) {
      for (let xb = 0; xb < bw; xb++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = xb * 8 + bit;
          if (x < w) {
            const i = (y * w + x) * 4;
            const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            if (lum < 150) byte |= 0x80 >> bit;
          }
        }
        out.push(byte);
      }
    }
  }
  out.push(0x1B, 0x64, withCutter ? 3 : 5);
  if (withCutter) out.push(0x1D, 0x56, 0x42, 0x00);
  return Uint8Array.from(out);
}
function printImageBrowser(dataUrl) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Recibo</title><style>@page{size:58mm auto;margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:56mm;margin:0 auto 12mm}</style></head><body><img id="t" src="${dataUrl}"></body></html>`;
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
  const go = () => {
    try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (e) {}
    setTimeout(() => { try { iframe.remove(); } catch (e) {} }, 60000);
  };
  const img = doc.getElementById("t");
  if (img && !img.complete) img.onload = () => setTimeout(go, 80);
  else setTimeout(go, 120);
}
// Imprime el ticket elegante (directo por QZ o por el navegador); si algo falla, usa el ticket de texto.
async function printTicketModel(model, textFallback, override, opts = {}) {
  const cfg = override || getPrinterSettings();
  if (cfg.style === "text" && textFallback) return textFallback(override, opts);
  // El ticket elegante es una imagen: el driver "Generic / Text Only" de Windows no imprime imágenes,
  // así que por el navegador se usa el ticket de texto. La imagen solo sale con impresión directa (QZ).
  if (cfg.mode !== "qz" && textFallback) return textFallback(override, opts);
  let canvas;
  try { canvas = await renderTicketCanvas(model); }
  catch (e) { return textFallback ? textFallback(override, opts) : { ok: false, via: "canvas", error: "no se pudo dibujar el ticket" }; }
  if (cfg.mode === "qz" && (opts.silent || Date.now() >= qzDownUntil)) {
    try {
      await printViaQZ(escposRasterBytes(canvas, cfg.cut), cfg.printer);
      qzDownUntil = 0;
      return { ok: true, via: "qz" };
    } catch (e) {
      qzDownUntil = Date.now() + 45000;
      qzConfigCache = {};
      const reason = (e && (e.message || String(e))) || "error desconocido";
      if (opts.silent) return { ok: false, via: "qz", error: reason };
      showPrintNotice("Impresión directa no disponible (" + reason + "). Se imprimió con el navegador. Revisa que QZ Tray esté abierto.");
    }
  }
  if (textFallback) return textFallback(override, opts);
  printImageBrowser(canvas.toDataURL("image/png"));
  return { ok: true, via: "browser" };
}
function printThermalReceipt(sale) {
  return printTicketModel(ticketModelFromSale(sale), (ov, op) => printThermalOps(thermalOpsForSale(sale), ov, op));
}

// PRECUENTA para el cliente (antes de pagar): sin folio, no cobra ni cierra la mesa.
function thermalOpsForAccount(o, discount, tip, cols = THERMAL_COLS) {
  const { O, ctr, two, add, dots, heavy, header, itemLines } = thermalKit(cols);
  const items = o.items || [];
  const subtotal = orderTotal(items);
  const dv = discount && discount.value > 0 ? discount : null;
  const discountAmt = dv ? (dv.type === "percent" ? Math.round(subtotal * (dv.value / 100)) : Math.min(dv.value, subtotal)) : 0;
  const tipAmt = Number(tip) || 0;
  const total = Math.max(0, subtotal - discountAmt) + tipAmt;
  const d = new Date();
  const fecha = `${d.toLocaleDateString("es-NI")} ${d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit" })}`;
  const tipo = o.kind === "delivery" ? (o.type === "pickup" ? "PARA LLEVAR" : "DELIVERY") : "";
  header();
  ctr(o.ticketTitle || "PRECUENTA", { b: true, s: "2" });
  add(dots);
  two("Fecha", fecha);
  two(o.label || "", tipo, { b: true });
  if (o.phone) wrapText(thermalAscii("Tel: " + o.phone), cols).forEach((x) => add(x));
  if (o.address) wrapText(thermalAscii("Dir: " + o.address), cols).forEach((x) => add(x));
  add(dots);
  itemLines(items);
  add(dots);
  if (discountAmt > 0 || tipAmt > 0) {
    two("Subtotal", money(subtotal));
    if (discountAmt > 0) two("Descuento" + (dv.type === "percent" ? " (" + dv.value + "%)" : ""), "-" + money(discountAmt));
    if (tipAmt > 0) two("Propina", money(tipAmt));
  }
  add(heavy);
  two("TOTAL A PAGAR", money(total), { b: true, s: "h" });
  add(heavy);
  ctr(o.ticketFooter || "Revise antes de pagar");
  ctr("Gracias por su preferencia", { b: true });
  ctr("-----  *  -----");
  return O;
}
// Ticket del pedido de Delivery / Para llevar: cliente, teléfono, dirección, productos, envío y total
function printDeliveryTicket(d) {
  const items = itemsWithFee(d);
  if (!items.length) return null;
  const isPickup = d.type === "pickup";
  const lines = [];
  if (d.phone) lines.push("Tel: " + d.phone);
  if (d.address) lines.push("Dir: " + d.address);
  const title = isPickup ? "PARA LLEVAR" : "PEDIDO A DOMICILIO";
  const o = { kind: "delivery", type: d.type, label: d.customer, items, phone: d.phone, address: d.address, ticketTitle: title, ticketFooter: "Buen provecho" };
  return printTicketModel(
    ticketModelFromAccount(o, null, 0, { title, lines, totalLabel: "TOTAL", footer: ["Gracias por su preferencia", "Buen provecho"] }),
    (ov, op) => printThermalOps(thermalOpsForAccount(o, null, 0), ov, op)
  );
}
function printCuentaTicket(o, discount, tip) {
  return printTicketModel(ticketModelFromAccount(o, discount, tip), (ov, op) => printThermalOps(thermalOpsForAccount(o, discount, tip), ov, op));
}
function PrinterSettingsModal({ onClose }) {
  const initial = getPrinterSettings();
  const [mode, setMode] = useState(initial.mode);
  const [printer, setPrinter] = useState(initial.printer);
  const [cut, setCut] = useState(initial.cut);
  const [style, setStyle] = useState(initial.style);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  async function test() {
    setBusy(true);
    setMsg(null);
    const testSale = { time: Date.now(), ref: "PRUEBA", kind: "mesa", method: "Efectivo", total: 150, subtotal: 150, discountAmount: 0, tip: 0, items: [{ qty: 1, name: "Producto de prueba", price: 100, notes: "" }, { qty: 1, name: "Otro producto", price: 50, notes: "sin salsa" }] };
    const r = await printTicketModel(ticketModelFromSale(testSale), (ov, op) => printThermalOps(thermalOpsForSale(testSale), ov, op), { mode, printer: printer.trim() || "AON 58mm", cut, style }, { silent: true });
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: r.via === "qz" ? "Listo: se mandó a la impresora. Revisa el papel." : "Se mandó por el navegador." } : { ok: false, text: "No funcionó: " + r.error });
  }
  function save() {
    savePrinterSettings({ mode, printer: printer.trim() || "AON 58mm", cut, style });
    onClose();
  }
  const card = (id, title, desc) => (
    <button
      onClick={() => setMode(id)}
      style={{ textAlign: "left", width: "100%", padding: "12px 14px", marginBottom: 8, borderRadius: 14, cursor: "pointer", fontFamily: "inherit", color: UI.text,
        border: `1.5px solid ${mode === id ? UI.green : UI.line}`, background: mode === id ? UI.greenTint : "#fff" }}
    >
      <div style={{ fontWeight: 800, fontSize: 13.5 }}>{mode === id ? "● " : "○ "}{title}</div>
      <div style={{ fontSize: 12, color: UI.muted, marginTop: 3 }}>{desc}</div>
    </button>
  );
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(20,33,15,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 90, padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 22, width: "100%", maxWidth: 440, maxHeight: "92vh", overflow: "auto", padding: 22, fontFamily: UI.font, color: UI.text, boxShadow: "0 24px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Impresora de recibos</div>
          <button onClick={onClose} style={{ border: `1px solid ${UI.line}`, background: "#fff", borderRadius: "50%", width: 34, height: 34, cursor: "pointer", fontSize: 15 }}>✕</button>
        </div>
        {card("qz", "Directa (recomendado)", "Letras grandes, negrita y centrado. Necesita el programa gratis QZ Tray en esta computadora.")}
        {card("browser", "Por el navegador", "Usa el cuadro de impresión de Windows. No necesita instalar nada.")}
        <div style={{ fontSize: 12, fontWeight: 700, color: UI.muted, margin: "10px 0 6px" }}>Estilo del ticket</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          {[["elegant", "✨ Elegante", "Letras finas y sello. Solo con impresión directa (QZ Tray)"], ["text", "Texto", "Sencillo y muy rápido"]].map(([id, t, d]) => (
            <button key={id} onClick={() => setStyle(id)} style={{ flex: 1, textAlign: "left", padding: "10px 12px", borderRadius: 14, cursor: "pointer", fontFamily: "inherit", color: UI.text, border: `1.5px solid ${style === id ? UI.green : UI.line}`, background: style === id ? UI.greenTint : "#fff" }}>
              <div style={{ fontWeight: 800, fontSize: 13 }}>{t}</div>
              <div style={{ fontSize: 11.5, color: UI.muted, marginTop: 2 }}>{d}</div>
            </button>
          ))}
        </div>
        {mode === "qz" && (
          <div style={{ background: UI.soft, borderRadius: 14, padding: "12px 14px", margin: "4px 0 12px", fontSize: 12.5, lineHeight: 1.5 }}>
            <b>Una sola vez:</b><br />
            1. Descarga e instala QZ Tray desde <b>qz.io/download</b>.<br />
            2. Ábrelo (queda un ícono junto al reloj).<br />
            3. Toca "Probar impresión" y en el aviso de QZ elige <b>Allow</b> y marca <b>Remember this decision</b>.
          </div>
        )}
        <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: UI.muted, margin: "6px 0 4px" }}>Nombre de la impresora en Windows</label>
        <input value={printer} onChange={(e) => setPrinter(e.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 12, border: `1px solid ${UI.line}`, fontSize: 14, fontFamily: "inherit" }} />
        <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "12px 0", fontSize: 13 }}>
          <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Mi impresora tiene cuchilla de corte
        </label>
        {msg && (
          <div style={{ padding: "10px 12px", borderRadius: 12, fontSize: 13, marginBottom: 12, background: msg.ok ? UI.greenTint : UI.redTint, color: msg.ok ? UI.greenDark : "#A5302A", fontWeight: 600 }}>{msg.text}</div>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={test} disabled={busy} style={{ flex: 1, padding: "12px 0", borderRadius: 14, border: `1px solid ${UI.line}`, background: "#fff", fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>
            {busy ? "Probando..." : "Probar impresión"}
          </button>
          <button onClick={save} style={{ flex: 1, padding: "12px 0", borderRadius: 14, border: "none", background: UI.green, color: "#fff", fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" }}>Guardar</button>
        </div>
      </div>
    </div>
  );
}
function ReceiptModal({ sale, onClose }) {
  const date = new Date(sale.time);
  const [contact, setContact] = useState(sale.phone || "");
  const [autoPrint, setAutoPrint] = useState(() => { try { return localStorage.getItem("pos_autoprint") === "1"; } catch (e) { return false; } });
  const [ticketImg, setTicketImg] = useState(null);
  useEffect(() => {
    let alive = true;
    const ps = getPrinterSettings();
    if (ps.style !== "text" && ps.mode === "qz") {
      renderTicketCanvas(ticketModelFromSale(sale)).then((cv) => { if (alive) setTicketImg(cv.toDataURL("image/png")); }).catch(() => {});
    }
    return () => { alive = false; };
  }, [sale]);
  useEffect(() => {
    // Si el cajero lo activó, el recibo sale impreso apenas se cobra (no en reimpresiones)
    if (autoPrint && !sale.reprint) { try { printThermalReceipt(sale); } catch (e) {} }
    // eslint-disable-next-line
  }, []);
  const receiptText = [
    RESTAURANT_NAME,
    date.toLocaleString("es-NI"),
    sale.ref,
    "",
    ...sale.items.map((it) => `${it.qty}x ${it.name} - ${money(it.price * it.qty)}`),
    "",
    ...(sale.discountAmount > 0 ? [`Subtotal: ${money(sale.subtotal)}`, `Descuento (${sale.discountLabel}): -${money(sale.discountAmount)}`] : []),
    `Total: ${money(sale.total)}`,
    `Pago: ${methodLabel(sale)}`,
    ...(sale.tip > 0 ? [`Propina: ${money(sale.tip)}`, `Total a pagar: ${money((sale.total || 0) + sale.tip)}`] : []),
    ...(sale.paidWith != null ? [`Recibido: ${money(sale.paidWith)}`, `Vuelto: ${money(sale.changeGiven || 0)}`] : []),
    "",
    "¡Gracias por su compra!",
  ].join("\n");
  function sendWhatsapp() {
    const digits = contact.replace(/[^0-9]/g, "");
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(receiptText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(receiptText)}`;
    window.open(url, "_blank");
  }
  function sendEmail() {
    const url = `mailto:${contact.includes("@") ? contact : ""}?subject=${encodeURIComponent("Recibo - " + RESTAURANT_NAME)}&body=${encodeURIComponent(receiptText)}`;
    window.open(url, "_blank");
  }
  const ORANGE = "#E8862E";
  const INK = "#1a1410";
  const MUTED = "#8a7a63";
  const LINE = "#E5D9C3";
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(20,14,8,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 12 }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&display=swap');`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#FBF7EA", borderRadius: 16, width: "100%", maxWidth: 300, maxHeight: "92vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,0.45)", border: `1px solid ${LINE}` }}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "6px 8px 0", flexShrink: 0 }}>
          <button
            onClick={onClose}
            title="Cerrar"
            style={{ width: 26, height: 26, borderRadius: "50%", border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: INK }}
          >
            <X size={14} />
          </button>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
          <div style={{ background: "#fff", margin: "2px 10px 10px", borderRadius: 6, boxShadow: "0 1px 6px rgba(0,0,0,0.2)", padding: "12px 10px", overflowX: "auto" }}>
            {ticketImg ? (
              <img id="printable-receipt" src={ticketImg} alt="Recibo" style={{ display: "block", width: "100%", maxWidth: 384, margin: "0 auto" }} />
            ) : (
              <pre id="printable-receipt" style={{ margin: 0, fontFamily: '"Courier New", Courier, monospace', fontSize: 12, lineHeight: 1.35, color: "#000", fontWeight: 700, whiteSpace: "pre" }}>
                {thermalLinesForSale(sale).join("\n")}
              </pre>
            )}
          </div>
          {sale.paidWith != null && (
            <div style={{ display: "flex", gap: 8, padding: "0 12px 8px" }}>
              <div style={{ flex: 1, textAlign: "center", padding: "8px 6px", borderRadius: 10, background: "#fff", border: `1px solid ${LINE}` }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1, color: MUTED }}>RECIBIDO</div>
                <div style={{ fontWeight: 800, fontSize: 16, color: INK }}>{money(sale.paidWith)}</div>
              </div>
              <div style={{ flex: 1, textAlign: "center", padding: "8px 6px", borderRadius: 10, background: "linear-gradient(135deg, #34D399, #059669)", color: "#fff" }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1, opacity: 0.9 }}>VUELTO</div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{money(sale.changeGiven || 0)}</div>
              </div>
            </div>
          )}
          <div style={{ padding: "4px 12px 10px" }}>
            <input
              placeholder="WhatsApp o correo (opcional)"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              style={{ width: "100%", padding: 8, borderRadius: 8, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12.5, boxSizing: "border-box", marginBottom: 6 }}
            />
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={sendWhatsapp} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", background: "#25D366", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                WhatsApp
              </button>
              <button onClick={sendEmail} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", background: INK, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                Correo
              </button>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED, marginTop: 8, cursor: "pointer", fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={autoPrint}
                onChange={(e) => { setAutoPrint(e.target.checked); try { localStorage.setItem("pos_autoprint", e.target.checked ? "1" : "0"); } catch (err) {} }}
              />
              Imprimir el recibo automáticamente al cobrar
            </label>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, padding: 10, borderTop: `1px solid ${LINE}`, flexShrink: 0, background: "#FBF7EA" }}>
          <button onClick={onClose} style={{ flex: 1, padding: 11, borderRadius: 10, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontWeight: 700 }}>Cerrar</button>
          <button
            onClick={() => printThermalReceipt(sale)}
            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: 11, borderRadius: 10, border: "none", background: `linear-gradient(135deg, #D1453A, ${ORANGE})`, color: "#fff", fontWeight: 800, cursor: "pointer" }}
          >
            <Printer size={16} /> Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}
function CuentaCard({ o, onCharge }) {
  const [method, setMethod] = useState("Efectivo");
  const [bank, setBank] = useState("");
  const [fiadoPerson, setFiadoPerson] = useState("");
  const [panel, setPanel] = useState(null);
  const [discType, setDiscType] = useState("percent");
  const [discVal, setDiscVal] = useState("");
  const [tip, setTip] = useState("");
  const [cashGiven, setCashGiven] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [evenN, setEvenN] = useState(0);
  const DARK = "#1a130d";
  const DARK2 = "#2a1f16";
  const GOLD = "#12A100";
  const EMBER = "#D1453A";
  const AMBER = "#E8862E";
  const BLUE = "#3E7FD9";
  const TEXT = "#000000";
  const MUTED = "#5C7A3D";
  const LINE = "rgba(18,161,0,0.18)";
  const subtotal = orderTotal(o.items);
  const isSplitting = panel === "dividir";
  const chargeItems = isSplitting ? o.items.filter((it) => selectedIds.includes(it.menuId)) : o.items;
  const chargeTotal = orderTotal(chargeItems);
  const dv = Number(discVal) || 0;
  const disc = !isSplitting && dv > 0 ? { type: discType, value: dv } : null;
  const discountAmt = disc ? (discType === "percent" ? Math.round(subtotal * (dv / 100)) : Math.min(dv, subtotal)) : 0;
  const finalTotal = isSplitting ? chargeTotal : Math.max(0, subtotal - discountAmt);
  const tipAmt = isSplitting ? 0 : (Number(tip) || 0);
  const dueTotal = finalTotal + tipAmt;
  const needsBank = method === "Tarjeta" || method === "Transferencia";
  const blocked = (needsBank && !bank) || (method === "Fiado" && !fiadoPerson.trim()) || (isSplitting && selectedIds.length === 0);
  const cashNum = cashGiven === "" ? null : Number(cashGiven);
  const change = cashNum === null ? null : cashNum - dueTotal;
  const itemCount = o.items.reduce((s, it) => s + it.qty, 0);
  const accent = o.kind === "table" ? "#E8846B" : (o.type === "pickup" ? AMBER : BLUE);
  const icon = o.kind === "table" ? "🍽️" : (o.type === "pickup" ? "🥡" : "🛵");
  const canSplit = o.kind === "table" && o.items.length > 1;
  const chip = (active, color) => ({
    padding: "4px 9px", borderRadius: 20, cursor: "pointer", fontWeight: 800, fontSize: 10.5,
    border: active ? `1.5px solid ${color}` : `1px solid ${LINE}`,
    background: active ? `${color}1F` : "#fff",
    color: active ? color : MUTED,
  });
  const fieldStyle = { padding: 7, borderRadius: 8, border: `1px solid ${LINE}`, background: "#fff", color: TEXT, fontSize: 12.5, fontFamily: "inherit", boxSizing: "border-box" };
  function togglePanel(id) {
    setPanel(panel === id ? null : id);
    if (id === "dividir") setSelectedIds([]);
    if (id === "partes") setEvenN(0);
  }
  function toggleItem(menuId) {
    setSelectedIds((cur) => (cur.includes(menuId) ? cur.filter((x) => x !== menuId) : [...cur, menuId]));
  }
  function charge() {
    if (blocked) return;
    playChaChing();
    if (isSplitting) {
      onCharge(o.kind, o.id, method, null, null, selectedIds, bank, fiadoPerson);
      setSelectedIds([]); setPanel(null); setCashGiven("");
    } else {
      onCharge(o.kind, o.id, method, disc, tip, undefined, bank, fiadoPerson);
    }
  }
  const tools = [
    ...(canSplit ? [{ id: "dividir", label: "✂️ Dividir", color: BLUE }, { id: "partes", label: "🧮 Partes", color: "#9C63D8" }] : []),
    { id: "desc", label: dv > 0 ? "🏷️ Desc. ✓" : "🏷️ Desc.", color: EMBER },
    { id: "propina", label: Number(tip) > 0 ? "🙌 Propina ✓" : "🙌 Propina", color: GOLD },
  ];
  const payOptions = [{ id: "Efectivo", icon: "💵" }, { id: "Tarjeta", icon: "💳" }, { id: "Transferencia", icon: "🏦", short: "Transf." }, { id: "Fiado", icon: "📓" }];
  const quick = [dueTotal, 100, 200, 500, 1000].filter((v, i, a) => a.indexOf(v) === i && v >= dueTotal && v > 0).slice(0, 4);
  let btnLabel;
  if (needsBank && !bank) btnLabel = "Selecciona el banco";
  else if (method === "Fiado" && !fiadoPerson.trim()) btnLabel = "Escribí a nombre de quién";
  else if (isSplitting && selectedIds.length === 0) btnLabel = "Selecciona productos";
  else if (isSplitting) btnLabel = `✂️ Cobrar seleccionados · ${money(chargeTotal)}`;
  else if (method === "Fiado") btnLabel = `📓 Dejar fiado · ${money(dueTotal)}`;
  else btnLabel = `✓ Cobrar ${money(dueTotal)}`;
  return (
    <div style={{ background: "#FBF7EA", border: `1px solid ${LINE}`, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 20px rgba(0,0,0,0.12)", fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }}>
      {/* Encabezado delgado con el total a la vista */}
      <div style={{ background: `linear-gradient(160deg, ${DARK}, ${DARK2})`, borderBottom: `2px solid ${accent}`, padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ fontSize: 14 }}>{icon}</span>
          <span style={{ color: "#F7F0E4", fontWeight: 800, fontSize: 13.5 }}>{o.label}</span>
          <span style={{ background: accent, color: "#fff", fontSize: 9.5, fontWeight: 800, padding: "2px 8px", borderRadius: 20 }}>{itemCount}</span>
        </div>
        <span style={{ color: "#fff", fontWeight: 800, fontSize: 17 }}>{money(dueTotal)}</span>
      </div>
      <div style={{ padding: 10 }}>
        {/* Productos */}
        <div style={{ maxHeight: 96, overflowY: "auto", marginBottom: 6 }}>
          {o.items.map((it) => (
            <div key={it.menuId} style={{ display: "flex", alignItems: "baseline", gap: 5, padding: "2px 0", fontSize: 11.5, color: TEXT }}>
              {isSplitting && <input type="checkbox" checked={selectedIds.includes(it.menuId)} onChange={() => toggleItem(it.menuId)} />}
              <span style={{ fontWeight: 800, color: AMBER, minWidth: 20 }}>{it.qty}×</span>
              <span style={{ flex: 1, fontWeight: 600, lineHeight: 1.2 }}>{it.name}</span>
              <span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{money(it.price * it.qty)}</span>
            </div>
          ))}
        </div>
        {(discountAmt > 0 || tipAmt > 0) && (
          <div style={{ fontSize: 10, color: MUTED, marginBottom: 5 }}>
            Subtotal {money(subtotal)}{discountAmt > 0 ? ` · desc. -${money(discountAmt)}` : ""}{tipAmt > 0 ? ` · propina +${money(tipAmt)}` : ""}
          </div>
        )}
        {/* Herramientas */}
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: panel ? 6 : 8 }}>
          {tools.map((t) => (
            <button key={t.id} onClick={() => togglePanel(t.id)} style={chip(panel === t.id, t.color)}>{t.label}</button>
          ))}
        </div>
        {panel === "desc" && (
          <div style={{ display: "flex", gap: 5, marginBottom: 8 }}>
            <select value={discType} onChange={(e) => setDiscType(e.target.value)} style={{ ...fieldStyle, maxWidth: 66 }}>
              <option value="percent">%</option>
              <option value="amount">C$</option>
            </select>
            <input type="number" placeholder="0" value={discVal} onChange={(e) => setDiscVal(e.target.value)} style={{ ...fieldStyle, flex: 1, minWidth: 0 }} />
          </div>
        )}
        {panel === "propina" && (
          <input type="number" placeholder="Monto de propina" value={tip} onChange={(e) => setTip(e.target.value)} style={{ ...fieldStyle, width: "100%", marginBottom: 8 }} />
        )}
        {panel === "dividir" && (
          <div style={{ background: "rgba(62,127,217,0.08)", border: `1px solid ${BLUE}55`, borderRadius: 9, padding: 8, marginBottom: 8, fontSize: 11 }}>
            <div style={{ display: "flex", gap: 5, marginBottom: 5 }}>
              <button onClick={() => setSelectedIds(o.items.map((it) => it.menuId))} style={chip(false, BLUE)}>Todo</button>
              <button onClick={() => setSelectedIds([])} style={chip(false, MUTED)}>Limpiar</button>
            </div>
            <div style={{ color: TEXT }}>
              Seleccionado: <strong>{money(chargeTotal)}</strong>
              {selectedIds.length > 0 && selectedIds.length < o.items.length && <span style={{ color: MUTED }}> · pendiente {money(subtotal - chargeTotal)}</span>}
            </div>
          </div>
        )}
        {panel === "partes" && (
          <div style={{ background: "rgba(156,99,216,0.08)", border: "1px solid #9C63D855", borderRadius: 9, padding: 8, marginBottom: 8, display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} onClick={() => setEvenN(n)} style={{ ...chip(evenN === n, "#9C63D8"), width: 28, height: 28, padding: 0, borderRadius: "50%" }}>{n}</button>
            ))}
            {evenN > 0 && <span style={{ fontSize: 11.5, color: TEXT }}>c/u <strong>{money(dueTotal / evenN)}</strong></span>}
          </div>
        )}
        {/* Método de pago */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5, marginBottom: 7 }}>
          {payOptions.map((opt) => {
            const on = method === opt.id;
            const c = opt.id === "Fiado" ? AMBER : GOLD;
            return (
              <button key={opt.id} onClick={() => setMethod(opt.id)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3, padding: "6px 2px", borderRadius: 9, cursor: "pointer", border: on ? `2px solid ${c}` : `1px solid ${LINE}`, background: on ? `${c}1F` : "#fff" }}>
                <span style={{ fontSize: 13 }}>{opt.icon}</span>
                <span style={{ fontSize: 9, fontWeight: 800, color: on ? c : TEXT }}>{opt.short || opt.id}</span>
              </button>
            );
          })}
        </div>
        {needsBank && (
          <div style={{ display: "flex", gap: 5, marginBottom: 7 }}>
            {["BAC", "Lafise", "BanPro"].map((bk) => (
              <button key={bk} onClick={() => setBank(bk)} style={{ ...chip(bank === bk, GOLD), flex: 1 }}>🏦 {bk}</button>
            ))}
          </div>
        )}
        {method === "Fiado" && (
          <input placeholder="¿A nombre de quién queda fiado?" value={fiadoPerson} onChange={(e) => setFiadoPerson(e.target.value)} style={{ ...fieldStyle, width: "100%", marginBottom: 7, borderColor: AMBER }} />
        )}
        {method === "Efectivo" && (
          <div style={{ marginBottom: 7 }}>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 5 }}>
              {quick.map((v) => (
                <button key={v} onClick={() => setCashGiven(String(v))} style={chip(cashNum === v, GOLD)}>{v === dueTotal ? "✓ Exacto" : money(v)}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
              <input type="number" inputMode="decimal" placeholder="Paga con..." value={cashGiven} onChange={(e) => setCashGiven(e.target.value)} style={{ ...fieldStyle, flex: 1, minWidth: 0, fontWeight: 700 }} />
              {change !== null && (
                <div style={{ minWidth: 92, textAlign: "center", padding: "3px 8px", borderRadius: 8, color: "#fff", fontWeight: 800, background: change >= 0 ? "linear-gradient(135deg, #34D399, #059669)" : "linear-gradient(135deg, #C0392B, #DC2626)" }}>
                  <div style={{ fontSize: 8.5, opacity: 0.9, letterSpacing: 1 }}>{change >= 0 ? "VUELTO" : "FALTA"}</div>
                  <div style={{ fontSize: 14 }}>{money(Math.abs(change))}</div>
                </div>
              )}
            </div>
            {change !== null && change > 0 && (
              <div style={{ fontSize: 10, color: MUTED, marginTop: 4 }}>
                Entregar: {changeBreakdown(change).map((b) => `${b.count}× ${money(b.denom)}`).join(" · ")}
              </div>
            )}
          </div>
        )}
        {/* Cobrar */}
        <button
          disabled={blocked}
          onClick={charge}
          style={{
            width: "100%", padding: 11, border: "none", borderRadius: 11, color: "#fff", fontWeight: 800, fontSize: 13.5,
            cursor: blocked ? "not-allowed" : "pointer",
            background: blocked ? "rgba(18,161,0,0.12)" : isSplitting ? `linear-gradient(135deg, ${BLUE}, #2A5FB0)` : method === "Fiado" ? `linear-gradient(135deg, ${AMBER}, ${EMBER})` : `linear-gradient(135deg, ${EMBER}, ${AMBER})`,
            boxShadow: blocked ? "none" : "0 6px 16px rgba(193,39,45,0.28)",
          }}
        >
          {btnLabel}
        </button>
      </div>
    </div>
  );
}
