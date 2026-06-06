# Defensa TFG - Plataforma VR Ekman

## 0. Objetivo de este documento

Este documento sirve como base para defender el TFG. Reune en una sola explicacion la parte Unity/XR, la API, la base de datos, el dashboard web, el flujo experimental, las tecnologias usadas, los puntos fuertes, las limitaciones y posibles preguntas del tribunal.

La idea central que conviene repetir durante la defensa es:

> El proyecto no es solo una escena de realidad virtual. Es una plataforma completa de investigacion: ejecuta un protocolo experimental en Unity, valida y persiste los datos en una API, los guarda en PostgreSQL, permite analizarlos desde una web y exportarlos para estudio posterior.

## 1. Resumen ejecutivo

El proyecto desarrolla una plataforma para estudiar reconocimiento emocional en un entorno XR/VR inspirado en emociones basicas tipo Ekman. El participante observa imagenes con expresiones o estimulos emocionales, selecciona que emocion reconoce y el sistema registra la respuesta, el tiempo de reaccion y datos adicionales como trayectoria de mano o metricas faciales.

La plataforma esta formada por tres piezas principales:

- Cliente Unity XR/VR: ejecuta la experiencia inmersiva, presenta escenarios, imagenes y cuestionarios, recoge respuestas y mantiene backups locales.
- Backend FastAPI: centraliza la logica de negocio, valida datos, crea participantes y sesiones, entrega estimulos, recibe resultados y expone analiticas.
- Dashboard web React: permite al investigador supervisar participantes, sesiones, imagenes, cuestionarios, resultados, graficas y exportaciones.

La base de datos PostgreSQL actua como fuente de verdad. El sistema esta preparado para que un mismo participante pase por varios escenarios y para conservar la trazabilidad completa de lo ocurrido en cada sesion.

## 2. Problema que resuelve

En un experimento de reconocimiento emocional no basta con mostrar imagenes y contar aciertos. Para que los datos sean utiles en un TFG hace falta controlar:

- quien participa, aunque sea de forma anonimizada;
- en que escenario se realiza cada sesion;
- que imagenes se presentan y en que orden;
- que emocion era correcta;
- que emocion responde el participante;
- cuanto tarda en responder;
- si la sesion termina correctamente o queda incompleta;
- como se exportan y analizan los datos despues.

El proyecto resuelve este problema convirtiendo el experimento en un flujo controlado de datos. Unity ejecuta la experiencia, pero el backend conserva el control metodologico del orden, validacion, persistencia y analisis.

## 3. Arquitectura general

La arquitectura se puede explicar como un sistema cliente-servidor con cuatro capas:

- Unity: cliente experimental inmersivo.
- FastAPI: API central y logica de negocio.
- PostgreSQL: persistencia y coherencia del dataset.
- Dashboard React: supervision y analisis para el investigador.

```mermaid
flowchart LR
    Participant[Participante]
    Unity[Unity XR/VR]
    Api[FastAPI backend]
    Db[(PostgreSQL 16)]
    Web[Dashboard React]
    Researcher[Investigador]
    Exports[CSV / JSON]

    Participant --> Unity
    Unity -->|X-Unity-Token + JSON| Api
    Api --> Db
    Web -->|JWT Bearer| Api
    Researcher --> Web
    Api --> Exports
```

La separacion es importante porque cada parte tiene una responsabilidad concreta:

| Parte | Responsabilidad |
| --- | --- |
| Unity | Ejecutar el experimento, mostrar escenarios, capturar respuestas y enviar datos |
| API | Validar, normalizar, autenticar, crear sesiones, guardar resultados y calcular agregados |
| PostgreSQL | Mantener el dataset consistente y persistente |
| Dashboard | Consultar, visualizar, filtrar y exportar datos |
| Docker Compose | Levantar backend, base de datos y dashboard de forma reproducible |

## 4. Tecnologias usadas

### 4.1 Unity / XR

El cliente experimental esta desarrollado en Unity `6000.4.1f1`.

Paquetes y tecnologias principales:

- Universal Render Pipeline: renderizado moderno y configuracion grafica.
- XR Management: gestion de proveedores XR dentro de Unity.
- OpenXR: capa estandar para dispositivos XR.
- Android XR OpenXR: compatibilidad con despliegue Android/XR.
- XR Core Utils: utilidades de XR Origin, locomocion e interaccion.
- XR Hands: preparacion para seguimiento de manos.
- Input System: sistema moderno de entrada.
- TextMesh Pro: textos UI legibles.
- Lean Transition: animaciones y transiciones de UI.
- UnityWebRequest: comunicacion REST con el backend.
- ScriptableObject: configuracion por escenario mediante `AppConfig`.
- PlayerPrefs: persistencia ligera del progreso entre escenas.
- Application.persistentDataPath: almacenamiento local de backups.

Escenas incluidas en build:

1. `Assets/Scenes/MenuScene.unity`
2. `Assets/Scenes/UIScene.unity`
3. `Assets/Scenes/MuseumScene.unity`
4. `Assets/Scenes/ForestScene.unity`
5. `Assets/Scenes/DangerScene.unity`

### 4.2 Backend

El backend esta desarrollado en Python con FastAPI.

Tecnologias principales:

- FastAPI `0.115.6`: API REST, documentacion OpenAPI y validacion integrada.
- Uvicorn: servidor ASGI.
- Pydantic v2: validacion de esquemas de entrada y salida.
- pydantic-settings: configuracion mediante variables de entorno.
- SQLAlchemy 2.x async: ORM asincrono.
- asyncpg: driver asincrono para PostgreSQL.
- Alembic: migraciones de base de datos.
- python-jose: tokens JWT para dashboard.
- bcrypt: hash de password del dashboard.
- python-multipart: subida de imagenes.
- slowapi: rate limiting en rutas sensibles.
- scipy: apoyo para analisis estadistico, por ejemplo ANOVA cuando hay datos suficientes.
- pytest, pytest-asyncio y httpx: tests automatizados.

### 4.3 Base de datos

La persistencia usa PostgreSQL 16.

Decisiones relevantes:

- UUID como identificadores principales.
- Enums nativos para escenarios y emociones.
- JSONB para cuestionarios, trayectoria de mano y face tracking.
- Indices sobre sesiones, respuestas, imagenes y aciertos.
- Trigger en PostgreSQL para calcular `encert` al insertar o actualizar respuestas.

El trigger es defendible porque evita confiar en que el cliente decida si una respuesta es correcta. Unity puede calcularlo localmente para feedback o backup, pero la fuente de verdad queda en la base de datos.

### 4.4 Dashboard web

El dashboard esta desarrollado como SPA con:

- React `18.3.1`
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Recharts
- lucide-react
- nginx para servir la aplicacion en Docker

Pantallas principales:

- Resumen
- Participantes
- Sesiones
- Detalle de sesion
- Imagenes
- Cuestionarios
- Analiticas
- Analiticas de cuestionarios
- Registro/completado de participante
- Exportaciones

### 4.5 Infraestructura

El repositorio incluye `docker-compose.yml` para levantar:

- `db`: PostgreSQL 16.
- `api`: FastAPI con migraciones Alembic al arrancar.
- `dashboard`: build React servido por nginx.

El backend monta `assets/imatges` como directorio de imagenes, de forma que las URLs devueltas a Unity puedan resolverse desde el visor o desde el PC del laboratorio.

## 5. Arquitectura por capas en Unity

La parte Unity esta organizada en capas para separar responsabilidades.

| Capa | Responsabilidad | Scripts principales |
| --- | --- | --- |
| Flujo principal | Orquestar la sesion experimental por fases | `SessionFlow`, `GameManager` |
| Configuracion | Parametros por escenario y tiempos | `AppConfig` |
| API | Comunicacion REST con backend | `ApiClient`, `ParticipantService`, `SessionService`, `QuestionnaireService`, `ImageService`, `ResultsService` |
| UI | Paneles, botones, progreso y feedback | `BriefingPanel`, `QuestionnairePanelUI`, `EmotionResponsePanel`, `FinalPanel`, `LoadingPanel`, `TimedButtonResponseGroup` |
| Datos | Modelos, resultados, backups y exportacion | `Models`, `TrialRecorder`, `LocalStorage`, `SessionDataExporter` |
| Tracking | Captura de mano y placeholder facial | `HandTrajectorySampler`, `FaceTrackingProvider` |
| VR/XR | Interaccion, teleport, manos y toggles XR | `HandTrackingManager`, `TeleportManager`, `XRFeatureToggleController` |
| Menu | Secuencia entre escenas | `MainMenuController`, `ExperimentSequenceProgress` |

```mermaid
flowchart TD
    Menu[MenuScene / MainMenuController]
    Progress[ExperimentSequenceProgress / PlayerPrefs]
    Scene[Escena experimental]
    Flow[SessionFlow]
    Config[AppConfig]
    UI[Paneles UI]
    Services[Servicios API]
    Api[ApiClient]
    Backend[Backend REST]
    Images[ImageService / cache Texture2D]
    Tracking[HandTrajectorySampler / FaceTrackingProvider]
    Recorder[TrialRecorder]
    Storage[LocalStorage]
    Exporter[SessionDataExporter]

    Menu --> Progress
    Progress --> Scene
    Scene --> Flow
    Config --> Flow
    Flow --> UI
    Flow --> Services
    Services --> Api
    Api --> Backend
    Flow --> Images
    Images --> Api
    Flow --> Tracking
    Flow --> Recorder
    Recorder --> Storage
    Flow --> Storage
    Progress --> Exporter
    Storage --> Exporter
```

## 6. Menu y secuencia experimental

La escena de menu (`MenuScene`) esta controlada por `MainMenuController`. Su objetivo es evitar que el participante ejecute escenarios fuera de orden y facilitar la continuidad del experimento.

Funciones del menu:

- iniciar o continuar la secuencia experimental;
- mostrar que escenario toca a continuacion;
- bloquear escenas que aun no deben ejecutarse;
- reiniciar progreso;
- exportar datos locales;
- volver al menu al completar cada escena.

El progreso lo gestiona `ExperimentSequenceProgress`, que usa `PlayerPrefs`.

Orden de escenarios:

1. `UIScene`, escenario `ui`.
2. `MuseumScene`, escenario `museu`.
3. `ForestScene`, escenario `relaxat`.
4. `DangerScene`, escenario `tensio`.

Esto permite que una misma persona complete varios contextos dentro de una experiencia trazable.

## 7. Escenarios experimentales

El proyecto tiene varias escenas con una logica comun y una configuracion distinta.

| Escena Unity | Escenario logico | Funcion experimental |
| --- | --- | --- |
| `UIScene` | `ui` | Condicion centrada en interfaz |
| `MuseumScene` | `museu` | Contexto de museo |
| `ForestScene` | `relaxat` | Contexto relajado o natural |
| `DangerScene` | `tensio` | Contexto de tension |

La parte importante para defender no es solo que los entornos existan, sino que cada uno se conecta a un escenario logico en backend. Asi se puede comparar el rendimiento entre condiciones.

## 8. Configuracion por escenario con AppConfig

La configuracion por escena se realiza mediante `AppConfig`, un `ScriptableObject`.

Parametros principales:

- URL base del backend.
- Token de Unity para autenticar peticiones.
- timeout y reintentos.
- modo VR.
- opcion para saltar registro manual en VR.
- ruta o identificador del cuestionario activo.
- nombre del escenario.
- tiempos del experimento.
- intervalo de muestreo de mano.

Assets de configuracion:

- `Assets/Data/SO/ui.asset`
- `Assets/Data/SO/museu.asset`
- `Assets/Data/SO/relaxat.asset`
- `Assets/Data/SO/tensio.asset`

Decision defendible:

> Usar `ScriptableObject` evita hardcodear parametros en los scripts. Cada escena puede cambiar endpoint, escenario, tiempos o modo VR desde el Inspector sin recompilar codigo.

## 9. Flujo completo de una sesion en Unity

El flujo principal vive en `SessionFlow`. Se comporta como una maquina de estados.

Fases:

- `Connection`
- `Registration`
- `Briefing`
- `SessionCreation`
- `Questionnaire`
- `Experiment`
- `Upload`
- `Final`
- `Error`

Paso a paso:

1. Se carga una escena experimental.
2. `SessionFlow` se inicia automaticamente si `AutoStartOnPlay` esta activo.
3. Se muestra briefing y se espera a que el participante este listo.
4. Se comprueba conexion con `/health` y `/health/db`.
5. Se registra el participante. En VR puede generarse un codigo tipo `VR-fecha-secuencia`.
6. Se crea una sesion en backend indicando participante y escenario.
7. El backend devuelve `session_id` y el orden de imagenes.
8. `ImageService` descarga las imagenes y las guarda en cache.
9. Se descarga el cuestionario activo para el escenario y modo.
10. El participante responde el cuestionario.
11. Se guarda backup local del cuestionario y se envia al backend.
12. Empieza el experimento de imagenes.
13. En cada trial se muestra la imagen y se abre la ventana de respuesta.
14. Se mide tiempo de reaccion.
15. Se capturan muestras de mano y datos faciales si estan disponibles.
16. Se genera un `TrialResult`.
17. `TrialRecorder` guarda el resultado en memoria y como backup local.
18. Al terminar, se suben resultados en bloque.
19. Si falla la subida, se guarda un bulk local pendiente.
20. Se marca la sesion como completada.
21. Se muestra el resumen final.
22. Se vuelve al menu y se marca la escena como completada.
23. Si todas las escenas estan completas, se exportan datos locales.

```mermaid
sequenceDiagram
    participant U as Unity
    participant UI as Paneles UI
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Local as Backup local

    U->>UI: Briefing
    UI-->>U: Participante listo
    U->>API: GET /health y /health/db
    U->>API: POST /participants
    U->>API: POST /sessions
    API->>DB: Crear sesion y orden de imagenes
    API-->>U: session_id + imagenes
    U->>API: GET /questionnaires/active
    U->>UI: Render cuestionario
    UI-->>U: Respuestas
    U->>Local: Backup cuestionario
    U->>API: POST /sessions/{id}/questionnaire
    loop Por cada imagen
        U->>UI: Mostrar imagen
        UI-->>U: Emocion + tiempo
        U->>Local: Backup trial
    end
    U->>API: POST /sessions/{id}/results
    API->>DB: Validar e insertar respuestas
    U->>API: PATCH /sessions/{id}/status
```

## 10. Comunicacion Unity con backend

La comunicacion REST se encapsula en `ApiClient`.

Responsabilidades:

- construir URLs desde `BaseUrl`;
- enviar la cabecera `X-Unity-Token`;
- serializar y deserializar JSON;
- descargar texturas;
- aplicar timeout y reintentos;
- registrar ultima peticion y ultima respuesta;
- exponer logs de depuracion.

Servicios Unity:

- `ParticipantService`: `POST /participants`.
- `SessionService`: `POST /sessions` y `PATCH /sessions/{sessionId}/status`.
- `QuestionnaireService`: `GET /questionnaires/active?scenario=...&mode=vr` y `POST /sessions/{sessionId}/questionnaire`.
- `ImageService`: descarga desde URL o desde `/images/{id}/file`.
- `ResultsService`: `POST /sessions/{sessionId}/results`.

Frase clave para defensa:

> Unity no conoce los detalles HTTP de cada endpoint. `SessionFlow` pide acciones de alto nivel y los servicios traducen esas acciones a peticiones REST.

## 11. Backend FastAPI

El backend es el nucleo del sistema. Esta organizado en:

- `app/api/routes`: endpoints HTTP.
- `app/services`: reglas de negocio.
- `app/repositories`: acceso a base de datos.
- `app/models`: modelos SQLAlchemy.
- `app/schemas`: contratos Pydantic.
- `app/analytics`: consultas agregadas.
- `app/core`: configuracion, seguridad, base de datos, errores y rate limiter.
- `alembic/versions`: migraciones.
- `tests`: pruebas automatizadas.

Routers publicados:

- `health`
- `auth`
- `participants`
- `sessions`
- `questionnaire`
- `images`
- `results`
- `analytics`
- `export`

## 12. Autenticacion y seguridad

El sistema diferencia dos consumidores:

| Consumidor | Mecanismo | Uso |
| --- | --- | --- |
| Unity | Cabecera `X-Unity-Token` | Crear participantes, crear sesiones, enviar cuestionarios y resultados |
| Dashboard | `Authorization: Bearer <token>` | Consultar, administrar, analizar y exportar |

Unity usa un token fijo configurado en `.env` y en `AppConfig`. Es una solucion razonable para un dispositivo controlado dentro de un entorno academico.

El dashboard usa login con usuario unico, access token y refresh token JWT. La password se almacena como hash bcrypt.

Rutas con rate limiting:

- login y rutas sensibles de captura;
- creacion de participantes;
- creacion de sesiones;
- subida de cuestionarios;
- descarga de ficheros de imagen.

Limitacion honesta:

> En el estado actual, CORS esta configurado de forma permisiva para desarrollo. Para produccion se cerraria con `CORS_ORIGINS` y origenes concretos.

## 13. Endpoints principales de la API

### Sistema

| Metodo | Ruta | Auth |
| --- | --- | --- |
| GET | `/health` | publica |
| GET | `/health/db` | publica |
| GET | `/docs` | publica |
| GET | `/openapi.json` | publica |

### Autenticacion dashboard

| Metodo | Ruta | Funcion |
| --- | --- | --- |
| POST | `/auth/login` | Login investigador |
| POST | `/auth/refresh` | Renovar access token |
| POST | `/auth/logout` | Cerrar sesion en cliente |

### Participantes

| Metodo | Ruta | Auth | Funcion |
| --- | --- | --- | --- |
| POST | `/participants` | Unity token | Crear participante |
| POST | `/participants/initial-register` | Bearer | Crear registro provisional desde dashboard |
| GET | `/participants` | Bearer | Listar participantes |
| GET | `/participants/by-code/{codi}` | Bearer | Buscar por codigo |
| GET | `/participants/{participant_id}` | Bearer | Detalle de participante |
| PATCH | `/participants/{participant_id}` | Bearer | Completar/editar perfil |
| GET | `/participants/{participant_id}/sessions` | Bearer | Sesiones de un participante |

### Sesiones

| Metodo | Ruta | Auth | Funcion |
| --- | --- | --- | --- |
| POST | `/sessions` | Unity token | Crear sesion y recibir orden de imagenes |
| GET | `/sessions` | Bearer | Listar sesiones con filtros |
| GET | `/sessions/{session_id}` | Bearer | Detalle de sesion |
| PATCH | `/sessions/{session_id}/status` | Unity token | Marcar completed, error o interrupted |

### Cuestionarios

| Metodo | Ruta | Auth | Funcion |
| --- | --- | --- | --- |
| POST | `/sessions/{session_id}/questionnaire` | Unity token | Guardar cuestionario respondido |
| GET | `/sessions/{session_id}/questionnaire` | Bearer | Consultar cuestionario de sesion |
| GET | `/questionnaires/active` | Unity token | Obtener cuestionario activo por escenario y modo |
| GET | `/questionnaires/aggregate` | Bearer | Resumen agregado |
| GET | `/questionnaires` | Bearer | Listar definiciones |
| POST | `/questionnaires` | Bearer | Crear definicion dinamica |
| PUT | `/questionnaires/{definition_id}` | Bearer | Editar definicion |
| POST | `/questionnaires/{definition_id}/activate` | Bearer | Activar definicion |

### Imagenes

| Metodo | Ruta | Auth | Funcion |
| --- | --- | --- | --- |
| POST | `/images` | Bearer | Subir imagen y metadatos |
| GET | `/images` | Bearer | Listar catalogo |
| GET | `/images/stats` | Bearer | Estadisticas por emocion |
| GET | `/images/{image_id}` | Bearer | Detalle de imagen |
| GET | `/images/{image_id}/file` | Unity token o Bearer | Descargar fichero |
| PATCH | `/images/{image_id}/active` | Bearer | Activar o desactivar estimulo |

### Resultados

| Metodo | Ruta | Auth | Funcion |
| --- | --- | --- | --- |
| POST | `/sessions/{session_id}/results` | Unity token | Subida en bloque |
| GET | `/sessions/{session_id}/results` | Bearer | Ver respuestas |
| GET | `/sessions/{session_id}/results/summary` | Bearer | Resumen de sesion |

### Analiticas

Todas requieren Bearer JWT y aceptan filtros como `date_from`, `date_to`, `scenario` y `participant_id`.

| Ruta | Funcion |
| --- | --- |
| `/analytics/overview` | Resumen global |
| `/analytics/by-emotion` | Precision y tiempos por emocion |
| `/analytics/valence-distribution` | Sesgo por valencia positiva, neutra o negativa |
| `/analytics/confusion-matrix` | Matriz de confusion 7x7 |
| `/analytics/reaction-times` | Mediana y p90 de tiempo de reaccion |
| `/analytics/hesitation` | Vacilacion con criterio RT > max(2000 ms, p75) |
| `/analytics/learning-curve` | Evolucion por posicion del trial |
| `/analytics/scenario-comparison` | Comparacion por escenario y ANOVA si procede |
| `/analytics/participant-segments` | Segmentacion por perfil |
| `/analytics/vs-literature` | Comparacion orientativa con literatura |
| `/analytics/by-scenario` | Agregado por escenario |
| `/analytics/face-tracking/concordance` | Concordancia exploratoria de face tracking |
| `/analytics/cross-scenario-repeats` | Repeticiones de imagenes entre escenarios |
| `/analytics/questionnaire-registration` | Cruce de cuestionario y registro |
| `/analytics/face-tracking/by-session/{session_id}` | Tracking facial por sesion |

### Exportaciones

| Metodo | Ruta | Formato |
| --- | --- | --- |
| GET | `/export/responses.csv` | CSV |
| GET | `/export/sessions.csv` | CSV |
| GET | `/export/questionnaires.csv` | CSV |
| GET | `/export/face-tracking.csv` | CSV |
| GET | `/export/full.json` | JSON |

## 14. Validaciones criticas del backend

El endpoint `POST /sessions/{session_id}/results` no acepta cualquier payload. Antes de guardar, el backend comprueba:

- que la sesion exista;
- que la sesion este activa;
- que no haya resultados subidos previamente;
- que el numero de respuestas coincida con el numero de imagenes de la sesion;
- que no haya ordenes duplicados;
- que la secuencia sea `1..n` sin saltos;
- que cada `imatge_id` corresponda al orden asignado por el servidor;
- que la emocion respuesta sea valida;
- que el acierto se calcule en base de datos.

Punto fuerte para defensa:

> El backend protege la calidad del dataset. Si Unity envia resultados incompletos, duplicados o con imagenes fuera de orden, la API los rechaza.

## 15. Modelo de datos

### Participante

Tabla: `participants`

Campos principales:

- `id`
- `codi`
- `edat`
- `genere`
- `origen`
- `pais`
- `ciutat`
- `ambit`
- `estudis`
- `exp_vr`
- `exp_vr_hores`
- `ma_dominant`
- `correccio_visual`
- `mareig_vr`
- `creat_a`

Sirve para anonimizar al participante mediante codigo y conservar variables utiles para segmentacion posterior.

### Imagen

Tabla: `imatges`

Campos:

- `id`
- `codi`
- `emocio`
- `tipus`
- `identitat`
- `ruta_fitxer`
- `activa`

Solo las imagenes activas se usan al crear nuevas sesiones.

### Sesion

Tabla: `sessions`

Campos:

- `id`
- `participant_id`
- `escenari`
- `ordre_imatges`
- `estat`
- `inici_a`
- `fi_a`
- `notes`

`ordre_imatges` es clave porque fija el orden experimental que luego se valida al subir resultados.

### Cuestionario previo

Tabla: `questionari_previ`

Campos:

- `id`
- `session_id`
- `respostes_json`
- `creat_a`

Se guarda en JSONB para aceptar cuestionarios dinamicos sin cambiar el esquema relacional cada vez.

### Respuestas

Tabla: `respostes`

Campos:

- `id`
- `session_id`
- `imatge_id`
- `ordre`
- `emocio_resposta`
- `encert`
- `temps_reaccio_ms`
- `trajectoria_ma_json`
- `face_tracking_json`
- `creat_a`

Esto permite analizar acierto, tiempo, errores, trayectoria y datos faciales a nivel de trial.

```mermaid
erDiagram
    PARTICIPANTS ||--o{ SESSIONS : realiza
    SESSIONS ||--o| QUESTIONARI_PREVI : tiene
    SESSIONS ||--o{ RESPOSTES : contiene
    IMATGES ||--o{ RESPOSTES : aparece_en

    PARTICIPANTS {
      uuid id
      string codi
      int edat
      string genere
      string exp_vr
    }

    SESSIONS {
      uuid id
      uuid participant_id
      string escenari
      uuid_array ordre_imatges
      string estat
    }

    IMATGES {
      uuid id
      string codi
      string emocio
      string ruta_fitxer
      bool activa
    }

    RESPOSTES {
      uuid id
      uuid session_id
      uuid imatge_id
      int ordre
      string emocio_resposta
      bool encert
      int temps_reaccio_ms
      jsonb trajectoria_ma_json
      jsonb face_tracking_json
    }
```

## 16. Emociones y escenarios

Escenarios de backend:

- `museu`
- `tensio`
- `relaxat`
- `ui`

Tambien se aceptan alias en ingles en algunas entradas:

- `museum`
- `tension`
- `relaxed`
- `sense_vr` como alias de `ui`

Emociones canonicas en backend:

- `alegria`
- `tristesa`
- `por`
- `enfado`
- `sorpresa`
- `fastig`
- `neutral`

En Unity se pueden mostrar variantes mas naturales para el usuario, como `ira` o `neutre`, pero se normalizan antes de enviar o comparar con backend. Esta normalizacion evita problemas por idioma, mayusculas o nombres equivalentes.

## 17. Cuestionario dinamico

El cuestionario es una parte importante porque no esta fijado de forma rigida en Unity.

Funcionamiento:

1. El dashboard o backend define cuestionarios con `questionnaire_id`, version, escenario, modo, preguntas y opciones.
2. Solo puede haber un cuestionario activo por combinacion `scenario + mode`.
3. Unity solicita el cuestionario activo con `/questionnaires/active?scenario=...&mode=vr`.
4. `QuestionnairePanelUI` construye la interfaz dinamicamente.
5. Cada respuesta guarda valor textual, valor numerico opcional, orden y tiempo de reaccion.
6. Unity envia el bloque de respuestas a `/sessions/{session_id}/questionnaire`.
7. El dashboard puede consultar las respuestas y analizarlas.

Ventaja:

> El cuestionario puede cambiar desde backend/dashboard sin recompilar la aplicacion Unity.

## 18. Presentacion de imagenes y respuesta emocional

La pantalla experimental se gestiona con `EmotionResponsePanel`.

Responsabilidades:

- mostrar imagen en `RawImage`, `Image` o material de pared;
- mostrar progreso tipo "IMATGE 3 DE 10";
- actualizar barra de progreso;
- retrasar botones en el primer trial si esta configurado;
- activar botones de respuesta;
- normalizar emociones;
- medir tiempo de reaccion;
- aceptar una unica respuesta por trial.

El tiempo de reaccion se mide desde que empieza la ventana de respuesta hasta que el participante pulsa una opcion. `TimedButtonResponseGroup` usa `Time.realtimeSinceStartup` y guarda el resultado en milisegundos.

## 19. Tracking y datos adicionales

### Trayectoria de mano

`HandTrajectorySampler` captura muestras durante cada trial.

Cada muestra:

- `x`
- `y`
- `z`
- `t`, tiempo desde inicio de trial en milisegundos.

El intervalo se configura con `AppConfig.HandSampleIntervalMs`, con valor por defecto de `100 ms`.

### Face tracking

`FaceTrackingProvider` actua como punto de extension para integrar tracking facial real.

Actualmente puede devolver valores neutros o mock para:

- `AU6`
- `AU12`
- `AU1`

Esto se puede defender como una arquitectura extensible:

> El sistema ya contempla guardar metricas faciales por trial. La integracion real con Meta face tracking queda como evolucion futura, pero el contrato de datos ya existe.

### Interaccion VR

Scripts auxiliares:

- `HandTrackingManager`: gestiona dwell e integracion futura de haptica.
- `TeleportManager`: mueve el XR Origin a destinos.
- `XRFeatureToggleController`: activa o desactiva locomocion, teleport y rayos de controladores segun la condicion experimental.

## 20. Guardado local y tolerancia a fallos

Unity no depende al 100% de que el backend responda.

`LocalStorage` guarda backups en:

`Application.persistentDataPath/ekman-session-data`

Tipos de backup:

- `runtime_state.json`
- `questionnaire_{sessionId}.json`
- `trial_{sessionId}_{orden}_{timestamp}.json`
- `bulk_{sessionId}_{timestamp}.json`

`SessionDataExporter` puede generar un JSON final con:

- codigo de participante;
- progreso por escena;
- ruta del directorio de datos;
- ficheros JSON locales incluidos.

En escritorio exporta preferentemente a `Downloads`. En Android usa `Application.persistentDataPath/exports`.

Punto fuerte:

> Aunque falle la red o el backend, el experimento no pierde los datos. Primero se guarda localmente y despues se intenta subir.

## 21. Dashboard web

El dashboard es la herramienta del investigador. Su funcion es consultar, revisar y analizar los datos ya validados por backend.

Rutas principales:

- `/`: resumen general.
- `/participants`: listado de participantes.
- `/participants/complete`: registro o completado de datos.
- `/sessions`: sesiones.
- `/sessions/:sessionId`: detalle de sesion.
- `/images`: catalogo de estimulos.
- `/questionnaires`: definiciones de cuestionario.
- `/analytics`: analiticas del experimento.
- `/analytics/questionnaires`: analiticas de cuestionarios y registro.
- `/exports`: exportacion de datos.
- `/login`: acceso de investigador.

### Pagina de resumen

Muestra:

- numero de participantes;
- sesiones;
- trials;
- precision media;
- tiempo medio de reaccion;
- estado general del estudio.

### Participantes

Permite:

- listar participantes;
- buscar por codigo;
- ver sesiones asociadas;
- completar datos de registro;
- diferenciar registros pendientes y completados.

### Sesiones

Permite:

- filtrar por fecha, participante o escenario;
- revisar estado de ejecucion;
- ver numero de respuestas;
- acceder al detalle de una sesion.

### Imagenes

Permite:

- subir imagenes con metadatos;
- asignar emocion correcta;
- ver estadisticas por emocion;
- activar o desactivar estimulos.

### Cuestionarios

Permite:

- crear definiciones dinamicas;
- editar preguntas y opciones;
- activar versiones;
- mantener versionado por escenario y modo.

### Exportaciones

Permite descargar:

- respuestas;
- sesiones;
- cuestionarios;
- datos de face tracking;
- dataset completo JSON.

## 22. Analiticas implementadas

Las analiticas son principalmente descriptivas y exploratorias. Sirven para interpretar el experimento y preparar conclusiones.

### Precision global

Porcentaje de aciertos sobre todos los trials filtrados.

### Precision por emocion

Permite ver que emociones se reconocen mejor o peor.

### Matriz de confusion

Cruza emocion real y emocion respondida. Sirve para detectar errores sistematicos, por ejemplo si miedo se confunde con sorpresa.

### Distribucion por valencia

Agrupa emociones en:

- positiva;
- neutra;
- negativa.

Ayuda a detectar si el participante tiende a responder mas en un tipo de valencia que otro.

### Tiempo de reaccion

Usa mediana (`p50`) y percentil 90 (`p90`) para reducir el efecto de valores extremos.

### Vacilacion

Define un trial vacilante como:

`RT > max(2000 ms, p75)`

Esta metrica es util porque una respuesta puede ser correcta pero lenta.

### Curva de aprendizaje o fatiga

Agrupa por posicion del trial para observar si el rendimiento mejora o empeora durante la sesion.

### Comparacion por escenario

Compara precision y tiempos entre `museu`, `relaxat`, `tensio` y `ui`. Si hay datos suficientes, incluye ANOVA.

### Segmentacion de participantes

Agrupa resultados por variables de perfil, como edad o experiencia previa en VR.

### Repeticiones entre escenarios

Detecta imagenes vistas por el mismo participante en varios escenarios y compara si la respuesta cambia segun el contexto.

### Cuestionario y registro

Cruza respuestas de cuestionario y datos de registro con precision y tiempos.

### Face tracking

Calcula de forma exploratoria magnitudes medias de valores numericos de `face_tracking_json` segun acierto o error.

### Comparacion con literatura

Incluye referencias orientativas al rendimiento esperado en tareas clasicas de reconocimiento emocional, con la advertencia de que VR no equivale directamente a fotografias estandarizadas.

## 23. Flujo completo del sistema

```mermaid
sequenceDiagram
    participant P as Participante
    participant U as Unity XR
    participant API as FastAPI
    participant DB as PostgreSQL
    participant W as Dashboard
    participant I as Investigador

    P->>U: Realiza experimento
    U->>API: POST /participants
    API->>DB: Guarda participante
    U->>API: POST /sessions
    API->>DB: Crea sesion y orden aleatorio
    API-->>U: session_id + URLs imagenes
    U->>API: GET /questionnaires/active
    API-->>U: Definicion cuestionario
    U->>API: POST /sessions/{id}/questionnaire
    U->>API: POST /sessions/{id}/results
    API->>DB: Valida e inserta respuestas
    DB->>DB: Trigger calcula encert
    U->>API: PATCH /sessions/{id}/status
    I->>W: Login
    W->>API: GET /analytics/*
    API->>DB: Consultas agregadas
    API-->>W: Graficas y tablas
    W->>API: GET /export/*.csv
```

## 24. Despliegue y configuracion

Variables relevantes:

| Variable | Funcion |
| --- | --- |
| `POSTGRES_USER` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | Password de PostgreSQL |
| `POSTGRES_DB` | Base de datos |
| `POSTGRES_PORT` | Puerto expuesto |
| `API_PORT` | Puerto de FastAPI |
| `PUBLIC_BASE_URL` | URL que Unity/Quest usa para descargar imagenes |
| `UNITY_API_TOKEN` | Token compartido Unity-backend |
| `JWT_SECRET_KEY` | Firma de access token |
| `JWT_REFRESH_SECRET_KEY` | Firma de refresh token |
| `DASHBOARD_USER` | Usuario del dashboard |
| `DASHBOARD_PASSWORD_HASH` | Hash bcrypt de password |
| `VITE_API_URL` | URL de la API para el frontend |
| `DASHBOARD_PORT` | Puerto publicado del dashboard |

Comando principal:

```bash
docker compose up --build
```

URLs habituales:

- API: `http://localhost:8000`
- Swagger: `http://localhost:8000/docs`
- OpenAPI: `http://localhost:8000/openapi.json`
- Dashboard: `http://localhost:3000`

Para conectar Quest/Unity:

1. PC y visor deben estar en la misma red.
2. `BaseUrl` de Unity debe apuntar a la IP LAN del PC, por ejemplo `http://192.168.1.10:8000`.
3. `PUBLIC_BASE_URL` debe usar esa misma IP para que las URLs de imagen funcionen desde el visor.
4. El firewall debe permitir el puerto `8000`.
5. `UNITY_API_TOKEN` debe coincidir con el token de `AppConfig`.

## 25. Tests y calidad

El backend incluye tests con pytest.

Cobertura funcional presente:

- `/health`
- `/health/db`
- `/openapi.json`
- errores con formato JSON uniforme;
- rechazo de rutas sin JWT;
- rechazo de rutas Unity sin token;
- validacion de cuestionarios;
- normalizacion de escenario `ui`;
- formato de codigo provisional VR;
- registro inicial de participante;
- deteccion de registro pendiente;
- validacion de perfiles;
- subida de imagenes;
- rechazo de codigo de imagen duplicado.

Comando:

```bash
cd backend
pytest
```

Punto defendible:

> Las pruebas no intentan cubrir toda la investigacion, pero verifican piezas criticas: autenticacion, errores, contratos de datos, participantes, imagenes y cuestionarios dinamicos.

## 26. Por que la arquitectura es adecuada para un TFG

Puntos fuertes:

- Separacion de responsabilidades: Unity, API, DB y dashboard tienen roles claros.
- Trazabilidad: participante, sesion, escenario, imagen, respuesta, tiempo y estado quedan relacionados.
- Configuracion por escenario: `AppConfig` evita hardcodear comportamiento.
- Robustez: backups locales en Unity y validacion fuerte en backend.
- Reutilizacion: el mismo `SessionFlow` sirve para varias escenas.
- Escalabilidad: se pueden anadir nuevos escenarios con otro `AppConfig` y nuevo registro en secuencia.
- Cuestionario dinamico: se puede cambiar desde backend sin recompilar Unity.
- Analiticas integradas: el investigador no necesita escribir SQL manualmente.
- Exportacion: los datos se pueden llevar a herramientas externas.
- Preparacion XR: tracking de manos, face tracking y control de locomocion ya tienen puntos de extension.

## 27. Limitaciones actuales

Conviene reconocer limitaciones de forma controlada:

- El dashboard tiene usuario unico, no un sistema multiusuario con roles avanzados.
- CORS esta permisivo en desarrollo y debe restringirse en despliegue real.
- Las analiticas son principalmente descriptivas; no sustituyen un analisis estadistico completo de memoria.
- Face tracking real esta preparado a nivel de arquitectura, pero aun puede estar en modo neutro/mock.
- La trayectoria de mano se guarda, pero no todas las graficas la explotan todavia.
- El resultado depende de la calidad y balance del catalogo de imagenes.
- Si se usa HTTP en red local, para produccion seria necesario HTTPS.
- La comparacion con literatura es orientativa porque VR no equivale a fotografias clasicas.

## 28. Trabajo futuro

Mejoras naturales:

- Integrar Meta face tracking real.
- Explotar trayectoria de mano en dashboard.
- Ampliar cuestionarios y versionarlos por escenario.
- Anadir tests de integracion con PostgreSQL real.
- Cerrar CORS y desplegar con HTTPS.
- Incorporar informes PDF.
- Ampliar RBAC si hubiera varios investigadores.
- Refinar analisis estadistico inferencial.
- Equilibrar numero de imagenes por emocion y escenario.

## 29. Guion breve para defensa oral

### Version de 2 minutos

Mi TFG desarrolla una plataforma para realizar un experimento de reconocimiento emocional en realidad virtual. El participante entra en una experiencia Unity, pasa por diferentes escenarios, observa imagenes con expresiones emocionales y responde que emocion reconoce. El sistema mide acierto, tiempo de reaccion y datos adicionales como trayectoria de mano o face tracking preparado para integracion futura.

La parte importante es que no se trata solo de una escena VR. Unity esta conectada a una API FastAPI que crea participantes, sesiones, entrega las imagenes, recibe cuestionarios y valida los resultados. Los datos se guardan en PostgreSQL y despues se consultan desde un dashboard React que permite ver participantes, sesiones, imagenes, cuestionarios, analiticas y exportaciones.

La arquitectura separa responsabilidades: Unity ejecuta el protocolo, el backend valida y persiste, la base de datos es la fuente de verdad y el dashboard interpreta. Ademas, Unity guarda backups locales para no perder datos si falla la red, y el backend comprueba que los resultados subidos respeten el orden de imagenes asignado.

### Version de 5 minutos

El proyecto nace de la necesidad de convertir un protocolo experimental en una aplicacion real, trazable y repetible. Para ello he dividido el sistema en tres grandes bloques: Unity, backend y dashboard.

En Unity, el experimento esta organizado con una escena de menu y varias escenas experimentales: interfaz, museo, relajado y tension. La secuencia se controla con `ExperimentSequenceProgress`, y cada escena tiene un `AppConfig` propio con escenario, endpoint, token y tiempos. El flujo principal lo orquesta `SessionFlow`, que funciona como maquina de estados: conexion, registro, briefing, creacion de sesion, cuestionario, experimento, subida, final y error.

La comunicacion con el backend esta encapsulada en servicios. Unity crea participantes, crea sesiones, descarga imagenes, obtiene el cuestionario activo y sube resultados en bloque. Si algo falla, guarda datos localmente. Esto aporta robustez porque el experimento no depende completamente de la red.

El backend esta hecho con FastAPI, SQLAlchemy async, Pydantic y Alembic sobre PostgreSQL. Tiene rutas separadas para participantes, sesiones, imagenes, cuestionarios, resultados, analiticas y exportaciones. Unity se autentica con `X-Unity-Token`, mientras que el dashboard usa JWT. La API valida que la sesion exista, este activa, no tenga resultados duplicados y que las respuestas coincidan con el orden de imagenes asignado. El acierto se calcula en PostgreSQL mediante un trigger.

El dashboard esta hecho con React, TypeScript, Vite, Tailwind y Recharts. Permite al investigador revisar el estado del estudio, consultar sesiones, administrar imagenes y cuestionarios, ver analiticas y exportar CSV o JSON. Las analiticas incluyen precision global, precision por emocion, matriz de confusion, tiempos de reaccion, vacilacion, comparacion por escenario, segmentacion de participantes y exploracion de face tracking.

Como aportacion principal, el proyecto demuestra una arquitectura completa para investigacion aplicada en VR: experiencia inmersiva, captura de datos, validacion, persistencia, analisis y exportacion.

## 30. Frases clave para usar en la defensa

- "Unity ejecuta el experimento, pero el backend conserva la coherencia metodologica del dataset."
- "La sesion no es solo una pantalla: es una entidad trazable con participante, escenario, orden de imagenes, cuestionario y resultados."
- "El acierto no depende del cliente; se calcula en base de datos para mantener una fuente de verdad."
- "Los cuestionarios son dinamicos, por lo que se pueden cambiar desde servidor sin recompilar Unity."
- "Si falla la red, Unity guarda copias locales y evita perdida de datos."
- "El dashboard no sustituye el analisis estadistico final, pero facilita la exploracion y control de calidad."
- "La arquitectura esta preparada para crecer: nuevos escenarios, mas cuestionarios, tracking real y analiticas adicionales."

## 31. Posibles preguntas del tribunal

### Como se controla el orden de escenas?

Con `ExperimentSequenceProgress`, que guarda progreso en `PlayerPrefs`. Define la secuencia `ui`, `museu`, `relaxat`, `tensio` y solo permite lanzar la siguiente escena pendiente.

### Por que hay una API y no se guarda todo directamente desde Unity?

Porque la API centraliza validacion, seguridad, persistencia y analisis. Unity es un cliente experimental; el backend es la fuente de verdad.

### Que pasa si falla el backend?

Unity guarda copias locales del cuestionario, cada trial y el bulk final. Despues se puede exportar o reintentar la subida.

### Como se mide el tiempo de reaccion?

`TimedButtonResponseGroup` inicia la ventana de respuesta y calcula la diferencia con `Time.realtimeSinceStartup` cuando se pulsa una opcion. El valor se guarda en milisegundos.

### Como se decide si una respuesta es correcta?

Unity puede calcularlo localmente, pero en backend el campo `encert` se calcula en PostgreSQL mediante un trigger que compara `emocio_resposta` con la emocion real de la imagen.

### Por que usar ScriptableObject?

Porque permite tener configuraciones por escenario editables desde Unity: endpoint, token, escenario, tiempos, modo VR y cuestionario sin tocar codigo.

### Por que usar JSONB?

Porque cuestionarios, trayectoria de mano y face tracking pueden cambiar de estructura. JSONB permite flexibilidad sin perder persistencia y consulta.

### Como evitas resultados duplicados?

El backend rechaza subir resultados si una sesion ya tiene respuestas. Tambien valida numero de trials y orden.

### Como sabes que Unity respeta el orden enviado?

El backend guarda `ordre_imatges` en la sesion y al recibir resultados compara cada `imatge_id` con el orden esperado.

### Que aporta el dashboard?

Permite al investigador revisar datos sin consultar SQL: participantes, sesiones, imagenes, cuestionarios, metricas, graficas y exportaciones.

### Que diferencia hay entre escenarios?

Cada escenario representa una condicion contextual: interfaz, museo, relajado o tension. El objetivo es explorar si el contexto inmersivo influye en reconocimiento, tiempo o errores.

### Que parte queda preparada para futuro?

Tracking facial real, analisis avanzado de trayectoria de mano, mas cuestionarios, HTTPS, multiusuario y analisis estadistico inferencial.

### Que limitaciones reconoces?

Face tracking puede estar en modo mock, las analiticas son descriptivas, CORS debe cerrarse en produccion y hace falta equilibrar/validar bien el catalogo de imagenes.

## 32. Archivos clave para ensenar

### Unity

- `Assets/Scripts/Experiment/SessionFlow.cs`
- `Assets/Scripts/Core/AppConfig.cs`
- `Assets/Scripts/Api/ApiClient.cs`
- `Assets/Scripts/Api/*.cs`
- `Assets/Scripts/Data/Models.cs`
- `Assets/Scripts/Data/TrialRecorder.cs`
- `Assets/Scripts/Data/LocalStorage.cs`
- `Assets/Scripts/Data/SessionDataExporter.cs`
- `Assets/Scripts/Data/ExperimentSequenceProgress.cs`
- `Assets/Scripts/UI/MainMenuController.cs`
- `Assets/Scripts/UI/QuestionnairePanel.cs`
- `Assets/Scripts/UI/ViewPanels/QuestionnairePanelUI.cs`
- `Assets/Scripts/UI/EmotionResponsePanel.cs`
- `Assets/Scripts/UI/TimedButtonResponseGroup.cs`
- `Assets/Scripts/Tracking/HandTrajectorySampler.cs`
- `Assets/Scripts/Tracking/FaceTrackingProvider.cs`
- `Assets/Scripts/VR/*.cs`

### Backend

- `backend/app/main.py`
- `backend/app/api/deps.py`
- `backend/app/api/routes/*.py`
- `backend/app/services/session_service.py`
- `backend/app/services/results_service.py`
- `backend/app/services/questionnaire_service.py`
- `backend/app/services/image_service.py`
- `backend/app/models/*.py`
- `backend/app/schemas/*.py`
- `backend/app/analytics/service.py`
- `backend/alembic/versions/001_initial_schema.py`
- `backend/alembic/versions/004_dynamic_questionnaires.py`
- `backend/tests/*.py`

### Dashboard

- `dashboard/src/App.tsx`
- `dashboard/src/api/client.ts`
- `dashboard/src/types/api.ts`
- `dashboard/src/components/layout/Sidebar.tsx`
- `dashboard/src/pages/OverviewPage.tsx`
- `dashboard/src/pages/ParticipantsPage.tsx`
- `dashboard/src/pages/SessionsPage.tsx`
- `dashboard/src/pages/SessionDetailPage.tsx`
- `dashboard/src/pages/ImagesPage.tsx`
- `dashboard/src/pages/QuestionnairesPage.tsx`
- `dashboard/src/pages/AnalyticsPage.tsx`
- `dashboard/src/pages/QuestionnaireAnalyticsPage.tsx`
- `dashboard/src/pages/ExportsPage.tsx`

### Infraestructura y documentacion

- `docker-compose.yml`
- `.env`
- `backend/requirements.txt`
- `dashboard/package.json`
- `postgres/init.sql`
- `README.md`
- `docs/01-arquitectura-del-sistema.md`
- `docs/02-api-i-flux-de-dades.md`
- `docs/03-dashboard-i-analitiques.md`

## 33. Propuesta de diapositivas

1. Titulo y objetivo del TFG.
2. Problema experimental: reconocimiento emocional en VR.
3. Arquitectura general: Unity, API, DB, dashboard.
4. Flujo de sesion: participante, escenario, imagenes, respuestas.
5. Unity: escenas, `SessionFlow`, `AppConfig`, backups.
6. API: endpoints, autenticacion, validaciones.
7. Base de datos: modelo y trigger de acierto.
8. Dashboard: pantallas y analiticas.
9. Robustez: reintentos, backups, exportaciones.
10. Resultados esperados o dataset actual.
11. Limitaciones y trabajo futuro.
12. Cierre: aportacion principal.

## 34. Cierre recomendado

La aportacion principal del proyecto es convertir un protocolo experimental de reconocimiento emocional en una plataforma XR completa, controlada y trazable. Unity proporciona la experiencia inmersiva, el backend asegura la coherencia de los datos, PostgreSQL conserva la fuente de verdad y el dashboard permite analizar y exportar los resultados.

El valor del TFG no esta solo en que el usuario vea imagenes dentro de VR, sino en que cada respuesta queda asociada a un participante, una sesion, un escenario, un estimulo, un tiempo de reaccion y datos complementarios. Esto permite repetir sesiones, comparar condiciones y conservar datos incluso ante fallos de red.
