# API i flux de dades

## 1. IntroducciÃ³

L'API del projecte constitueix el punt d'uniÃ³ entre el client experimental, la persistÃ¨ncia i la capa d'anÃ lisi. El seu disseny respon a una necessitat doble: d'una banda, garantir que les dades experimentals arribin al sistema de manera estructurada i consistent; de l'altra, oferir al dashboard i a l'investigador una interfÃ­cie estable per consultar i exportar resultats.

Aquest document descriu els principals endpoints i el flux funcional d'una sessiÃ³ experimental completa.

## 2. Estructura general de l'API

L'aplicaciÃ³ FastAPI exposa els blocs funcionals segÃ¼ents:

- `/auth`
- `/participants`
- `/sessions`
- `/sessions/{session_id}/questionnaire`
- `/sessions/{session_id}/results`
- `/images`
- `/analytics`
- `/export`
- `/docs`
- `/openapi.json`

La documentaciÃ³ interactiva de l'API es publica automÃ ticament a `/docs`, mentre que l'especificaciÃ³ OpenAPI es troba a `/openapi.json`.

## 3. Mecanismes d'autenticaciÃ³

L'API distingeix dos perfils d'accÃ©s:

- el client Unity, que utilitza la capÃ§alera `X-Unity-Token`;
- el dashboard, que utilitza autenticaciÃ³ JWT amb `Authorization: Bearer <token>`.

Els endpoints de captura de dades, com ara la creaciÃ³ de participants, la creaciÃ³ de sessions, el qÃ¼estionari i la pujada de resultats, estan orientats a Unity. Els endpoints de consulta i d'analÃ­tica s'adrecen principalment al dashboard.

## 4. Flux funcional d'una sessiÃ³ experimental

El flux lÃ²gic previst Ã©s el segÃ¼ent:

1. Es crea un participant.
2. Es crea una sessiÃ³ per a aquest participant i per a un escenari determinat.
3. El backend retorna la llista ordenada d'imatges que s'han de presentar.
4. El client pot desar el qÃ¼estionari previ.
5. El client executa localment els trials i en recull els resultats.
6. El client envia els resultats de la sessiÃ³ en bloc.
7. El backend valida la integritat del conjunt rebut.
8. La sessiÃ³ es pot marcar com a completada, interrompuda o errÃ²nia.

Aquesta seqÃ¼Ã¨ncia garanteix que el backend conegui tant el context de la sessiÃ³ com el resultat detallat de cada prova.

## 5. GestiÃ³ de participants

### 5.1 CreaciÃ³ de participants

L'endpoint `POST /participants` permet crear un nou participant. El seu Ãºs estÃ  pensat per al client Unity. El payload inclou, entre altres camps, codi del participant, edat, gÃ¨nere, origen i experiÃ¨ncia prÃ¨via amb VR.

La finalitat d'aquest endpoint Ã©s doble:

- identificar de manera unÃ­voca cada participant del conjunt d'estudi;
- conservar metadades bÃ siques Ãºtils per a segmentaciÃ³ futura.

### 5.2 Consulta de participants

L'endpoint `GET /participants` permet recuperar un llistat paginat de participants, amb filtres temporals. Addicionalment, `GET /participants/{participant_id}` retorna el detall d'un participant concret, i `GET /participants/{participant_id}/sessions` permet consultar les sessions associades.

També existeix `POST /participants/initial-register`, orientat al dashboard, per crear un registre provisional o vincular-lo amb una sessió existent. En aquest flux, un participant es considera pendent de registre quan conserva dades provisionals o incompletes, no quan la seva sessió encara no ha finalitzat.

## 6. GestiÃ³ de sessions

### 6.1 CreaciÃ³ de sessions

L'endpoint `POST /sessions` crea una sessiÃ³ experimental per a un participant determinat. El payload inclou com a mÃ­nim:

- `participant_id`
- `scenario`
- `notes` com a camp opcional

Els escenaris acceptats sÃ³n `museu`, `tensio` i `relaxat`, aixÃ­ com els seus Ã lies en anglÃ¨s `museum`, `tension` i `relaxed`.

En resposta, el backend retorna:

- l'identificador de sessiÃ³;
- la llista ordenada d'imatges assignades a aquella sessiÃ³.

Aquesta llista Ã©s especialment important perquÃ¨ fixa l'ordre experimental que Unity ha de respectar en el moment de pujar els resultats.

### 6.2 Consulta de sessions

L'endpoint `GET /sessions` permet llistar sessions amb filtres per dates, participant i escenari. D'altra banda, `GET /sessions/{session_id}` retorna el detall d'una sessiÃ³ concreta.

Per al flux de completat de participants, el llistat de sessions també pot rebre `registration_status=pending` o `registration_status=completed`. Aquest filtre mira l'estat de les dades del participant associat i no el camp `estat` de la sessió.

### 6.3 ActualitzaciÃ³ d'estat

MitjanÃ§ant `PATCH /sessions/{session_id}/status`, Unity pot marcar la sessiÃ³ com a:

- `completed`
- `error`
- `interrupted`

Aquesta operaciÃ³ Ã©s Ãºtil per distingir sessions vÃ lides d'incidÃ¨ncies experimentals o execucions incompletes.

## 7. QÃ¼estionari previ

L'endpoint `POST /sessions/{session_id}/questionnaire` permet desar el qÃ¼estionari associat a una sessiÃ³. La seva estructura Ã©s flexible, ja que les respostes es guarden en format JSON.

TambÃ© existeixen:

- `GET /sessions/{session_id}/questionnaire`, per consultar el qÃ¼estionari d'una sessiÃ³;
- `GET /questionnaires/aggregate`, per obtenir un resum agregat del conjunt de qÃ¼estionaris.

Actualment, el dashboard no explota cap camp concret del qüestionari de forma agregada, però la forma d'emmagatzematge permet reutilitzar-lo o ampliar-lo en el futur.

## 8. Registre de resultats

### 8.1 Pujada de resultats en bloc

L'endpoint `POST /sessions/{session_id}/results` Ã©s un dels punts centrals de l'API. Rep el conjunt complet de respostes de la sessiÃ³ i l'emmagatzema un cop superades les validacions necessÃ ries.

Cada resposta inclou, com a mÃ­nim:

- identificador d'imatge;
- ordre del trial;
- emociÃ³ resposta;
- temps de reacciÃ³;
- trajectÃ²ria de mÃ , si escau;
- dades de `face tracking`, si escau.

### 8.2 Consulta de resultats

L'API ofereix tambÃ©:

- `GET /sessions/{session_id}/results`, per recuperar el detall de les respostes;
- `GET /sessions/{session_id}/results/summary`, per obtenir un resum quantitatiu de la sessiÃ³.

## 9. Validacions crÃ­tiques del backend

El sistema no es limita a persistir qualsevol payload rebut. En el moment d'inserir resultats, el backend comprova:

- que la sessiÃ³ existeixi;
- que la sessiÃ³ estigui en un estat vÃ lid per rebre dades;
- que no s'hagin pujat resultats prÃ¨viament;
- que el nombre de respostes coincideixi amb el nombre d'imatges de la sessiÃ³;
- que no hi hagi ordres duplicats;
- que la seqÃ¼Ã¨ncia sigui contÃ­nua, sense salts;
- que cada imatge correspongui exactament a l'ordre assignat;
- que l'emociÃ³ resposta formi part del conjunt d'emocions permeses.

Aquest conjunt de validacions reforÃ§a la qualitat metodolÃ²gica del dataset i minimitza els errors estructurals.

## 10. GestiÃ³ d'imatges

L'API d'imatges inclou:

- `POST /images`, per crear noves imatges;
- `GET /images`, per llistar-les;
- `GET /images/stats`, per obtenir estadÃ­stiques bÃ siques;
- `GET /images/{image_id}`, per consultar-ne el detall;
- `GET /images/{image_id}/file`, per recuperar-ne el fitxer;
- `PATCH /images/{image_id}/active`, per activar o desactivar l'estÃ­mul.

Aquest bloc permet mantenir el catÃ leg experimental i garantir que nomÃ©s les imatges actives s'assignin a noves sessions.

## 11. AnalÃ­tiques i exportaciÃ³

El backend dedica un bloc especÃ­fic a l'explotaciÃ³ de dades:

- `/analytics/*` ofereix mÃ¨triques agregades per a Ãºs del dashboard;
- `/export/*` permet descarregar dades en formats reutilitzables.

Entre les exportacions disponibles hi ha:

- `responses.csv`
- `sessions.csv`
- `questionnaires.csv`
- `face-tracking.csv`
- `full.json`

Aquesta separaciÃ³ entre consulta analÃ­tica i exportaciÃ³ Ã©s Ãºtil perquÃ¨ diferencia dues necessitats diferents: visualitzaciÃ³ operativa i tractament extern del dataset.

## 12. Consideracions sobre coherÃ¨ncia del flux

L'API s'ha dissenyat per preservar la coherÃ¨ncia de l'experiment. La sessiÃ³ no Ã©s una mera agrupaciÃ³ informal de respostes, sinÃ³ una entitat amb ordre d'imatges, qÃ¼estionari associat, estat i conjunt de trials perfectament traÃ§ables.

En aquest context, la cÃ rrega Ãºtil enviada per Unity no Ã©s autÃ²noma: ha de correspondre amb una sessiÃ³ prÃ¨viament creada i amb una seqÃ¼Ã¨ncia d'imatges definida pel servidor. AixÃ² redueix el risc d'inconsistÃ¨ncia entre execuciÃ³ experimental i persistÃ¨ncia.

## 13. ConclusiÃ³

L'API del projecte no Ã©s nomÃ©s un canal de comunicaciÃ³ entre aplicacions, sinÃ³ una peÃ§a metodolÃ²gica central. MitjanÃ§ant la seva estructura, les seves validacions i la seva separaciÃ³ de responsabilitats, el sistema assegura que les dades del TFG siguin estructurades, consistents i explotables. Aquesta qualitat Ã©s especialment important en un projecte de recerca, on la fiabilitat del dataset Ã©s tan rellevant com el desenvolupament del prototip mateix.


