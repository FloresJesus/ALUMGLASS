"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useToast } from "@/components/admin/ToastProvider";
import { api, ApiError } from "@/lib/api";
import type { Favorito, ProductoDetalle, Usuario } from "@/lib/api-types";

export type Draft = {
  productId: number;
  opciones: Record<string, number>;
};

export function defaultSelection(product: ProductoDetalle): Record<string, number> {
  const selection: Record<string, number> = {};
  const activas = product.opciones.filter((opcion) => opcion.activo);
  const tipos = Array.from(new Set(activas.map((opcion) => opcion.tipo)));
  for (const tipo of tipos) {
    const opciones = activas.filter((opcion) => opcion.tipo === tipo);
    const elegida = opciones.find((opcion) => opcion.por_defecto) ?? opciones[0];
    if (elegida) selection[tipo] = elegida.id;
  }
  return selection;
}

export function selectionForProduct(
  product: ProductoDetalle,
  current?: { productId: number; opciones: Record<string, number> } | null,
): Record<string, number> {
  const defaults = defaultSelection(product);
  if (!current || current.productId !== product.id) return defaults;
  const validos = new Set(product.opciones.filter((opcion) => opcion.activo).map((o) => o.id));
  const selection: Record<string, number> = { ...defaults };
  for (const [tipo, opcionId] of Object.entries(current.opciones)) {
    if (validos.has(opcionId)) selection[tipo] = opcionId;
  }
  return selection;
}

type RegistroPayload = {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string;
  password: string;
};

type SiteStoreValue = {
  user: Usuario | null;
  userLoading: boolean;
  isAdmin: boolean;
  isClient: boolean;
  isPersonal: boolean;

  favorites: Favorito[];
  favoriteIds: number[];
  favoritesLoading: boolean;
  isFavorite: (productId: number) => boolean;
  toggleFavorite: (productId: number) => Promise<void>;
  refreshFavorites: () => Promise<void>;

  draft: Draft | null;
  setDraft: (productId: number, opciones: Record<string, number>) => void;
  clearDraft: () => void;

  login: (email: string, password: string) => Promise<Usuario>;
  registro: (payload: RegistroPayload) => Promise<Usuario>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const SiteStoreContext = createContext<SiteStoreValue | null>(null);

export function SiteStoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<Usuario | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [favorites, setFavorites] = useState<Favorito[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [draft, setDraftState] = useState<Draft | null>(null);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((data) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setUserLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isClient = !!user && user.grupos.includes("Cliente");
  const isAdmin = !!user && user.grupos.includes("Administrador");
  const isPersonal = !!user && user.grupos.includes("Personal");

  const refreshFavorites = useCallback(async () => {
    if (!user || !user.grupos.includes("Cliente")) {
      setFavorites([]);
      return;
    }
    setFavoritesLoading(true);
    try {
      const data = await api.favoritos();
      setFavorites(data);
    } catch {
      setFavorites([]);
    } finally {
      setFavoritesLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user || !user.grupos.includes("Cliente")) return;
    let active = true;
    api
      .favoritos()
      .then((data) => {
        if (active) setFavorites(data);
      })
      .catch(() => {
        if (active) setFavorites([]);
      })
      .finally(() => {
        if (active) setFavoritesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const favoriteIds = favorites.map((favorito) => favorito.producto.id);

  async function toggleFavorite(productId: number) {
    if (!user) {
      toast("Inicia sesión como cliente para guardar favoritos");
      return;
    }
    if (!isClient) {
      toast("Solo las cuentas de cliente pueden guardar favoritos");
      return;
    }
    const exists = favoriteIds.includes(productId);
    try {
      if (exists) {
        await api.quitarFavorito(productId);
        setFavorites((list) => list.filter((item) => item.producto.id !== productId));
        toast("Quitado de favoritos");
      } else {
        const favorito = await api.agregarFavorito(productId);
        setFavorites((list) => [...list, favorito]);
        toast("Guardado en favoritos");
      }
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "No se pudo actualizar favoritos");
    }
  }

  async function login(email: string, password: string) {
    const data = await api.login(email, password);
    setUser(data);
    toast("Bienvenido/a de nuevo");
    return data;
  }

  async function registro(payload: RegistroPayload) {
    await api.registro(payload);
    const data = await api.login(payload.email, payload.password);
    setUser(data);
    toast("Cuenta creada correctamente");
    return data;
  }

  async function logout() {
    try {
      await api.logout();
    } catch {
      /* sesión ya cerrada */
    }
    setUser(null);
    setFavorites([]);
    setDraftState(null);
    toast("Sesión cerrada");
  }

  async function refreshUser() {
    try {
      const data = await api.me();
      setUser(data);
    } catch {
      setUser(null);
    }
  }

  function setDraft(productId: number, opciones: Record<string, number>) {
    setDraftState({ productId, opciones: { ...opciones } });
  }

  function clearDraft() {
    setDraftState(null);
  }

  const value: SiteStoreValue = {
    user,
    userLoading,
    isAdmin,
    isClient,
    isPersonal,
    favorites,
    favoriteIds,
    favoritesLoading,
    isFavorite: (productId: number) => favoriteIds.includes(productId),
    toggleFavorite,
    refreshFavorites,
    draft,
    setDraft,
    clearDraft,
    login,
    registro,
    logout,
    refreshUser,
  };

  return <SiteStoreContext.Provider value={value}>{children}</SiteStoreContext.Provider>;
}

export function useSiteStore(): SiteStoreValue {
  const context = useContext(SiteStoreContext);
  if (!context) {
    throw new Error("useSiteStore debe usarse dentro de <SiteStoreProvider>");
  }
  return context;
}
