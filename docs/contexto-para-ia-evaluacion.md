# Contexto para pedir evaluacion a una IA externa

Este documento esta pensado para pegarlo en una IA mas potente junto con capturas del dashboard. Su objetivo es explicar que existe ya en el proyecto y pedir recomendaciones realistas para mejorarlo sin que el modelo invente funcionalidades.

## 1. Resumen del proyecto

El proyecto `tfg-vr-ekman` es un Trabajo Final de Grado sobre reconocimiento emocional en realidad virtual. El sistema combina:

- un cliente experimental en Unity / Meta Quest, descrito aqui por contrato API;
- un backend FastAPI que valida y persiste datos;
- PostgreSQL 16 como base de datos;
- un dashboard React + TypeScript para supervision, analiticas y exportacion.

El experimento presenta imagenes con una emocion de referencia dentro de escenarios VR. El participante responde que emocion percibe. El sistema guarda respuestas, tiempo de reaccion, trayectoria de mano opcional y `face_tracking` opcional. El campo `encert` se calcula en PostgreSQL comparando la emocion respondida con la emocion real de la imagen, no en Unity ni en el dashboard.

## 2. Arquitectura actual

Componentes principales:

- Unity / Quest ejecuta el experimento, pide sesiones, recibe imagenes y envia resultados.
- FastAPI expone endpoints para participantes, sesiones, cuestionarios, imagenes, resultados, analiticas y exportaciones.
- PostgreSQL guarda entidades relacionales y campos JSONB para datos flexibles.
- Dashboard React consume la API con JWT y no recalcula reglas criticas como `encert`.

Autenticacion:

- Unity usa `X-Unity-Token`.
- El dashboard usa `Authorization: Bearer <JWT>`.

## 3. Modelo de datos funcional

Entidades principales:

- `participants`: persona del estudio, con codigo, edad, genero, pais, ciudad, ambito, estudios, experiencia VR, mano dominante, correccion visual y mareo en VR.
- `sessions`: ejecucion experimental de un participante, con escenario, orden de imagenes, estado, fechas y notas.
- `imatges`: estimulos visuales con emocion real, tipo, identidad opcional, ruta de fichero y estado activo.
- `questionari_previ`: respuestas del cuestionario previo en JSON.
- `respostes`: trials individuales con imagen, orden, emocion respondida, acierto, tiempo de reaccion, trayectoria de mano y face tracking.
- `questionnaire_definitions`: definiciones dinamicas de cuestionario, con preguntas, opciones, version, escenario y modo.

## 4. Flujo experimental

Flujo principal:

1. Se crea o identifica un participante.
2. Se crea una sesion para ese participante y un escenario.
3. El backend devuelve `session_id` y la lista ordenada de imagenes.
4. Unity registra el cuestionario previo.
5. Unity ejecuta los trials en VR.
6. Unity envia todos los resultados de la sesion en bloque.
7. El backend valida integridad, orden, duplicados y emociones validas.
8. La sesion se marca como `completed`, `error` o `interrupted`.

Matiz importante:

- Una sesion no finalizada no significa que falte registrar al participante.
- "Pendiente de registro" significa que el participante tiene datos reales incompletos o valores provisionales como `na`, `web_pending` o `pendent`.
- El dashboard filtra candidatos con `registration_status=pending`, basado en datos del participante, no en el estado de ejecucion de la sesion.

## 5. Dashboard actual

Pantallas principales:

- Resumen: participantes, sesiones, trials, precision media, tiempo medio, cuestionarios y filtros activos.
- Participants: listado de participantes, estado de registro, codigo, id, edad y acceso a sesiones o formulario de registro.
- Registro: creacion/carga de registros provisionales y completado de datos reales del participante.
- Sessions: listado de sesiones, estado experimental, respuestas, participante y acceso al detalle.
- Session detail: informacion de sesion, cuestionario, resultados y face tracking por trial.
- Images: catalogo de estimulos, subida de imagenes, activacion/desactivacion y estadisticas por emocion.
- Questionnaires: gestion de definiciones dinamicas de cuestionario.
- Analytics: graficas de precision, matriz de confusion, tiempos, vacilacion, escenarios, cuestionario/registro y face tracking.
- Exports: descarga de CSV y JSON completo.

## 6. Analiticas implementadas

Ya existen:

- `overview`: volumen de datos, precision media y tiempo medio.
- `by-emotion`: precision y tiempo por emocion real.
- `confusion-matrix`: emocion real frente a emocion respondida.
- `reaction-times`: mediana y percentil 90 por emocion.
- `hesitation`: tasa de vacilacion con `RT > max(2000 ms, p75)`.
- `by-scenario`: sesiones, trials y precision por escenario.
- `vs-literature`: comparacion orientativa con literatura clasica de Ekman.
- `questionnaire-registration`: cruces descriptivos de cuestionario y datos de registro con rendimiento.
- `face-tracking/concordance`: magnitud media de valores numericos de face tracking segun acierto.
- `face-tracking/by-session`: inspeccion de face tracking por sesion.

Estas analiticas son descriptivas y exploratorias. No hay todavia inferencia estadistica formal, regresiones, ANOVA ni modelos predictivos.

## 7. Limitaciones actuales

- La implementacion Unity no esta presente en este workspace; solo se conoce el contrato API.
- Las analiticas son principalmente descriptivas.
- La trayectoria de mano se almacena pero no se explota en graficas principales.
- El face tracking se analiza de forma simple.
- La comparacion con Ekman es orientativa y no sustituye una revision bibliografica completa.
- El dashboard esta pensado para un perfil investigador, no para gestion multiusuario avanzada.
- La robustez de despliegue, auditoria, logs y seguridad podria ampliarse.

## 8. Capturas recomendadas para adjuntar

Adjunta capturas de:

- vista de resumen;
- listado de participantes;
- pantalla de registro/completado;
- listado de sesiones;
- detalle de sesion;
- catalogo de imagenes;
- gestion de cuestionarios;
- pantalla de analiticas completa;
- pantalla de exportaciones.

Si puedes, incluye una captura de Swagger/OpenAPI o al menos menciona que la API tiene docs en `/docs`.

## 9. Prompt recomendado

Pega este texto a la IA junto con las capturas:

> Estoy desarrollando un TFG sobre reconocimiento emocional en realidad virtual. El sistema ya tiene backend FastAPI, PostgreSQL, dashboard React y contrato con Unity/Quest. Te paso el contexto tecnico y capturas del dashboard.
>
> Necesito que actues como evaluador senior de producto, investigacion y arquitectura para un TFG. Quiero que me digas que deberia anadir o mejorar para que el proyecto quede mas solido, defendible y profesional, pero sin proponer cosas desproporcionadas para un TFG.
>
> Prioriza las propuestas en tres niveles: imprescindible antes de entregar, recomendable si queda tiempo y mejora avanzada. Para cada propuesta dime: valor academico, valor tecnico, dificultad estimada, partes del sistema afectadas y como se veria en el dashboard o en la memoria.
>
> Ten en cuenta que "pendiente de registro" no significa sesion sin finalizar; significa participante con datos reales incompletos o provisionales. No inventes implementacion Unity que no se vea en el repositorio. Si propones analisis estadistico, explica que dato actual lo alimentaria y que limitaciones metodologicas tendria.
>
> Quiero una respuesta practica: lista priorizada de mejoras, riesgos actuales, mejoras visuales del dashboard, mejoras metodologicas del experimento, mejoras de backend/API y recomendaciones concretas para la memoria del TFG.

## 10. Que pedirle exactamente

Preguntas utiles:

- Que tres cosas deberia implementar antes de la entrega para maximizar nota y claridad?
- Que analiticas nuevas tienen mas valor academico con los datos actuales?
- Que partes del dashboard se ven menos profesionales o menos claras?
- Que riesgos metodologicos deberia explicar en la memoria?
- Que mejoras son demasiado grandes y conviene dejar como trabajo futuro?
- Que capturas deberia incluir en la memoria y en la presentacion?

