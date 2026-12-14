/* =========================================================
   Tipos de dominio compartidos por el panel administrativo
   ========================================================= */

export type CategoryId =
  | "ventanas"
  | "puertas"
  | "mostradores"
  | "expositores"
  | "muebles";

export type RequestStatus =
  | "cotizacion"
  | "aceptado"
  | "fabricacion"
  | "listo"
  | "instalado"
  | "rechazado";

export type Flow = "medidas" | "visita";

export interface Category {
  id: CategoryId;
  name: string;
  singular: string;
  blurb: string;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  tagline: string;
  basePrice: number;
  reviews: number;
  active: boolean;
  colors: string[];
}

export interface Visit {
  date: string;
  time: string;
  address: string;
  technician?: string;
  helper?: string;
  status: "programada" | "realizada" | "cancelada" | "pendiente";
}

export interface Message {
  from: "cliente" | "taller";
  text: string;
  at: string;
}

export interface RequestItem {
  id: string;
  code: string;
  productId: string;
  productName: string;
  category: CategoryId;
  flow: Flow;
  config: Record<string, string | number>;
  price: number;
  status: RequestStatus;
  createdAt: string;
  address: string;
  client: string;
  phone: string;
  measures?: { width: number; height: number; depth: number };
  attachments?: number;
  visit?: Visit;
  messages: Message[];
  deposit?: number;
  deliveryDate?: string;
}
