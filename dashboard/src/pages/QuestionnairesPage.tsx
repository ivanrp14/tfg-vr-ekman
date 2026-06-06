import { useEffect, useState, type FormEvent } from "react";
import { ApiError, questionnaireApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { SelectField, TextInput } from "../components/ui/Field";
import { LanguageSelector } from "../components/ui/LanguageSelector";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { useTranslation } from "react-i18next";

type PageLanguage = "ca" | "es" | "en";
import type {
  QuestionnaireDefinition,
  QuestionnaireDefinitionPayload,
  QuestionnaireOptionDefinition,
  QuestionnaireQuestionDefinition,
} from "../types/api";
import { formatDateTime } from "../utils/format";

type QuestionnaireCopy = {
  defaultTitle: string;
  defaultArousal: string;
  defaultValence: string;
  newQuestionnaire: string;
  pageDescription: string;
  pageTitle: string;
  languageLabel: string;
  versionsTitle: string;
  versionsSubtitle: string;
  emptyTitle: string;
  emptyHint: string;
  active: string;
  questionsCount: (count: number) => string;
  edit: string;
  activate: string;
  activating: string;
  editTitle: string;
  newTitle: string;
  editorSubtitle: string;
  activeCheckbox: string;
  titleLabel: string;
  identifierLabel: string;
  versionLabel: string;
  scenarioLabel: string;
  scenarioLabels: Record<string, string>;
  questionsTitle: string;
  questionsHint: string;
  add: string;
  questionLabel: string;
  remove: string;
  buttonsTitle: string;
  optionButtonLabel: (index: number) => string;
  updated: string;
  created: string;
  activeMessage: (scenario: string, mode: string, id: string) => string;
  save: string;
  saving: string;
  clear: string;
};

const questionnaireCopy: Record<PageLanguage, QuestionnaireCopy> = {
  ca: {
    defaultTitle: "Qüestionari inicial VR",
    defaultArousal: "Nivell d'activació",
    defaultValence: "València emocional",
    newQuestionnaire: "Nou qüestionari",
    pageDescription:
      "Edita el qüestionari inicial amb una línia per pregunta i textos de resposta propis.",
    pageTitle: "Qüestionaris",
    languageLabel: "Idioma",
    versionsTitle: "Versions",
    versionsSubtitle: "Cada escenari i mode pot tenir una versió activa.",
    emptyTitle: "Sense qüestionaris",
    emptyHint: "Crea la primera versió des del formulari.",
    active: "actiu",
    questionsCount: (count) => `${count} ${count === 1 ? "pregunta" : "preguntes"}`,
    edit: "Editar",
    activate: "Activar",
    activating: "Activant...",
    editTitle: "Editar qüestionari",
    newTitle: "Nou qüestionari",
    editorSubtitle: "Cada pregunta pot tenir els seus propis textos als cinc botons.",
    activeCheckbox: "Actiu",
    titleLabel: "Títol",
    identifierLabel: "Identificador",
    versionLabel: "Versió",
    scenarioLabel: "Escenari",
    scenarioLabels: {
      museu: "Museu",
      museum: "Museu",
      tensio: "Tensió",
      tension: "Tensió",
      relaxat: "Relaxat",
      relaxed: "Relaxat",
      ui: "UI (sense VR)",
    },
    questionsTitle: "Preguntes",
    questionsHint: "Escriu el text de cada pregunta i els textos dels seus botons.",
    add: "Afegir",
    questionLabel: "Pregunta",
    remove: "Treure",
    buttonsTitle: "Botons d'aquesta pregunta",
    optionButtonLabel: (index) => `Botó ${index + 1}`,
    updated: "Qüestionari actualitzat.",
    created: "Qüestionari creat.",
    activeMessage: (scenario, mode, id) => `Actiu per a ${scenario}/${mode}: ${id}.`,
    save: "Guardar",
    saving: "Guardant...",
    clear: "Netejar",
  },
  es: {
    defaultTitle: "Cuestionario inicial VR",
    defaultArousal: "Nivel de activación",
    defaultValence: "Valencia emocional",
    newQuestionnaire: "Nuevo cuestionario",
    pageDescription:
      "Edita el cuestionario inicial con una línea por pregunta y textos de respuesta propios.",
    pageTitle: "Cuestionarios",
    languageLabel: "Idioma",
    versionsTitle: "Versiones",
    versionsSubtitle: "Cada escenario y modo puede tener una versión activa.",
    emptyTitle: "Sin cuestionarios",
    emptyHint: "Crea la primera versión desde el formulario.",
    active: "activo",
    questionsCount: (count) => `${count} ${count === 1 ? "pregunta" : "preguntas"}`,
    edit: "Editar",
    activate: "Activar",
    activating: "Activando...",
    editTitle: "Editar cuestionario",
    newTitle: "Nuevo cuestionario",
    editorSubtitle: "Cada pregunta puede tener sus propios textos en los cinco botones.",
    activeCheckbox: "Activo",
    titleLabel: "Título",
    identifierLabel: "Identificador",
    versionLabel: "Versión",
    scenarioLabel: "Escenario",
    scenarioLabels: {
      museu: "Museo",
      museum: "Museo",
      tensio: "Tensión",
      tension: "Tensión",
      relaxat: "Relajado",
      relaxed: "Relajado",
      ui: "UI (sin VR)",
    },
    questionsTitle: "Preguntas",
    questionsHint: "Escribe el texto de cada pregunta y los textos de sus botones.",
    add: "Añadir",
    questionLabel: "Pregunta",
    remove: "Quitar",
    buttonsTitle: "Botones de esta pregunta",
    optionButtonLabel: (index) => `Botón ${index + 1}`,
    updated: "Cuestionario actualizado.",
    created: "Cuestionario creado.",
    activeMessage: (scenario, mode, id) => `Activo para ${scenario}/${mode}: ${id}.`,
    save: "Guardar",
    saving: "Guardando...",
    clear: "Limpiar",
  },
  en: {
    defaultTitle: "Initial VR questionnaire",
    defaultArousal: "Activation level",
    defaultValence: "Emotional valence",
    newQuestionnaire: "New questionnaire",
    pageDescription:
      "Edit the initial questionnaire with one row per question and custom response labels.",
    pageTitle: "Questionnaires",
    languageLabel: "Language",
    versionsTitle: "Versions",
    versionsSubtitle: "Each scenario and mode can have one active version.",
    emptyTitle: "No questionnaires",
    emptyHint: "Create the first version from the form.",
    active: "active",
    questionsCount: (count) => `${count} ${count === 1 ? "question" : "questions"}`,
    edit: "Edit",
    activate: "Activate",
    activating: "Activating...",
    editTitle: "Edit questionnaire",
    newTitle: "New questionnaire",
    editorSubtitle: "Each question can have its own labels for the five buttons.",
    activeCheckbox: "Active",
    titleLabel: "Title",
    identifierLabel: "Identifier",
    versionLabel: "Version",
    scenarioLabel: "Scenario",
    scenarioLabels: {
      museu: "Museum",
      museum: "Museum",
      tensio: "Tension",
      tension: "Tension",
      relaxat: "Relaxed",
      relaxed: "Relaxed",
      ui: "UI (no VR)",
    },
    questionsTitle: "Questions",
    questionsHint: "Write each question text and the labels for its buttons.",
    add: "Add",
    questionLabel: "Question",
    remove: "Remove",
    buttonsTitle: "Buttons for this question",
    optionButtonLabel: (index) => `Button ${index + 1}`,
    updated: "Questionnaire updated.",
    created: "Questionnaire created.",
    activeMessage: (scenario, mode, id) => `Active for ${scenario}/${mode}: ${id}.`,
    save: "Save",
    saving: "Saving...",
    clear: "Clear",
  },
};

function makeLikertOptions(
  labels: string[] = ["1", "2", "3", "4", "5"],
): QuestionnaireOptionDefinition[] {
  return [1, 2, 3, 4, 5].map((value) => ({
    label: labels[value - 1]?.trim() || String(value),
    value: String(value),
    numeric_value: value,
    ordre: value,
  }));
}

function makeQuestion(
  order: number,
  title = "",
  options: QuestionnaireOptionDefinition[] = makeLikertOptions(),
): QuestionnaireQuestionDefinition {
  return {
    id: `pregunta_${order}`,
    field: `pregunta_${order}`,
    title,
    ordre: order,
    options: options.map((option) => ({ ...option })),
  };
}

function makeDefaultQuestionnaire(language: PageLanguage): QuestionnaireDefinitionPayload {
  const copy = questionnaireCopy[language];
  return {
    questionnaire_id: "baseline-vr",
    title: copy.defaultTitle,
    version: "1",
    scenario: "museu",
    mode: "vr",
    is_active: true,
    questions: [
      makeQuestion(1, copy.defaultArousal),
      makeQuestion(2, copy.defaultValence),
    ],
  };
}

function payloadFromDefinition(
  definition: QuestionnaireDefinition,
): QuestionnaireDefinitionPayload {
  return {
    questionnaire_id: definition.questionnaire_id,
    title: definition.title,
    version: definition.version,
    scenario: definition.scenario,
    mode: definition.mode,
    is_active: definition.is_active,
    questions: definition.questions.map((question, index) => ({
      ...question,
      ordre: index + 1,
      options: makeLikertOptions(getQuestionOptionLabels(question)),
    })),
  };
}

function slugify(value: string, fallback: string): string {
  const clean = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return clean || fallback;
}

function modeForScenario(scenario: string): string {
  return scenario.trim().toLowerCase() === "ui" ? "ui" : "vr";
}

function getQuestionOptionLabels(
  question: QuestionnaireQuestionDefinition,
): string[] {
  return [1, 2, 3, 4, 5].map(
    (value) => question.options[value - 1]?.label ?? String(value),
  );
}

function normalizeQuestions(
  questions: QuestionnaireQuestionDefinition[],
): QuestionnaireQuestionDefinition[] {
  const used = new Set<string>();
  return questions.map((question, index) => {
    const order = index + 1;
    const base = slugify(question.title, `pregunta_${order}`);
    const options = makeLikertOptions(getQuestionOptionLabels(question));
    let key = base;
    let suffix = 2;
    while (used.has(key)) {
      key = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(key);

    return {
      id: key,
      field: key,
      title: question.title.trim(),
      ordre: order,
      options: options.map((option) => ({ ...option })),
    };
  });
}

function trimPayload(
  form: QuestionnaireDefinitionPayload,
): QuestionnaireDefinitionPayload {
  return {
    ...form,
    questionnaire_id: form.questionnaire_id.trim(),
    title: form.title.trim(),
    version: form.version.trim(),
    scenario: form.scenario.trim().toLowerCase(),
    mode: modeForScenario(form.scenario),
    questions: normalizeQuestions(form.questions),
  };
}

export default function QuestionnairesPage() {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? "ca") as PageLanguage;
  const copy = questionnaireCopy[language] ?? questionnaireCopy["ca"];
  const list = useAsyncResource("questionnaire-definitions", () =>
    questionnaireApi.listDefinitions("?skip=0&limit=100"),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionnaireDefinitionPayload>(() =>
    makeDefaultQuestionnaire(language),
  );
  const [saving, setSaving] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [initialSelectionDone, setInitialSelectionDone] = useState(false);

  useEffect(() => {
    if (initialSelectionDone || editingId || !list.data?.items.length) return;
    const preferred =
      list.data.items.find((definition) => definition.is_active) ??
      list.data.items[0];
    setEditingId(preferred.id);
    setForm(payloadFromDefinition(preferred));
    setInitialSelectionDone(true);
  }, [editingId, initialSelectionDone, list.data]);

  function scenarioLabel(value: string): string {
    return copy.scenarioLabels[value] ?? value;
  }

  function startNew() {
    setEditingId(null);
    setForm(makeDefaultQuestionnaire(language));
    setActionError(null);
    setSuccess(null);
    setInitialSelectionDone(true);
  }

  function editDefinition(definition: QuestionnaireDefinition) {
    setEditingId(definition.id);
    setForm(payloadFromDefinition(definition));
    setActionError(null);
    setSuccess(null);
    setInitialSelectionDone(true);
  }

  function updateQuestion(index: number, title: string) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, qIndex) =>
        qIndex === index ? { ...question, title } : question,
      ),
    }));
  }

  function updateOptionLabel(
    questionIndex: number,
    optionIndex: number,
    label: string,
  ) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, qIndex) =>
        qIndex === questionIndex
          ? {
              ...question,
              options: makeLikertOptions(
                getQuestionOptionLabels(question).map((currentLabel, index) =>
                  index === optionIndex ? label : currentLabel,
                ),
              ),
            }
          : question,
      ),
    }));
  }

  function addQuestion() {
    setForm((current) => ({
      ...current,
      questions: [
        ...current.questions,
        makeQuestion(current.questions.length + 1),
      ],
    }));
  }

  function removeQuestion(index: number) {
    setForm((current) => ({
      ...current,
      questions:
        current.questions.length <= 1
          ? current.questions
          : current.questions.filter((_, qIndex) => qIndex !== index),
    }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    setSuccess(null);

    try {
      const payload = trimPayload(form);
      const saved = editingId
        ? await questionnaireApi.updateDefinition(editingId, payload)
        : await questionnaireApi.createDefinition(payload);
      setEditingId(saved.id);
      setForm(payloadFromDefinition(saved));
      setSuccess(editingId ? copy.updated : copy.created);
      list.refetch();
    } catch (e) {
      setActionError(
        e instanceof ApiError ? e : new ApiError(0, "SAVE_ERROR", String(e)),
      );
    } finally {
      setSaving(false);
    }
  }

  async function activate(definition: QuestionnaireDefinition) {
    setActivatingId(definition.id);
    setActionError(null);
    setSuccess(null);

    try {
      const activated = await questionnaireApi.activateDefinition(definition.id);
      if (editingId === activated.id) {
        setForm(payloadFromDefinition(activated));
      }
      setSuccess(
        copy.activeMessage(
          scenarioLabel(activated.scenario),
          activated.mode,
          activated.questionnaire_id,
        ),
      );
      list.refetch();
    } catch (e) {
      setActionError(
        e instanceof ApiError ? e : new ApiError(0, "ACTIVATE_ERROR", String(e)),
      );
    } finally {
      setActivatingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <LanguageSelector ariaLabel={copy.languageLabel} />
            <Button onClick={startNew} type="button" variant="secondary">
              {copy.newQuestionnaire}
            </Button>
          </div>
        }
        description={copy.pageDescription}
        eyebrow="Unity VR"
        title={copy.pageTitle}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.85fr),minmax(0,1.4fr)]">
        <Card title={copy.versionsTitle} subtitle={copy.versionsSubtitle}>
          {list.loading && (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          )}
          <ErrorAlert error={list.error} onRetry={list.refetch} />

          {list.data && !list.loading && (
            <>
              {list.data.items.length === 0 ? (
                <EmptyState title={copy.emptyTitle} hint={copy.emptyHint} />
              ) : (
                <div className="space-y-3">
                  {list.data.items.map((definition) => {
                    const isSelected = editingId === definition.id;
                    return (
                      <div
                        className={`rounded-xl border p-3 transition ${
                          isSelected
                            ? "border-ink-soft/40 bg-surface-subtle shadow-card"
                            : "border-line bg-surface hover:border-line-strong"
                        }`}
                        key={definition.id}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {definition.title}
                            </p>
                            <p className="mt-1 font-mono text-xs text-ink-muted">
                              {definition.questionnaire_id} - v{definition.version}
                            </p>
                          </div>
                          {definition.is_active && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                              {copy.active}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-ink-muted">
                          {scenarioLabel(definition.scenario)} / {definition.mode} -{" "}
                          {copy.questionsCount(definition.questions.length)} -{" "}
                          {formatDateTime(definition.updated_at)}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            onClick={() => editDefinition(definition)}
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            {copy.edit}
                          </Button>
                          <Button
                            disabled={
                              definition.is_active ||
                              activatingId === definition.id
                            }
                            onClick={() => void activate(definition)}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            {activatingId === definition.id
                              ? copy.activating
                              : copy.activate}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </Card>

        <Card
          actions={
            <label className="flex items-center gap-2 rounded-xl border border-line bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-soft">
              <input
                checked={form.is_active}
                className="h-4 w-4 rounded border-line-strong text-ink-soft focus:ring-ink/20"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_active: event.target.checked,
                  }))
                }
                type="checkbox"
              />
              {copy.activeCheckbox}
            </label>
          }
          subtitle={copy.editorSubtitle}
          title={editingId ? copy.editTitle : copy.newTitle}
        >
          <form className="space-y-5" onSubmit={save}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <TextInput
                label={copy.titleLabel}
                maxLength={255}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                required
                value={form.title}
                wrapperClassName="xl:col-span-2"
              />

              <TextInput
                label={copy.identifierLabel}
                maxLength={100}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    questionnaire_id: event.target.value,
                  }))
                }
                required
                value={form.questionnaire_id}
              />

              <TextInput
                label={copy.versionLabel}
                maxLength={50}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    version: event.target.value,
                  }))
                }
                required
                value={form.version}
              />

              <SelectField
                label={copy.scenarioLabel}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    scenario: event.target.value,
                    mode: modeForScenario(event.target.value),
                  }))
                }
                value={form.scenario}
              >
                <option value="museu">{copy.scenarioLabels.museu}</option>
                <option value="tensio">{copy.scenarioLabels.tensio}</option>
                <option value="relaxat">{copy.scenarioLabels.relaxat}</option>
                <option value="ui">{copy.scenarioLabels.ui}</option>
              </SelectField>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">
                    {copy.questionsTitle}
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    {copy.questionsHint}
                  </p>
                </div>
                <Button
                  onClick={addQuestion}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {copy.add}
                </Button>
              </div>

              <div className="space-y-3">
                {form.questions.map((question, questionIndex) => (
                  <div
                    className="grid gap-3 rounded-xl border border-line bg-surface-subtle p-3 md:grid-cols-[auto,minmax(0,1fr),auto]"
                    key={`${question.id}-${questionIndex}`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink-soft">
                      {questionIndex + 1}
                    </span>

                    <TextInput
                      label={copy.questionLabel}
                      maxLength={500}
                      onChange={(event) =>
                        updateQuestion(questionIndex, event.target.value)
                      }
                      required
                      value={question.title}
                    />

                    <div className="flex items-end">
                      <Button
                        disabled={form.questions.length <= 1}
                        onClick={() => removeQuestion(questionIndex)}
                        size="sm"
                        type="button"
                        variant="danger"
                      >
                        {copy.remove}
                      </Button>
                    </div>

                    <div className="md:col-span-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        {copy.buttonsTitle}
                      </p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-5">
                        {getQuestionOptionLabels(question).map(
                          (label, optionIndex) => (
                            <TextInput
                              key={optionIndex}
                              label={copy.optionButtonLabel(optionIndex)}
                              maxLength={100}
                              onChange={(event) =>
                                updateOptionLabel(
                                  questionIndex,
                                  optionIndex,
                                  event.target.value,
                                )
                              }
                              required
                              value={label}
                            />
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <ErrorAlert error={actionError} />
            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-900/70 px-4 py-3 text-sm text-emerald-100">
                {success}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={saving} type="submit">
                {saving ? copy.saving : copy.save}
              </Button>
              <Button onClick={startNew} type="button" variant="ghost">
                {copy.clear}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
