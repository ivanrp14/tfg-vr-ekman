# Contracte d'integraciÃ³ amb Unity

## 1. IntroducciÃ³

El sistema estÃ  concebut perquÃ¨ Unity actuÃ¯ com a client experimental encarregat d'executar la sessiÃ³ de realitat virtual i de transferir-ne les dades al backend. En el repositori actual no es disposa de la implementaciÃ³ del client, perÃ² sÃ­ del contracte funcional que el backend espera rebre.

Aquest document descriu aquest contracte d'integraciÃ³ amb una orientaciÃ³ prÃ ctica i acadÃ¨mica alhora: defineix l'ordre de crides, els camps principals i les condicions de coherÃ¨ncia que Unity ha de respectar.

## 2. Rol funcional del client Unity

El client Unity ha de complir les responsabilitats segÃ¼ents:

- iniciar la interacciÃ³ experimental;
- identificar o crear el participant;
- solÂ·licitar la creaciÃ³ d'una sessiÃ³;
- presentar les imatges segons l'ordre retornat pel backend;
- recollir les respostes emocionals;
- mesurar el temps de reacciÃ³;
- capturar, si escau, trajectÃ²ria de mÃ  i dades de seguiment facial;
- enviar qÃ¼estionari i resultats;
- actualitzar l'estat final de la sessiÃ³.

Aquest rol implica que Unity no Ã©s l'autoritat final sobre el dataset, sinÃ³ l'emissor controlat de les dades brutes de l'experiment.

## 3. AutenticaciÃ³

Les crides des d'Unity s'autentiquen mitjanÃ§ant la capÃ§alera `X-Unity-Token`. AixÃ² significa que el client ha d'incloure aquest valor a totes les peticions que afectin captura de dades:

- creaciÃ³ de participants;
- creaciÃ³ de sessions;
- enviament de qÃ¼estionari;
- pujada de resultats;
- actualitzaciÃ³ d'estat de sessiÃ³.

## 4. Ordre de crides recomanat

L'ordre d'integraciÃ³ esperat Ã©s el segÃ¼ent:

1. `POST /participants`
2. `POST /sessions`
3. `POST /sessions/{session_id}/questionnaire` si escau
4. execuciÃ³ local dels trials
5. `POST /sessions/{session_id}/results`
6. `PATCH /sessions/{session_id}/status`

Aquest ordre no Ã©s arbitrari. La lÃ²gica del backend assumeix que els resultats pertanyen a una sessiÃ³ prÃ¨viament creada i que aquesta sessiÃ³ defineix l'ordre d'imatges que s'ha de respectar.

## 5. CreaciÃ³ de participants

### 5.1 Endpoint

`POST /participants`

### 5.2 Finalitat

Registrar una nova persona dins del dataset experimental.

### 5.3 Camps principals

Els camps habituals sÃ³n:

- `codi`
- `edat`
- `genere`
- `origen`
- `exp_vr`
- `exp_vr_hores`

### 5.4 Observacions

Aquest registre s'ha de fer abans de crear la sessiÃ³, ja que la sessiÃ³ necessita un `participant_id` existent.

## 6. CreaciÃ³ de sessions

### 6.1 Endpoint

`POST /sessions`

### 6.2 Camps principals

La cÃ rrega Ãºtil inclou:

- `participant_id`
- `scenario`
- `notes` opcional

### 6.3 Escenaris admesos

Els valors esperats sÃ³n:

- `museu`
- `tensio`
- `relaxat`

TambÃ© es contemplen els Ã lies en anglÃ¨s:

- `museum`
- `tension`
- `relaxed`

### 6.4 Resposta del servidor

El backend retorna:

- `session_id`
- conjunt d'imatges assignades a la sessiÃ³

Cada element de la llista contÃ© la identificaciÃ³ de la imatge, la seva emociÃ³ i la URL del fitxer.

## 7. Enviament del qÃ¼estionari

### 7.1 Endpoint

`POST /sessions/{session_id}/questionnaire`

### 7.2 Estructura

El qÃ¼estionari es transmet dins d'un objecte JSON flexible. Un exemple plausible Ã©s:

```json
{
  "responses": {
    "estat_anim": "calmat",
    "comentari": "opcional"
  }
}
```

### 7.3 Consideracions

Com que el sistema utilitza un camp JSON, Unity pot transmetre una estructura relativament oberta. Tot i aixÃ², Ã©s convenient mantenir estabilitat en els noms dels camps si es vol que el dashboard els pugui explotar posteriorment.

## 8. Enviament de resultats

### 8.1 Endpoint

`POST /sessions/{session_id}/results`

### 8.2 Estructura general

Unity ha d'enviar un conjunt de respostes, una per trial, dins d'un payload en bloc.

Exemple conceptual:

```json
{
  "respostes": [
    {
      "imatge_id": "UUID_IMATGE",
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

### 8.3 InformaciÃ³ mÃ­nima rellevant

Per a cada resposta, Unity ha de poder informar de:

- la imatge presentada;
- la posiciÃ³ del trial dins la sessiÃ³;
- l'emociÃ³ seleccionada;
- el temps de reacciÃ³;
- dades complementÃ ries de tracking, si existeixen.

## 9. Validacions que Unity ha de respectar

El backend imposa un conjunt de restriccions que Unity ha de tenir presents des del disseny del client:

- no es poden enviar resultats per a una sessiÃ³ inexistent;
- no es poden pujar diverses vegades els mateixos resultats;
- el nombre de respostes ha de coincidir amb el nombre d'imatges assignades;
- l'ordre dels trials ha de ser continu i sense duplicats;
- cada `imatge_id` ha de correspondre exactament a l'ordre retornat pel backend;
- l'emociÃ³ resposta ha de pertÃ nyer al conjunt d'emocions vÃ lides.

Aquestes condicions impliquen que Unity ha de conservar localment la seqÃ¼Ã¨ncia retornada per `POST /sessions` i reutilitzar-la com a referÃ¨ncia obligatÃ²ria.

## 10. CÃ lcul de l'encert

Unity no ha de considerar-se responsable del cÃ lcul final de l'encert. Tot i que pot mostrar feedback local si es desitja, el camp `encert` es calcula al costat de la base de dades a partir de l'emociÃ³ real de la imatge i l'emociÃ³ resposta.

AixÃ² significa que:

- Unity envia dades de resposta;
- el backend i PostgreSQL determinen la veritat final del resultat.

Aquest punt Ã©s clau perquÃ¨ evita inconsistÃ¨ncies i simplifica el contracte del client.

## 11. Tancament de sessiÃ³

### 11.1 Endpoint

`PATCH /sessions/{session_id}/status`

### 11.2 Estats previstos

Els estats admesos sÃ³n:

- `completed`
- `error`
- `interrupted`

### 11.3 FunciÃ³ metodolÃ²gica

Aquest endpoint Ã©s Ãºtil per distingir entre sessions vÃ lides, sessions interrompudes i errors d'execuciÃ³. Aquesta distinciÃ³ Ã©s important quan es vol netejar el dataset o interpretar el volum real de dades vÃ lides.

## 12. Recomanacions d'implementaciÃ³ per al client

Des d'un punt de vista prÃ ctic, seria recomanable que el client Unity:

- persistÃ­s temporalment el `session_id` durant l'execuciÃ³;
- conservÃ©s la seqÃ¼Ã¨ncia exacta d'imatges retornada pel backend;
- no reordenÃ©s localment els estÃ­muls un cop creada la sessiÃ³;
- empaquetÃ©s els resultats nomÃ©s quan la sessiÃ³ estigui completa;
- distingÃ­s clarament entre error tÃ¨cnic i interrupciÃ³ de l'usuari;
- gestionÃ©s de manera robusta reintents de xarxa sense duplicar pujades.

Aquestes recomanacions no formen part estrictament de l'API, perÃ² sÃ³n coherents amb el comportament que el backend espera.

## 13. Limitacions actuals

Com que el client Unity no es troba al repositori actual, aquest document descriu un contracte funcional, no una implementaciÃ³ verificada. AixÃ² implica que queden fora de l'abast d'aquest text qÃ¼estions com:

- arquitectura interna de scripts a Unity;
- disseny de l'escena;
- gestiÃ³ d'estats locals del joc;
- estratÃ¨gia de serialitzaciÃ³ concreta en C#;
- integraciÃ³ exacta amb els SDK del dispositiu.

## 14. ConclusiÃ³

El contracte d'integraciÃ³ amb Unity defineix una frontera clara entre experimentaciÃ³ i validaciÃ³. Unity Ã©s responsable de presentar estÃ­muls i recollir dades; el backend Ã©s responsable de validar-les, persistir-les i convertir-les en un dataset coherent. Aquesta separaciÃ³ Ã©s especialment adequada en un TFG amb component experimental, ja que assegura que la qualitat del registre no depengui exclusivament del client que executa la sessiÃ³.



