# Plataforma de investigación VR: reconocimiento emocional (Ekman-like)

Monorepo para un **Trabajo Final de Grado (TFG)** en la línea de investigación en **realidad virtual**: un experimento en **Unity 6 (Meta Quest 3 Pro)** registra respuestas y señales de seguimiento; un **backend FastAPI** persiste datos en **PostgreSQL 16**; un **dashboard web** (React + TypeScript) permite supervisión, analíticas agregadas y exportación. **Unity no se contiene en Docker**: solo se versiona código y documentación; la compilación y el SDK XR son locales.

---

## Tabla de contenidos

0. [**Manual de usuario del dashboard →**](docs/manual-usuario-dashboard.md)  
1. [Descripción del proyecto](#descripción-del-proyecto)  
2. [Arquitectura](#arquitectura)  
3. [Decisiones técnicas](#decisiones-técnicas)  
4. [Estructura de carpetas](#estructura-de-carpetas)  
5. [Variables de entorno](#variables-de-entorno)  
6. [Arranque con Docker Compose](#arranque-con-docker-compose)  
7. [Ejecutar backend y dashboard por separado](#ejecutar-backend-y-dashboard-por-separado)  
8. [Inicializar la base de datos](#inicializar-la-base-de-datos)  
9. [Probar la API](#probar-la-api)  
10. [Conectar Unity con la IP local](#conectar-unity-con-la-ip-local)  
11. [Flujo completo de una sesión](#flujo-completo-de-una-sesión)  
12. [Endpoints principales](#endpoints-principales)  
13. [Limitaciones actuales](#limitaciones-actuales)  
14. [Siguientes pasos](#siguientes-pasos)  

---

## Descripción del proyecto

El sistema soporta un protocolo de estudio en el que:

- Los **participantes** se registran de forma anónima o con código de estudio.
- Cada **sesión** se asocia a un escenario de VR (`museu` / `tensio` / `relaxat`, expuestos en API también como `museum` / `tension` / `relaxed`).
- Se presentan **imágenes** con emoción de referencia; las **respuestas** incluyen emoción elegida, tiempo de reacción, trayectoria de mano y JSON opcional de *face tracking*.
- El campo **`encert`** (acierto) se calcula **en base de datos** (coherencia entre respuesta y emoción correcta de la imagen), no en el cliente.
- El **dashboard** consume solo **datos agregados** y listados ligeros; no recalcula métricas de estudio pesadas.

Idioma de dominio en base de datos y parte del código: **catalán** (nombres de tablas y campos alineados con el guion del TFG).

---

## Arquitectura

```mermaid
flowchart LR
  subgraph dispositivo [Dispositivo]
    Q[Quest / Unity]
  end
  subgraph servidor [Servidor / PC]
    API[FastAPI]
    DB[(PostgreSQL 16)]
    WEB[Dashboard React]
  end
  Q -->|"HTTPS/HTTP + X-Unity-Token"| API
  WEB -->|"Bearer JWT + CORS"| API
  API --> DB
  WEB -.->|"Estático nginx"| Usuario[Investigador]
```

- **Unity**: cliente grueso del experimento; envía sesiones, cuestionario previo, resultados en bloque y estado final.
- **API**: única fuente de verdad; validación (Pydantic), reglas de negocio (servicios), persistencia (repositorios SQLAlchemy 2.x async), analíticas en SQL, exportación CSV/JSON.
- **Dashboard**: SPA servida por nginx en producción; en desarrollo, Vite con *proxy* hacia la API.
- **PostgreSQL**: datos relacionales + JSONB donde aporta flexibilidad (cuestionario, tracking).

---

## Decisiones técnicas

| Área | Elección | Motivo |
|------|----------|--------|
| API | FastAPI + Pydantic v2 | Tipado, documentación OpenAPI automática, rendimiento async |
| ORM | SQLAlchemy 2.x async + asyncpg | Consultas y migraciones controladas; compatible con Alembic |
| Migraciones | Alembic | Historial reproducible del esquema |
| Autenticación investigador | JWT access + refresh | Stateless; el dashboard almacena tokens en `sessionStorage` / `localStorage` según implementación |
| Autenticación Unity | Token fijo en cabecera `X-Unity-Token` | Dispositivo embebido sin flujo OAuth; token largo en variable de entorno |
| CORS | Orígenes desde `CORS_ORIGINS` | El navegador del investigador llama a la API en otro puerto u host |
| URLs de imagen en trials | `PUBLIC_BASE_URL` + `/images/{id}/file` | Unity y Quest deben resolver la misma base URL que el laboratorio |
| `encert` | Trigger `BEFORE INSERT/UPDATE` en PostgreSQL | PG no permite columnas `GENERATED` que referencien otras tablas; el trigger replica esa semántica |
| Rate limiting | slowapi | Protección básica en rutas sensibles |
| Dashboard | Vite + React 18 + Tailwind + Recharts | Tipado fuerte, UI académica, gráficos sobre DTOs ya agregados |

---

## Estructura de carpetas

```
tfg-vr-ekman/
├── docker-compose.yml          # Orquesta db + api + dashboard
├── .env.example                # Plantilla de variables (sin secretos reales)
├── README.md
├── postgres/
│   └── init.sql                # pgcrypto al crear el volumen (Alembic posee el esquema)
├── assets/
│   └── imatges/                # Archivos servidos por la API (montaje Docker solo lectura)
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/           # Migraciones (esquema, enums, trigger encert)
│   ├── app/
│   │   ├── main.py
│   │   ├── core/               # config, database, security, excepciones, limiter
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── api/
│   │   │   ├── deps.py         # JWT dashboard, token Unity, sesión DB
│   │   │   └── routes/         # health, auth, participants, sessions, questionnaire, images, results, analytics, export
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── analytics/
│   │   └── utils/
│   └── tests/                  # pytest
├── dashboard/
│   ├── Dockerfile              # build multi-stage + nginx
│   ├── nginx.conf
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/                    # páginas, hooks, cliente API, gráficos Recharts
└── unity/
    ├── README.md
    └── EmotionVrExperiment/    # Scripts C#, flujo de sesión, README integración
```

---

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores marcados como obligatorios en `docker-compose` (`:?`).

| Variable | Rol |
|----------|-----|
| `POSTGRES_*` | Usuario, contraseña, base de datos y puerto expuesto del contenedor |
| `API_PORT` | Puerto publicado del backend (por defecto `8000`) |
| `PUBLIC_BASE_URL` | URL base **accesible desde el Quest** para construir enlaces a `/images/{id}/file` (p. ej. `http://192.168.1.10:8000`) |
| `CORS_ORIGINS` | Orígenes permitidos para el dashboard (coma si varios), p. ej. `http://localhost:3000` |
| `UNITY_API_TOKEN` | Secreto compartido; misma cadena en Unity (`X-Unity-Token`) |
| `JWT_SECRET_KEY` / `JWT_REFRESH_SECRET_KEY` | Firmas de access y refresh token |
| `JWT_ACCESS_EXPIRE_MINUTES` / `JWT_REFRESH_EXPIRE_DAYS` | Caducidad de tokens |
| `DASHBOARD_USER` | Usuario único del panel |
| `DASHBOARD_PASSWORD_HASH` | Hash **bcrypt** de la contraseña (no la contraseña en claro) |
| `VITE_API_URL` | URL de la API **tal como la ve el navegador** al build del dashboard (p. ej. `http://localhost:8000` en desarrollo en el mismo PC) |
| `DASHBOARD_PORT` | Puerto del contenedor nginx del dashboard (por defecto `3000` → `80` interno) |
| `OLLAMA_BASE_URL` | URL de Ollama para traducción IA de formularios. En Docker Compose se usa `http://ollama:11434`; en backend local, `http://localhost:11434` |
| `OLLAMA_MODEL` | Modelo local de Ollama para traducir formularios (por defecto `qwen2.5:1.5b`) |
| `OLLAMA_TIMEOUT_SECONDS` | Tiempo máximo de espera para una traducción IA |

**Generar hash de contraseña del dashboard** (requiere `bcrypt`):

```bash
python -c "import bcrypt; print(bcrypt.hashpw(b'TU_CONTRASENA', bcrypt.gensalt()).decode())"
```

---

## Arranque con Docker Compose

En el directorio raíz del monorepo:

```bash
docker compose up --build
```

Comportamiento:

- **db**: PostgreSQL 16 con volumen persistente; ejecuta `postgres/init.sql` solo en la primera inicialización del volumen.
- **api**: instala dependencias en la imagen, ejecuta `alembic upgrade head` al arrancar y levanta Uvicorn en el puerto `8000` del contenedor.
- **dashboard**: construye la SPA con `VITE_API_URL` y sirve estáticos con nginx.
- **ollama**: servicio local para traducción IA de formularios; se levanta junto con el resto de servicios.

URLs habituales (host):

| Servicio | URL |
|----------|-----|
| API (documentación) | http://localhost:8000/docs |
| API (OpenAPI JSON) | http://localhost:8000/openapi.json |
| Health | http://localhost:8000/health |
| Dashboard | http://localhost:3000 |

**Imágenes de estímulo**: coloca los ficheros referenciados en BD (campo `ruta_fitxer`) bajo `assets/imatges/` para que `GET /images/{id}/file` no devuelva 404.

### Traducción IA de formularios con Ollama

Para crear un formulario en un idioma y generar las otras variantes desde el dashboard:

```bash
docker compose up -d --build
docker compose exec ollama ollama pull qwen2.5:1.5b
```

En **Formularios**, escribe el contenido en `ca`, `es` o `en` y pulsa **Guardar y traducir IA**. El backend guarda el formulario fuente y crea/actualiza las versiones hermanas con el mismo `name` y `version`, cambiando solo `lang` y los textos visibles: título, descripción, preguntas, opciones y etiquetas de escala.

Si prefieres otro modelo local, cambia `OLLAMA_MODEL` (por ejemplo en `.env`) y descárgalo dentro del contenedor con `docker compose exec ollama ollama pull NOMBRE_DEL_MODELO`.

---

## Ejecutar backend y dashboard por separado

Útil para depuración sin reconstruir imágenes.

### Backend

Requisitos: Python 3.11, PostgreSQL accesible (local o Docker solo con `db`).

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
# Definir DATABASE_URL, secretos JWT, UNITY_API_TOKEN, DASHBOARD_*, PUBLIC_BASE_URL, CORS_ORIGINS en el entorno o .env cargado por pydantic-settings
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Dashboard

```bash
cd dashboard
npm install
# Opcional: export VITE_API_URL=http://localhost:8000
npm run dev
```

El `vite.config.ts` define *proxy* hacia `http://localhost:8000` para rutas de API (`/auth`, `/participants`, `/sessions`, etc.). Si usas `VITE_API_URL` apuntando al backend, las peticiones van directamente a esa URL (CORS debe permitir el origen del Vite, p. ej. `http://localhost:5173`).

---

## Inicializar la base de datos

1. **Primera vez con Docker**: al levantar `api`, `alembic upgrade head` aplica todas las migraciones en `backend/alembic/versions/`.
2. **Solo PostgreSQL vacío**: crea la base y usuario acordes a `DATABASE_URL`, luego desde `backend/` ejecuta `alembic upgrade head`.
3. **`postgres/init.sql`**: crea la extensión `pgcrypto` si hace falta; el esquema relacional lo posee **Alembic**, no este script.

Si cambias modelos, el flujo habitual es generar una nueva revisión Alembic (en entorno de desarrollo) y versionarla en el repositorio.

---

## Probar la API

### Documentación interactiva

Abre **http://localhost:8000/docs** (Swagger UI). Los endpoints que requieren `Authorization: Bearer <access_token>` pueden probarse tras obtener el token con `POST /auth/login`.

### Ejemplos rápidos con curl

**Salud:**

```bash
curl -s http://localhost:8000/health
curl -s http://localhost:8000/health/db
```

**Login dashboard** (sustituye usuario/contraseña):

```bash
curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin\",\"password\":\"TU_CONTRASENA\"}"
```

**Listado de sesiones** (sustituye `ACCESS_TOKEN`):

```bash
curl -s "http://localhost:8000/sessions?skip=0&limit=10" \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

**Ruta Unity** (sustituye el token):

```bash
curl -s -X POST http://localhost:8000/participants \
  -H "Content-Type: application/json" \
  -H "X-Unity-Token: TU_UNITY_TOKEN" \
  -d "{\"codi\":\"P001\"}"
```

### Tests automatizados

```bash
cd backend
pytest
```

---

## Conectar Unity con la IP local

1. **Misma red Wi‑Fi** entre PC y Quest (o cable / ADB según tu flujo de despliegue).
2. En el PC, obtén la **IP LAN** (p. ej. `192.168.1.x`).
3. Configura en Unity (ScriptableObject / `ApiConfig`) la **URL base** `http://<IP>:8000` (o HTTPS si añades TLS delante).
4. Ajusta **`PUBLIC_BASE_URL`** en el servidor a esa misma base (`http://<IP>:8000`) para que las URLs de imágenes devueltas al crear sesión sean válidas en el visor.
5. **`UNITY_API_TOKEN`**: el mismo valor en `.env` del servidor y en el cliente Unity (cabecera `X-Unity-Token`).
6. **Firewall de Windows**: permite conexiones entrantes al puerto del API (`8000`) en redes privadas.
7. **CORS**: si el dashboard se abre desde otra máquina u otro origen, añade ese origen a `CORS_ORIGINS`.
8. **Dashboard en Docker**: `VITE_API_URL` se **horna** en el build. Si accedes al panel desde otro host, reconstruye con la URL de API que ese navegador pueda alcanzar (p. ej. IP del laboratorio).

Documentación adicional del cliente: [unity/EmotionVrExperiment/README.md](unity/EmotionVrExperiment/README.md).

---

## Flujo completo de una sesión

Secuencia lógica (alineada con el backend actual):

```mermaid
sequenceDiagram
  participant U as Unity (Quest)
  participant API as FastAPI
  participant DB as PostgreSQL
  U->>API: POST /participants (X-Unity-Token)
  API->>DB: INSERT participant
  U->>API: POST /sessions (participant_id, scenario)
  API->>DB: INSERT session + orden imágenes
  API-->>U: session_id, lista de trials / URLs
  U->>API: POST /sessions/{id}/questionnaire
  API->>DB: INSERT questionari_previ (JSONB)
  Note over U: Trials locales + RT + trayectoria + face JSON
  U->>API: POST /sessions/{id}/results (bulk)
  API->>DB: INSERT respostes (encert vía trigger)
  U->>API: PATCH /sessions/{id}/status (completed|error|interrupted)
  API->>DB: UPDATE estat sesión
```

El investigador puede revisar la sesión y analíticas en el dashboard con JWT.

---

## Endpoints principales

Prefijo global: **ninguno** (no hay `/api`; rutas en la raíz del servidor).

### Sistema

| Método | Ruta |
|--------|------|
| GET | `/health` |
| GET | `/health/db` |

### Autenticación (dashboard)

| Método | Ruta |
|--------|------|
| POST | `/auth/login` |
| POST | `/auth/refresh` |
| POST | `/auth/logout` |

### Participants

| Método | Ruta | Auth |
|--------|------|------|
| POST | `/participants` | `X-Unity-Token` |
| GET | `/participants` | Bearer |
| GET | `/participants/{id}` | Bearer |
| GET | `/participants/{id}/sessions` | Bearer |

### Sessions

| Método | Ruta | Auth |
|--------|------|------|
| POST | `/sessions` | `X-Unity-Token` |
| GET | `/sessions` | Bearer |
| GET | `/sessions/{id}` | Bearer |
| PATCH | `/sessions/{id}/status` | `X-Unity-Token` |

### Cuestionario

| Método | Ruta | Auth |
|--------|------|------|
| POST | `/sessions/{id}/questionnaire` | `X-Unity-Token` |
| GET | `/sessions/{id}/questionnaire` | Bearer |
| GET | `/questionnaires/aggregate` | Bearer |

### Imágenes

| Método | Ruta | Auth |
|--------|------|------|
| GET | `/images` | Bearer |
| GET | `/images/stats` | Bearer |
| GET | `/images/{id}` | Bearer |
| GET | `/images/{id}/file` | `X-Unity-Token` o Bearer |
| PATCH | `/images/{id}/active` | Bearer |

### Resultados

| Método | Ruta | Auth |
|--------|------|------|
| POST | `/sessions/{id}/results` | `X-Unity-Token` |
| GET | `/sessions/{id}/results` | Bearer |
| GET | `/sessions/{id}/results/summary` | Bearer |

### Analíticas (Bearer; filtros opcionales `date_from`, `date_to`, `scenario`, `participant_id`)

| GET | Ruta |
|-----|------|
| `/analytics/overview` | |
| `/analytics/by-emotion` | |
| `/analytics/confusion-matrix` | |
| `/analytics/reaction-times` | |
| `/analytics/hesitation` | |
| `/analytics/vs-literature` | |
| `/analytics/by-scenario` | |
| `/analytics/scenario-vs-questionnaire` | |
| `/analytics/questionnaire-vs-results` | |
| `/analytics/questionnaire-distribution` | |
| `/analytics/face-tracking/concordance` | |
| `/analytics/face-tracking/by-session/{id}` | |

### Exportación (Bearer)

| GET | Ruta |
|-----|------|
| `/export/responses.csv` | |
| `/export/sessions.csv` | |
| `/export/questionnaires.csv` | |
| `/export/face-tracking.csv` | |
| `/export/full.json` | |

---

## Limitaciones actuales

- **Usuario único en dashboard**: diseño deliberado para TFG; no hay gestión multi-investigador ni RBAC fino.
- **JWT sin revocación centralizada**: el logout es principalmente orientativo en cliente; para revocación estricta haría falta lista de bloqueo o sesiones en BD.
- **Analíticas del cuestionario**: parte de los gráficos asumen la clave numérica opcional `nivell_ansietat` en el JSON del cuestionario previo.
- **Face tracking**: la concordancia agregada depende de JSON numérico en `face_tracking_json`; calidad y esquema dependen del dispositivo y del stub/SDK.
- **Comparación con literatura**: indicadores cualitativos; VR no es equivalente a fotos clásicas de Ekman.
- **Seguridad en producción**: TLS, secretos rotados, *rate limits* ajustados y *hardening* de nginx/headers quedan fuera del alcance mínimo académico salvo que se amplíe el despliegue.

---

## Siguientes pasos

- Sustituir stubs de **Meta Hand / Face** por integración real y validar frecuencia de muestreo (~100 ms manos).
- Ampliar el **cuestionario previo** con más ítems y reflejarlos en analíticas sin romper compatibilidad (versionado del JSON).
- **Tests de integración** con PostgreSQL en CI (p. ej. Testcontainers o servicio Docker en pipeline).
- **Despliegue** con HTTPS (reverse proxy), dominio estable y `PUBLIC_BASE_URL` / `VITE_API_URL` alineados.
- Panel: más **filtros guardados** o informes PDF si el tribunal lo requiere.
- Documentación de **ética y RGPD** (consentimiento, anonimización) en la memoria del TFG, no solo en el README técnico.

---

## Referencias de código

- Cliente Unity y estados del experimento: `unity/EmotionVrExperiment/Scripts/`.
- Definición de analíticas SQL: `backend/app/analytics/service.py`.
- Contrato de errores JSON: `backend/app/core/exceptions.py`.

---

*README generado para entrega académica — revisar secretos y URLs antes de publicar el repositorio.*
