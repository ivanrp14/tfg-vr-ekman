import { useEffect, useState, type FormEvent } from "react";
import { ApiError, formsApi } from "../api/client";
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
  FormDefinition,
  FormDefinitionPayload,
  FormFieldDefinition,
  FormFieldType,
  FormOptionDefinition,
} from "../types/api";
import { formatDateTime } from "../utils/format";

type FormsCopy = {
  fieldTypeLabels: Record<FormFieldType, string>;
  defaultTitle: string;
  defaultStateLabel: string;
  defaultCalmLabel: string;
  defaultNervousLabel: string;
  defaultWordOption: string;
  defaultNumberOne: string;
  defaultNumberTwo: string;
  optionFallback: string;
  fieldFallback: string;
  newForm: string;
  pageDescription: string;
  pageTitle: string;
  languageLabel: string;
  versionsTitle: string;
  versionsSubtitle: string;
  emptyTitle: string;
  emptyHint: string;
  active: string;
  fieldsCount: (count: number) => string;
  edit: string;
  activate: string;
  activating: string;
  activeSuccess: (name: string, version: string) => string;
  editTitle: string;
  newTitle: string;
  editorSubtitle: string;
  activeCheckbox: string;
  titleLabel: string;
  nameLabel: string;
  versionLabel: string;
  fieldsTitle: string;
  fieldsHint: string;
  addField: string;
  labelLabel: string;
  keyLabel: string;
  typeLabel: string;
  moveUp: string;
  moveDown: string;
  remove: string;
  required: string;
  optionsTitle: string;
  addOption: string;
  noOptions: string;
  optionTextLabel: string;
  optionValueLabel: string;
  updated: string;
  created: string;
  save: string;
  saving: string;
  clear: string;
};

const formsCopy: Record<PageLanguage, FormsCopy> = {
  ca: {
    fieldTypeLabels: {
      number_pair: "Dos nombres",
      text: "Text",
      word_list: "Llista de paraules",
    },
    defaultTitle: "Formulari previ",
    defaultStateLabel: "Estat inicial",
    defaultCalmLabel: "Calmat",
    defaultNervousLabel: "Nerviós",
    defaultWordOption: "calmat",
    defaultNumberOne: "Nombre 1",
    defaultNumberTwo: "Nombre 2",
    optionFallback: "opcio",
    fieldFallback: "camp",
    newForm: "Nou formulari",
    pageDescription: "Defineix formularis previs amb nom perquè Unity els pugui demanar.",
    pageTitle: "Formularis",
    languageLabel: "Idioma",
    versionsTitle: "Versions",
    versionsSubtitle: "Només una versió activa per nom.",
    emptyTitle: "Sense formularis",
    emptyHint: "Crea el primer des de l'editor.",
    active: "actiu",
    fieldsCount: (count) => `${count} ${count === 1 ? "camp" : "camps"}`,
    edit: "Editar",
    activate: "Activar",
    activating: "Activant...",
    activeSuccess: (name, version) => `Actiu: ${name} v${version}.`,
    editTitle: "Editar formulari",
    newTitle: "Nou formulari",
    editorSubtitle: "Unity el consultarà amb GET /forms/by-name/{name}.",
    activeCheckbox: "Actiu",
    titleLabel: "Títol",
    nameLabel: "Nom",
    versionLabel: "Versió",
    fieldsTitle: "Camps",
    fieldsHint: "Cada camp defineix l'estructura que Unity ha de renderitzar i enviar.",
    addField: "Afegir camp",
    labelLabel: "Etiqueta",
    keyLabel: "Clau",
    typeLabel: "Tipus",
    moveUp: "Amunt",
    moveDown: "Avall",
    remove: "Treure",
    required: "Obligatori",
    optionsTitle: "Opcions",
    addOption: "Afegir opció",
    noOptions: "Els camps de text no tenen opcions.",
    optionTextLabel: "Text",
    optionValueLabel: "Valor",
    updated: "Formulari actualitzat.",
    created: "Formulari creat.",
    save: "Guardar",
    saving: "Guardant...",
    clear: "Netejar",
  },
  es: {
    fieldTypeLabels: {
      number_pair: "Dos números",
      text: "Texto",
      word_list: "Lista de palabras",
    },
    defaultTitle: "Formulario previo",
    defaultStateLabel: "Estado inicial",
    defaultCalmLabel: "Calmado",
    defaultNervousLabel: "Nervioso",
    defaultWordOption: "calmado",
    defaultNumberOne: "Número 1",
    defaultNumberTwo: "Número 2",
    optionFallback: "opcion",
    fieldFallback: "campo",
    newForm: "Nuevo formulario",
    pageDescription: "Define formularios previos con nombre para que Unity pueda pedirlos.",
    pageTitle: "Formularios",
    languageLabel: "Idioma",
    versionsTitle: "Versiones",
    versionsSubtitle: "Solo una versión activa por nombre.",
    emptyTitle: "Sin formularios",
    emptyHint: "Crea el primero desde el editor.",
    active: "activo",
    fieldsCount: (count) => `${count} ${count === 1 ? "campo" : "campos"}`,
    edit: "Editar",
    activate: "Activar",
    activating: "Activando...",
    activeSuccess: (name, version) => `Activo: ${name} v${version}.`,
    editTitle: "Editar formulario",
    newTitle: "Nuevo formulario",
    editorSubtitle: "Unity lo consultará con GET /forms/by-name/{name}.",
    activeCheckbox: "Activo",
    titleLabel: "Título",
    nameLabel: "Nombre",
    versionLabel: "Versión",
    fieldsTitle: "Campos",
    fieldsHint: "Cada campo define la estructura que Unity debe renderizar y enviar.",
    addField: "Añadir campo",
    labelLabel: "Etiqueta",
    keyLabel: "Clave",
    typeLabel: "Tipo",
    moveUp: "Arriba",
    moveDown: "Abajo",
    remove: "Quitar",
    required: "Obligatorio",
    optionsTitle: "Opciones",
    addOption: "Añadir opción",
    noOptions: "Los campos de texto no tienen opciones.",
    optionTextLabel: "Texto",
    optionValueLabel: "Valor",
    updated: "Formulario actualizado.",
    created: "Formulario creado.",
    save: "Guardar",
    saving: "Guardando...",
    clear: "Limpiar",
  },
  en: {
    fieldTypeLabels: {
      number_pair: "Two numbers",
      text: "Text",
      word_list: "Word list",
    },
    defaultTitle: "Pre-session form",
    defaultStateLabel: "Initial state",
    defaultCalmLabel: "Calm",
    defaultNervousLabel: "Nervous",
    defaultWordOption: "calm",
    defaultNumberOne: "Number 1",
    defaultNumberTwo: "Number 2",
    optionFallback: "option",
    fieldFallback: "field",
    newForm: "New form",
    pageDescription: "Define named pre-session forms so Unity can request them.",
    pageTitle: "Forms",
    languageLabel: "Language",
    versionsTitle: "Versions",
    versionsSubtitle: "Only one active version per name.",
    emptyTitle: "No forms",
    emptyHint: "Create the first one from the editor.",
    active: "active",
    fieldsCount: (count) => `${count} ${count === 1 ? "field" : "fields"}`,
    edit: "Edit",
    activate: "Activate",
    activating: "Activating...",
    activeSuccess: (name, version) => `Active: ${name} v${version}.`,
    editTitle: "Edit form",
    newTitle: "New form",
    editorSubtitle: "Unity will request it with GET /forms/by-name/{name}.",
    activeCheckbox: "Active",
    titleLabel: "Title",
    nameLabel: "Name",
    versionLabel: "Version",
    fieldsTitle: "Fields",
    fieldsHint: "Each field defines the structure Unity must render and submit.",
    addField: "Add field",
    labelLabel: "Label",
    keyLabel: "Key",
    typeLabel: "Type",
    moveUp: "Up",
    moveDown: "Down",
    remove: "Remove",
    required: "Required",
    optionsTitle: "Options",
    addOption: "Add option",
    noOptions: "Text fields do not have options.",
    optionTextLabel: "Text",
    optionValueLabel: "Value",
    updated: "Form updated.",
    created: "Form created.",
    save: "Save",
    saving: "Saving...",
    clear: "Clear",
  },
};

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

function makeOption(
  order: number,
  copy: FormsCopy,
  label = "",
): FormOptionDefinition {
  return {
    label,
    value: slugify(label, `${copy.optionFallback}_${order}`),
    ordre: order,
  };
}

function defaultOptionsForType(
  type: FormFieldType,
  copy: FormsCopy,
): FormOptionDefinition[] {
  if (type === "text") return [];
  if (type === "number_pair") {
    return [
      { label: copy.defaultNumberOne, value: "number_1", ordre: 1 },
      { label: copy.defaultNumberTwo, value: "number_2", ordre: 2 },
    ];
  }
  return [makeOption(1, copy, copy.defaultWordOption)];
}

function makeField(order: number, copy: FormsCopy): FormFieldDefinition {
  return {
    field: `${copy.fieldFallback}_${order}`,
    label: "",
    type: "word_list",
    ordre: order,
    required: true,
    options: defaultOptionsForType("word_list", copy),
  };
}

function makeDefaultForm(language: PageLanguage): FormDefinitionPayload {
  const copy = formsCopy[language];
  return {
    name: "pre_registration",
    title: copy.defaultTitle,
    version: "1",
    is_active: true,
    fields: [
      {
        field: "estado_inicial",
        label: copy.defaultStateLabel,
        type: "word_list",
        ordre: 1,
        required: true,
        options: [
          { label: copy.defaultCalmLabel, value: "calmado", ordre: 1 },
          { label: copy.defaultNervousLabel, value: "nervioso", ordre: 2 },
        ],
      },
      makeField(2, copy),
    ],
  };
}

function payloadFromDefinition(definition: FormDefinition): FormDefinitionPayload {
  return {
    name: definition.name,
    title: definition.title,
    version: definition.version,
    is_active: definition.is_active,
    fields: definition.fields.map((field) => ({
      ...field,
      options: field.options.map((option) => ({ ...option })),
    })),
  };
}

function normalizeOptions(
  options: FormOptionDefinition[],
  type: FormFieldType,
  copy: FormsCopy,
): FormOptionDefinition[] {
  if (type === "text") return [];
  const source =
    type === "number_pair"
      ? [...options, ...defaultOptionsForType("number_pair", copy)].slice(0, 2)
      : options.length
        ? options
        : defaultOptionsForType("word_list", copy);

  const used = new Set<string>();
  return source.map((option, index) => {
    let value = slugify(option.value || option.label, `${copy.optionFallback}_${index + 1}`);
    let suffix = 2;
    while (used.has(value)) {
      value = `${value}_${suffix}`;
      suffix += 1;
    }
    used.add(value);

    return {
      label: option.label.trim(),
      value,
      ordre: index + 1,
    };
  });
}

function normalizeFields(
  fields: FormFieldDefinition[],
  copy: FormsCopy,
): FormFieldDefinition[] {
  const used = new Set<string>();
  return fields.map((field, index) => {
    const order = index + 1;
    let key = slugify(field.field || field.label, `${copy.fieldFallback}_${order}`);
    let suffix = 2;
    while (used.has(key)) {
      key = `${key}_${suffix}`;
      suffix += 1;
    }
    used.add(key);

    return {
      field: key,
      label: field.label.trim(),
      type: field.type,
      ordre: order,
      required: field.required,
      options: normalizeOptions(field.options, field.type, copy),
    };
  });
}

function trimPayload(
  form: FormDefinitionPayload,
  copy: FormsCopy,
): FormDefinitionPayload {
  return {
    name: slugify(form.name, "pre_registration"),
    title: form.title.trim(),
    version: form.version.trim(),
    is_active: form.is_active,
    fields: normalizeFields(form.fields, copy),
  };
}

export default function FormsPage() {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? "ca") as PageLanguage;
  const copy = formsCopy[language] ?? formsCopy["ca"];
  const list = useAsyncResource("form-definitions", () =>
    formsApi.listDefinitions("?skip=0&limit=100"),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormDefinitionPayload>(() => makeDefaultForm(language));
  const [saving, setSaving] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [initialSelectionDone, setInitialSelectionDone] = useState(false);

  useEffect(() => {
    if (initialSelectionDone || editingId || !list.data?.items.length) return;
    const preferred = list.data.items.find((definition) => definition.is_active) ?? list.data.items[0];
    setEditingId(preferred.id);
    setForm(payloadFromDefinition(preferred));
    setInitialSelectionDone(true);
  }, [editingId, initialSelectionDone, list.data]);

  function startNew() {
    setEditingId(null);
    setForm(makeDefaultForm(language));
    setActionError(null);
    setSuccess(null);
    setInitialSelectionDone(true);
  }

  function editDefinition(definition: FormDefinition) {
    setEditingId(definition.id);
    setForm(payloadFromDefinition(definition));
    setActionError(null);
    setSuccess(null);
    setInitialSelectionDone(true);
  }

  function updateField(index: number, patch: Partial<FormFieldDefinition>) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    }));
  }

  function updateFieldType(index: number, type: FormFieldType) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index
          ? {
              ...field,
              type,
              options: defaultOptionsForType(type, copy),
            }
          : field,
      ),
    }));
  }

  function updateOption(
    fieldIndex: number,
    optionIndex: number,
    patch: Partial<FormOptionDefinition>,
  ) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, index) =>
        index === fieldIndex
          ? {
              ...field,
              options: field.options.map((option, optionCurrentIndex) =>
                optionCurrentIndex === optionIndex ? { ...option, ...patch } : option,
              ),
            }
          : field,
      ),
    }));
  }

  function addField() {
    setForm((current) => ({
      ...current,
      fields: [...current.fields, makeField(current.fields.length + 1, copy)],
    }));
  }

  function removeField(index: number) {
    setForm((current) => ({
      ...current,
      fields:
        current.fields.length <= 1
          ? current.fields
          : current.fields.filter((_, fieldIndex) => fieldIndex !== index),
    }));
  }

  function moveField(index: number, direction: -1 | 1) {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.fields.length) return current;
      const fields = [...current.fields];
      const [moved] = fields.splice(index, 1);
      fields.splice(target, 0, moved);
      return { ...current, fields };
    });
  }

  function addOption(fieldIndex: number) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, index) =>
        index === fieldIndex
          ? {
              ...field,
              options: [...field.options, makeOption(field.options.length + 1, copy)],
            }
          : field,
      ),
    }));
  }

  function removeOption(fieldIndex: number, optionIndex: number) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, index) =>
        index === fieldIndex
          ? {
              ...field,
              options:
                field.options.length <= 1
                  ? field.options
                  : field.options.filter((_, currentIndex) => currentIndex !== optionIndex),
            }
          : field,
      ),
    }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    setSuccess(null);

    try {
      const payload = trimPayload(form, copy);
      const saved = editingId
        ? await formsApi.updateDefinition(editingId, payload)
        : await formsApi.createDefinition(payload);
      setEditingId(saved.id);
      setForm(payloadFromDefinition(saved));
      setSuccess(editingId ? copy.updated : copy.created);
      list.refetch();
    } catch (e) {
      setActionError(e instanceof ApiError ? e : new ApiError(0, "SAVE_ERROR", String(e)));
    } finally {
      setSaving(false);
    }
  }

  async function activate(definition: FormDefinition) {
    setActivatingId(definition.id);
    setActionError(null);
    setSuccess(null);

    try {
      const activated = await formsApi.activateDefinition(definition.id);
      if (editingId === activated.id) {
        setForm(payloadFromDefinition(activated));
      }
      setSuccess(copy.activeSuccess(activated.name, activated.version));
      list.refetch();
    } catch (e) {
      setActionError(e instanceof ApiError ? e : new ApiError(0, "ACTIVATE_ERROR", String(e)));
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
              {copy.newForm}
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
                              {definition.name} - v{definition.version}
                            </p>
                          </div>
                          {definition.is_active && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                              {copy.active}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-ink-muted">
                          {copy.fieldsCount(definition.fields.length)} -{" "}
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
                            disabled={definition.is_active || activatingId === definition.id}
                            onClick={() => void activate(definition)}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            {activatingId === definition.id ? copy.activating : copy.activate}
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
                  setForm((current) => ({ ...current, is_active: event.target.checked }))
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
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <TextInput
                label={copy.titleLabel}
                maxLength={255}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                required
                value={form.title}
                wrapperClassName="xl:col-span-2"
              />
              <TextInput
                className="font-mono"
                label={copy.nameLabel}
                maxLength={100}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                required
                value={form.name}
              />
              <TextInput
                label={copy.versionLabel}
                maxLength={50}
                onChange={(event) =>
                  setForm((current) => ({ ...current, version: event.target.value }))
                }
                required
                value={form.version}
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{copy.fieldsTitle}</h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    {copy.fieldsHint}
                  </p>
                </div>
                <Button onClick={addField} size="sm" type="button" variant="secondary">
                  {copy.addField}
                </Button>
              </div>

              <div className="space-y-3">
                {form.fields.map((field, fieldIndex) => (
                  <div
                    className="grid gap-3 rounded-xl border border-line bg-surface-subtle p-3 lg:grid-cols-[auto,minmax(0,1fr),minmax(10rem,0.5fr),auto]"
                    key={`${field.field}-${fieldIndex}`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink-soft">
                      {fieldIndex + 1}
                    </span>

                    <div className="grid gap-3 md:grid-cols-2">
                      <TextInput
                        label={copy.labelLabel}
                        maxLength={500}
                        onChange={(event) => updateField(fieldIndex, { label: event.target.value })}
                        required
                        value={field.label}
                      />
                      <TextInput
                        className="font-mono"
                        label={copy.keyLabel}
                        maxLength={100}
                        onChange={(event) => updateField(fieldIndex, { field: event.target.value })}
                        required
                        value={field.field}
                      />
                    </div>

                    <SelectField
                      label={copy.typeLabel}
                      onChange={(event) =>
                        updateFieldType(fieldIndex, event.target.value as FormFieldType)
                      }
                      value={field.type}
                    >
                      {Object.entries(copy.fieldTypeLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </SelectField>

                    <div className="flex flex-wrap items-end gap-2">
                      <Button
                        disabled={fieldIndex === 0}
                        onClick={() => moveField(fieldIndex, -1)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {copy.moveUp}
                      </Button>
                      <Button
                        disabled={fieldIndex === form.fields.length - 1}
                        onClick={() => moveField(fieldIndex, 1)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {copy.moveDown}
                      </Button>
                      <Button
                        disabled={form.fields.length <= 1}
                        onClick={() => removeField(fieldIndex)}
                        size="sm"
                        type="button"
                        variant="danger"
                      >
                        {copy.remove}
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 lg:col-span-4">
                      <input
                        checked={field.required}
                        className="h-4 w-4 rounded border-line-strong text-ink-soft focus:ring-ink/20"
                        onChange={(event) => updateField(fieldIndex, { required: event.target.checked })}
                        type="checkbox"
                      />
                      <span className="text-xs font-medium text-ink-soft">{copy.required}</span>
                    </label>

                    <div className="lg:col-span-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                          {copy.optionsTitle}
                        </p>
                        {field.type === "word_list" && (
                          <Button
                            onClick={() => addOption(fieldIndex)}
                            size="sm"
                            type="button"
                            variant="secondary"
                          >
                            {copy.addOption}
                          </Button>
                        )}
                      </div>

                      {field.type === "text" ? (
                        <p className="mt-2 rounded-xl border border-dashed border-line-strong bg-surface px-3 py-2 text-sm text-ink-muted">
                          {copy.noOptions}
                        </p>
                      ) : (
                        <div className="mt-2 grid gap-3 md:grid-cols-2">
                          {field.options.map((option, optionIndex) => (
                            <div
                              className="grid gap-3 rounded-xl border border-line bg-surface p-3 sm:grid-cols-[minmax(0,1fr),minmax(0,0.8fr),auto]"
                              key={`${option.value}-${optionIndex}`}
                            >
                              <TextInput
                                label={copy.optionTextLabel}
                                maxLength={100}
                                onChange={(event) =>
                                  updateOption(fieldIndex, optionIndex, {
                                    label: event.target.value,
                                    value: slugify(event.target.value, option.value),
                                  })
                                }
                                required
                                value={option.label}
                              />
                              <TextInput
                                className="font-mono"
                                label={copy.optionValueLabel}
                                maxLength={100}
                                onChange={(event) =>
                                  updateOption(fieldIndex, optionIndex, { value: event.target.value })
                                }
                                required
                                value={option.value}
                              />
                              {field.type === "word_list" && (
                                <div className="flex items-end">
                                  <Button
                                    disabled={field.options.length <= 1}
                                    onClick={() => removeOption(fieldIndex, optionIndex)}
                                    size="sm"
                                    type="button"
                                    variant="danger"
                                  >
                                    {copy.remove}
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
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
