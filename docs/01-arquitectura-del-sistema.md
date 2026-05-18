# Arquitectura del sistema

## 1. Resum

El projecte `tfg-vr-ekman` s'articula com un sistema distribuït orientat a l'execució d'experiments de reconeixement emocional en entorns de realitat virtual. El seu propòsit és registrar la resposta dels participants davant d'estímuls emocionals, consolidar-ne les dades en un backend centralitzat i oferir una capa de consulta i interpretació mitjançant un dashboard web.

Des d'un punt de vista arquitectònic, el sistema es compon de quatre peces principals: el client experimental en Unity, el backend desenvolupat amb FastAPI, la base de dades PostgreSQL i el dashboard construït amb React i TypeScript. Cada una d'aquestes peces té una responsabilitat diferenciada, la qual cosa afavoreix la separació de rols, la traçabilitat de les dades i l'escalabilitat conceptual del projecte.

## 2. Visió general de l'arquitectura

L'arquitectura es pot entendre com una cadena de processament en quatre nivells:

1. El client Unity executa l'experiment i recull els esdeveniments de cada sessió.
2. El backend valida, normalitza i persisteix les dades rebudes.
3. La base de dades actua com a font de veritat persistent i coherent.
4. El dashboard consumeix dades agregades i permet interpretar els resultats.

Aquest esquema respon a una decisió de disseny important: la lògica crítica del sistema no recau en el client, sinó en el backend i, en alguns casos, directament en la base de dades. Això és especialment rellevant en el càlcul de l'encert de cada resposta, que no es delega a Unity.

## 3. Component experimental: Unity

Unity és el component encarregat d'executar la sessió experimental dins l'entorn de realitat virtual. Des del punt de vista funcional, aquest client ha de ser capaç de:

- iniciar una sessió associada a un participant i a un escenari concret;
- rebre del backend l'ordre exacte d'imatges a presentar;
- recollir la resposta emocional de l'usuari per a cada estímul;
- registrar el temps de reacció;
- capturar, si escau, trajectòria de mà i dades de `face tracking`;
- enviar el qüestionari previ i els resultats finals al backend.

En el repositori actual, la implementació d'Unity no és present. Per tant, arquitectònicament se'n pot descriure el rol i el contracte d'integració, però no la seva estructura interna de classes, escenes o scripts.

## 4. Backend com a nucli de negoci

El backend constitueix el nucli lògic del sistema. Està implementat amb FastAPI i estructurat en routers, serveis, repositoris i esquemes de validació. Aquesta organització facilita la separació entre la capa HTTP, la lògica de negoci i l'accés a dades.

Les seves funcions principals són:

- autenticar Unity i el dashboard per canals diferenciats;
- validar totes les entrades rebudes;
- crear participants i sessions experimentals;
- generar l'ordre aleatori d'imatges de cada sessió;
- persistir qüestionaris i resultats;
- exposar mètriques agregades per a anàlisi;
- oferir exportacions en CSV i JSON.

El backend publica els routers següents:

- `health`
- `auth`
- `participants`
- `sessions`
- `questionnaire`
- `images`
- `results`
- `analytics`
- `export`

Aquest conjunt reflecteix una arquitectura orientada al cicle complet de l'experiment: definició de participants, execució de sessions, explotació de resultats i exportació del conjunt de dades.

## 5. Base de dades com a font de veritat

La persistència del sistema es recolza en PostgreSQL. El model combina estructures clarament relacionals amb l'ús de camps `JSONB` per a la informació més flexible, com ara qüestionaris o senyals de tracking.

Les entitats principals són:

- `participants`
- `imatges`
- `sessions`
- `questionari_previ`
- `respostes`

Una decisió arquitectònica especialment significativa és que el camp `encert` es calcula a la base de dades mitjançant un `trigger`. Això implica que la veritat sobre si una resposta és correcta o incorrecta no depèn del client, sinó de la comparació persistent entre l'emoció real de la imatge i l'emoció reportada pel participant.

Aquesta decisió aporta tres avantatges clars:

- incrementa la consistència del dataset;
- redueix la dependència de la implementació del client;
- garanteix que dashboard, exportacions i consultes treballin sobre el mateix criteri de veritat.

## 6. Dashboard com a capa d'interpretació

El dashboard és una aplicació SPA desenvolupada amb React i TypeScript. La seva funció no és calcular la lògica de negoci principal, sinó presentar de forma accessible i estructurada l'estat del projecte i les mètriques agregades generades pel backend.

Les pantalles principals del dashboard són:

- resum general;
- gestió i consulta de participants;
- consulta de sessions;
- catàleg i administració d'imatges;
- analítiques;
- exportació de dades.

El dashboard constitueix, per tant, una capa d'interpretació i supervisió per a l'investigador. Aquesta elecció arquitectònica evita duplicar càlculs i permet centralitzar la lògica analítica al backend.

## 7. Flux de dades entre components

El flux de dades principal del sistema es pot resumir de la manera següent:

1. Unity crea un participant o reutilitza un participant existent.
2. Unity crea una sessió amb un escenari determinat.
3. El backend genera i retorna la seqüència d'imatges.
4. Unity executa localment la presentació d'estímuls i registra les respostes.
5. El client envia qüestionari i resultats al backend.
6. El backend valida l'estructura i la coherència del conjunt rebut.
7. PostgreSQL persisteix les dades i calcula l'encert de cada resposta.
8. El dashboard consulta mètriques agregades i dades detallades.

Aquest flux mostra una arquitectura de tipus client-servidor amb una clara centralització de la validació i de la persistència.

## 8. Autenticació i control d'accés

El sistema implementa dos mecanismes d'autenticació diferenciats:

- Unity utilitza un token fix a la capçalera `X-Unity-Token`.
- El dashboard utilitza autenticació basada en JWT mitjançant `Bearer token`.

Aquesta separació és coherent amb els rols de cada consumidor:

- Unity actua com a client de captura de dades controlat.
- El dashboard actua com a client d'anàlisi i administració.

Tot i això, el sistema no implementa actualment un esquema multiusuari avançat ni un model fi de permisos per rols.

## 9. Consideracions de disseny

L'arquitectura del projecte respon a diversos criteris de qualitat:

- traçabilitat del procés experimental;
- robustesa en la validació de dades;
- separació de responsabilitats;
- capacitat d'ampliació futura;
- facilitat d'explotació analítica.

Tanmateix, també presenta limitacions pròpies d'un entorn de TFG:

- el client Unity no forma part del mateix repositori;
- la política CORS actual és permissiva;
- la capa analítica és principalment descriptiva i no inferencial;
- alguns noms interns del domini encara reflecteixen una evolució gradual entre català i anglès.

## 10. Conclusió

L'arquitectura del sistema és adequada per a un projecte de recerca aplicada que necessita combinar experimentació immersiva, control del flux de dades i explotació analítica posterior. El disseny no busca únicament que la sessió funcioni, sinó que el conjunt del sistema sigui capaç de produir un dataset consistent, interpretable i reutilitzable. En aquest sentit, la combinació entre Unity, FastAPI, PostgreSQL i React ofereix una base sòlida per al desenvolupament del TFG i per a possibles ampliacions futures.
