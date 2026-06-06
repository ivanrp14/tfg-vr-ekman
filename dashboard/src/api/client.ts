import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "../utils/tokens";
import type {
  ApiErrorBody,
  ByEmotionOut,
  ByScenarioOut,
  ConfusionMatrixOut,
  CrossScenarioRepeatsOut,
  FaceConcordanceOut,
  FaceTrackingBySessionOut,
  FormDefinition,
  FormDefinitionListResponse,
  FormDefinitionPayload,
  HesitationOut,
  ImageListResponse,
  ImageOut,
  ImageStatsOut,
  LearningCurveOut,
  OverviewOut,
  ParticipantSegmentsOut,
  ParticipantInitialRegisterPayload,
  ParticipantInitialRegisterResponse,
  ParticipantListResponse,
  ParticipantOut,
  ParticipantUpdatePayload,
  QuestionnaireAggregate,
  QuestionnaireDefinition,
  QuestionnaireDefinitionListResponse,
  QuestionnaireDefinitionPayload,
  QuestionnaireRegistrationOut,
  QuestionnaireOut,
  ReactionTimesOut,
  ScenarioComparisonOut,
  SessionOut,
  SessionDetailOut,
  SessionListResponse,
  TokenPair,
  ValenceDistributionOut,
  VsLiteratureOut,
} from "../types/api";

export function getApiBase(): string {
  return import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "";
}

function resolveUrl(path: string): string {
  const base = getApiBase();
  if (base) {
    return `${base}${path.startsWith("/") ? path : `/${path}`}`;
  }
  return path;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function parseResponseError(res: Response): Promise<ApiError> {
  const text = await res.text();
  try {
    const j = JSON.parse(text) as ApiErrorBody;
    if (j?.error?.code) {
      return new ApiError(res.status, j.error.code, j.error.message, j.error.details);
    }
  } catch {
    /* not JSON */
  }
  return new ApiError(res.status, "HTTP_ERROR", text || res.statusText);
}

async function refreshAccess(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;
  const r = await fetch(resolveUrl("/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: rt }),
  });
  if (!r.ok) {
    clearTokens();
    return null;
  }
  const data = (await r.json()) as TokenPair;
  setTokens(data.access_token, data.refresh_token);
  return data.access_token;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = resolveUrl(path);
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await fetch(url, { ...init, headers });

  const isAuthPath = path.startsWith("/auth/");
  if (res.status === 401 && !isAuthPath) {
    const newTok = await refreshAccess();
    if (newTok) {
      const h2 = new Headers(init.headers);
      h2.set("Authorization", `Bearer ${newTok}`);
      res = await fetch(url, { ...init, headers: h2 });
    }
  }
  return res;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, init);
  if (!res.ok) {
    throw await parseResponseError(res);
  }
  return (await res.json()) as T;
}

export async function downloadBlob(path: string, filename: string): Promise<void> {
  const res = await apiFetch(path);
  if (!res.ok) {
    throw await parseResponseError(res);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadFullJson(): Promise<void> {
  const data = await apiJson<unknown>("/export/full.json");
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "export-full.json";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ——— Resources ——— */

export const participantsApi = {
  list: (q: string) => apiJson<ParticipantListResponse>(`/participants${q}`),
  get: (id: string) => apiJson<ParticipantOut>(`/participants/${id}`),
  createInitialRegister: (body: ParticipantInitialRegisterPayload) =>
    apiJson<ParticipantInitialRegisterResponse>("/participants/initial-register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  getByCode: (codi: string) =>
    apiJson<ParticipantOut>(`/participants/by-code/${encodeURIComponent(codi)}`),
  sessions: (id: string) => apiJson<SessionOut[]>(`/participants/${id}/sessions`),
  update: (id: string, body: ParticipantUpdatePayload) =>
    apiJson<ParticipantOut>(`/participants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
};

export const sessionsApi = {
  list: (q: string) => apiJson<SessionListResponse>(`/sessions${q}`),
  get: (id: string) => apiJson<SessionDetailOut>(`/sessions/${id}`),
};

export const imagesApi = {
  list: (q: string) => apiJson<ImageListResponse>(`/images${q}`),
  stats: () => apiJson<ImageStatsOut>("/images/stats"),
  create: (body: FormData) =>
    apiJson<ImageOut>("/images", {
      method: "POST",
      body,
    }),
  patchActive: (id: string, active: boolean) =>
    apiJson<ImageOut>(`/images/${id}/active`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    }),
};

export const questionnaireApi = {
  getForSession: (sessionId: string) =>
    apiJson<QuestionnaireOut>(`/sessions/${sessionId}/questionnaire`),
  aggregate: () => apiJson<QuestionnaireAggregate>("/questionnaires/aggregate"),
  listDefinitions: (q = "") => apiJson<QuestionnaireDefinitionListResponse>(`/questionnaires${q}`),
  createDefinition: (body: QuestionnaireDefinitionPayload) =>
    apiJson<QuestionnaireDefinition>("/questionnaires", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  updateDefinition: (id: string, body: QuestionnaireDefinitionPayload) =>
    apiJson<QuestionnaireDefinition>(`/questionnaires/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  activateDefinition: (id: string) =>
    apiJson<QuestionnaireDefinition>(`/questionnaires/${id}/activate`, {
      method: "POST",
    }),
};

export const formsApi = {
  listDefinitions: (q = "") => apiJson<FormDefinitionListResponse>(`/forms${q}`),
  createDefinition: (body: FormDefinitionPayload) =>
    apiJson<FormDefinition>("/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  updateDefinition: (id: string, body: FormDefinitionPayload) =>
    apiJson<FormDefinition>(`/forms/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  activateDefinition: (id: string) =>
    apiJson<FormDefinition>(`/forms/${id}/activate`, {
      method: "POST",
    }),
};

export const analyticsApi = {
  overview: (q: string) => apiJson<OverviewOut>(`/analytics/overview${q}`),
  byEmotion: (q: string) => apiJson<ByEmotionOut>(`/analytics/by-emotion${q}`),
  valenceDistribution: (q: string) =>
    apiJson<ValenceDistributionOut>(`/analytics/valence-distribution${q}`),
  confusion: (q: string) => apiJson<ConfusionMatrixOut>(`/analytics/confusion-matrix${q}`),
  reactionTimes: (q: string) => apiJson<ReactionTimesOut>(`/analytics/reaction-times${q}`),
  hesitation: (q: string) => apiJson<HesitationOut>(`/analytics/hesitation${q}`),
  learningCurve: (q: string) => apiJson<LearningCurveOut>(`/analytics/learning-curve${q}`),
  scenarioComparison: (q: string) =>
    apiJson<ScenarioComparisonOut>(`/analytics/scenario-comparison${q}`),
  participantSegments: (q: string) =>
    apiJson<ParticipantSegmentsOut>(`/analytics/participant-segments${q}`),
  vsLiterature: (q: string) => apiJson<VsLiteratureOut>(`/analytics/vs-literature${q}`),
  byScenario: (q: string) => apiJson<ByScenarioOut>(`/analytics/by-scenario${q}`),
  questionnaireRegistration: (q: string) =>
    apiJson<QuestionnaireRegistrationOut>(`/analytics/questionnaire-registration${q}`),
  faceConcordance: (q: string) =>
    apiJson<FaceConcordanceOut>(`/analytics/face-tracking/concordance${q}`),
  faceBySession: (sessionId: string) =>
    apiJson<FaceTrackingBySessionOut>(`/analytics/face-tracking/by-session/${sessionId}`),
  crossScenarioRepeats: (q: string) =>
    apiJson<CrossScenarioRepeatsOut>(`/analytics/cross-scenario-repeats${q}`),
};

export const exportApi = {
  responsesCsv: (q: string) => downloadBlob(`/export/responses.csv${q}`, "responses.csv"),
  sessionsCsv: (q: string) => downloadBlob(`/export/sessions.csv${q}`, "sessions.csv"),
  questionnairesCsv: (q: string) => downloadBlob(`/export/questionnaires.csv${q}`, "questionnaires.csv"),
  faceTrackingCsv: (q: string) => downloadBlob(`/export/face-tracking.csv${q}`, "face-tracking.csv"),
  fullJson: () => downloadFullJson(),
};

export type ScenarioOrderMode = "random" | "balanced" | "fixed";

export type ScenarioOrderSettings = {
  scenario_order_mode: ScenarioOrderMode;
  scenario_order_fixed_header: string | null;
  valid_headers: string[];
};

export type ScenarioSettingsItem = {
  escenari: string;
  max_imatges_repetides: number;
};

export const settingsApi = {
  getScenarioOrder: () => apiJson<ScenarioOrderSettings>("/settings/scenario-order"),
  putScenarioOrder: (body: { scenario_order_mode: ScenarioOrderMode; scenario_order_fixed_header?: string | null }) =>
    apiJson<ScenarioOrderSettings>("/settings/scenario-order", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  listScenarioSettings: () => apiJson<ScenarioSettingsItem[]>("/settings/scenario-settings"),
  putScenarioSetting: (escenari: string, max_imatges_repetides: number) =>
    apiJson<ScenarioSettingsItem>(`/settings/scenario-settings/${escenari}`, {
      method: "PUT",
      body: JSON.stringify({ max_imatges_repetides }),
    }),
};

export const withinRepeatsApi = {
  get: (q: string) => apiJson<unknown>(`/analytics/within-scenario-repeats${q}`),
};
