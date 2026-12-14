import type {
  Categoria,
  Cotizacion,
  Disponibilidad,
  Favorito,
  Mensaje,
  Notificacion,
  Opcion,
  Pedido,
  PermisoPersonal,
  ProductoDetalle,
  ProductoResumen,
  ResumenAdmin,
  Solicitud,
  Usuario,
  Visita,
} from "@/lib/api-types";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:8000/api";

const FIELD_LABELS: Record<string, string> = {
  email: "Correo",
  password: "Contraseña",
  nombre: "Nombre",
  apellido: "Apellido",
  telefono: "Teléfono",
  direccion: "Dirección",
  producto_id: "Producto",
  opciones_ids: "Opciones",
  ancho_cm: "Ancho",
  alto_cm: "Alto",
  profundidad_cm: "Profundidad",
  croquis: "Croquis",
  direccion_obra: "Dirección de la obra",
  fecha: "Fecha",
  horario: "Horario",
  mensaje: "Mensaje",
  texto: "Mensaje",
  costo_final: "Costo final",
  precio_final: "Precio final",
  fecha_entrega_estimada: "Fecha de entrega",
  anticipo: "Anticipo",
  tecnico_id: "Técnico",
  ayudante_id: "Ayudante",
  ancho_real_cm: "Ancho real",
  alto_real_cm: "Alto real",
  valor: "Valor",
  tipo: "Tipo",
  archivo: "Archivo",
  nombre_producto: "Nombre",
};

function flattenError(data: unknown): string {
  if (data == null) return "No se pudo completar la operación.";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.map(flattenError).join(" ");
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    return Object.entries(record)
      .map(([key, value]) => {
        const label = FIELD_LABELS[key] ?? key.replace(/_/g, " ");
        return `${label}: ${flattenError(value)}`;
      })
      .join(" · ");
  }
  return String(data);
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    super(flattenError(data));
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let csrfToken: string | null = null;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/csrf/`, {
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ApiError(response.status, await response.json().catch(() => null));
  }
  const data = (await response.json()) as { csrf_token?: string };
  csrfToken = data.csrf_token ?? readCookie("csrftoken") ?? "";
  return csrfToken;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  retry?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = { Accept: "application/json" };

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = csrfToken || readCookie("csrftoken") || (await fetchCsrfToken());
    csrfToken = token || null;
    if (token) headers["X-CSRFToken"] = token;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 204) {
    csrfToken = readCookie("csrftoken") ?? csrfToken;
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (
      response.status === 403 &&
      !options.retry &&
      typeof window !== "undefined" &&
      flattenError(data).toLowerCase().includes("csrf")
    ) {
      csrfToken = null;
      const fresh = await readCookie("csrftoken");
      if (fresh) csrfToken = fresh;
      else await fetchCsrfToken();
      return request<T>(path, { ...options, retry: true });
    }
    throw new ApiError(response.status, data);
  }

  csrfToken = readCookie("csrftoken") ?? csrfToken;
  return data as T;
}

function query(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const api = {
  // Autenticación
  me: () => request<Usuario>("/auth/me/"),
  login: async (email: string, password: string) => {
    const data = await request<Usuario & { csrf_token?: string }>("/auth/login/", {
      method: "POST",
      body: { email, password },
    });
    if (data.csrf_token) csrfToken = data.csrf_token;
    return data;
  },
  registro: (payload: {
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
    direccion: string;
    password: string;
  }) =>
    request<Usuario>("/auth/registro/", {
      method: "POST",
      body: payload,
    }),
  logout: () => request<void>("/auth/logout/", { method: "POST" }),

  // Catálogo
  categorias: () => request<Categoria[]>("/categorias/"),
  productos: (params: {
    buscar?: string;
    categoria_id?: number;
    activo?: boolean;
  } = {}) => request<ProductoResumen[]>(`/productos/${query(params)}`),
  producto: (id: number) => request<ProductoDetalle>(`/productos/${id}/`),
  estimarPrecio: (id: number, opcionesIds: number[]) =>
    request<{ producto_id: number; opciones_ids: number[]; precio_estimado: string; criterio: string }>(
      `/productos/${id}/estimar-precio/`,
      { method: "POST", body: { opciones_ids: opcionesIds } },
    ),
  crearProducto: (payload: {
    nombre: string;
    categoria_id: number;
    descripcion?: string;
    precio_referencial: string;
    activo?: boolean;
  }) => request<ProductoDetalle>("/productos/", { method: "POST", body: payload }),
  actualizarProducto: (
    id: number,
    payload: Partial<{
      nombre: string;
      categoria_id: number;
      descripcion: string;
      precio_referencial: string;
      activo: boolean;
    }>,
  ) => request<ProductoDetalle>(`/productos/${id}/`, { method: "PATCH", body: payload }),
  subirFoto: (productoId: number, archivo: File) => {
    const formData = new FormData();
    formData.append("archivo", archivo);
    return request<{ id: number; archivo: string }>(`/productos/${productoId}/fotos/`, {
      method: "POST",
      formData,
    });
  },
  borrarFoto: (productoId: number, fotoId: number) =>
    request<void>(`/productos/${productoId}/fotos/${fotoId}/`, { method: "DELETE" }),
  crearOpcion: (
    productoId: number,
    payload: { tipo: string; valor: string; por_defecto?: boolean; activo?: boolean },
  ) => request<Opcion>(`/productos/${productoId}/opciones/`, { method: "POST", body: payload }),
  actualizarOpcion: (
    productoId: number,
    opcionId: number,
    payload: Partial<{ tipo: string; valor: string; por_defecto: boolean; activo: boolean }>,
  ) =>
    request<Opcion>(`/productos/${productoId}/opciones/${opcionId}/`, {
      method: "PATCH",
      body: payload,
    }),
  borrarOpcion: (productoId: number, opcionId: number) =>
    request<void>(`/productos/${productoId}/opciones/${opcionId}/`, { method: "DELETE" }),

  // Favoritos
  favoritos: () => request<Favorito[]>("/favoritos/"),
  agregarFavorito: (productoId: number) =>
    request<Favorito>(`/favoritos/${productoId}/`, { method: "PUT" }),
  quitarFavorito: (productoId: number) =>
    request<void>(`/favoritos/${productoId}/`, { method: "DELETE" }),

  // Solicitudes
  solicitudes: (params: {
    estado?: string;
    producto_id?: number;
    cliente_id?: number;
    desde?: string;
    hasta?: string;
  } = {}) => request<Solicitud[]>(`/solicitudes/${query(params)}`),
  solicitud: (id: number) => request<Solicitud>(`/solicitudes/${id}/`),
  crearSolicitud: (formData: FormData) =>
    request<Solicitud>("/solicitudes/", { method: "POST", formData }),
  crearSolicitudJson: (payload: Record<string, unknown>) =>
    request<Solicitud>("/solicitudes/", { method: "POST", body: payload }),

  // Cotizaciones y mensajes
  cotizacionesSolicitud: (solicitudId: number) =>
    request<Cotizacion[]>(`/solicitudes/${solicitudId}/cotizaciones/`),
  crearCotizacion: (
    solicitudId: number,
    payload: { costo_final: string; precio_final: string; fecha_entrega_estimada: string },
  ) =>
    request<Cotizacion>(`/solicitudes/${solicitudId}/cotizaciones/`, {
      method: "POST",
      body: payload,
    }),
  aceptarCotizacion: (id: number) =>
    request<Cotizacion>(`/cotizaciones/${id}/aceptar/`, { method: "POST" }),
  rechazarCotizacion: (id: number) =>
    request<Cotizacion>(`/cotizaciones/${id}/rechazar/`, { method: "POST" }),
  solicitarCambios: (id: number, mensaje: string) =>
    request<Cotizacion>(`/cotizaciones/${id}/solicitar-cambios/`, {
      method: "POST",
      body: { mensaje },
    }),
  mensajes: (cotizacionId: number) =>
    request<Mensaje[]>(`/cotizaciones/${cotizacionId}/mensajes/`),
  enviarMensaje: (cotizacionId: number, texto: string) =>
    request<Mensaje>(`/cotizaciones/${cotizacionId}/mensajes/`, {
      method: "POST",
      body: { texto },
    }),

  // Visitas
  visitas: (params: {
    estado?: string;
    fecha?: string;
    desde?: string;
    hasta?: string;
    cliente_id?: number;
    tecnico_id?: number;
    direccion?: string;
  } = {}) => request<Visita[]>(`/visitas/${query(params)}`),
  disponibilidad: (fecha: string, visitaId?: number) =>
    request<Disponibilidad>(`/visitas/disponibilidad/${query({ fecha, visita_id: visitaId })}`),
  confirmarVisita: (
    id: number,
    payload: { fecha: string; horario: string; tecnico_id: number; ayudante_id: number },
  ) => request<Visita>(`/visitas/${id}/confirmar/`, { method: "POST", body: payload }),
  reprogramarVisita: (id: number, payload: { fecha: string; horario: string }) =>
    request<Visita>(`/visitas/${id}/reprogramar/`, { method: "POST", body: payload }),
  cancelarVisita: (id: number) =>
    request<Visita>(`/visitas/${id}/cancelar/`, { method: "POST" }),
  registrarMedidas: (
    id: number,
    payload: { ancho_real_cm?: string; alto_real_cm?: string; observaciones?: string },
  ) => request<Visita>(`/visitas/${id}/medidas/`, { method: "PATCH", body: payload }),

  // Pedidos
  pedidos: (params: { estado?: string; cliente_id?: number; producto_id?: number } = {}) =>
    request<Pedido[]>(`/pedidos/${query(params)}`),
  registrarPedido: (payload: {
    cotizacion_id: number;
    anticipo: string;
    fecha_entrega_estimada: string;
  }) => request<Pedido>("/pedidos/", { method: "POST", body: payload }),
  cambiarEstadoPedido: (id: number, estado: string) =>
    request<Pedido>(`/pedidos/${id}/cambiar-estado/`, { method: "POST", body: { estado } }),

  // Administración
  resumen: (params: { desde?: string; hasta?: string } = {}) =>
    request<ResumenAdmin>(`/administracion/resumen/${query(params)}`),
  personal: (rol?: string) =>
    request<Usuario[]>(`/administracion/usuarios/${query({ rol })}`),
  permisosPersonal: () => request<PermisoPersonal[]>("/administracion/permisos/"),

  // Notificaciones
  notificaciones: () => request<Notificacion[]>("/notificaciones/"),
};
