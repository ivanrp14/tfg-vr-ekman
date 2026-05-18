# Metodologia experimental i pla d'anàlisi

## 1. Introducció

El projecte es pot entendre com un sistema experimental orientat a estudiar el reconeixement d'emocions en un entorn de realitat virtual. La seva dimensió tecnològica és important, però queda subordinada a una finalitat de recerca: observar com responen els participants davant d'estímuls emocionals i quines variables poden contribuir a explicar aquest comportament.

Aquest document sintetitza el disseny metodològic implícit en el sistema actual i exposa el tipus d'anàlisi que el projecte fa possible.

## 2. Objectiu general

L'objectiu general del projecte és analitzar el rendiment dels participants en una tasca de reconeixement emocional desenvolupada en realitat virtual, a partir de la precisió de les respostes, els temps de reacció i variables contextuals relacionades amb l'entorn experimental.

## 3. Preguntes de recerca

El sistema actual està especialment ben preparat per abordar les preguntes següents:

- quina és la precisió global del reconeixement emocional en el context del projecte?
- quines emocions són més fàcils o més difícils de reconèixer?
- quins patrons de confusió es produeixen entre emocions?
- el context VR influeix en el rendiment observat?
- les respostes dubtoses o lentes segueixen patrons específics?
- pot el `face tracking` aportar una lectura complementària del comportament?

Aquestes preguntes mostren que el projecte no se centra exclusivament en l'encert, sinó també en la qualitat temporal i contextual de la resposta.

## 4. Disseny experimental bàsic

L'estructura metodològica del sistema es basa en la noció de sessió experimental. Cada sessió associa:

- un participant;
- un escenari virtual;
- una seqüència aleatoritzada d'imatges;
- un qüestionari previ;
- un conjunt de respostes per trial.

Des del punt de vista del disseny, aquesta estructura permet controlar l'ordre dels estímuls i relacionar totes les mesures amb una unitat experimental ben definida.

## 5. Variables recollides

### 5.1 Variables de context del participant

El sistema emmagatzema diverses metadades del participant, com ara edat, gènere, origen o experiència prèvia amb realitat virtual. Aquestes variables encara no són explotades intensament en el dashboard, però constitueixen una base útil per a segmentacions futures.

### 5.2 Variables de la sessió

Cada sessió incorpora informació sobre:

- participant associat;
- escenari emprat;
- ordre d'imatges;
- estat final;
- marques temporals d'inici i final.

Aquestes dades són essencials per reconstruir el context experimental de cada execució.

### 5.3 Variables de resposta

Per a cada trial es recullen:

- imatge presentada;
- ordre del trial;
- emoció resposta;
- encert;
- temps de reacció;
- trajectòria de mà, si es registra;
- `face tracking`, si es registra.

Aquest conjunt permet combinar una anàlisi conductual clàssica amb fonts de dades complementàries.

### 5.4 Variables del qüestionari

El qüestionari previ s'emmagatzema en format flexible i es conserva com a context addicional de la sessió. En l'estat actual del sistema, no es duu a terme una explotació agregada específica dels seus camps al dashboard, però el contingut continua disponible per a consulta detallada o per a exportació posterior.

## 6. Mètriques principals

Les principals mètriques implementades pel sistema són:

- precisió global;
- precisió per emoció;
- matriu de confusió;
- temps de reacció per emoció;
- taxa de vacil·lació;
- precisió per escenari;
- concordança simple amb `face tracking`;
- comparació orientativa amb literatura.

Aquest conjunt indica que la metodologia no es limita a un únic indicador, sinó que combina mesures de rendiment, temporalitat i context experimental.

## 7. Tipus d'anàlisi que el sistema facilita

### 7.1 Anàlisi descriptiva

La primera capa d'anàlisi és clarament descriptiva. El sistema permet caracteritzar:

- la mida de la mostra;
- el nombre de sessions vàlides;
- el volum de trials;
- la distribució dels resultats;
- el comportament mitjà del conjunt.

Aquest tipus d'anàlisi és imprescindible per descriure adequadament el dataset.

### 7.2 Anàlisi comparativa

El projecte també facilita comparacions entre condicions, especialment:

- entre emocions;
- entre escenaris;
- entre diferents configuracions experimentals filtrades.

Aquestes comparacions són útils per generar hipòtesis de recerca, encara que no impliquen necessàriament inferència estadística formal.

### 7.3 Anàlisi exploratòria

L'ús del `face tracking` i de la vacil·lació apunta cap a una analítica exploratòria. L'objectiu d'aquesta capa és detectar senyals o tendències que puguin justificar futures línies d'estudi més sofisticades.

## 8. Límits metodològics actuals

El projecte, en el seu estat present, no implementa:

- proves de significació estadística;
- correlacions formals;
- regressions;
- models multivariants;
- anàlisi avançada de trajectòria manual;
- explotació detallada d'unitats específiques de `face tracking`;
- analítica agregada específica del qüestionari.

Per tant, és important presentar el sistema com una eina de recollida i d'anàlisi descriptiva-exploratòria, no com un entorn complet d'inferència estadística.

## 9. Pla d'anàlisi recomanable per a la memòria

Si aquests resultats s'han d'incorporar a una memòria acadèmica, una estructura d'anàlisi raonable podria ser la següent:

1. Descripció de la mostra i del conjunt de sessions.
2. Precisió global i per emoció.
3. Matriu de confusió i patrons d'error.
4. Temps de reacció i vacil·lació.
5. Comparativa per escenari.
6. Discussió exploratòria sobre `face tracking`.
7. Consulta qualitativa del qüestionari quan aporti context.
8. Comparació prudent amb la literatura.

Aquesta seqüència presenta una progressió lògica des de la descripció bàsica fins a la interpretació més qualitativa.

## 10. Potencial d'ampliació

La metodologia actual ofereix una bona base per a futures extensions, entre les quals es poden considerar:

- incorporació de tests estadístics formals;
- segmentació per perfil de participant;
- anàlisi temporal més rica del procés de resposta;
- explotació detallada de `face tracking`;
- anàlisi de trajectòria de mà com a indicador conductual addicional;
- reutilització del qüestionari per a futurs estudis si es defineix un protocol específic.

Aquest potencial d'ampliació és un dels punts forts del projecte, ja que el sistema no queda tancat en una única lectura de resultats.

## 11. Conclusió

Des del punt de vista metodològic, el projecte proporciona una infraestructura coherent per estudiar reconeixement emocional en VR amb una combinació de dades objectives, temporals i contextuals. El valor del sistema rau tant en la seva capacitat de registrar les sessions com en la seva aptitud per generar un espai d'anàlisi que, tot i ser principalment descriptiu i exploratori, resulta suficientment ric per sostenir una discussió acadèmica sòlida dins del marc d'un TFG.
