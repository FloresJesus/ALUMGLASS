# ALUMGLASS

Sistema web para la gestion de una empresa de aluminio y vidrio (**Alum Glass**).
El repositorio esta organizado como un monorepo con dos aplicaciones independientes:

- **`backend/`**: API y panel de administracion con **Django** + Django REST Framework.
- **`frontend/`**: interfaz de usuario con **Next.js** (App Router) + React + TypeScript.

Todo el entorno de desarrollo (base de datos PostgreSQL, backend y frontend) corre con
**Docker Compose**. No hace falta instalar Python, Node ni PostgreSQL en la maquina.

> Estado actual: fase inicial. El backend solo expone el admin de Django (`/admin/`)
> y el frontend muestra una pagina de bienvenida.

---

## Tabla de contenido

1. [Stack y versiones](#stack-y-versiones)
2. [Estructura de carpetas](#estructura-de-carpetas)
3. [Requisitos previos](#requisitos-previos)
4. [Instalacion](#instalacion)
5. [Ejecucion en desarrollo](#ejecucion-en-desarrollo)
6. [Variables de entorno](#variables-de-entorno)
7. [Comandos frecuentes](#comandos-frecuentes)
8. [Convenciones y notas](#convenciones-y-notas)

---

## Stack y versiones

### Contenedores (`compose.yaml`)

| Servicio | Imagen | Puerto | Uso |
| --- | --- | --- | --- |
| `db` | `postgres:18.7-trixie` | `127.0.0.1:5433` | Base de datos PostgreSQL (volumen `pgdata`) |
| `backend` | `python:3.14.10-slim-trixie` | `8000` | Django con `runserver` |
| `frontend` | `node:22.23.5-trixie-slim` | `3000` | Next.js con `next dev` |

### Backend (`backend/requirements.txt`)

| Herramienta | Version | Uso |
| --- | --- | --- |
| Python | `3.14.10` | Lenguaje del backend |
| Django | `6.1.3` | Framework web principal |
| Django REST Framework | `3.18.3` | API REST (registrado en `INSTALLED_APPS`) |
| django-cors-headers | `4.9.0` | CORS para el frontend (registrado y configurado desde `.env`) |
| psycopg | `3.3.9` | Driver de PostgreSQL |
| python-dotenv | `1.2.4` | Carga de variables desde `backend/.env` |
| tzdata | `2026.6` | Base de datos de zonas horarias |

### Frontend (`frontend/package.json`)

| Herramienta | Version | Uso |
| --- | --- | --- |
| Node.js | `22.23.5` | Runtime de JavaScript (imagen Docker) |
| npm | `10.9.9` | Gestor de paquetes (incluido en la imagen) |
| Next.js | `16.4.6` | Framework (App Router + Turbopack) |
| React / React DOM | `19.3.0` | Libreria de UI |
| TypeScript | `^5` | Tipado estatico |
| Tailwind CSS | `4.3.3` | Utilidades CSS (instalado, aun sin importar en `globals.css`) |
| @tailwindcss/turbopack | `4.3.3` | Integracion de Tailwind con Turbopack |
| ESLint / eslint-config-next | `^9` / `16.4.6` | Linter |

### Configuracion relevante de Next.js

`frontend/next.config.ts` habilita `cacheComponents`, `partialPrefetching`,
`experimental.agentFeedback` y una regla de Turbopack para compilar CSS con
`@tailwindcss/turbopack`.

---

## Estructura de carpetas

```text
ALUMGLASS/
├── compose.yaml                   # Servicios db, backend y frontend
├── backend/                       # Aplicacion Django (se monta en /app del contenedor)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example               # Plantilla de variables (se versiona)
│   ├── .env                       # Variables reales (NO se versiona)
│   ├── manage.py
│   ├── requirements.txt           # Dependencias de Python (versiones fijadas)
│   └── mysite/                    # Proyecto Django: settings.py, urls.py, asgi.py, wsgi.py
├── frontend/                      # Aplicacion Next.js (se monta en /app del contenedor)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── app/                       # App Router: layout.tsx, page.tsx, globals.css
│   ├── public/                    # Recursos estaticos
│   ├── next.config.ts, tsconfig.json, eslint.config.mjs
│   ├── package.json, package-lock.json
│   └── AGENTS.md                  # Reglas para agentes de IA (generado por Next)
└── docs/                          # Analisis ICONIX, DER y guias del proyecto
```

| Carpeta | Responsabilidad |
| --- | --- |
| `backend/mysite/` | Configuracion global de Django: apps, middleware, BD y rutas. |
| `frontend/app/` | Rutas y componentes con el App Router. Cada carpeta es un segmento de URL. |
| `frontend/public/` | Archivos servidos tal cual desde `/`. |

---

## Requisitos previos

- **Docker** con **Docker Compose v2** (`docker compose version`).
- Git.
- En Windows: trabajar dentro de WSL2 y con el repo en el disco de Linux (no en `/mnt/c`),
  para que la recarga automatica detecte los cambios.

---

## Instalacion

```bash
git clone <URL_DEL_REPOSITORIO>
cd ALUMGLASS
cp backend/.env.example backend/.env     # luego editar backend/.env con valores reales
```

Generar `DJANGO_SECRET_KEY` y `POSTGRES_PASSWORD` con:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(50))"
```

No usar el caracter `$` en los valores: Docker Compose lo interpreta como variable.

---

## Ejecucion en desarrollo

```bash
docker compose up --build -d                              # construye y levanta los 3 servicios
docker compose exec backend python manage.py migrate      # primera vez y tras nuevas migraciones
docker compose exec backend python manage.py createsuperuser   # opcional, para el admin
```

- Frontend: <http://localhost:3000>
- Admin de Django: <http://localhost:8000/admin/>
- El codigo de `backend/` y `frontend/` se monta dentro de los contenedores: al guardar
  cambios, `runserver` y `next dev` recargan solos.
- Tras cambiar `requirements.txt` o `package-lock.json`: `docker compose up --build -d`.

---

## Variables de entorno

El `.gitignore` de la raiz excluye `.env*` salvo `.env.example`.

- **`backend/.env`**: lo leen el contenedor `db` (crea usuario y BD solo en el primer
  arranque, con el volumen vacio) y Django (`settings.py`): `DJANGO_SECRET_KEY`,
  `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` y `POSTGRES_*`.
- **Frontend**: las URLs de la API se definen en `compose.yaml`:
  - `NEXT_PUBLIC_API_URL=http://localhost:8000/api` para llamadas desde el navegador.
  - `API_URL_INTERNAL=http://backend:8000/api` para llamadas desde el servidor de Next.

Dentro de un contenedor `localhost` es el propio contenedor: por eso Django se conecta a
`db` y el servidor de Next al backend por el nombre `backend`.

---

## Comandos frecuentes

### Docker Compose

| Comando | Descripcion |
| --- | --- |
| `docker compose up --build -d` | Construir y levantar en segundo plano |
| `docker compose ps` | Estado de los servicios |
| `docker compose logs -f backend` | Ver logs de un servicio |
| `docker compose down` | Detener y borrar contenedores (conserva la BD) |
| `docker compose down -v` | **Borra tambien el volumen `pgdata` (toda la BD)**: confirmar antes |
| `docker compose exec db psql -U alumglass -d alumglass` | Consola de PostgreSQL (dentro del contenedor) |
| `psql -h 127.0.0.1 -p 5433 -U alumglass -d alumglass` | Conectar desde Windows (DBeaver, psql, etc.) |

### Backend (`docker compose exec backend ...`)

| Comando | Descripcion |
| --- | --- |
| `python manage.py makemigrations` | Genera migraciones |
| `python manage.py migrate` | Aplica migraciones |
| `python manage.py test` | Ejecuta los tests |
| `python manage.py test <app>.tests.<TestCase>.<test_metodo>` | Ejecuta un solo test |
| `python manage.py createsuperuser` | Crea usuario administrador |
| `python manage.py shell` | Consola interactiva de Django |

Referencia completa: [`docs/comandos-django.md`](docs/comandos-django.md).

### Frontend (`docker compose exec frontend ...`)

| Comando | Descripcion |
| --- | --- |
| `npm run lint` | Ejecuta ESLint |
| `npm run build` | Build de produccion |
| `npm install <paquete>` | Agregar dependencia (luego reconstruir con `--build`) |

---

## Convenciones y notas

- **App Router**: en `frontend/app/`, `page.tsx` define la vista de un segmento de URL y
  `layout.tsx` el layout compartido. Alias de importacion `@/*` -> `frontend/*`.
- **Estilos**: `app/globals.css` esta vacio; Tailwind CSS 4.3.3 esta instalado pero aun
  no se importa (`@import "tailwindcss";`). Se usa el plugin de Turbopack, no
  `postcss.config.mjs`.
- **Idioma y zona horaria del backend**: `LANGUAGE_CODE = 'en-us'`, `TIME_ZONE = 'UTC'`.
  Ajustar cuando se definan los requerimientos.
- **Apps Django**: aun no hay apps de dominio. Se crean con
  `docker compose exec backend python manage.py startapp <nombre>` y se registran en
  `INSTALLED_APPS`.
- **API**: prefijo propuesto `/api/` (aun sin rutas).
- **Ignorados**: el `.gitignore` de la raiz cubre Python, Django, Node/Next.js, variables
  de entorno, logs y archivos del sistema operativo e IDE.
