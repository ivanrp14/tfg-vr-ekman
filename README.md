# TFG VR Ekman

Plataforma de investigación para un **Trabajo Final de Grado (UPC)** sobre **reconocimiento de emociones en realidad virtual**, inspirada en el paradigma de emociones básicas de Ekman.

**Manual de usuario del dashboard →** [docs/manual-usuario-dashboard.md](docs/manual-usuario-dashboard.md)

El experimento se ejecuta en un cliente **Unity / Meta Quest**. Este repositorio es el **orquestador**: Docker Compose, documentación y cuatro **submódulos Git** dentro de `services/`, cada uno en su propio repo. El cliente Unity no está versionado aquí: solo se documenta el contrato que la API espera.

| Repo | Papel |
|------|--------|
| [tfg-vr-ekman](https://github.com/ivanrp14/tfg-vr-ekman) | Orquestador (este repo) |
| [tfg-vr-ekman-backend](https://github.com/ivanrp14/tfg-vr-ekman-backend) | API FastAPI |
| [tfg-vr-ekman-dashboard](https://github.com/ivanrp14/tfg-vr-ekman-dashboard) | Panel web |
| [tfg-vr-ekman-postgres](https://github.com/ivanrp14/tfg-vr-ekman-postgres) | PostgreSQL 16 |
| [tfg-vr-ekman-ollama](https://github.com/ivanrp14/tfg-vr-ekman-ollama) | Traducción local de formularios |

Los cinco repositorios son **privados**. Si das acceso a otra persona (tutor, compañero), invítala a **todos**, no solo al orquestador. Si no, `git clone --recurse-submodules` fallará al bajar los servicios.

---

## Qué resuelve

El sistema cubre el ciclo completo de un estudio experimental:

1. El investigador registra participantes, define el orden de escenarios, gestiona estímulos y formularios.
2. Unity ejecuta la sesión en VR: muestra imágenes, recoge la emoción percibida, el tiempo de reacción y, si está disponible, tracking de mano o rostro.
3. El backend valida, persiste y calcula el **acierto en servidor** (`is_correct`), no en el cliente.
4. El dashboard permite supervisar sesiones, leer analíticas agregadas y exportar el dataset.

Escenarios: `ui`, `museum`, `tension`, `relaxed`.  
Emociones de referencia: `joy`, `sadness`, `fear`, `anger`, `surprise`, `disgust`, `neutral`.  
Idiomas del dashboard y de los formularios: **catalán, castellano e inglés**.

---

## Arquitectura

```mermaid
flowchart LR
  subgraph dispositivo [Quest]
    U[Unity]
  end
  subgraph servidor [Servidor]
    API[FastAPI]
    DB[(PostgreSQL 16)]
    WEB[Dashboard React]
    LLM[Ollama]
  end
  U -->|"HTTP + X-Unity-Token"| API
  WEB -->|"JWT Bearer + CORS"| API
  API --> DB
  API --> LLM
```

| Servicio | Carpeta | Rol |
|----------|---------|-----|
| **[Dashboard](services/dashboard/README.md)** | `services/dashboard/` | SPA del investigador: supervisión, analíticas y exportaciones. |
| **[Backend](services/backend/README.md)** | `services/backend/` | API FastAPI: validación, persistencia, analíticas y exportación. |
| **[PostgreSQL](services/postgres/README.md)** | `services/postgres/` | Base de datos. El esquema lo aplica Alembic desde el backend. |
| **[Ollama](services/ollama/README.md)** | `services/ollama/` | LLM local para traducir formularios (`ca` / `es` / `en`). |
| **Unity** | fuera del repo | Cliente experimental en el Quest. |

Cada servicio tiene su propio README y un `docker-compose.yml` para correrlo aislado. El compose de **esta** raíz es el que los conecta y hace que el estudio funcione entero.

---

## Stack

- **API:** Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2.x async, Alembic, SlowAPI
- **Auth:** JWT (dashboard) y token fijo `X-Unity-Token` (Unity)
- **Dashboard:** React 18, TypeScript, Vite, Tailwind, Recharts, i18next
- **Infra:** Docker Compose (db, api, dashboard, ollama)

---

## Estructura del repositorio

```
tfg-vr-ekman/                      # orquestador
├── docker-compose.yml             # conecta los 4 servicios
├── .env.example
├── .gitmodules
├── assets/images/                 # estímulos (viven en el padre)
├── docs/
│   └── manual-usuario-dashboard.md
└── services/
    ├── backend/                   # submódulo → tfg-vr-ekman-backend
    ├── dashboard/                 # submódulo → tfg-vr-ekman-dashboard
    ├── postgres/                  # submódulo → tfg-vr-ekman-postgres
    └── ollama/                    # submódulo → tfg-vr-ekman-ollama
```

---

## Arranque rápido (Docker)

```bash
git clone --recurse-submodules https://github.com/ivanrp14/tfg-vr-ekman.git
cd tfg-vr-ekman
```

Si ya clonaste sin submódulos:

```bash
git submodule update --init --recursive
```

Los cuatro servicios quedan en `services/backend`, `services/dashboard`, `services/postgres` y `services/ollama`.

Copia `.env.example` a `.env` y completa los secretos (Compose exige los marcados con `:?`):

```env
POSTGRES_USER=tfg
POSTGRES_PASSWORD=tfg
POSTGRES_DB=tfg_vr
POSTGRES_PORT=5432

API_PORT=8000
DASHBOARD_PORT=3000
PUBLIC_BASE_URL=http://localhost:8000
VITE_API_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

UNITY_API_TOKEN=cambia-este-token
JWT_SECRET_KEY=cambia-este-secreto
JWT_REFRESH_SECRET_KEY=cambia-este-refresh
JWT_ACCESS_EXPIRE_MINUTES=30
JWT_REFRESH_EXPIRE_DAYS=7

DASHBOARD_USER=admin
DASHBOARD_PASSWORD_HASH=

OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=qwen2.5:1.5b
OLLAMA_TIMEOUT_SECONDS=90
```

Genera el hash bcrypt de la contraseña del dashboard. En ficheros `.env` de Compose hay que escapar cada `$` como `$$`:

```bash
python -c "import bcrypt; print(bcrypt.hashpw(b'TU_CONTRASENA', bcrypt.gensalt()).decode())"
```

Levanta **todo** el stack (base de datos, API, dashboard y Ollama):

```bash
docker compose up --build
```

| Servicio | URL |
|----------|-----|
| Dashboard | http://localhost:3000 |
| API (Swagger) | http://localhost:8000/docs |
| Health | http://localhost:8000/health |
| OpenAPI | http://localhost:8000/openapi.json |

Al arrancar, la API aplica `alembic upgrade head`. Coloca los estímulos en `assets/images/` para que `GET /images/{id}/file` no devuelva 404.

### Traducción IA de formularios

```bash
docker compose exec ollama ollama pull qwen2.5:1.5b
```

En **Formularios**, edita el texto en un idioma y usa **Guardar y traducir IA**. El backend crea o actualiza las variantes hermanas (`ca` / `es` / `en`) con el mismo `name` y `version`.

---

## Desarrollo local (sin reconstruir imágenes)

### Backend

Requisitos: Python 3.11 y PostgreSQL accesible (`DATABASE_URL`).

```bash
cd services/backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Dashboard

```bash
cd services/dashboard
npm install
npm run dev
```

Vite sirve en http://localhost:5173 y hace *proxy* de las rutas de API hacia `http://localhost:8000`. Si defines `VITE_API_URL`, las peticiones van directas a esa URL (añade el origen de Vite a `CORS_ORIGINS`).

### Tests

```bash
cd services/backend
pytest
```

---

## Flujo de una sesión

El investigador crea el participante en el dashboard. El código tiene el formato `{cabecera}-{n}` (por ejemplo `213-0`). La cabecera de 3 dígitos codifica el orden de escenarios VR:

| Dígito | Escenario |
|--------|-----------|
| `1` | `museum` |
| `2` | `tension` |
| `3` | `relaxed` |

`213` significa `tension` → `museum` → `relaxed`. El escenario `ui` va siempre primero y no entra en la cabecera.

```mermaid
sequenceDiagram
  participant I as Investigador
  participant D as Dashboard
  participant U as Unity
  participant API as FastAPI
  participant DB as PostgreSQL

  I->>D: Crea participante y código
  U->>API: GET /scenario-orders/by-code/{code}
  API-->>U: participant_id + orden de escenarios
  U->>API: POST /sessions
  API->>DB: Sesión + orden aleatorio de imágenes
  API-->>U: session_id + URLs de estímulos
  U->>API: GET /forms/by-moment/{moment}
  U->>API: POST /sessions/{id}/form-response
  Note over U: Trials locales (emoción, RT, tracking)
  U->>API: POST /sessions/{id}/results
  API->>DB: Respuestas; is_correct en servidor
  U->>API: PATCH /sessions/{id}/status
```

Formularios canónicos por momento:

| Nombre | Momento | Cuándo se muestra |
|--------|---------|-------------------|
| `pre_experiment_v1` | `before_experiment` | Antes de la primera sesión VR |
| `post_scenario_presence_v1` | `after_scenario` | Tras cada escenario |
| `final_experiment_v1` | `after_experiment` | Al terminar todos los escenarios |

---

## Dashboard

| Ruta | Función |
|------|---------|
| `/` | Resumen del estudio |
| `/participants` | Listado y perfil |
| `/participants/new` | Alta de código y orden de escenarios |
| `/sessions` | Ejecuciones y estado |
| `/sessions/:id` | Detalle, formularios y trials |
| `/images` | Catálogo de estímulos |
| `/forms` | Definiciones versionadas y traducción IA |
| `/analytics` | Precisión, confusión, tiempos, vacilación, escenarios |
| `/analytics/forms` | Análisis de respuestas de formularios |
| `/exports` | CSV / JSON |
| `/settings` | Orden de escenarios y repeticiones |

**Manual de uso →** [docs/manual-usuario-dashboard.md](docs/manual-usuario-dashboard.md)

---

## API (resumen)

No hay prefijo `/api`. Documentación interactiva en `/docs`.

**Auth**

- Dashboard: `Authorization: Bearer <access_token>` tras `POST /auth/login`
- Unity: cabecera `X-Unity-Token`
- Ficheros de imagen: cualquiera de los dos

Rutas principales:

| Área | Rutas |
|------|--------|
| Sistema | `GET /health`, `GET /health/db` |
| Auth | `POST /auth/login`, `/refresh`, `/logout` |
| Participantes | `POST /participants`, `POST /participants/web`, `GET /participants`, `PATCH /participants/{id}` |
| Orden de escenarios | `GET /scenario-orders/by-code/{code}` |
| Sesiones | `POST /sessions`, `GET /sessions`, `PATCH /sessions/{id}/status` |
| Formularios | `GET /forms/by-moment/{moment}`, `POST /sessions/{id}/form-response` |
| Imágenes | `GET /images`, `GET /images/{id}/file`, `POST /images` |
| Resultados | `POST /sessions/{id}/results`, `GET /sessions/{id}/results` |
| Analíticas | `/analytics/overview`, `/by-emotion`, `/confusion-matrix`, `/reaction-times`, `/hesitation`, `/learning-curve`, `/scenario-comparison`, … |
| Ajustes | `GET/PUT /settings/scenario-order`, `GET/PUT /settings/scenario-settings/{scenario}` |
| Export | `/export/responses.csv`, `/sessions.csv`, `/forms.csv`, `/face-tracking.csv`, `/full.json` |

Contrato Unity: [docs/unity-registration-and-forms.md](docs/unity-registration-and-forms.md) y [docs/06-contracte-d-integracio-amb-unity.md](docs/06-contracte-d-integracio-amb-unity.md).

---

## Conectar el Quest a la API local

1. PC y visor en la misma red.
2. Usa la IP LAN del PC (`http://192.168.x.x:8000`) como base URL en Unity.
3. Pon la misma base en `PUBLIC_BASE_URL` para que las URLs de imagen sean resolubles desde el visor.
4. El valor de `UNITY_API_TOKEN` debe coincidir en `.env` y en el cliente.
5. Abre el puerto `8000` en el firewall (redes privadas).
6. Si el dashboard se abre desde otro host, reconstruye con un `VITE_API_URL` alcanzable desde ese navegador (se hornea en el build).

---

## Variables de entorno

| Variable | Uso |
|----------|-----|
| `POSTGRES_*` | Usuario, contraseña, base y puerto del contenedor |
| `DATABASE_URL` | Cadena async (`postgresql+asyncpg://…`) si el backend corre fuera de Compose |
| `API_PORT` / `DASHBOARD_PORT` | Puertos publicados (8000 / 3000) |
| `PUBLIC_BASE_URL` | Base URL visible desde el Quest para `/images/{id}/file` |
| `VITE_API_URL` | URL de la API tal como la ve el navegador en el build del dashboard |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma |
| `UNITY_API_TOKEN` | Secreto compartido con Unity |
| `JWT_SECRET_KEY` / `JWT_REFRESH_SECRET_KEY` | Firma de access y refresh |
| `DASHBOARD_USER` / `DASHBOARD_PASSWORD_HASH` | Usuario único del panel (hash bcrypt) |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | Traducción local de formularios |

---

## Documentación

| Documento | Contenido |
|-----------|-----------|
| [docs/00-index-documentacio-academica.md](docs/00-index-documentacio-academica.md) | Índice de la documentación académica |
| [docs/08-resumen-del-proyecto-y-funcionamiento.md](docs/08-resumen-del-proyecto-y-funcionamiento.md) | Resumen del proyecto y del flujo |
| [docs/01-arquitectura-del-sistema.md](docs/01-arquitectura-del-sistema.md) | Arquitectura |
| [docs/02-api-i-flux-de-dades.md](docs/02-api-i-flux-de-dades.md) | API y flujo de datos |
| [docs/03-dashboard-i-analitiques.md](docs/03-dashboard-i-analitiques.md) | Dashboard y analíticas |
| [docs/04-marc-teoric-i-comparacio-amb-la-literatura.md](docs/04-marc-teoric-i-comparacio-amb-la-literatura.md) | Marco teórico (Ekman) |
| [docs/05-metodologia-experimental-i-pla-d-analisi.md](docs/05-metodologia-experimental-i-pla-d-analisi.md) | Metodología experimental |
| **[docs/manual-usuario-dashboard.md](docs/manual-usuario-dashboard.md)** | **Manual de usuario del dashboard** |

---

## Notas de alcance

- Un único usuario de dashboard; no hay RBAC ni multi-investigador.
- El cliente Unity se integra por contrato HTTP; no hay proyecto C# en este repositorio.
- El acierto se calcula en el servidor a partir de la emoción de la imagen y la respuesta enviada.
- Las analíticas son descriptivas y exploratorias, no un test causal por sí solas.
- Para un despliegue real harían falta TLS, secretos rotados y endurecimiento de nginx.

Revisa secretos y URLs antes de publicar el repositorio.
