import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Languages, Plus, Trash2 } from "lucide-react";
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
  saveAndTranslate: string;
  translating: string;
  translateSuccess: (langs: string) => string;
  reviewTranslations: string;
  editTranslation: (lang: string) => string;
  translationsLabel: string;
  clear: string;
  contentLangLabel: string;
  contentLangOptions: Record<string, string>;
  templatesLabel: string;
  templates: { word_list: string[]; number_pair: string[]; numeric_scale: string[] };
  scalePresetsLabel: string;
  scaleMinLabel: string;
  scaleMaxLabel: string;
  numberMinLabel: string;
  numberMaxLabel: string;
  likertMinLabel: string;
  likertMaxLabel: string;
  likertScaleHint: string;
  booleanInfo: string;
  hiddenInfo: string;
  descriptionLabel: string;
  momentLabel: string;
  momentNone: string;
  momentOptions: Record<string, string>;
};

const formsCopy: Record<PageLanguage, FormsCopy> = {
  ca: {
    fieldTypeLabels: {
      text: "Text curt",
      textarea: "Text llarg",
      number: "Nombre",
      select: "Selecció",
      boolean: "Sí / No",
      likert_1_7: "Escala 1-7",
      hidden: "Ocult (automàtic)",
      number_pair: "Dos nombres",
      word_list: "Llista de paraules",
      numeric_scale: "Escala numèrica",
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
    pageDescription: "Gestiona els formularis que Unity mostra abans, durant o al final de l'experiment.",
    pageTitle: "Formularis",
    languageLabel: "Idioma",
    versionsTitle: "Formularis",
    versionsSubtitle: "Tria un formulari per editar-lo o activa la versió correcta.",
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
    editorSubtitle: "Edita el contingut principal; els detalls tècnics queden plegats.",
    activeCheckbox: "Actiu",
    titleLabel: "Títol",
    nameLabel: "Nom",
    versionLabel: "Versió",
    fieldsTitle: "Camps",
    fieldsHint: "Escriu la pregunta i tria el tipus. Les claus internes es creen soles.",
    addField: "Afegir camp",
    labelLabel: "Pregunta",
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
    saveAndTranslate: "Guardar i traduir IA",
    translating: "Traduint...",
    translateSuccess: (langs) => `Traduccions IA guardades: ${langs}.`,
    reviewTranslations: "Revisa o edita les traduccions generades:",
    editTranslation: (lang) => `Editar ${lang}`,
    translationsLabel: "Traduccions",
    clear: "Netejar",
    contentLangLabel: "Idioma del contingut",
    contentLangOptions: { ca: "Català", es: "Castellà", en: "Anglès" },
    templatesLabel: "Inserir paraules predefinides",
    templates: {
      word_list: ["Calmat", "Nerviós", "Feliç", "Trist", "Enfadat", "Sorprès", "Cansat", "Animat", "Estressat", "Relaxat"],
      number_pair: ["Molt poc", "Molt"],
      numeric_scale: ["Molt poc", "Molt"],
    },
    scalePresetsLabel: "Rang ràpid",
    scaleMinLabel: "Extrem esquerre",
    scaleMaxLabel: "Extrem dret",
    numberMinLabel: "Valor mínim",
    numberMaxLabel: "Valor màxim",
    likertMinLabel: "Etiqueta del 1",
    likertMaxLabel: "Etiqueta del 7",
    likertScaleHint: "Escala numèrica de l'1 al 7. Unity mostra els botons; aquí només defineixes les etiquetes dels extrems.",
    booleanInfo: "Camp de sí/no. Unity mostra dos botons; no cal definir opcions.",
    hiddenInfo: "Camp ocult emplenat automàticament pel sistema (no es mostra a l'usuari).",
    descriptionLabel: "Descripció",
    momentLabel: "Moment",
    momentNone: "Sense especificar",
    momentOptions: {
      before_experiment: "Abans de l'experiment",
      after_scenario: "Després de cada escenari",
      after_experiment: "Al final de l'experiment",
    },
  },
  es: {
    fieldTypeLabels: {
      text: "Texto corto",
      textarea: "Texto largo",
      number: "Número",
      select: "Selección",
      boolean: "Sí / No",
      likert_1_7: "Escala 1-7",
      hidden: "Oculto (automático)",
      number_pair: "Dos números",
      word_list: "Lista de palabras",
      numeric_scale: "Escala numérica",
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
    pageDescription: "Gestiona los formularios que Unity muestra antes, durante o al final del experimento.",
    pageTitle: "Formularios",
    languageLabel: "Idioma",
    versionsTitle: "Formularios",
    versionsSubtitle: "Elige un formulario para editarlo o activa la versión correcta.",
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
    editorSubtitle: "Edita el contenido principal; los detalles técnicos quedan plegados.",
    activeCheckbox: "Activo",
    titleLabel: "Título",
    nameLabel: "Nombre",
    versionLabel: "Versión",
    fieldsTitle: "Campos",
    fieldsHint: "Escribe la pregunta y elige el tipo. Las claves internas se crean solas.",
    addField: "Añadir campo",
    labelLabel: "Pregunta",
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
    saveAndTranslate: "Guardar y traducir IA",
    translating: "Traduciendo...",
    translateSuccess: (langs) => `Traducciones IA guardadas: ${langs}.`,
    reviewTranslations: "Revisa o edita las traducciones generadas:",
    editTranslation: (lang) => `Editar ${lang}`,
    translationsLabel: "Traducciones",
    clear: "Limpiar",
    contentLangLabel: "Idioma del contenido",
    contentLangOptions: { ca: "Catalán", es: "Castellano", en: "Inglés" },
    templatesLabel: "Insertar palabras predefinidas",
    templates: {
      word_list: ["Tranquilo", "Nervioso", "Feliz", "Triste", "Enfadado", "Sorprendido", "Cansado", "Animado", "Estresado", "Relajado"],
      number_pair: ["Muy poco", "Mucho"],
      numeric_scale: ["Muy poco", "Mucho"],
    },
    scalePresetsLabel: "Rango rápido",
    scaleMinLabel: "Extremo izquierdo",
    scaleMaxLabel: "Extremo derecho",
    numberMinLabel: "Valor mínimo",
    numberMaxLabel: "Valor máximo",
    likertMinLabel: "Etiqueta del 1",
    likertMaxLabel: "Etiqueta del 7",
    likertScaleHint: "Escala numérica del 1 al 7. Unity muestra los botones; aquí solo defines las etiquetas de los extremos.",
    booleanInfo: "Campo de sí/no. Unity muestra dos botones; no hace falta definir opciones.",
    hiddenInfo: "Campo oculto rellenado automáticamente por el sistema (no se muestra al usuario).",
    descriptionLabel: "Descripción",
    momentLabel: "Momento",
    momentNone: "Sin especificar",
    momentOptions: {
      before_experiment: "Antes del experimento",
      after_scenario: "Después de cada escenario",
      after_experiment: "Al final del experimento",
    },
  },
  en: {
    fieldTypeLabels: {
      text: "Short text",
      textarea: "Long text",
      number: "Number",
      select: "Single choice",
      boolean: "Yes / No",
      likert_1_7: "Scale 1-7",
      hidden: "Hidden (automatic)",
      number_pair: "Two numbers",
      word_list: "Word list",
      numeric_scale: "Numeric scale",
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
    pageDescription: "Manage the forms Unity shows before, during, or at the end of the experiment.",
    pageTitle: "Forms",
    languageLabel: "Language",
    versionsTitle: "Forms",
    versionsSubtitle: "Pick a form to edit or activate the correct version.",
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
    editorSubtitle: "Edit the main content; technical details stay folded away.",
    activeCheckbox: "Active",
    titleLabel: "Title",
    nameLabel: "Name",
    versionLabel: "Version",
    fieldsTitle: "Fields",
    fieldsHint: "Write the question and choose the type. Internal keys are generated automatically.",
    addField: "Add field",
    labelLabel: "Question",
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
    saveAndTranslate: "Save and translate AI",
    translating: "Translating...",
    translateSuccess: (langs) => `AI translations saved: ${langs}.`,
    reviewTranslations: "Review or edit the generated translations:",
    editTranslation: (lang) => `Edit ${lang}`,
    translationsLabel: "Translations",
    clear: "Clear",
    contentLangLabel: "Content language",
    contentLangOptions: { ca: "Catalan", es: "Spanish", en: "English" },
    templatesLabel: "Insert predefined words",
    templates: {
      word_list: ["Calm", "Nervous", "Happy", "Sad", "Angry", "Surprised", "Tired", "Energetic", "Stressed", "Relaxed"],
      number_pair: ["Very little", "Very much"],
      numeric_scale: ["Very little", "Very much"],
    },
    scalePresetsLabel: "Quick range",
    scaleMinLabel: "Left endpoint",
    scaleMaxLabel: "Right endpoint",
    numberMinLabel: "Minimum value",
    numberMaxLabel: "Maximum value",
    likertMinLabel: "Label for 1",
    likertMaxLabel: "Label for 7",
    likertScaleHint: "Numeric 1-7 scale. Unity renders the buttons; here you only define the endpoint labels.",
    booleanInfo: "Yes/no field. Unity shows two buttons; no options needed.",
    hiddenInfo: "Hidden field filled automatically by the system (not shown to the user).",
    descriptionLabel: "Description",
    momentLabel: "Moment",
    momentNone: "Unspecified",
    momentOptions: {
      before_experiment: "Before the experiment",
      after_scenario: "After each scenario",
      after_experiment: "At the end of the experiment",
    },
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

const AUTO_FIELD_KEY_RE = /^(camp|campo|field)_\d+$/;
const AUTO_FORM_NAMES = new Set(["nou_formulari", "nuevo_formulario", "new_form"]);

function shouldAutoGenerateFieldKey(
  fieldKey: string,
  order: number,
  copy: FormsCopy,
): boolean {
  const clean = fieldKey.trim().toLowerCase();
  return !clean || AUTO_FIELD_KEY_RE.test(clean) || clean === `${copy.fieldFallback}_${order}`;
}

function shouldAutoGenerateFormName(name: string): boolean {
  const clean = name.trim().toLowerCase();
  return !clean || AUTO_FORM_NAMES.has(clean);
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

const NO_OPTION_TYPES: ReadonlySet<FormFieldType> = new Set([
  "text",
  "textarea",
  "number",
  "boolean",
  "likert_1_7",
  "hidden",
]);

function defaultOptionsForType(
  type: FormFieldType,
  copy: FormsCopy,
): FormOptionDefinition[] {
  if (NO_OPTION_TYPES.has(type)) return [];
  if (type === "number_pair") {
    return [
      { label: copy.defaultNumberOne, value: "number_1", ordre: 1 },
      { label: copy.defaultNumberTwo, value: "number_2", ordre: 2 },
    ];
  }
  if (type === "numeric_scale") {
    return [
      { label: "1", value: "1", ordre: 1 },
      { label: "5", value: "5", ordre: 2 },
    ];
  }
  return [makeOption(1, copy, copy.defaultWordOption)];
}

function defaultConfigForType(type: FormFieldType): Record<string, unknown> | null {
  if (type === "number") return { min: 0, max: 100 };
  if (type === "likert_1_7") return { min_label: "", max_label: "" };
  return null;
}

function scaleOptionsFromRange(min: number, max: number): FormOptionDefinition[] {
  return [
    { label: String(min), value: String(min), ordre: 1 },
    { label: String(max), value: String(max), ordre: 2 },
  ];
}

function makeField(order: number, copy: FormsCopy): FormFieldDefinition {
  return {
    field: `${copy.fieldFallback}_${order}`,
    label: "",
    type: "text",
    ordre: order,
    required: true,
    options: [],
    config: null,
  };
}

function makeDefaultForm(language: PageLanguage): FormDefinitionPayload {
  const copy = formsCopy[language];
  return {
    name: "nou_formulari",
    title: copy.defaultTitle,
    version: "1",
    lang: language,
    description: null,
    moment: null,
    is_active: false,
    fields: [makeField(1, copy)],
  };
}

function payloadFromDefinition(definition: FormDefinition): FormDefinitionPayload {
  return {
    name: definition.name,
    title: definition.title,
    version: definition.version,
    lang: definition.lang ?? "ca",
    description: definition.description ?? null,
    moment: definition.moment ?? null,
    is_active: definition.is_active,
    fields: definition.fields.map((field) => ({
      ...field,
      options: field.options.map((option) => ({ ...option })),
      config: field.config ? { ...field.config } : null,
    })),
  };
}

function normalizeOptions(
  options: FormOptionDefinition[],
  type: FormFieldType,
  copy: FormsCopy,
): FormOptionDefinition[] {
  if (NO_OPTION_TYPES.has(type)) return [];
  if (type === "numeric_scale") {
    const src = [...options, ...defaultOptionsForType("numeric_scale", copy)].slice(0, 2);
    return src.map((o, i) => ({ label: o.label.trim(), value: o.value.trim() || String(i + 1), ordre: i + 1 }));
  }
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
    const keySource = shouldAutoGenerateFieldKey(field.field, order, copy)
      ? field.label
      : field.field;
    let key = slugify(keySource, `${copy.fieldFallback}_${order}`);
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
      config: field.config ?? null,
    };
  });
}

function trimPayload(
  form: FormDefinitionPayload,
  copy: FormsCopy,
): FormDefinitionPayload {
  return {
    name: slugify(form.name, "nou_formulari"),
    title: form.title.trim(),
    version: form.version.trim(),
    lang: (form.lang ?? "ca").trim().toLowerCase(),
    description: form.description?.trim() ? form.description.trim() : null,
    moment: form.moment?.trim() ? form.moment.trim() : null,
    is_active: form.is_active,
    fields: normalizeFields(form.fields, copy),
  };
}

type FormDefinitionGroup = {
  key: string;
  name: string;
  version: string;
  definitions: FormDefinition[];
};

function formGroupKey(definition: Pick<FormDefinition, "name" | "version">): string {
  return `${definition.name}::${definition.version}`;
}

function groupFormDefinitions(definitions: FormDefinition[]): FormDefinitionGroup[] {
  const groups = new Map<string, FormDefinitionGroup>();
  for (const definition of definitions) {
    const key = formGroupKey(definition);
    const group = groups.get(key);
    if (group) {
      group.definitions.push(definition);
    } else {
      groups.set(key, {
        key,
        name: definition.name,
        version: definition.version,
        definitions: [definition],
      });
    }
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      definitions: [...group.definitions].sort((a, b) => a.lang.localeCompare(b.lang)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

function preferredDefinitionForGroup(
  group: FormDefinitionGroup,
  language: PageLanguage,
): FormDefinition {
  return (
    group.definitions.find((definition) => definition.lang === language) ??
    group.definitions.find((definition) => definition.is_active) ??
    group.definitions[0]
  );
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
  const [translating, setTranslating] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [translatedDefinitions, setTranslatedDefinitions] = useState<FormDefinition[]>([]);
  const [initialSelectionDone, setInitialSelectionDone] = useState(false);
  const formGroups = useMemo(
    () => groupFormDefinitions(list.data?.items ?? []),
    [list.data?.items],
  );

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
    setTranslatedDefinitions([]);
    setInitialSelectionDone(true);
  }

  function editDefinition(definition: FormDefinition) {
    setEditingId(definition.id);
    setForm(payloadFromDefinition(definition));
    setActionError(null);
    setSuccess(null);
    setTranslatedDefinitions([]);
    setInitialSelectionDone(true);
  }

  function updateField(index: number, patch: Partial<FormFieldDefinition>) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index
          ? {
              ...field,
              ...patch,
              field:
                "label" in patch &&
                patch.label !== undefined &&
                shouldAutoGenerateFieldKey(field.field, fieldIndex + 1, copy)
                  ? slugify(patch.label, `${copy.fieldFallback}_${fieldIndex + 1}`)
                  : (patch.field ?? field.field),
            }
          : field,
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
              config: defaultConfigForType(type),
            }
          : field,
      ),
    }));
  }

  function updateConfig(fieldIndex: number, patch: Record<string, unknown>) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, index) =>
        index === fieldIndex
          ? { ...field, config: { ...(field.config ?? {}), ...patch } }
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

  async function persistCurrentForm(): Promise<{ saved: FormDefinition; wasEditing: boolean }> {
    const payload = trimPayload(form, copy);
    const wasEditing = Boolean(editingId);
    const saved = editingId
      ? await formsApi.updateDefinition(editingId, payload)
      : await formsApi.createDefinition(payload);
    setEditingId(saved.id);
    setForm(payloadFromDefinition(saved));
    return { saved, wasEditing };
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    setSuccess(null);
    setTranslatedDefinitions([]);

    try {
      const { wasEditing } = await persistCurrentForm();
      setSuccess(wasEditing ? copy.updated : copy.created);
      list.refetch();
    } catch (e) {
      setActionError(e instanceof ApiError ? e : new ApiError(0, "SAVE_ERROR", String(e)));
    } finally {
      setSaving(false);
    }
  }

  async function saveAndTranslate() {
    setTranslating(true);
    setActionError(null);
    setSuccess(null);
    setTranslatedDefinitions([]);

    try {
      const { saved } = await persistCurrentForm();
      const translated = await formsApi.translateDefinition({
        source: payloadFromDefinition(saved),
        overwrite_existing: true,
      });
      const langs = translated.items.map((item) => item.lang.toUpperCase()).join(", ");
      setSuccess(copy.translateSuccess(langs));
      setTranslatedDefinitions(translated.items);
      list.refetch();
    } catch (e) {
      setActionError(e instanceof ApiError ? e : new ApiError(0, "TRANSLATE_ERROR", String(e)));
    } finally {
      setTranslating(false);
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
                  {formGroups.map((group) => {
                    const isSelected = group.definitions.some((definition) => editingId === definition.id);
                    const preferred = preferredDefinitionForGroup(group, language);
                    return (
                      <div
                        className={`rounded-xl border p-3 transition ${
                          isSelected
                            ? "border-ink-soft/40 bg-surface-subtle shadow-card"
                            : "border-line bg-surface hover:border-line-strong"
                        }`}
                        key={group.key}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {preferred.title}
                            </p>
                            <p className="mt-1 font-mono text-xs text-ink-muted">
                              {group.name} - v{group.version}
                            </p>
                          </div>
                          {group.definitions.some((definition) => definition.is_active) && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                              {copy.active}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-ink-muted">
                          {copy.fieldsCount(preferred.fields.length)}
                          {" · "}
                          {formatDateTime(preferred.updated_at)}
                        </p>

                        <div className="mt-3 space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                            {copy.translationsLabel}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {group.definitions.map((definition) => {
                              const lang = (definition.lang ?? "ca").toUpperCase();
                              const editingThis = editingId === definition.id;
                              return (
                                <div
                                  className={`flex items-center gap-1 rounded-xl border px-2 py-1 ${
                                    editingThis
                                      ? "border-ink-soft/50 bg-surface"
                                      : "border-line bg-surface-subtle"
                                  }`}
                                  key={definition.id}
                                >
                                  <Button
                                    onClick={() => editDefinition(definition)}
                                    size="sm"
                                    type="button"
                                    variant={editingThis ? "secondary" : "ghost"}
                                  >
                                    {copy.editTranslation(lang)}
                                  </Button>
                                  <Button
                                    disabled={definition.is_active || activatingId === definition.id}
                                    onClick={() => void activate(definition)}
                                    size="sm"
                                    type="button"
                                    variant="ghost"
                                  >
                                    {definition.is_active
                                      ? copy.active
                                      : activatingId === definition.id
                                        ? copy.activating
                                        : copy.activate}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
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
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr),minmax(13rem,0.35fr)]">
              <TextInput
                label={copy.titleLabel}
                maxLength={255}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                    name: shouldAutoGenerateFormName(current.name)
                      ? slugify(event.target.value, "nou_formulari")
                      : current.name,
                  }))
                }
                required
                value={form.title}
              />
              <SelectField
                label={copy.momentLabel}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    moment: event.target.value === "" ? null : event.target.value,
                  }))
                }
                value={form.moment ?? ""}
              >
                <option value="">{copy.momentNone}</option>
                {Object.entries(copy.momentOptions).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </SelectField>
              <TextInput
                label={copy.descriptionLabel}
                maxLength={2000}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                value={form.description ?? ""}
                wrapperClassName="lg:col-span-2"
              />
            </div>

            <details className="rounded-xl border border-line bg-surface-subtle p-4">
              <summary className="cursor-pointer text-sm font-semibold text-ink">
                {copy.nameLabel}, {copy.versionLabel}, {copy.contentLangLabel}
              </summary>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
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
                <SelectField
                  label={copy.contentLangLabel}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, lang: event.target.value }))
                  }
                  value={form.lang ?? "ca"}
                >
                  {Object.entries(copy.contentLangOptions).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </SelectField>
              </div>
            </details>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{copy.fieldsTitle}</h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    {copy.fieldsHint}
                  </p>
                </div>
                <Button icon={Plus} onClick={addField} size="sm" type="button" variant="secondary">
                  {copy.addField}
                </Button>
              </div>

              <div className="space-y-3">
                {form.fields.map((field, fieldIndex) => {
                  const hasExtraSettings = field.type !== "text" && field.type !== "textarea";
                  return (
                    <div
                      className="grid gap-3 rounded-xl border border-line bg-surface-subtle p-3 lg:grid-cols-[auto,minmax(0,1fr),minmax(10rem,0.45fr),auto]"
                      key={fieldIndex}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink-soft">
                        {fieldIndex + 1}
                      </span>

                      <TextInput
                        label={copy.labelLabel}
                        maxLength={500}
                        onChange={(event) => updateField(fieldIndex, { label: event.target.value })}
                        required
                        value={field.label}
                      />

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

                      <div className="flex items-end gap-2">
                        <label className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink-soft">
                          <input
                            checked={field.required}
                            className="h-4 w-4 rounded border-line-strong text-ink-soft focus:ring-ink/20"
                            onChange={(event) => updateField(fieldIndex, { required: event.target.checked })}
                            type="checkbox"
                          />
                          {copy.required}
                        </label>
                        <Button
                          aria-label={copy.moveUp}
                          className="w-8 px-0"
                          disabled={fieldIndex === 0}
                          icon={ArrowUp}
                          onClick={() => moveField(fieldIndex, -1)}
                          size="sm"
                          title={copy.moveUp}
                          type="button"
                          variant="ghost"
                        />
                        <Button
                          aria-label={copy.moveDown}
                          className="w-8 px-0"
                          disabled={fieldIndex === form.fields.length - 1}
                          icon={ArrowDown}
                          onClick={() => moveField(fieldIndex, 1)}
                          size="sm"
                          title={copy.moveDown}
                          type="button"
                          variant="ghost"
                        />
                        <Button
                          aria-label={copy.remove}
                          className="w-8 px-0"
                          disabled={form.fields.length <= 1}
                          icon={Trash2}
                          onClick={() => removeField(fieldIndex)}
                          size="sm"
                          title={copy.remove}
                          type="button"
                          variant="danger"
                        />
                      </div>

                      {hasExtraSettings && (
                        <details className="rounded-xl border border-line bg-surface p-3 lg:col-span-4">
                          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                            {copy.optionsTitle}
                          </summary>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <div />
                            <div className="flex flex-wrap gap-2">
                              {field.type === "numeric_scale" && (
                                <>
                                  <span className="flex items-center text-xs text-ink-muted">{copy.scalePresetsLabel}:</span>
                                  {[[1, 5], [1, 7], [1, 9], [0, 10]].map(([min, max]) => (
                                    <Button
                                      key={`${min}-${max}`}
                                      onClick={() =>
                                        setForm((current) => ({
                                          ...current,
                                          fields: current.fields.map((f, fi) =>
                                            fi !== fieldIndex ? f : { ...f, options: scaleOptionsFromRange(min, max) },
                                          ),
                                        }))
                                      }
                                      size="sm"
                                      type="button"
                                      variant="ghost"
                                    >
                                      {min}-{max}
                                    </Button>
                                  ))}
                                </>
                              )}
                              {(field.type === "word_list" || field.type === "number_pair" || field.type === "select") && (
                                <Button
                                  onClick={() => {
                                    const words = copy.templates[field.type === "number_pair" ? "number_pair" : "word_list"];
                                    setForm((current) => ({
                                      ...current,
                                      fields: current.fields.map((f, fi) =>
                                        fi !== fieldIndex
                                          ? f
                                          : {
                                              ...f,
                                              options: words.map((word, wi) => ({
                                                label: word,
                                                value: slugify(word, `${copy.optionFallback}_${wi + 1}`),
                                                ordre: wi + 1,
                                              })),
                                            },
                                      ),
                                    }));
                                  }}
                                  size="sm"
                                  type="button"
                                  variant="ghost"
                                >
                                  {copy.templatesLabel}
                                </Button>
                              )}
                              {(field.type === "word_list" || field.type === "select") && (
                                <Button
                                  icon={Plus}
                                  onClick={() => addOption(fieldIndex)}
                                  size="sm"
                                  type="button"
                                  variant="secondary"
                                >
                                  {copy.addOption}
                                </Button>
                              )}
                            </div>
                          </div>

                          {field.type === "number" ? (
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              <TextInput
                                className="font-mono"
                                label={copy.numberMinLabel}
                                onChange={(event) =>
                                  updateConfig(fieldIndex, {
                                    min: event.target.value === "" ? null : Number(event.target.value),
                                  })
                                }
                                type="number"
                                value={
                                  field.config?.min === null || field.config?.min === undefined
                                    ? ""
                                    : String(field.config.min)
                                }
                              />
                              <TextInput
                                className="font-mono"
                                label={copy.numberMaxLabel}
                                onChange={(event) =>
                                  updateConfig(fieldIndex, {
                                    max: event.target.value === "" ? null : Number(event.target.value),
                                  })
                                }
                                type="number"
                                value={
                                  field.config?.max === null || field.config?.max === undefined
                                    ? ""
                                    : String(field.config.max)
                                }
                              />
                            </div>
                          ) : field.type === "likert_1_7" ? (
                            <div className="mt-3 space-y-2">
                              <div className="grid gap-3 sm:grid-cols-2">
                                <TextInput
                                  label={copy.likertMinLabel}
                                  maxLength={80}
                                  onChange={(event) =>
                                    updateConfig(fieldIndex, { min_label: event.target.value })
                                  }
                                  value={String(field.config?.min_label ?? "")}
                                />
                                <TextInput
                                  label={copy.likertMaxLabel}
                                  maxLength={80}
                                  onChange={(event) =>
                                    updateConfig(fieldIndex, { max_label: event.target.value })
                                  }
                                  value={String(field.config?.max_label ?? "")}
                                />
                              </div>
                              <p className="text-xs text-ink-muted">{copy.likertScaleHint}</p>
                            </div>
                          ) : field.type === "boolean" ? (
                            <p className="mt-3 rounded-xl border border-dashed border-line-strong bg-surface-subtle px-3 py-2 text-sm text-ink-muted">
                              {copy.booleanInfo}
                            </p>
                          ) : field.type === "hidden" ? (
                            <p className="mt-3 rounded-xl border border-dashed border-line-strong bg-surface-subtle px-3 py-2 text-sm text-ink-muted">
                              {copy.hiddenInfo}
                            </p>
                          ) : field.type === "numeric_scale" ? (
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              {field.options.slice(0, 2).map((option, optionIndex) => (
                                <div
                                  className="grid gap-3 rounded-xl border border-line bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1fr),minmax(0,0.6fr)]"
                                  key={optionIndex}
                                >
                                  <TextInput
                                    label={optionIndex === 0 ? copy.scaleMinLabel : copy.scaleMaxLabel}
                                    maxLength={50}
                                    onChange={(event) =>
                                      updateOption(fieldIndex, optionIndex, { label: event.target.value })
                                    }
                                    placeholder={optionIndex === 0 ? "p.ex. Molt poc" : "p.ex. Molt"}
                                    required
                                    value={option.label}
                                  />
                                  <TextInput
                                    className="font-mono"
                                    label={copy.optionValueLabel}
                                    maxLength={10}
                                    onChange={(event) =>
                                      updateOption(fieldIndex, optionIndex, { value: event.target.value })
                                    }
                                    required
                                    value={option.value}
                                  />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                              {field.options.map((option, optionIndex) => (
                                <div
                                  className="grid gap-3 rounded-xl border border-line bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1fr),auto]"
                                  key={optionIndex}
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
                                  {(field.type === "word_list" || field.type === "select") && (
                                    <div className="flex items-end">
                                      <Button
                                        aria-label={copy.remove}
                                        className="w-8 px-0"
                                        disabled={field.options.length <= 1}
                                        icon={Trash2}
                                        onClick={() => removeOption(fieldIndex, optionIndex)}
                                        size="sm"
                                        title={copy.remove}
                                        type="button"
                                        variant="danger"
                                      />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </details>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <ErrorAlert error={actionError} />
            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-900/70 px-4 py-3 text-sm text-emerald-100">
                <p>{success}</p>
                {translatedDefinitions.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-emerald-100/80">{copy.reviewTranslations}</span>
                    {translatedDefinitions.map((definition) => {
                      const lang = (definition.lang ?? "ca").toUpperCase();
                      return (
                        <Button
                          key={definition.id}
                          onClick={() => editDefinition(definition)}
                          size="sm"
                          type="button"
                          variant="secondary"
                        >
                          {copy.editTranslation(lang)}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={saving || translating} type="submit">
                {saving ? copy.saving : copy.save}
              </Button>
              <Button
                disabled={saving || translating}
                icon={Languages}
                onClick={() => void saveAndTranslate()}
                type="button"
                variant="secondary"
              >
                {translating ? copy.translating : copy.saveAndTranslate}
              </Button>
              <Button disabled={saving || translating} onClick={startNew} type="button" variant="ghost">
                {copy.clear}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
