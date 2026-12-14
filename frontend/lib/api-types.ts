export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string | null;
  grupos: string[];
  activo: boolean;
  permisos?: number[];
}

export interface Categoria {
  id: number;
  nombre: string;
  requiere_visita: boolean;
}

export interface Fotografia {
  id: number;
  archivo: string;
}

export interface Opcion {
  id: number;
  tipo: string;
  valor: string;
  por_defecto: boolean;
  activo: boolean;
}

export interface ProductoResumen {
  id: number;
  nombre: string;
  categoria: Categoria;
  requiere_visita: boolean;
  precio_referencial: string;
  activo: boolean;
  fotografias: Fotografia[];
}

export interface ProductoDetalle extends ProductoResumen {
  descripcion: string;
  opciones: Opcion[];
}

export interface OpcionDetalle {
  id: number;
  tipo: string;
  valor: string;
}

export type SolicitudEstado = "en_cotizacion" | "cotizada" | "aceptada" | "rechazada";

export interface Solicitud {
  id: number;
  cliente_id: number;
  cliente_nombre: string;
  cliente_email: string;
  cliente_telefono: string;
  cliente_direccion: string;
  producto_id: number;
  producto_nombre: string;
  categoria_nombre: string;
  requiere_visita: boolean;
  opciones_ids: number[];
  opciones_detalle: OpcionDetalle[];
  visitas_ids: number[];
  fecha_registro: string;
  ancho_cm: string | null;
  alto_cm: string | null;
  profundidad_cm: string | null;
  croquis: string | null;
  precio_estimado: string | null;
  estado: SolicitudEstado;
  medidas_completas: boolean;
}

export type CotizacionEstado = "enviada" | "aceptada" | "rechazada" | "cambios_solicitados";

export interface Cotizacion {
  id: number;
  solicitud_id: number;
  precio_final: string;
  fecha_entrega_estimada: string;
  fecha_envio: string;
  estado: CotizacionEstado;
  costo_final?: string;
  administrador_id?: number;
}

export interface Mensaje {
  id: number;
  autor_id: number;
  autor_nombre: string;
  remitente: "cliente" | "taller";
  texto: string;
  fecha_envio: string;
}

export type VisitaEstado = "pendiente_asignacion" | "programada" | "realizada" | "cancelada";

export interface Visita {
  id: number;
  solicitud_id: number;
  cliente_id: number;
  cliente_nombre: string;
  producto_id: number;
  producto_nombre: string;
  solicitud_estado: SolicitudEstado;
  tecnico_id: number | null;
  tecnico_nombre: string | null;
  ayudante_id: number | null;
  ayudante_nombre: string | null;
  direccion_obra: string;
  fecha: string;
  horario: string;
  estado: VisitaEstado;
  ancho_real_cm: string | null;
  alto_real_cm: string | null;
  observaciones: string;
}

export type PedidoEstado = "aceptado" | "en_fabricacion" | "listo_para_entrega" | "instalado";

export interface Pedido {
  id: number;
  cotizacion_id: number;
  solicitud_id: number;
  cliente_id: number;
  cliente_nombre: string;
  producto_id: number;
  producto_nombre: string;
  monto: string;
  anticipo: string;
  fecha_entrega_estimada: string;
  fecha_registro: string;
  estado: PedidoEstado;
}

export interface Notificacion {
  id: number;
  entidad: string;
  id_entidad: number;
  tipo: string;
  contenido: string;
  fecha_envio: string;
}

export interface ResumenEstados {
  total: number;
  por_estado: Record<string, number>;
}

export interface ResumenAdmin {
  solicitudes: ResumenEstados;
  cotizaciones: ResumenEstados;
  visitas: ResumenEstados;
  pedidos: ResumenEstados;
}

export interface Disponibilidad {
  fecha: string;
  horarios: string[];
}

export interface Favorito {
  id: number;
  producto: ProductoResumen;
}

export interface PermisoPersonal {
  id: number;
  modulo: string;
  modelo: string;
  codename: string;
  name: string;
}
