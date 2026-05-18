export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type?: string;
}

export interface ParticipantOut {
  id: string;
  codi: string;
  edat: number | null;
  genere: string | null;
  origen: string | null;
  pais: string | null;
  ciutat: string | null;
  ambit: string | null;
  estudis: string | null;
  exp_vr: string | null;
  exp_vr_hores: number | null;
  ma_dominant: string | null;
  correccio_visual: string | null;
  mareig_vr: string | null;
  creat_a: string;
}

export interface ParticipantListResponse {
  total: number;
  skip: number;
  limit: number;
  items: ParticipantOut[];
}

export interface TrialImageOut {
  imatge_id: string;
  emocio: string;
  url: string;
}

export interface ParticipantInitialRegisterPayload {
  codi: string;
  session_id?: string | null;
  scenario?: string;
  notes?: string | null;
}

export interface ParticipantInitialRegisterResponse {
  participant: ParticipantOut;
  session_id: string;
  imatges: TrialImageOut[];
}

export type ParticipantUpdatePayload = Partial<
  Pick<
    ParticipantOut,
    | "codi"
    | "edat"
    | "genere"
    | "pais"
    | "ciutat"
    | "ambit"
    | "estudis"
    | "exp_vr"
    | "ma_dominant"
    | "correccio_visual"
    | "mareig_vr"
  >
>;

export interface SessionOut {
  id: string;
  participant_id: string;
  scenario: string;
  status: string;
  inici_a: string;
  fi_a: string | null;
  notes: string | null;
  n_respostes: number;
}

export interface SessionListResponse {
  total: number;
  skip: number;
  limit: number;
  items: SessionOut[];
}

export interface SessionDetailOut {
  id: string;
  participant_id: string;
  scenario: string;
  status: string;
  inici_a: string;
  fi_a: string | null;
  notes: string | null;
  ordre_imatges: string[];
}

export interface ImageOut {
  id: string;
  codi: string;
  emocio: string;
  tipus: string;
  identitat: string | null;
  ruta_fitxer: string;
  activa: boolean;
}

export interface ImageListResponse {
  total: number;
  skip: number;
  limit: number;
  items: ImageOut[];
}

export interface ImageStatsOut {
  total: number;
  active: number;
  inactive: number;
  by_emotion: { emocio?: string; count?: number; n?: number }[];
}

export interface QuestionnaireOut {
  id: string;
  session_id: string;
  responses: Record<string, unknown>;
  creat_a: string;
}

export interface QuestionnaireAggregate {
  total_questionnaires: number;
  meta: { note?: string };
}

export interface QuestionnaireOptionDefinition {
  label: string;
  value: string;
  numeric_value: number | null;
  ordre: number;
}

export interface QuestionnaireQuestionDefinition {
  id: string;
  field: string;
  title: string;
  ordre: number;
  options: QuestionnaireOptionDefinition[];
}

export interface QuestionnaireDefinition {
  id: string;
  questionnaire_id: string;
  title: string;
  version: string;
  scenario: string;
  mode: string;
  is_active: boolean;
  questions: QuestionnaireQuestionDefinition[];
  created_at: string;
  updated_at: string;
}

export type QuestionnaireDefinitionPayload = Omit<
  QuestionnaireDefinition,
  "id" | "created_at" | "updated_at"
>;

export interface QuestionnaireDefinitionListResponse {
  total: number;
  skip: number;
  limit: number;
  items: QuestionnaireDefinition[];
}

export interface AnalyticsMetaFilter {
  date_from: string | null;
  date_to: string | null;
  scenario: string | null;
  participant_id: string | null;
}

export interface AnalyticsMeta {
  filters: AnalyticsMetaFilter | null;
  [key: string]: unknown;
}

export interface OverviewOut {
  participants: number;
  sessions: number;
  trials: number;
  mean_accuracy: number;
  mean_rt_ms: number;
  meta: AnalyticsMeta;
}

export interface ByEmotionItem {
  ground_truth: string;
  trials: number;
  accuracy: number;
  mean_rt_ms: number | null;
}

export interface ByEmotionOut {
  items: ByEmotionItem[];
  meta: AnalyticsMeta;
}

export interface ConfusionCell {
  ground_truth: string;
  predicted: string;
  count: number;
}

export interface ConfusionMatrixOut {
  cells: ConfusionCell[];
  meta: AnalyticsMeta;
}

export interface ReactionTimeRow {
  ground_truth: string;
  n: number;
  p50_ms: number | null;
  p90_ms: number | null;
}

export interface ReactionTimesOut {
  by_ground_truth_emotion: ReactionTimeRow[];
  meta: AnalyticsMeta;
}

export interface HesitationOut {
  hesitant_trials: number;
  total_trials: number;
  hesitation_rate: number;
  meta: AnalyticsMeta & { definition?: string };
}

export interface VsLiteratureOut {
  study_mean_accuracy: number;
  literature: Record<
    string,
    {
      task?: string;
      reported_accuracy_range?: number[];
      notes?: string;
    }
  >;
  meta: AnalyticsMeta;
}

export interface ByScenarioItem {
  scenario?: string;
  escenari?: string;
  sessions: number;
  trials: number;
  accuracy: number | null;
}

export interface ByScenarioOut {
  items: ByScenarioItem[];
  meta: AnalyticsMeta;
}

export interface FaceConcordanceRow {
  is_correct?: boolean;
  encert?: boolean;
  mean_au_magnitude: number | null;
  n_values: number;
}

export interface FaceConcordanceOut {
  by_correctness: FaceConcordanceRow[];
  by_encert?: FaceConcordanceRow[];
  meta: AnalyticsMeta;
}

export interface ComparisonValue {
  value: string;
  sessions: number;
  participants: number;
  trials: number;
  accuracy: number | null;
  mean_rt_ms: number | null;
  mean_numeric?: number | null;
}

export interface QuestionnaireQuestionComparison {
  key: string;
  label: string;
  values: ComparisonValue[];
}

export interface QuestionnaireComparisonGroup {
  key: string;
  questionnaire_id: string | null;
  version: string | null;
  scenario: string | null;
  mode: string | null;
  title: string | null;
  sessions: number;
  participants: number;
  questions: QuestionnaireQuestionComparison[];
}

export interface RegistrationComparisonGroup {
  field: string;
  label: string;
  values: ComparisonValue[];
}

export interface QuestionnaireRegistrationOut {
  questionnaire_groups: QuestionnaireComparisonGroup[];
  registration_groups: RegistrationComparisonGroup[];
  meta: AnalyticsMeta & {
    questionnaire_grouping?: string;
    registration_grouping?: string;
  };
}

export interface FaceTrackingTrial {
  trial_order: number;
  ordre?: number;
  image_id: string;
  imatge_id?: string;
  is_correct: boolean;
  encert?: boolean;
  face_tracking_json: Record<string, unknown> | null;
  reaction_time_ms: number | null;
  temps_reaccio_ms?: number | null;
}

export interface FaceTrackingBySessionOut {
  session_id: string;
  trials: FaceTrackingTrial[];
}
