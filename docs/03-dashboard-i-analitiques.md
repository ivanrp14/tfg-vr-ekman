# Dashboard i analítiques

## 1. Introducció

El dashboard del projecte constitueix la capa de supervisió i interpretació dels resultats experimentals. La seva funció principal no és executar l'experiment ni calcular la lògica crítica de negoci, sinó oferir una visualització clara, coherent i navegable de les dades que el backend ja ha validat i agregat.

Des d'una perspectiva acadèmica, el dashboard és rellevant perquè converteix el conjunt de dades recollit durant les sessions en una interfície útil per a l'investigador. Permet observar l'estat general del projecte, interpretar patrons de rendiment, comparar escenaris i consultar informació de context sense necessitat d'accedir directament a la base de dades.

## 2. Paper del dashboard dins del sistema

El dashboard està desenvolupat com una aplicació SPA amb React i TypeScript. El seu disseny respon a una idea clara: el backend calcula i el dashboard interpreta.

Aquesta separació és especialment important per dues raons:

- evita duplicar càlculs analítics en diverses capes del sistema;
- garanteix que la visualització es basi en mètriques consistents amb la base de dades.

Per tant, el dashboard no determina si una resposta és correcta, ni recalcula l'acurat experimental, ni genera pel seu compte les mètriques principals. Aquestes responsabilitats es troben centralitzades al backend.

## 3. Estructura funcional del dashboard

Les principals seccions del dashboard són:

- resum general;
- participants;
- sessions;
- imatges;
- analítiques;
- exportacions.

Cadascuna d'aquestes seccions respon a una necessitat diferent dins del cicle de recerca: seguiment global, consulta del dataset, inspecció de casos particulars o anàlisi agregada del comportament experimental.

## 4. Pantalla de resum general

La vista inicial del dashboard ofereix una síntesi del conjunt de dades mitjançant indicadors bàsics. Les mètriques principals que s'hi mostren són:

- nombre de participants;
- nombre de sessions;
- nombre total de trials;
- precisió mitjana;
- temps de reacció mitjà.

Aquestes magnituds permeten obtenir una fotografia immediata de l'estat de l'estudi. D'una banda, informen sobre la mida del dataset. De l'altra, proporcionen una primera impressió del rendiment global dels participants.

A més, aquesta pantalla incorpora un resum operatiu del qüestionari previ, limitat actualment al recompte de qüestionaris registrats i a una nota sobre el seu ús com a informació contextual flexible.

## 5. Secció de participants

La vista de participants permet consultar el conjunt de persones que han pres part en l'estudi. Més enllà de la simple llista, aquesta secció és útil per:

- verificar la presència de participants registrats;
- consultar-ne les metadades bàsiques;
- enllaçar cada participant amb les sessions que li corresponen.
- detectar participants amb registre pendent quan encara conserven dades provisionals o incompletes.

En termes metodològics, aquesta pantalla contribueix a la traçabilitat del dataset i ajuda a identificar possibles anomalies de mostreig o registre.

La pantalla específica de registre permet completar dades reals del participant a partir d'un codi provisional. Aquesta lògica no s'ha de confondre amb l'estat experimental de la sessió: una sessió pot estar activa o interrompuda sense que això impliqui que falti registrar el participant.

## 6. Secció de sessions

La vista de sessions permet navegar per les execucions experimentals individuals. És especialment rellevant perquè cada sessió és la unitat estructural que vincula:

- un participant;
- un escenari;
- una seqüència concreta d'imatges;
- un qüestionari previ;
- un conjunt de respostes;
- un estat final.

Des del dashboard es poden aplicar filtres per participant, data o escenari, i també es pot accedir al detall d'una sessió concreta. Aquesta funcionalitat és molt útil tant per auditar el dataset com per inspeccionar casos particulars.

## 7. Secció d'imatges

La pantalla d'imatges permet consultar el catàleg d'estímuls utilitzats en l'experiment. Això inclou:

- llistat d'imatges;
- consulta de metadades;
- activació o desactivació d'estímuls;
- estadístiques bàsiques per emoció.

Aquesta secció és rellevant perquè el reconeixement emocional depèn directament del conjunt d'estímuls emprats. La possibilitat d'administrar-ne l'estat actiu fa del dashboard una eina de control experimental, no només de consulta posterior.

## 8. Secció principal d'analítiques

La secció d'analítiques és el nucli interpretatiu del dashboard. Totes les visualitzacions es construeixen a partir de dades agregades al backend i es poden filtrar per dates, participant i escenari. Això significa que les gràfiques no reflecteixen necessàriament el conjunt complet del projecte, sinó el subconjunt de dades seleccionat a cada moment.

Les analítiques implementades es poden agrupar en tres blocs: rendiment, dinàmica de resposta i context interpretatiu.

## 9. Analítiques de rendiment

### 9.1 Precisió global

La precisió global es presenta com a part del resum general i resumeix el percentatge d'encerts sobre el total de trials. Es tracta de la mètrica més directa per descriure el comportament general de la mostra.

No obstant això, aquesta mètrica, per si sola, resulta insuficient per entendre el fenomen complet. És per això que el dashboard la complementa amb mesures més desagregades.

### 9.2 Precisió per emoció

La gràfica de precisió per emoció calcula, per a cada emoció real de la imatge, la proporció de respostes correctes. Aquesta visualització mesura quines emocions són percebudes amb més facilitat i quines generen més dificultat.

Metodològicament, aquesta anàlisi és important perquè permet descompondre el rendiment global segons categoria emocional. En lloc de limitar-se a afirmar que la mostra encerta més o menys, permet respondre si el sistema és igualment eficaç per a totes les emocions.

### 9.3 Matriu de confusió

La matriu de confusió encreua l'emoció real de la imatge amb l'emoció seleccionada pel participant. La seva aportació principal és que fa visible l'estructura de l'error.

En conseqüència, aquesta gràfica no només informa de quantes vegades es falla, sinó també de com es falla. És una eina especialment valuosa per detectar confusions sistemàtiques entre categories emocionals i per interpretar la proximitat perceptiva entre determinades expressions.

### 9.4 Comparativa per escenari

La comparativa per escenari agrupa les dades segons l'entorn de realitat virtual en què s'ha desenvolupat la sessió i calcula, per a cadascun, el nombre de sessions, el nombre de trials i la precisió mitjana.

La seva finalitat és explorar si el context immersiu pot influir en el rendiment del participant. Això és especialment rellevant per al TFG, ja que l'entorn virtual no és un simple contenidor visual, sinó una variable potencialment significativa dins del disseny experimental.

## 10. Analítiques de dinàmica de resposta

### 10.1 Temps de reacció

La gràfica de temps de reacció representa la mediana (`p50`) i el percentil 90 (`p90`) dels temps de resposta per emoció. Aquesta elecció és metodològicament adequada perquè els temps de reacció solen presentar distribucions asimètriques, en les quals la mitjana pot distorsionar la interpretació.

La mediana informa sobre la resposta típica, mentre que el percentil 90 permet observar els casos més lents. Aquesta combinació ajuda a distingir entre emocions reconegudes de manera immediata i emocions que impliquen major dubte o càrrega cognitiva.

### 10.2 Vacil·lació

La mètrica de vacil·lació defineix un trial com a vacil·lant quan el temps de reacció supera el màxim entre 2000 mil·lisegons i el percentil 75 del conjunt filtrat. A partir d'aquesta definició, el sistema calcula:

- el nombre de trials vacil·lants;
- el nombre total de trials;
- la taxa global de vacil·lació.

Aquesta mètrica és rellevant perquè complementa la precisió. Un participant pot encertar la resposta i, tanmateix, haver trigat molt més del que seria esperable. En aquest sentit, la vacil·lació aporta una lectura més fina de la dificultat percebuda.

### 10.3 Concordança amb `face tracking`

El dashboard incorpora una analítica exploratòria basada en les dades de seguiment facial. Aquesta anàlisi agrupa les respostes en correctes i incorrectes i calcula la magnitud mitjana dels valors numèrics presents al camp `face_tracking_json`.

La seva interpretació s'ha de fer amb prudència. No es tracta encara d'un model detallat d'unitats d'acció ni d'una anàlisi fisiològica formal, sinó d'una exploració inicial per observar si hi ha diferències agregades entre els patrons facials associats a respostes correctes i incorrectes.

## 11. Context i interpretació

### 11.1 Comparació amb la literatura

El dashboard inclou una comparació orientativa entre la precisió observada a l'estudi i determinades referències de la literatura clàssica sobre reconeixement d'emocions. Aquesta funcionalitat té una funció interpretativa, no validatòria.

La seva importància resideix en el fet que situa el resultat del projecte dins d'un marc conegut, però sense assumir equivalència metodològica entre una tasca en realitat virtual i els paradigmes tradicionals basats en fotografies estandarditzades.

### 11.2 Qüestionari com a informació de context

El qüestionari previ continua formant part del sistema, però actualment no es transforma en analítiques agregades específiques al dashboard. El seu paper és principalment contextual i qualitatiu.

Això implica que la seva utilitat actual es concentra en dos espais:

- la consulta detallada d'una sessió concreta;
- l'exportació del dataset per a anàlisi posterior si es considera necessari.

## 12. Vistes de detall per sessió

Més enllà de les visualitzacions agregades, el dashboard incorpora una vista detallada per sessió que permet consultar:

- el qüestionari concret associat;
- el conjunt de trials;
- els camps de `face tracking` registrats.

Aquesta funcionalitat és especialment útil per a inspecció qualitativa, verificació de coherència i anàlisi de casos singulars.

## 13. Limitacions de la capa analítica

Tot i la utilitat del dashboard, cal assenyalar-ne diverses limitacions:

- les analítiques són principalment descriptives i exploratòries;
- no s'implementen proves de significació estadística;
- no hi ha regressions ni models predictius;
- l'explotació de la trajectòria de mà encara no forma part de les gràfiques principals;
- l'anàlisi de `face tracking` és inicial i no exhaustiva;
- el qüestionari no genera actualment una capa pròpia d'analítica agregada.

Aquestes limitacions no invaliden la utilitat del dashboard, però sí que en defineixen l'abast metodològic.

## 14. Conclusió

El dashboard del projecte no s'ha de considerar un simple panell de monitoratge, sinó una eina d'explotació analítica orientada a la recerca. La seva aportació principal és convertir el dataset experimental en una representació estructurada, navegable i interpretable. Mitjançant la combinació de mètriques de rendiment, dinàmica temporal i context experimental, el sistema facilita una lectura més rica del comportament dels participants i contribueix a formular hipòtesis útils per al desenvolupament del TFG.
