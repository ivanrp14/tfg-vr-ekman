# Resumen del proyecto y funcionamiento

## 1. Idea principal

Este proyecto desarrolla una plataforma para estudiar el reconocimiento de emociones faciales dentro de un entorno de realidad virtual. La idea es partir de un experimento inspirado en las emociones basicas de Ekman y trasladarlo a una experiencia inmersiva, donde el participante observa estimulos emocionales, responde que emocion percibe y el sistema registra tanto su respuesta como datos asociados al proceso de decision.

El objetivo no es solo construir una aplicacion de VR, sino crear un sistema completo de investigacion: captura de datos, validacion, almacenamiento, analisis y exportacion. Por eso el proyecto combina tres piezas principales:

- un cliente experimental en Unity/VR, pensado para ejecutar la experiencia;
- una API en FastAPI, que actua como fuente de verdad y valida los datos;
- un dashboard web en React, que permite al investigador revisar resultados y analiticas.

## 2. Que queremos conseguir

El proyecto busca conseguir una herramienta util para un TFG de investigacion aplicada. En concreto, se pretende:

1. Recoger datos experimentales de forma estructurada.

Cada participante realiza sesiones en uno o varios escenarios. Para cada prueba se guarda la imagen presentada, la emocion correcta, la emocion elegida por el participante, el tiempo de reaccion y, cuando esta disponible, informacion de tracking de manos o rostro.

2. Analizar si el contexto VR influye en el reconocimiento emocional.

El sistema contempla distintos escenarios, como museo, tension, relajado o una condicion de interfaz. Esto permite estudiar si una misma tarea de reconocimiento emocional cambia segun el entorno inmersivo.

3. Diferenciar acierto, velocidad y duda.

No basta con saber si el participante acierta. Tambien interesa saber cuanto tarda, que emociones confunde, si hay respuestas lentas o vacilantes y si aparecen patrones diferentes entre emociones o escenarios.

4. Mantener trazabilidad y calidad del dataset.

La API no acepta resultados sin control. Comprueba que la sesion exista, que este activa, que no tenga resultados duplicados, que el numero de respuestas coincida con el numero de imagenes y que el orden enviado por Unity sea el esperado.

5. Facilitar la lectura al investigador.

El dashboard permite consultar participantes, sesiones, imagenes, cuestionarios, analiticas y exportaciones sin tener que entrar directamente en PostgreSQL ni escribir consultas SQL.

6. Preparar datos reutilizables.

El sistema puede exportar CSV y JSON para trabajar despues en herramientas externas, hacer analisis estadistico adicional o preparar anexos para la memoria.

## 3. Como funciona el flujo del experimento

El funcionamiento general puede entenderse como una cadena de pasos:

1. El investigador prepara el catalogo de imagenes.

Cada imagen se registra con un codigo, una emocion real, un tipo, una identidad opcional y un estado activo o inactivo. Solo las imagenes activas se usan para crear nuevas sesiones experimentales.

2. Se registra o se vincula un participante.

El participante puede crearse desde el flujo experimental o desde el dashboard con un codigo provisional. Despues, el investigador puede completar sus datos reales: edad, genero, pais, ciudad, ambito, estudios, experiencia en VR, mano dominante, correccion visual y mareo en VR.

3. Unity solicita una nueva sesion a la API.

Unity envia el participante y el escenario. La API crea la sesion, selecciona las imagenes activas, las ordena aleatoriamente y devuelve a Unity el identificador de sesion junto con las URLs de los estimulos.

4. Unity recoge el cuestionario previo.

Antes o durante la sesion se puede guardar un cuestionario inicial. Este cuestionario es flexible y se almacena como JSON, lo que permite cambiar preguntas o versiones sin romper el modelo de datos.

5. El participante realiza los trials.

En cada prueba, el participante ve una imagen y selecciona la emocion que cree reconocer. Unity mide el tiempo de reaccion y puede enviar informacion adicional, como trayectoria de mano o datos de face tracking.

6. Unity envia los resultados en bloque.

Cuando termina la sesion, Unity manda todas las respuestas a la API. El backend valida la integridad del conjunto y guarda cada respuesta. El campo de acierto se calcula en el sistema a partir de la emocion real de la imagen y la respuesta dada; no se confia en que el cliente lo decida.

7. La sesion se marca como finalizada o con incidencia.

Unity puede marcar la sesion como completada, interrumpida o con error. Esto permite separar sesiones validas de ejecuciones incompletas o problematicas.

8. El dashboard consulta y analiza los datos.

El investigador entra con autenticacion JWT y puede revisar el estado general del estudio, filtrar por fechas, participante o escenario, inspeccionar sesiones concretas y consultar graficas agregadas.

## 4. Que hace cada parte del sistema

### Unity / VR

Es la capa experimental. Presenta el entorno inmersivo, muestra los estimulos, registra la respuesta del participante y envia los datos a la API. Su responsabilidad principal es ejecutar correctamente la experiencia, no calcular las analiticas finales.

### API FastAPI

Es el nucleo del sistema. Recibe datos, valida payloads, aplica reglas de negocio, protege rutas con autenticacion, consulta PostgreSQL y expone endpoints para el dashboard. Tambien centraliza las analiticas para que todas las graficas se calculen de forma consistente.

### PostgreSQL

Es la fuente de verdad del proyecto. Guarda participantes, sesiones, imagenes, cuestionarios, respuestas y metadatos. Combina tablas relacionales con campos JSONB para datos flexibles, como cuestionarios y tracking.

### Dashboard React

Es la herramienta del investigador. Sirve para supervisar el estudio, ver datos recientes, revisar sesiones, administrar imagenes y cuestionarios, interpretar analiticas y descargar exportaciones.

## 5. Apartados principales del dashboard

- Resumen: muestra participantes, sesiones, trials, precision media, tiempo medio y actividad reciente.
- Participantes: lista participantes, detecta registros pendientes y permite acceder a sus sesiones.
- Sesiones: permite revisar ejecuciones, estado, escenario, numero de respuestas y detalle individual.
- Detalle de sesion: muestra metadatos, perfil del participante, cuestionario previo y datos trial a trial.
- Imagenes: permite subir estimulos, etiquetarlos por emocion y activarlos o desactivarlos.
- Cuestionarios: permite crear, editar y activar versiones del cuestionario inicial.
- Analiticas: concentra metricas de rendimiento, errores, tiempos, vacilacion, escenario, perfil y tracking.
- Cuestionarios y registro: compara respuestas del cuestionario y datos de registro con los resultados.
- Registro: permite crear registros provisionales y completar datos reales del participante.
- Exportaciones: descarga CSV filtrados o el dataset completo en JSON.

## 6. Analiticas que usamos y por que

Las analiticas son descriptivas y exploratorias. Sirven para entender el comportamiento del experimento, no para afirmar causalidad por si solas.

- Precision global: resume el porcentaje de aciertos sobre el total de trials.
- Precision por emocion: muestra que emociones se reconocen mejor o peor.
- Matriz de confusion: permite ver no solo cuantos errores hay, sino que emociones se confunden entre si.
- Distribucion por valencia: agrupa respuestas y estimulos en positiva, neutra y negativa para detectar sesgos de respuesta.
- Tiempo de reaccion: usa mediana y percentil 90 para evitar que los valores extremos dominen la lectura.
- Vacilacion: marca respuestas especialmente lentas con el criterio `RT > max(2000 ms, p75)`.
- Curva de aprendizaje o fatiga: agrupa por posicion del trial para ver si el rendimiento cambia durante la sesion.
- Comparativa por escenario: compara precision y tiempo entre entornos VR; incluye ANOVA si hay muestra suficiente.
- Repeticiones entre escenarios: compara imagenes vistas por el mismo participante en mas de un entorno.
- Segmentacion de participantes: cruza resultados con edad y experiencia previa en VR.
- Cuestionario y registro: relaciona respuestas previas y datos de perfil con aciertos y tiempos.
- Face tracking: explora la magnitud media de valores numericos de tracking segun acierto o error.
- Comparacion con literatura: situa los resultados frente a referencias clasicas, pero solo como marco interpretativo.

## 7. Estado actual del dataset local

Segun la base de datos local consultada durante esta sesion, el proyecto contiene:

- 226 participantes.
- 907 sesiones.
- 624 respuestas/trials registrados.
- 36 imagenes registradas en base de datos.
- 40 archivos de imagen en `assets/imatges`.
- 197 cuestionarios previos guardados.
- 1 definicion de cuestionario activa (`baseline-vr`, version 1, escenario museo, modo VR), con 5 preguntas y 25 opciones.

Distribucion de sesiones:

- 740 sesiones activas.
- 167 sesiones completadas.
- 898 sesiones en museo.
- 3 sesiones en relajado.
- 1 sesion en tension.
- 5 sesiones en UI.

Los resultados registrados actualmente estan concentrados en el escenario museo:

- 143 sesiones tienen respuestas.
- 624 trials pertenecen a museo.
- La precision global actual es aproximadamente 92,8 %.
- El tiempo medio de reaccion actual es aproximadamente 842 ms.

Hay dos observaciones importantes de calidad de datos:

- 559 trials tienen tiempo de reaccion igual a 0 ms, por lo que las metricas temporales deben interpretarse con cuidado hasta revisar la captura de tiempos.
- Los campos de trayectoria de mano y face tracking estan presentes en las 624 respuestas, pero actualmente aparecen como JSON vacio; por tanto, la analitica de tracking esta preparada, pero todavia no aporta una lectura real hasta que se capturen valores no vacios.

## 8. En una frase

El proyecto quiere convertir una experiencia de reconocimiento emocional en realidad virtual en un flujo completo de investigacion: ejecutar sesiones controladas, guardar datos fiables, analizarlos desde un dashboard y exportarlos para extraer conclusiones sobre emociones, tiempos de respuesta y posible influencia del contexto inmersivo.
