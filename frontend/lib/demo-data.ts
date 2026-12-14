import type { Category, CategoryId, Product, RequestItem, RequestStatus } from "./types";

/* =========================================================
   Datos de demostración del panel administrativo.
   Reemplazar por llamadas a la API cuando el backend
   exponga los endpoints de solicitudes y catálogo.
   ========================================================= */

export const CATEGORIES: Category[] = [
  {
    id: "ventanas",
    name: "Ventanas",
    singular: "Ventana",
    blurb: "Corredizas, oscilobatientes y fijas de alto rendimiento.",
  },
  {
    id: "puertas",
    name: "Puertas",
    singular: "Puerta",
    blurb: "Batientes y corredizas en vidrio templado y laminado.",
  },
  {
    id: "mostradores",
    name: "Mostradores",
    singular: "Mostrador",
    blurb: "Recepciones y vitrinas fabricadas a la medida.",
  },
  {
    id: "expositores",
    name: "Expositores",
    singular: "Expositor",
    blurb: "Vitrinas con repisas, puertas e iluminación LED.",
  },
  {
    id: "muebles",
    name: "Muebles",
    singular: "Mueble",
    blurb: "Alacenas, baños y soluciones en aluminio y vidrio.",
  },
];

export const PRODUCTS: Product[] = [
  {
    id: "v1",
    name: "Ventana corrediza Serie 20",
    category: "ventanas",
    tagline: "La favorita para dormitorios y living",
    basePrice: 890,
    reviews: 128,
    active: true,
    colors: ["Blanco", "Negro mate", "Grafito", "Natural", "Bronce"],
  },
  {
    id: "v2",
    name: "Ventana oscilobatiente Eurovent",
    category: "ventanas",
    tagline: "Ventilación controlada y cierre hermético",
    basePrice: 1240,
    reviews: 64,
    active: true,
    colors: ["Blanco", "Negro mate", "Grafito", "Champaña"],
  },
  {
    id: "v3",
    name: "Ventana fija panorámica",
    category: "ventanas",
    tagline: "Un cuadro de luz para tu ambiente",
    basePrice: 690,
    reviews: 41,
    active: true,
    colors: ["Negro mate", "Grafito", "Natural"],
  },
  {
    id: "p1",
    name: "Puerta batiente de vidrio templado",
    category: "puertas",
    tagline: "Entradas con presencia y seguridad",
    basePrice: 1560,
    reviews: 87,
    active: true,
    colors: ["Negro mate", "Grafito", "Natural", "Bronce"],
  },
  {
    id: "p2",
    name: "Puerta corrediza de aluminio",
    category: "puertas",
    tagline: "Ahorra espacio sin perder luz",
    basePrice: 1320,
    reviews: 53,
    active: true,
    colors: ["Blanco", "Negro mate", "Grafito", "Natural"],
  },
  {
    id: "p3",
    name: "Puerta de baño esmerilada",
    category: "puertas",
    tagline: "Privacidad con acabado limpio",
    basePrice: 840,
    reviews: 32,
    active: true,
    colors: ["Blanco", "Natural", "Grafito"],
  },
  {
    id: "m1",
    name: "Mostrador recepción Línea Norte",
    category: "mostradores",
    tagline: "La primera impresión de tu negocio",
    basePrice: 2480,
    reviews: 46,
    active: true,
    colors: ["Negro mate", "Grafito", "Blanco", "Champaña"],
  },
  {
    id: "m2",
    name: "Mostrador vitrina con iluminación",
    category: "mostradores",
    tagline: "Exhibe y atiende en un solo mueble",
    basePrice: 3150,
    reviews: 21,
    active: true,
    colors: ["Negro mate", "Grafito", "Champaña"],
  },
  {
    id: "e1",
    name: "Expositor vertical 4 repisas",
    category: "expositores",
    tagline: "Ordena y destaca tu mercadería",
    basePrice: 1980,
    reviews: 58,
    active: true,
    colors: ["Blanco", "Negro mate", "Grafito", "Natural"],
  },
  {
    id: "e2",
    name: "Vitrina de mesa",
    category: "expositores",
    tagline: "Pequeña, luminosa y segura",
    basePrice: 1140,
    reviews: 26,
    active: true,
    colors: ["Natural", "Negro mate", "Champaña"],
  },
  {
    id: "f1",
    name: "Mueble de baño suspendido",
    category: "muebles",
    tagline: "Aluminio que resiste la humedad",
    basePrice: 1390,
    reviews: 37,
    active: true,
    colors: ["Blanco", "Natural", "Negro mate", "Grafito"],
  },
  {
    id: "f2",
    name: "Alacena de aluminio y vidrio",
    category: "muebles",
    tagline: "Cocina ordenada, estilo industrial",
    basePrice: 2070,
    reviews: 18,
    active: true,
    colors: ["Negro mate", "Grafito", "Natural", "Champaña"],
  },
];

export const ALUMINUM_HEX: Record<string, string> = {
  Blanco: "#F4F7FA",
  "Negro mate": "#22282D",
  Grafito: "#4B545B",
  Natural: "#C3C8CC",
  Bronce: "#8A6443",
  Champaña: "#D8C6A5",
};

export const GLASS_TINT: Record<string, { tint: string; opacity: number }> = {
  Claro: { tint: "#A9D8F0", opacity: 0.55 },
  Templado: { tint: "#8CCBEA", opacity: 0.6 },
  Laminado: { tint: "#6FB8E0", opacity: 0.66 },
  Esmerilado: { tint: "#D6E8F2", opacity: 0.9 },
  Reflectivo: { tint: "#5FA6D4", opacity: 0.7 },
};

export const STATUS_META: Record<
  RequestStatus,
  { label: string; tone: "warn" | "glass" | "copper" | "ok" | "danger" }
> = {
  cotizacion: { label: "En cotización", tone: "warn" },
  aceptado: { label: "Aceptado", tone: "glass" },
  fabricacion: { label: "En fabricación", tone: "copper" },
  listo: { label: "Listo para entrega", tone: "ok" },
  instalado: { label: "Instalado", tone: "ok" },
  rechazado: { label: "Rechazado", tone: "danger" },
};

export const SEED_REQUESTS: RequestItem[] = [
  {
    id: "r1",
    code: "AGL-2411",
    productId: "v1",
    productName: "Ventana corrediza Serie 20",
    category: "ventanas",
    flow: "visita",
    config: { color: "Negro mate", glass: "Templado", hojas: 2, mosquitero: "Sí", medidas: 1 },
    price: 1183,
    status: "cotizacion",
    createdAt: "2026-11-20",
    address: "Av. América Oeste #245, Cochabamba",
    client: "María Fernández",
    phone: "+591 712 34567",
    visit: {
      date: "2026-11-28",
      time: "10:30",
      address: "Av. América Oeste #245, Cochabamba",
      technician: "Ramiro Quispe",
      helper: "Luis Mamani",
      status: "programada",
    },
    messages: [
      {
        from: "taller",
        text: "Hola María, recibimos tu solicitud. El sábado 28 confirmamos la medición en obra. ¿Te queda bien a las 10:30?",
        at: "2026-11-21 09:12",
      },
      { from: "cliente", text: "Perfecto, ahí estaré. Gracias.", at: "2026-11-21 12:40" },
    ],
  },
  {
    id: "r2",
    code: "AGL-2408",
    productId: "m1",
    productName: "Mostrador recepción Línea Norte",
    category: "mostradores",
    flow: "medidas",
    config: { color: "Grafito", glass: "Templado", medidas: 1, cajones: 2, led: "Sí", w: 180, h: 110, d: 60 },
    price: 3421,
    status: "fabricacion",
    createdAt: "2026-11-04",
    address: "Calle Buenos Aires #812, Cochabamba",
    client: "María Fernández",
    phone: "+591 712 34567",
    measures: { width: 180, height: 110, depth: 60 },
    deposit: 1710,
    deliveryDate: "2026-12-15",
    messages: [
      { from: "taller", text: "Tu anticipo fue registrado. Ya comenzamos el corte de perfiles.", at: "2026-11-08 16:20" },
      { from: "cliente", text: "¿Podrían enviarme una foto del avance?", at: "2026-11-18 10:05" },
      { from: "taller", text: "Claro, el viernes te compartimos el avance del armado.", at: "2026-11-18 11:32" },
    ],
  },
  {
    id: "r3",
    code: "AGL-2395",
    productId: "p1",
    productName: "Puerta batiente de vidrio templado",
    category: "puertas",
    flow: "visita",
    config: { color: "Negro mate", glass: "Templado", cerradura: "Seguridad", cierre: "Hidráulico", medidas: 1 },
    price: 1856,
    status: "instalado",
    createdAt: "2026-10-10",
    address: "Av. América Oeste #245, Cochabamba",
    client: "María Fernández",
    phone: "+591 712 34567",
    visit: {
      date: "2026-10-14",
      time: "15:00",
      address: "Av. América Oeste #245, Cochabamba",
      technician: "Andrea Soliz",
      helper: "Jhoana Rojas",
      status: "realizada",
    },
    deposit: 928,
    deliveryDate: "2026-11-10",
    messages: [
      { from: "taller", text: "Instalación completada. Cualquier ajuste tiene garantía de un año.", at: "2026-11-10 18:40" },
      { from: "cliente", text: "Quedó excelente, muchas gracias.", at: "2026-11-10 19:02" },
    ],
  },
  {
    id: "r4",
    code: "AGL-2413",
    productId: "e1",
    productName: "Expositor vertical 4 repisas",
    category: "expositores",
    flow: "medidas",
    config: { color: "Blanco", glass: "Templado", medidas: 1, repisas: 4, led: "Sí", w: 90, h: 190, d: 45 },
    price: 2543,
    status: "cotizacion",
    createdAt: "2026-11-24",
    address: "Calle 25 de Mayo #430, Quillacollo",
    client: "María Fernández",
    phone: "+591 712 34567",
    measures: { width: 90, height: 190, depth: 45 },
    messages: [
      {
        from: "taller",
        text: "Revisamos las medidas. Te enviamos la cotización final en las próximas 24 horas.",
        at: "2026-11-24 17:15",
      },
    ],
  },
  {
    id: "r5",
    code: "AGL-2410",
    productId: "p2",
    productName: "Puerta corrediza de aluminio",
    category: "puertas",
    flow: "visita",
    config: { color: "Grafito", glass: "Laminado", hojas: 2, medidas: 1 },
    price: 1498,
    status: "aceptado",
    createdAt: "2026-11-16",
    address: "Calle Colombia #155, Cochabamba",
    client: "Carlos Méndez",
    phone: "+591 723 11884",
    visit: {
      date: "2026-11-20",
      time: "09:00",
      address: "Calle Colombia #155, Cochabamba",
      technician: "Ramiro Quispe",
      helper: "Luis Mamani",
      status: "realizada",
    },
    deposit: 750,
    deliveryDate: "2026-12-20",
    messages: [{ from: "taller", text: "Recibimos tu anticipo. Programamos la fabricación.", at: "2026-11-19 14:00" }],
  },
  {
    id: "r6",
    code: "AGL-2415",
    productId: "f2",
    productName: "Alacena de aluminio y vidrio",
    category: "muebles",
    flow: "medidas",
    config: { color: "Natural", glass: "Esmerilado", medidas: 1, repisas: 3, led: "Sí", w: 150, h: 210, d: 40 },
    price: 2412,
    status: "cotizacion",
    createdAt: "2026-11-25",
    address: "Av. Villazón #1040, Cochabamba",
    client: "Lucía Rojas",
    phone: "+591 707 55221",
    measures: { width: 150, height: 210, depth: 40 },
    messages: [{ from: "taller", text: "Gracias por tu solicitud. Estamos revisando el diseño.", at: "2026-11-25 08:30" }],
  },
  {
    id: "r7",
    code: "AGL-2409",
    productId: "m2",
    productName: "Mostrador vitrina con iluminación",
    category: "mostradores",
    flow: "medidas",
    config: { color: "Champaña", glass: "Templado", medidas: 1, repisas: 2, led: "Cálida", w: 200, h: 105, d: 65 },
    price: 4018,
    status: "fabricacion",
    createdAt: "2026-11-09",
    address: "Plaza 14 de Septiembre #12, Cochabamba",
    client: "Jorge Tapia",
    phone: "+591 764 90210",
    measures: { width: 200, height: 105, depth: 65 },
    deposit: 2010,
    deliveryDate: "2026-12-18",
    messages: [{ from: "taller", text: "La estructura ya está armada, seguimos con la vitrina.", at: "2026-11-22 10:10" }],
  },
];

export const TECHNICIANS = ["Ramiro Quispe", "Andrea Soliz", "Luis Mamani", "Jhoana Rojas"];

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  ventanas: "#0F2A44",
  puertas: "#2998D8",
  mostradores: "#1F7DB5",
  expositores: "#7CC7EE",
  muebles: "#64748B",
};

export const money = (n: number): string =>
  "Bs " + new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0 }).format(Math.round(n));

export const fdate = (iso: string): string => {
  if (!iso) return "—";
  const d = new Date(iso + (iso.length <= 10 ? "T12:00:00" : ""));
  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
};

export const monthShort = (iso: string): string => {
  const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return iso ? months[Number(iso.slice(5, 7)) - 1] : "—";
};

export const dayOfMonth = (iso: string): string => (iso ? iso.slice(8, 10) : "—");
