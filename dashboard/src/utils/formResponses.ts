import { formatMs } from "./format";

const skippedTopLevelKeys = new Set([
  "answers",
  "_form",
  "definition_id",
  "name",
  "version",
  "scenario",
  "moment",
  "title",
  "lang",
]);

const fieldLabelsCa: Record<string, string> = {
  activacio: "Com d'activat/da et sents ara mateix?",
  valencia: "Com et sents emocionalment ara mateix?",
  mood_valence: "Com et sents emocionalment ara mateix?",
  mood_arousal: "Quin es el teu nivell d'energia o activacio ara mateix?",
  descans: "Com de descansat/da et sents avui?",
  concentracio: "Com de concentrat/da et sents ara per fer la prova?",
  comoditat_vr: "Com de comode/a et trobes ara mateix amb les ulleres VR?",
  estat_anim: "Estat d'anim",
  comentari: "Comentari",
};

export interface ParsedFormAnswer {
  ordre: number;
  question: string;
  answer: string;
  responseTimeMs: number | null;
}

function humanizeKey(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function labelFromKey(key: string): string {
  return fieldLabelsCa[key] ?? humanizeKey(key);
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) {
    return Number(value);
  }
  return null;
}

function extractResponseTime(entry: Record<string, unknown>): number | null {
  for (const key of [
    "temps_reaccio_ms",
    "response_time_ms",
    "rt_ms",
    "duration_ms",
    "time_ms",
  ]) {
    const parsed = readNumber(entry[key]);
    if (parsed != null && parsed >= 0) return parsed;
  }
  return null;
}

function formatAnswerText(entry: Record<string, unknown>): string {
  const label = entry.label;
  if (typeof label === "string" && label.trim()) return label.trim();

  const value = entry.value;
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "Si" : "No";

  const numeric = readNumber(entry.numeric_value);
  if (numeric != null) return String(numeric);

  return "-";
}

function parseAnswerObject(entry: unknown, fallbackOrder: number): ParsedFormAnswer | null {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  const obj = entry as Record<string, unknown>;

  const field =
    (typeof obj.field === "string" && obj.field) ||
    (typeof obj.key === "string" && obj.key) ||
    "";

  const question =
    (typeof obj.title === "string" && obj.title.trim()) ||
    (field ? labelFromKey(field) : `Pregunta ${fallbackOrder}`);

  const ordre = readNumber(obj.ordre) ?? fallbackOrder;

  return {
    ordre,
    question,
    answer: formatAnswerText(obj),
    responseTimeMs: extractResponseTime(obj),
  };
}

function parseFlatEntry(key: string, value: unknown, order: number): ParsedFormAnswer {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const nested = parseAnswerObject(value, order);
    if (nested) {
      return {
        ...nested,
        question: nested.question || labelFromKey(key),
      };
    }
  }

  let answer = "-";
  if (typeof value === "string") answer = value.trim() || "-";
  else if (typeof value === "number" || typeof value === "boolean") answer = String(value);

  return {
    ordre: order,
    question: labelFromKey(key),
    answer,
    responseTimeMs: null,
  };
}

export function parseFormResponses(responses: Record<string, unknown>): ParsedFormAnswer[] {
  const rows: ParsedFormAnswer[] = [];

  const answers = responses.answers;
  if (Array.isArray(answers)) {
    answers.forEach((entry, index) => {
      const parsed = parseAnswerObject(entry, index + 1);
      if (parsed) rows.push(parsed);
    });
    return rows.sort((a, b) => a.ordre - b.ordre);
  }

  let order = 1;
  for (const [key, value] of Object.entries(responses)) {
    if (skippedTopLevelKeys.has(key) || key.startsWith("_")) continue;
    rows.push(parseFlatEntry(key, value, order));
    order += 1;
  }

  return rows;
}

export function formTotalResponseTimeMs(rows: ParsedFormAnswer[]): number | null {
  const times = rows
    .map((row) => row.responseTimeMs)
    .filter((value): value is number => value != null);
  if (times.length === 0) return null;
  return times.reduce((sum, value) => sum + value, 0);
}

export function formatFormResponseTime(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "-";
  if (ms >= 1000) {
    const seconds = ms / 1000;
    return `${seconds.toLocaleString("ca-ES", { maximumFractionDigits: 1 })} s`;
  }
  return formatMs(ms);
}
