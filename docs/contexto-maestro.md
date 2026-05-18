# Contexto maestro del proyecto `tfg-vr-ekman`

## 1. Resumen ejecutivo

Este proyecto es un TFG centrado en reconocimiento emocional en realidad virtual, con inspiracion en paradigmas tipo Ekman. El objetivo general es medir como responde un participante ante imagenes con emocion de referencia dentro de distintos escenarios VR, y relacionar ese rendimiento con variables como el tiempo de reaccion, el escenario, el cuestionario previo y senales opcionales como face tracking.

La arquitectura actual tiene tres piezas principales:

- Unity / Quest como cliente experimental que ejecuta la sesion y envia datos.
- Backend FastAPI como fuente de verdad, validacion, persistencia y analitica agregada.
- Dashboard React + TypeScript para exploracion, seguimiento y exportacion de resultados.

La base de datos es PostgreSQL, y una decision importante del diseno es que el campo `encert` (acierto) se calcula en base de datos, no en el cliente. Eso evita inconsistencias entre Unity, backend y dashboard.

## 2. Estado real del repositorio

Hay una limitacion importante para documentar el proyecto con precision:

- El `README.md` describe tambien un cliente Unity, pero en el workspace actual no aparece la carpeta `unity/`.
- Por tanto, el apartado "Unity" de este documento describe el contrato esperado por la API, inferido desde el backend, no una implementacion C# verificada dentro de este repositorio.

Esto es importante para que otros modelos no inventen detalles de SDK, escenas, prefabs o scripts que aqui no se ven.

## 3. Objetivo funcional del sistema

El sistema permite:

- Registrar participantes del estudio.
- Crear participantes provisionales y completarlos despues desde el dashboard.
- Crear sesiones experimentales para un participante en un escenario VR concreto.
- Asignar un orden aleatorio de imagenes emocionales a cada sesion.
- Registrar un cuestionario previo en formato JSON.
- Subir, al terminar la sesion, los resultados completos de todas las pruebas.
- Calcular metricas agregadas para el investigador.
- Visualizar esas metricas en un dashboard.
- Exportar datasets parciales o completos a CSV y JSON.

Matiz importante sobre el registro:

- Una sesion `activa`, `interrupted` o `error` no significa automaticamente que falte registrar al participante.
- "Pendiente de registro" se usa solo para participantes con datos reales incompletos o valores provisionales como `na`, `web_pending` o `pendent`.
- La sesion puede no haber terminado y, aun asi, tener el participante ya registrado.
- La pantalla de registro debe listar como pendientes solo sesiones cuyo participante asociado tenga el perfil provisional/incompleto, no sesiones filtradas por estado de ejecucion.

## 4. Arquitectura general

### 4.1 Backend

El backend esta hecho con FastAPI y usa:

- Pydantic v2 para validacion de entrada y salida.
- SQLAlchemy 2.x async para acceso a datos.
- Alembic para migraciones.
- SlowAPI para rate limiting.
- JWT para el dashboard.
- Token fijo `X-Unity-Token` para Unity.

La aplicacion registra routers para:

- `health`
- `auth`
- `participants`
- `sessions`
- `questionnaire`
- `images`
- `results`
- `analytics`
- `export`

La API se publica con docs en `/docs` y OpenAPI en `/openapi.json`.

### 4.2 Base de datos

La base de datos usa un modelo relacional con apoyo de JSONB para estructuras mas flexibles. Eso permite combinar:

- Datos altamente estructurados del experimento.
- Cuestionarios variables.
- Senales de tracking que todavia no tienen un esquema cerrado.

### 4.3 Dashboard

El dashboard esta hecho con React, organizado como SPA con rutas protegidas. Sus secciones principales son:

- `Resum`
- `Participants`
- `Sessions`
- `Images`
- `Analytics`
- `Exports`

El dashboard consume analiticas ya agregadas desde la API y evita recalcular logicas de negocio criticas como el acierto.

## 5. Modelo de datos principal

### 5.1 `participants`

Representa a la persona del estudio.

Campos relevantes:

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

Interpretacion:

- Permite caracterizar minimamente la muestra.
- Permite distinguir entre registros provisionales y datos reales completados.
- Algunos campos alimentan comparaciones descriptivas en el dashboard, pero no se deben interpretar como inferencia estadistica formal.

### 5.2 `imatges`

Representa cada estimulo visual.

Campos relevantes:

- `id`
- `codi`
- `emocio`
- `tipus`
- `identitat`
- `ruta_fitxer`
- `activa`

Interpretacion:

- Cada imagen tiene una emocion ground truth.
- Solo las imagenes activas entran en sesiones nuevas.

### 5.3 `sessions`

Representa una ejecucion experimental de un participante.

Campos relevantes:

- `id`
- `participant_id`
- `escenari`
- `ordre_imatges`
- `estat`
- `inici_a`
- `fi_a`
- `notes`

Interpretacion:

- El escenario puede ser `museu`, `tensio` o `relaxat`.
- La API tambien acepta alias ingleses como `museum`, `tension`, `relaxed`.
- `ordre_imatges` guarda la secuencia exacta de estimulos asignada a esa sesion.
- Ese orden se baraja aleatoriamente al crear la sesion.

### 5.4 `questionari_previ`

Representa un cuestionario por sesion.

Campos relevantes:

- `id`
- `session_id`
- `respostes_json`
- `creat_a`

Interpretacion:

- Se almacena como JSONB para permitir evolucion del cuestionario.
- El cuestionario se conserva como JSON flexible y actualmente se consulta sobre todo a nivel de sesion o exportacion.

### 5.5 `respostes`

Representa cada trial o respuesta individual.

Campos relevantes:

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

Interpretacion:

- `emocio_resposta` es la emocion elegida por el participante.
- `encert` se calcula automaticamente comparando la respuesta con la emocion real de la imagen.
- `temps_reaccio_ms` es una de las metricas principales del estudio.
- `trajectoria_ma_json` se almacena pero todavia no se explota en las graficas principales.
- `face_tracking_json` se usa parcialmente en analitica exploratoria.

## 6. Decision clave: calculo de `encert`

`encert` no lo envia Unity como verdad final. Se calcula en PostgreSQL mediante un trigger:

- Antes de insertar o actualizar una respuesta.
- Consultando la emocion correcta de la imagen asociada.
- Comparando esa emocion con `emocio_resposta`.

Esto aporta tres ventajas:

- Centraliza la logica critica.
- Evita que un cliente mal configurado rompa el dato.
- Garantiza que el dashboard y las exportaciones usen siempre el mismo criterio.

## 7. Flujo completo de una sesion

El flujo esperado del experimento es:

1. Unity crea un participante.
2. Unity crea una sesion para ese participante y un escenario.
3. El backend devuelve `session_id` y la lista ordenada de imagenes de esa sesion.
4. Unity puede enviar el cuestionario previo.
5. Unity ejecuta localmente los trials.
6. Unity envia todos los resultados en bloque.
7. El backend valida orden, numero de respuestas e integridad de cada trial.
8. El sistema marca la sesion como `completed`, `error` o `interrupted`.

El flujo de registro web complementa al flujo experimental:

1. Puede existir un participante provisional creado con codigo tipo `VR-YYYYMMDDHHMMSS-000`.
2. Ese participante puede tener campos pendientes (`edat` nulo, `genere=na`, `exp_vr=web_pending`, etc.).
3. El dashboard permite cargar ese codigo, completar los datos reales y mantener el mismo `participant_id`.
4. Al listar sesiones para completar registro, el criterio correcto es `registration_status=pending`, que mira los datos del participante, no el `status` de la sesion.

## 8. Contrato actual de Unity con la API

### 8.1 Crear participante

`POST /participants` con cabecera `X-Unity-Token`

```json
{
  "codi": "P001",
  "edat": 23,
  "genere": "femeni",
  "origen": "local",
  "exp_vr": "baixa",
  "exp_vr_hores": 2
}
```

Tambien se aceptan codigos provisionales generados por el dashboard, por ejemplo:

```json
{
  "codi": "VR-20260517123045-001",
  "genere": "na",
  "origen": "web_pending",
  "exp_vr": "web_pending",
  "exp_vr_hores": 0
}
```

### 8.1.1 Registro inicial desde dashboard

`POST /participants/initial-register` con `Authorization: Bearer <JWT>`

Permite crear un registro inicial desde el dashboard. Puede crear una sesion nueva o vincular una sesion existente. Si se vincula una sesion existente, la API debe tratar como elegibles solo las sesiones cuyo participante actual este pendiente de datos reales.

```json
{
  "codi": "VR-20260517123045-001",
  "session_id": "UUID_DE_LA_SESION",
  "notes": "opcional"
}
```

Para buscar candidatos desde el dashboard se usa:

`GET /sessions?skip=0&limit=100&registration_status=pending`

Este filtro significa "participante pendiente de registro" y no "sesion sin finalizar".

### 8.2 Crear sesion

`POST /sessions` con cabecera `X-Unity-Token`

```json
{
  "participant_id": "UUID_DEL_PARTICIPANTE",
  "scenario": "museum",
  "notes": "opcional"
}
```

Respuesta esperada:

```json
{
  "session_id": "UUID_DE_LA_SESION",
  "imatges": [
    {
      "imatge_id": "UUID_IMAGEN",
      "emocio": "alegria",
      "url": "http://host/images/UUID_IMAGEN/file"
    }
  ]
}
```

### 8.3 Enviar cuestionario

`POST /sessions/{session_id}/questionnaire`

```json
{
  "responses": {
    "estat_anim": "calmat",
    "comentari": "opcional"
  }
}
```

### 8.4 Enviar resultados

`POST /sessions/{session_id}/results`

```json
{
  "respostes": [
    {
      "imatge_id": "UUID_IMAGEN",
      "ordre": 1,
      "emocio_resposta": "alegria",
      "temps_reaccio_ms": 1320,
      "trajectoria_ma": [],
      "face_tracking": {
        "AU12": 0.61,
        "AU4": 0.08
      }
    }
  ]
}
```

### 8.5 Cerrar sesion

`PATCH /sessions/{session_id}/status`

```json
{
  "status": "completed",
  "notes": "opcional"
}
```

Estados soportados por API:

- `completed`
- `error`
- `interrupted`

## 9. Validaciones importantes del backend

El backend no acepta cualquier payload de resultados. Comprueba:

- Que la sesion exista.
- Que la sesion este activa.
- Que no se hayan subido resultados antes.
- Que el numero de respuestas coincida con el numero de imagenes asignadas.
- Que no haya ordenes duplicados.
- Que la secuencia sea `1..n` sin huecos.
- Que cada `imatge_id` coincida con la imagen esperada en ese orden.
- Que la emocion enviada sea valida.

Esto refuerza la calidad del dataset del estudio.

## 10. Autenticacion y control de acceso

Hay dos modos de autenticacion:

- Unity usa `X-Unity-Token`.
- Dashboard usa `Authorization: Bearer <JWT>`.

El archivo de imagen `/images/{id}/file` acepta ambos modos, porque lo puede necesitar tanto Unity como el panel.

El dashboard tiene una autenticacion simple, adecuada para TFG:

- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

No hay gestion multiusuario avanzada ni RBAC fino.

## 11. Que hace exactamente el dashboard

### 11.1 Resumen

La pantalla inicial ensena:

- Numero de participantes.
- Numero de sesiones.
- Numero total de trials.
- Precision media.
- Tiempo medio de reaccion.
- Resumen agregado del cuestionario.
- Filtros activos.

### 11.2 Participants

Permite:

- Ver el listado de participantes.
- Consultar sus metadatos basicos.
- Saltar a las sesiones asociadas.
- Identificar participantes con registro pendiente por datos provisionales o incompletos.

### 11.3 Registro

Permite:

- Crear un codigo provisional de participante.
- Cargar un participante existente por codigo provisional.
- Completar edad, genero, pais, ciudad, ambito, estudios, experiencia VR, mano dominante, correccion visual y mareo en VR.
- Vincular el registro con sesiones existentes que realmente tengan participante pendiente.

Regla importante:

- Esta pantalla no debe usar el estado de la sesion (`active`, `completed`, `error`, `interrupted`) para decidir si falta registrar.
- La condicion de "faltan datos de registro" se basa en el perfil del participante.

### 11.4 Sessions

Permite:

- Listar sesiones.
- Filtrar por fecha, participante y escenario.
- Filtrar por `registration_status=pending|completed` cuando se necesita separar registro de estado experimental.
- Ver detalle de una sesion.
- Consultar cuestionario y face tracking por sesion.

### 11.5 Images

Permite:

- Ver catalogo de imagenes.
- Activar o desactivar estimulos.
- Consultar estadisticas basicas por emocion.
- Subir nuevas imagenes.

### 11.6 Analytics

Es la parte central de lectura del estudio. Muestra graficas agregadas sobre precision, confusion, tiempos, vacilacion, escenario, cuestionario, variables de registro y face tracking.

### 11.7 Exports

Permite descargar:

- `responses.csv`
- `sessions.csv`
- `questionnaires.csv`
- `face-tracking.csv`
- `full.json`

## 12. Analiticas ya implementadas

### 12.1 `overview`

Devuelve:

- `participants`
- `sessions`
- `trials`
- `mean_accuracy`
- `mean_rt_ms`

Sirve para responder rapidamente:

- cuantos datos hay,
- como esta rindiendo el estudio,
- y con que velocidad media contestan los participantes.

### 12.2 `by-emotion`

Agrupa por emocion real de la imagen y calcula:

- numero de trials,
- precision por emocion,
- tiempo medio de reaccion.

Pregunta de investigacion que ayuda a responder:

- "Hay emociones mas faciles o mas dificiles de reconocer?"

### 12.3 `confusion-matrix`

Cruza:

- emocion real,
- emocion respondida.

Pregunta que responde:

- "Cuando el participante falla, con que emocion se confunde?"

Esta analitica es muy valiosa porque no se limita a medir error total, sino el patron del error.

### 12.4 `reaction-times`

Calcula por emocion real:

- `p50_ms` o mediana,
- `p90_ms` o percentil 90.

Sirve para detectar:

- emociones rapidas de decidir,
- emociones que generan dudas,
- colas largas de tiempo de respuesta.

### 12.5 `hesitation`

Define un trial vacilante como:

- `RT > max(2000 ms, p75 del conjunto filtrado)`

Devuelve:

- `hesitant_trials`
- `total_trials`
- `hesitation_rate`

Interpretacion:

- es una metrica de incertidumbre o carga cognitiva,
- complementa a la precision.

### 12.6 `vs-literature`

Compara:

- la precision media del estudio,
- con una pequena instantanea de literatura incorporada en codigo.

Actualmente incluye:

- `ekman_friesen_1971`
- `calvo_nummenmaa_2016_meta`

Importante:

- la comparacion es cualitativa y orientativa,
- el propio backend avisa de que VR no es equivalente a fotos estandarizadas.

### 12.7 `by-scenario`

Agrupa por escenario y calcula:

- numero de sesiones,
- numero de trials,
- precision media.

Pregunta que responde:

- "Cambia el rendimiento segun el contexto VR?"

### 12.8 `questionnaire`

- El cuestionario se conserva como JSON flexible.
- Puede consultarse por sesion individual o exportarse junto con el resto del dataset.
- Existen definiciones dinamicas de cuestionario para mantener preguntas, opciones, version, escenario y modo.
- El dashboard incluye una vista de cuestionarios para gestionar preguntas activas.

### 12.9 `questionnaire-registration`

Cruza respuestas de cuestionario y datos de registro con rendimiento experimental.

Incluye:

- agrupacion por cuestionario, version, escenario y modo;
- comparacion por pregunta y opcion;
- comparacion por campos de registro como edad, genero, pais, ciudad, ambito, estudios, experiencia VR, mano dominante, correccion visual y mareo en VR;
- sesiones, participantes, trials, precision media y tiempo medio.

Interpretacion:

- Es analitica descriptiva para explorar asociaciones.
- No equivale a prueba de significacion ni a modelo causal.

### 12.10 `face-tracking/concordance`

Agrupa por `encert` y calcula:

- media de valores numericos del `face_tracking_json`,
- numero de valores usados.

Interpretacion actual:

- es una analitica exploratoria,
- no es todavia una modelizacion sofisticada del face tracking,
- simplemente compara magnitudes medias entre respuestas correctas e incorrectas.

### 12.11 `face-tracking/by-session/{session_id}`

Devuelve por trial:

- `ordre`
- `imatge_id`
- `encert`
- `face_tracking_json`
- `temps_reaccio_ms`

Sirve para inspeccion detallada de una sesion concreta.

### 12.12 `results/summary` por sesion

Tambien existe una analitica resumida por sesion individual:

- `n_trials`
- `mean_accuracy`
- `mean_reaction_time_ms`
- `n_correct`
- `n_incorrect`

## 13. Filtros de analisis

Las analiticas agregadas aceptan filtros opcionales por:

- `date_from`
- `date_to`
- `scenario`
- `participant_id`

Eso permite:

- acotar cohortes,
- comparar periodos,
- revisar sesiones concretas,
- y hacer analisis parciales sin alterar la logica del backend.

## 14. Exportacion de datos

El sistema soporta exportacion para analisis externo o respaldo:

- `responses.csv` para analisis estadistico basico de respuestas.
- `sessions.csv` para auditoria de ejecucion.
- `questionnaires.csv` para explotar el cuestionario fuera del dashboard.
- `face-tracking.csv` para analisis posterior de senales.
- `full.json` para extraer una instantanea completa del dataset.

Hay un limite configurable de exportacion con `export_max_rows`.

## 15. Que analisis quiere hacer realmente el proyecto

A nivel de investigacion, el proyecto parece orientado a responder estas preguntas:

- Cual es la precision global del reconocimiento emocional en VR?
- Que emociones se reconocen mejor y cuales peor?
- Que errores de clasificacion son mas frecuentes?
- Influye el escenario VR en el rendimiento?
- Influye el estado subjetivo previo, especialmente la ansiedad?
- Las respuestas erroneas o dudosas presentan patrones temporales distintos?
- Puede el face tracking aportar una senal complementaria al rendimiento conductual?

## 16. Que no hace todavia el proyecto

Actualmente no se observan en codigo:

- tests de significacion estadistica,
- correlaciones formales tipo Pearson o Spearman,
- regresiones,
- ANOVA,
- modelos predictivos,
- analisis avanzado de trayectoria de mano.

Por tanto, el estado actual es principalmente de analitica descriptiva y exploratoria, no de inferencia estadistica formal.

## 17. Comparacion con la literatura de Ekman

La comparacion con Ekman esta implementada como un modulo ligero de contexto, no como una revision bibliografica completa.

Lo que si hace ahora:

- toma la precision media del estudio,
- la compara con una horquilla orientativa de reconocimiento de emociones basicas reportada en literatura clasica,
- anade una nota explicita de cautela porque un experimento VR no es equivalente a tareas clasicas con fotografias.

Lo que no hace todavia:

- citar articulos completos en formato academico,
- justificar diferencias metodologicas de forma extensa,
- separar por cultura, canal, tipo de estimulo o diseno experimental.

Si otro modelo genera una seccion de literatura, debe dejar claro que:

- la base actual del proyecto usa esta comparacion como marco interpretativo,
- no como conclusion fuerte ni equivalencia directa.

## 18. Limitaciones actuales

- El cliente Unity no esta presente en este workspace, asi que su documentacion debe tratarse como contrato API, no como implementacion confirmada.
- El cuestionario y los datos de registro ya tienen comparativas descriptivas, pero no inferencia estadistica formal.
- `trajectoria_ma_json` se almacena pero no se explota aun en la capa analitica visible.
- La concordancia de face tracking es todavia simple.
- El dashboard parece pensado para un unico perfil investigador.
- En `backend/app/main.py`, aunque existe configuracion de CORS por entorno, el codigo actual esta usando `allow_origins=["*"]`.

## 19. Instrucciones para otro modelo que reciba este contexto

Si otro modelo va a generar documentacion derivada, debe seguir estas reglas:

- Distinguir siempre entre funcionalidad implementada y lineas futuras o deseables.
- No inventar detalles internos de Unity si no aparecen en el contrato API o en codigo real.
- No presentar la comparacion con Ekman como validacion definitiva.
- Mantener el vocabulario del dominio cuando sea util: `participants`, `sessions`, `respostes`, `questionari_previ`, `encert`, `escenari`.
- Recordar que la logica critica del acierto vive en la base de datos.
- Explicar que el dashboard consume agregados y no recalcula reglas de negocio pesadas.

## 20. Archivos clave del proyecto

Fuentes principales para ampliar documentacion:

- `backend/app/main.py`
- `backend/app/api/routes/analytics.py`
- `backend/app/analytics/service.py`
- `backend/app/services/results_service.py`
- `backend/app/services/questionnaire_service.py`
- `backend/app/services/participant_service.py`
- `backend/app/services/session_service.py`
- `backend/app/services/export_service.py`
- `backend/app/models/session.py`
- `backend/app/models/resposta.py`
- `backend/alembic/versions/001_initial_schema.py`
- `dashboard/src/App.tsx`
- `dashboard/src/pages/OverviewPage.tsx`
- `dashboard/src/pages/AnalyticsPage.tsx`
- `dashboard/src/pages/ParticipantCompletionPage.tsx`
- `dashboard/src/pages/QuestionnairesPage.tsx`
- `dashboard/src/pages/SessionDetailPage.tsx`
- `README.md`

## 21. Prompts recomendados para Claude

### 21.1 Arquitectura

> Con este contexto, redacta un documento tecnico de arquitectura del proyecto, explicando componentes, flujo de datos, autenticacion, decisiones de diseno y responsabilidades de Unity, backend, base de datos y dashboard.

### 21.2 API

> Con este contexto, genera una documentacion completa de la API del proyecto: endpoints, autenticacion, modelos de entrada y salida, validaciones, errores esperables y flujo completo de una sesion experimental.

### 21.3 Dashboard

> Con este contexto, redacta un documento funcional del dashboard explicando cada pantalla, que informacion muestra, que preguntas responde y como se relaciona con las analiticas del backend.

### 21.4 Analiticas

> Con este contexto, genera un documento de analiticas del estudio explicando cada metrica implementada, como se calcula, que interpreta y que limitaciones tiene desde el punto de vista metodologico.

### 21.5 Literatura de Ekman

> Con este contexto, redacta una seccion academica sobre como se compara este proyecto con la literatura clasica de Ekman y trabajos relacionados, dejando claro que la comparacion actual es orientativa y que VR no es metodologicamente equivalente a fotografias estandarizadas.

### 21.6 Unity / contrato de integracion

> Con este contexto, genera una guia de integracion para un cliente Unity que tenga que consumir esta API: orden de llamadas, payloads, validaciones, errores tipicos y buenas practicas para enviar resultados y tracking.

### 21.7 Futuro del proyecto

> Con este contexto, redacta una propuesta de evolucion del proyecto con mejoras tecnicas y de investigacion: inferencia estadistica, analisis de trayectoria manual, mejora del face tracking, ampliacion del cuestionario y robustez de despliegue.

## 22. Nota final para reutilizacion

Este documento esta pensado como contexto base para generar documentacion derivada. No pretende sustituir una memoria academica completa ni una especificacion cerrada del cliente Unity, pero si da una vista fiel del estado actual del backend, el dashboard y las analiticas implementadas en el repositorio.



