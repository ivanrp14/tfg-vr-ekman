# EmotionVrExperiment (Unity 6, Meta Quest 3 Pro)

Copia aquesta carpeta sota `Assets/` del teu projecte Unity 6 (per exemple `Assets/EmotionVrExperiment/`).

## Estructura (pla TFG)

- `ApiConfig.cs` — URL base + token fix `X-Unity-Token`
- `Scripts/Api/SessionApiClient.cs` — client HTTP (UnityWebRequest)
- `Scripts/Experiment/SessionFlow.cs` — estats: participant → sessió → qüestionari → trials (buffer) → bulk → PATCH estat
- `Scripts/Tracking/` — `IHandTrajectorySampler`, `IFaceTrackingProvider` + implementacions amb `TODO(Meta SDK)`
- `Scripts/UI/` — ponts mínims de qüestionari i selecció d’emoció

## XR

Instal·la els paquets Meta/Oculus i Hand/Face tracking segons la documentació actual; substitueix els stubs per dades reals al dispositiu.
