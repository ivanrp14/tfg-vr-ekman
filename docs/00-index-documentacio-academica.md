# Documentació acadèmica del projecte `tfg-vr-ekman`

## 1. Finalitat del conjunt documental

Aquest conjunt de documents s'ha redactat amb un estil més proper al d'una memòria acadèmica de la UPC que no pas al d'una documentació tècnica convencional. L'objectiu és facilitar la reutilització del material tant en la redacció del TFG com en la preparació de presentacions, annexos tècnics o documents de suport per al tutor.

El punt de partida conceptual continua essent [contexto-maestro.md](./contexto-maestro.md), que actua com a document base de context del repositori. A partir d'aquest text, els documents següents desenvolupen cadascun dels grans blocs del projecte amb un to més formal i amb una estructura més adequada per a ús acadèmic.

## 2. Estructura dels documents

Els documents inclosos en aquesta carpeta són els següents:

- [manual-usuario-dashboard.md](./manual-usuario-dashboard.md): manual d'usuari complet del dashboard en anglès, amb captures de pantalla, guia pas a pas de cada pantalla, guia tècnica per a desenvolupadors i capítol Unity (contracte implementat, client C# pendent).

- [01-arquitectura-del-sistema.md](./01-arquitectura-del-sistema.md): descriu l'arquitectura general del sistema, els seus components principals i el flux d'informació entre Unity, backend, base de dades i dashboard.
- [02-api-i-flux-de-dades.md](./02-api-i-flux-de-dades.md): documenta l'API del backend, els principals endpoints i el flux operatiu complet d'una sessió experimental.
- [03-dashboard-i-analitiques.md](./03-dashboard-i-analitiques.md): exposa la funció del dashboard i descriu de manera detallada les analítiques implementades.
- [04-marc-teoric-i-comparacio-amb-la-literatura.md](./04-marc-teoric-i-comparacio-amb-la-literatura.md): situa el projecte respecte de la literatura clàssica de reconeixement emocional, amb especial atenció al marc d'Ekman.
- [05-metodologia-experimental-i-pla-d-analisi.md](./05-metodologia-experimental-i-pla-d-analisi.md): sintetitza el disseny experimental, les preguntes de recerca i el tipus d'anàlisi que el projecte pretén facilitar.
- [06-contracte-d-integracio-amb-unity.md](./06-contracte-d-integracio-amb-unity.md): especifica el contracte funcional esperat per a un client Unity, incloent ordre de crides, càrregues útils i validacions.
- [07-documentacion-api-endpoints.md](./07-documentacion-api-endpoints.md): recull una especificació tècnica dels endpoints, paràmetres, autenticació i respostes de l'API, pensada per passar-la a una IA o a un desenvolupador.
- [08-resumen-del-proyecto-y-funcionamiento.md](./08-resumen-del-proyecto-y-funcionamiento.md): resume en castellano que se quiere conseguir con el proyecto, como funciona el flujo experimental y que papel tiene cada parte del sistema.
- [contexto-para-ia-evaluacion.md](./contexto-para-ia-evaluacion.md): resumeix l'estat real del projecte i inclou un prompt preparat per demanar a una IA externa quines millores convé prioritzar.

## 3. Criteris de redacció

En la redacció d'aquests documents s'han seguit els criteris següents:

- prioritzar la fidelitat al repositori actual per damunt de la descripció idealitzada del sistema;
- diferenciar clarament entre funcionalitat implementada i possibles línies futures;
- adoptar un to formal, descriptiu i justificatiu, apropiat per a una memòria universitària;
- mantenir la coherència terminològica amb el domini del projecte, fins i tot quan alguns noms interns del codi encara es troben parcialment en català o en anglès.

## 4. Observació important sobre l'abast

Cal remarcar que, en el workspace actual, no es disposa de la implementació del client Unity. Per aquest motiu, els documents relacionats amb Unity descriuen el contracte que el backend espera rebre, però no una implementació C# verificada dins del mateix repositori. Aquesta distinció és important per evitar atribuir al sistema funcionalitats o detalls de client que no es poden confirmar a partir del codi disponible.

## 5. Ús recomanat

Aquest paquet documental es pot utilitzar de tres maneres complementàries:

- com a base per redactar capítols de la memòria del TFG;
- com a material de suport per explicar el projecte al tutor o en una defensa oral;
- com a context estructurat per a altres models generatius que hagin de redactar versions ampliades, més acadèmiques o més específiques de cada apartat.
