import { useEffect, useState, type FormEvent } from "react";
import { ApiError, questionnaireApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { SelectField, TextInput } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type {
  QuestionnaireDefinition,
  QuestionnaireDefinitionPayload,
  QuestionnaireOptionDefinition,
  QuestionnaireQuestionDefinition,
} from "../types/api";
import { formatDateTime, formatScenarioLabel } from "../utils/format";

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

function makeDefaultQuestionnaire(): QuestionnaireDefinitionPayload {
  return {
    questionnaire_id: "baseline-vr",
    title: "Qüestionari inicial VR",
    version: "1",
    scenario: "museu",
    mode: "vr",
    is_active: true,
    questions: [
      makeQuestion(1, "Nivell d'activació"),
      makeQuestion(2, "València emocional"),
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
  const list = useAsyncResource("questionnaire-definitions", () =>
    questionnaireApi.listDefinitions("?skip=0&limit=100"),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionnaireDefinitionPayload>(() =>
    makeDefaultQuestionnaire(),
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

  function startNew() {
    setEditingId(null);
    setForm(makeDefaultQuestionnaire());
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
      setSuccess(editingId ? "Qüestionari actualitzat." : "Qüestionari creat.");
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
        `Actiu per a ${formatScenarioLabel(activated.scenario)}/${activated.mode}: ${activated.questionnaire_id}.`,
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
          <Button onClick={startNew} type="button" variant="secondary">
            Nou qüestionari
          </Button>
        }
        description="Edita el qüestionari inicial amb una línia per pregunta i textos de resposta propis."
        eyebrow="Unity VR"
        title="Qüestionaris"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.85fr),minmax(0,1.4fr)]">
        <Card
          title="Versions"
          subtitle="Cada escenari i mode pot tenir una versió activa."
        >
          {list.loading && (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          )}
          <ErrorAlert error={list.error} onRetry={list.refetch} />

          {list.data && !list.loading && (
            <>
              {list.data.items.length === 0 ? (
                <EmptyState
                  title="Sense qüestionaris"
                  hint="Crea la primera versió des del formulari."
                />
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
                              {definition.questionnaire_id} · v{definition.version}
                            </p>
                          </div>
                          {definition.is_active && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                              actiu
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-ink-muted">
                          {formatScenarioLabel(definition.scenario)} /{" "}
                          {definition.mode} · {definition.questions.length} preguntes ·{" "}
                          {formatDateTime(definition.updated_at)}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            onClick={() => editDefinition(definition)}
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            Editar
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
                              ? "Activant..."
                              : "Activar"}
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
              Actiu
            </label>
          }
          subtitle="Cada pregunta pot tenir els seus propis textos als cinc botons."
          title={editingId ? "Editar qüestionari" : "Nou qüestionari"}
        >
          <form className="space-y-5" onSubmit={save}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <TextInput
                label="Títol"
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
                label="Identificador"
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
                label="Versió"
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
                label="Escenari"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    scenario: event.target.value,
                    mode: modeForScenario(event.target.value),
                  }))
                }
                value={form.scenario}
              >
                <option value="museu">Museu</option>
                <option value="tensio">Tensió</option>
                <option value="relaxat">Relaxat</option>
                <option value="ui">UI (sense VR)</option>
              </SelectField>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Preguntes</h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Escriu el text de cada pregunta i els textos dels seus botons.
                  </p>
                </div>
                <Button
                  onClick={addQuestion}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  Afegir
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
                      label="Pregunta"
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
                        Treure
                      </Button>
                    </div>

                    <div className="md:col-span-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        Botons d'aquesta pregunta
                      </p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-5">
                        {getQuestionOptionLabels(question).map(
                          (label, optionIndex) => (
                            <TextInput
                              key={optionIndex}
                              label={`Botó ${optionIndex + 1}`}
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
                {saving ? "Guardant..." : "Guardar"}
              </Button>
              <Button onClick={startNew} type="button" variant="ghost">
                Netejar
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
