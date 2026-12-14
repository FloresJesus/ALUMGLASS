"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import Icon from "@/components/site/Icon";
import { useSiteStore } from "@/components/site/SiteStore";
import { ApiError } from "@/lib/api";

type Mode = "login" | "register";

const DEMO_PASSWORD = "demo1234";

const OTHER_CLIENTS = [
  { name: "Carlos Méndez", email: "carlos@gmail.com" },
  { name: "Lucía Rojas", email: "lucia@gmail.com" },
  { name: "Jorge Tapia", email: "jorge@gmail.com" },
];

/* =========================================================
   Acceso de clientes y registro
   ========================================================= */
export default function LoginView({ redirect }: { redirect: string }) {
  const store = useSiteStore();
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [terms, setTerms] = useState(true);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);

  const target = redirect || "/solicitudes";

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
  }

  function destinationFor(user: { grupos: string[] }): string {
    return user.grupos.includes("Administrador") ? "/admin" : target;
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  async function quickLogin(demoEmail: string, demoPassword: string) {
    if (busy) return;
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
    setBusy(true);
    try {
      const user = await store.login(demoEmail, demoPassword);
      router.push(destinationFor(user));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (!password) {
      setError("Ingresa tu contraseña.");
      return;
    }

    if (mode === "register") {
      if (!nombre.trim() || !apellido.trim()) {
        setError("Completa tu nombre y apellido.");
        return;
      }
      if (!telefono.trim()) {
        setError("Ingresa tu teléfono / WhatsApp.");
        return;
      }
      if (telefono.trim().length > 10) {
        setError("El teléfono debe tener como máximo 10 caracteres.");
        return;
      }
      if (!direccion.trim()) {
        setError("Ingresa tu dirección.");
        return;
      }
      if (password.length < 8) {
        setError("La contraseña debe tener al menos 8 caracteres.");
        return;
      }
      if (!terms) {
        setError("Debes aceptar los términos para crear tu cuenta.");
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const user = await store.login(cleanEmail, password);
        router.push(destinationFor(user));
      } else {
        const user = await store.registro({
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          email: cleanEmail,
          telefono: telefono.trim(),
          direccion: direccion.trim(),
          password,
        });
        router.push(destinationFor(user));
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No se pudo completar la operación. Inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-visual">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="auth-photo"
          src="/images/taller-login.jpg"
          srcSet="/images/taller-login-sm.jpg 400w, /images/taller-login.jpg 800w"
          sizes="(max-width: 960px) 100vw, 50vw"
          alt="Taller de carpintería con herramientas de precisión y luz cálida"
          width={800}
          height={1600}
          fetchPriority="high"
        />
        <div className="visual-copy">
          <Link href="/" className="login-logo" aria-label="AlumGlass inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-alumglass.jpg"
              alt="AlumGlass — Aluminio y Vidrio"
              width={1100}
              height={614}
            />
          </Link>
          <div className="mt-3" style={{ position: "relative", zIndex: 2, maxWidth: 420 }}>
            <span className="eyebrow dark">Acceso AlumGlass</span>
            <h2
              className="mt-2"
              style={{ color: "#fff", fontSize: "clamp(1.7rem, 2.6vw, 2.4rem)" }}
            >
              Tu proyecto empieza con una idea
            </h2>
            <p style={{ color: "#cbd5e1", marginTop: 10, fontSize: "0.92rem" }}>
              Guarda favoritos, personaliza tus productos y sigue cada etapa de tu pedido
              desde un solo lugar.
            </p>
            <div className="visual-list mt-3">
              <div>
                <Icon name="check-circle" size={17} /> Precios estimados en tiempo real
              </div>
              <div>
                <Icon name="check-circle" size={17} /> Visitas técnicas coordinadas
              </div>
              <div>
                <Icon name="check-circle" size={17} /> Historial y mensajes con el taller
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-form fade-up">
          <div>
            <span className="eyebrow">
              {mode === "login" ? "Bienvenido de nuevo" : "Crea tu cuenta"}
            </span>
            <h1 className="mt-1" style={{ fontSize: "clamp(1.8rem, 3vw, 2.3rem)" }}>
              {mode === "login" ? "Ingresa a tu cuenta" : "Regístrate en AlumGlass"}
            </h1>
            <p className="small muted mt-1">
              {mode === "login"
                ? "Accede a tus favoritos, cotizaciones y pedidos."
                : "Solo necesitamos unos datos para enviar solicitudes y coordinar visitas."}
            </p>
          </div>

          <div className="tabs" role="tablist">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => switchMode("login")}
            >
              Ingresar
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => switchMode("register")}
            >
              Registrarme
            </button>
          </div>

          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            {mode === "register" && (
              <>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="nombre">Nombre</label>
                    <input
                      id="nombre"
                      className="input"
                      autoComplete="given-name"
                      placeholder="Ej. María"
                      value={nombre}
                      onChange={(event) => setNombre(event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="apellido">Apellido</label>
                    <input
                      id="apellido"
                      className="input"
                      autoComplete="family-name"
                      placeholder="Ej. Fernández"
                      value={apellido}
                      onChange={(event) => setApellido(event.target.value)}
                    />
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="email2">Correo electrónico</label>
                    <input
                      id="email2"
                      className="input"
                      type="email"
                      autoComplete="email"
                      placeholder="tu@correo.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Teléfono / WhatsApp</label>
                    <input
                      id="phone"
                      className="input"
                      autoComplete="tel"
                      maxLength={10}
                      placeholder="Ej. 71234567"
                      value={telefono}
                      onChange={(event) => setTelefono(event.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="address">Dirección</label>
                  <input
                    id="address"
                    className="input"
                    autoComplete="street-address"
                    placeholder="Calle, número, zona y ciudad"
                    value={direccion}
                    onChange={(event) => setDireccion(event.target.value)}
                  />
                </div>
              </>
            )}

            {mode === "login" && (
              <div className="field">
                <label htmlFor="email">Correo electrónico</label>
                <input
                  id="email"
                  className="input"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="pass">Contraseña</label>
              <div className="pass-wrap">
                <input
                  id="pass"
                  className="input"
                  type={showPass ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="pass-toggle"
                  onClick={() => setShowPass((value) => !value)}
                  aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  <Icon name="eye" size={17} />
                </button>
              </div>
            </div>

            {mode === "register" ? (
              <label className="check">
                <input
                  type="checkbox"
                  checked={terms}
                  onChange={(event) => setTerms(event.target.checked)}
                />
                <span>
                  Acepto los términos de servicio y el tratamiento de mis datos para
                  gestionar solicitudes.
                </span>
              </label>
            ) : (
              <p className="tiny muted">
                ¿Problemas para ingresar? Comunícate con el taller al +591 712 34567.
              </p>
            )}

            {error && (
              <div className="alert-line" role="alert">
                <Icon name="alert" size={16} /> {error}
              </div>
            )}

            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
              {busy
                ? mode === "login"
                  ? "Ingresando…"
                  : "Creando cuenta…"
                : mode === "login"
                  ? "Ingresar"
                  : "Crear mi cuenta"}{" "}
              {!busy && <Icon name="arrow-right" size={17} />}
            </button>
          </form>

          <p className="tiny muted center">
            ¿Necesitas ayuda para ingresar? Comunícate con el taller al +591 712 34567.
          </p>
        </div>
      </div>
    </div>
  );
}
