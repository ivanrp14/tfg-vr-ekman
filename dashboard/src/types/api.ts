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
  code: string;
  age: number | null;
  gender: string | null;
  origin: string | null;
  country: string | null;
  city: string | null;
  area: string | null;
  education: string | null;
  exp_vr: string | null;
  vr_hours: number | null;
  dominant_hand: string | null;
  visual_correction: string | null;
  vr_sickness: string | null;
  created_at: string;
}

export interface ParticipantListResponse {
  total: number;
  skip: number;
  limit: number;
  items: ParticipantOut[];
}

export interface ParticipantWebCreatePayload {
  header?: string | null;
}

export interface ParticipantWebCreateResponse {
  participant: ParticipantOut;
  participant_id: string;
  code: string;
  header: string;
  order: string[];
  mapping: Record<string, string>;
}

export type ParticipantUpdatePayload = Partial<
  Pick<
    ParticipantOut,
    | "code"
    | "age"
    | "gender"
    | "country"
    | "city"
    | "area"
    | "education"
    | "exp_vr"
    | "dominant_hand"
    | "visual_correction"
    | "vr_sickness"
  >
>;

export interface SessionOut {
  id: string;
  participant_id: string;
  scenario: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  n_responses: number;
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
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  image_order: string[];
}

export interface ImageOut {
  id: string;
  code: string;
  emotion: string;
  kind: string;
  identity: string | null;
  file_path: string;
  active: boolean;
}

export interface ImageListResponse {
  total: number;
  skip: number;
  limit: number;
  items: ImageOut[];
}

export interface ImageEmotionStat {
  emotion?: string;
  /** Total image count for this emotion (field name varies by endpoint version). */
  count?: number;
  n?: number;
}

export interface ImageStatsOut {
  total: number;
  active: number;
  inactive: number;
  by_emotion: ImageEmotionStat[];
}

export interface FormResponseOut {
  id: string;
  session_id: string;
  responses: Record<string, unknown>;
  created_at: string;
  inherited_from_session_id?: string | null;
}

export interface FormResponseAggregate {
  total_form_responses: number;
  meta: { note?: string };
}

export type FormFieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "boolean"
  | "likert_1_7"
  | "hidden"
  | "number_pair"
  | "word_list"
  | "numeric_scale";

export interface FormOptionDefinition {
  label: string;
  value: string;
  order: number;
}

export interface FormFieldDefinition {
  field: string;
  label: string;
  type: FormFieldType;
  order: number;
  required: boolean;
  options: FormOptionDefinition[];
  config?: Record<string, unknown> | null;
}

export interface FormDefinition {
  id: string;
  name: string;
  title: string;
  version: string;
  lang: string;
  description?: string | null;
  moment?: string | null;
  is_active: boolean;
  fields: FormFieldDefinition[];
  created_at: string;
  updated_at: string;
}

export type FormDefinitionPayload = Omit<FormDefinition, "id" | "created_at" | "updated_at">;

export interface FormDefinitionListResponse {
  total: number;
  skip: number;
  limit: number;
  items: FormDefinition[];
}

export interface FormTranslationRequest {
  source: FormDefinitionPayload;
  target_langs?: string[];
  overwrite_existing?: boolean;
}

export interface FormTranslationResponse {
  source_lang: string;
  target_langs: string[];
  model: string;
  items: FormDefinition[];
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

export type ValenceBucket = "positive" | "neutral" | "negative";

export interface ValenceBucketStats {
  count: number;
  proportion: number;
}

export interface ValenceBlock {
  total_responses: number;
  total_ground_truth: number;
  response: Record<ValenceBucket, ValenceBucketStats>;
  ground_truth: Record<ValenceBucket, ValenceBucketStats>;
  bias: Record<ValenceBucket, number>;
}

export interface ValenceScenarioRow extends ValenceBlock {
  scenario: string;
}

export interface ValenceDistributionOut {
  global: ValenceBlock;
  by_scenario: ValenceScenarioRow[];
  meta: AnalyticsMeta & {
    mapping?: Record<string, ValenceBucket>;
    buckets?: ValenceBucket[];
    definition?: string;
  };
}

export interface ConfusionCell {
  ground_truth: string;
  predicted: string;
  count: number;
}

export interface ConfusionMatrixOut {
  emotions: string[];
  matrix: number[][];
  per_emotion_accuracy: Record<string, number>;
  total_trials: number;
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
  by_emotion?: HesitationByEmotion[];
  meta: AnalyticsMeta & { definition?: string };
}

export interface HesitationByEmotion {
  emotion: string;
  hesitation_rate: number;
  avg_rt_hesitant_ms: number | null;
  avg_rt_confident_ms: number | null;
  accuracy_hesitant: number | null;
  accuracy_confident: number | null;
  n: number;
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
  sessions: number;
  trials: number;
  accuracy: number | null;
}

export interface ByScenarioOut {
  items: ByScenarioItem[];
  meta: AnalyticsMeta;
}

export interface LearningCurvePoint {
  position: number;
  avg_accuracy: number;
  std_accuracy: number;
  avg_rt_ms: number;
  std_rt_ms: number;
  n: number;
  n_sessions: number;
}

export interface LearningCurveOut {
  by_trial_position: LearningCurvePoint[];
  meta: AnalyticsMeta;
}

export interface ScenarioComparisonItem {
  scenario: string;
  n_sessions: number;
  n_trials: number;
  avg_accuracy: number | null;
  std_accuracy: number | null;
  avg_rt_ms: number | null;
  std_rt_ms: number | null;
  per_emotion: Record<string, number>;
}

export interface AnovaResult {
  f_statistic: number;
  p_value: number;
  significant: boolean;
}

export interface ScenarioComparisonOut {
  scenarios: ScenarioComparisonItem[];
  statistical_tests: {
    anova_accuracy: AnovaResult | null;
    anova_rt: AnovaResult | null;
  };
  meta: AnalyticsMeta;
}

export interface ParticipantSegmentRow {
  group: string;
  avg_accuracy: number;
  avg_rt_ms?: number | null;
  n: number;
}

export interface VrExperienceSegmentRow extends ParticipantSegmentRow {
  exp_vr: boolean;
}

export interface ParticipantSegmentsOut {
  by_vr_experience: VrExperienceSegmentRow[];
  by_age_group: ParticipantSegmentRow[];
  meta: AnalyticsMeta;
}

export interface FaceConcordanceRow {
  is_correct?: boolean;
  mean_au_magnitude: number | null;
  n_values: number;
}

export interface FaceConcordanceOut {
  by_correctness: FaceConcordanceRow[];
  meta: AnalyticsMeta;
}

export interface ComparisonValue {
  value: string;
  label?: string;
  sessions: number;
  participants: number;
  responses: number;
  timed_responses: number;
  mean_response_time_ms: number | null;
  mean_numeric?: number | null;
}

export interface FormQuestionComparison {
  key: string;
  label: string;
  values: ComparisonValue[];
}

export interface FormComparisonGroup {
  key: string;
  form_name: string | null;
  version: string | null;
  scenario: string | null;
  moment: string | null;
  title: string | null;
  sessions: number;
  participants: number;
  questions: FormQuestionComparison[];
}

export interface FormAnalyticsOut {
  form_groups: FormComparisonGroup[];
  meta: AnalyticsMeta & {
    form_grouping?: string;
    timing?: string;
  };
}

export interface FaceTrackingTrial {
  trial_order: number;
  image_id: string;
  is_correct: boolean;
  face_tracking_json: Record<string, unknown> | null;
  reaction_time_ms: number | null;
}

export interface FaceTrackingBySessionOut {
  session_id: string;
  trials: FaceTrackingTrial[];
}

// Settings types

export type ScenarioOrderMode = "random" | "balanced" | "fixed";

export interface ScenarioOrderSettings {
  scenario_order_mode: ScenarioOrderMode;
  scenario_order_fixed_header: string | null;
  valid_headers: string[];
}

export interface ScenarioSettingsItem {
  scenario: string;
  max_repeated_images: number;
}

// Within-scenario repeat analytics

export interface WithinScenarioRepeatRow {
  scenario?: string;
  real_emotion?: string;
  n_pairs: number;
  consistency_rate: number;
  accuracy_1st: number;
  accuracy_2nd: number;
  median_rt_1st_ms: number;
  median_rt_2nd_ms: number;
}

export interface WithinScenarioRepeatsOut {
  total_repeat_pairs: number;
  overall_consistency_rate: number | null;
  by_scenario: WithinScenarioRepeatRow[];
  by_emotion: WithinScenarioRepeatRow[];
  meta?: AnalyticsMeta;
}

export interface CrossScenarioTrial {
  session_id: string;
  scenario: string;
  started_at: string | null;
  trial_order: number | null;
  is_correct: boolean;
  response_emotion: string;
  reaction_time_ms: number | null;
}

export interface CrossScenarioPair {
  participant_id: string;
  participant_code: string;
  image_id: string;
  image_code: string;
  ground_truth: string;
  trials: CrossScenarioTrial[];
  same_response_emotion: boolean;
  same_correctness: boolean;
  n_scenarios: number;
  n_appearances: number;
}

export interface CrossScenarioSummary {
  pairs: number;
  participants: number;
  images: number;
  consistency_rate: number;
  accuracy_flip_rate: number;
}

export interface CrossScenarioByEmotion {
  emotion: string;
  pairs: number;
  consistency_rate: number;
  accuracy_flip_rate: number;
}

export interface CrossScenarioByPair {
  scenario_a: string;
  scenario_b: string;
  pairs: number;
  consistency_rate: number;
  accuracy_flip_rate: number;
}

export interface CrossScenarioRepeatsOut {
  summary: CrossScenarioSummary;
  by_emotion: CrossScenarioByEmotion[];
  by_scenario_pair: CrossScenarioByPair[];
  pairs: CrossScenarioPair[];
  meta: AnalyticsMeta & { definition?: string; note?: string };
}
