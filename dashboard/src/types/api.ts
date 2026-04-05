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
  exp_vr: string | null;
  exp_vr_hores: number | null;
  creat_a: string;
}

export interface ParticipantListResponse {
  total: number;
  skip: number;
  limit: number;
  items: ParticipantOut[];
}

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
  with_nivell_ansietat: number;
  mean_nivell_ansietat: number | null;
  meta: { note?: string };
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
  escenari: string;
  sessions: number;
  trials: number;
  accuracy: number | null;
}

export interface ByScenarioOut {
  items: ByScenarioItem[];
  meta: AnalyticsMeta;
}

export interface ScenarioQuestionnaireItem {
  escenari: string;
  mean_ansietat: number | null;
  n: number;
}

export interface ScenarioQuestionnaireOut {
  items: ScenarioQuestionnaireItem[];
  meta: AnalyticsMeta;
}

export interface QuestionnaireVsResultsRow {
  session_id: string;
  escenari: string;
  ansietat: number | null;
  session_accuracy: number | null;
}

export interface QuestionnaireVsResultsOut {
  sessions: QuestionnaireVsResultsRow[];
  meta: AnalyticsMeta;
}

export interface QuestionnaireDistributionBucket {
  bucket: number;
  count: number;
}

export interface QuestionnaireDistributionOut {
  histogram_ansietat_0_10: QuestionnaireDistributionBucket[];
  meta: AnalyticsMeta;
}

export interface FaceConcordanceRow {
  encert: boolean;
  mean_au_magnitude: number | null;
  n_values: number;
}

export interface FaceConcordanceOut {
  by_encert: FaceConcordanceRow[];
  meta: AnalyticsMeta;
}

export interface FaceTrackingTrial {
  ordre: number;
  imatge_id: string;
  encert: boolean;
  face_tracking_json: Record<string, unknown> | null;
  temps_reaccio_ms: number | null;
}

export interface FaceTrackingBySessionOut {
  session_id: string;
  trials: FaceTrackingTrial[];
}
