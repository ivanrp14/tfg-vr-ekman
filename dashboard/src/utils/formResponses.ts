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

const fallbackFieldLabels: Record<string, string> = {
  activacio: "How activated do you feel right now?",
  valencia: "How do you feel emotionally right now?",
  mood_valence: "How do you feel emotionally right now?",
  mood_arousal: "What is your energy or activation level right now?",
  descans: "How rested do you feel today?",
  concentracio: "How focused do you feel for the test?",
  comoditat_vr: "How comfortable are you with the VR headset right now?",
  estat_anim: "Mood",
  comentari: "Comment",
};

export interface ParsedFormAnswer {
  order: number;
  question: string;
  answer: string;
  responseTimeMs: number | null;
}

function humanizeKey(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function labelFromKey(key: string): string {
  return fallbackFieldLabels[key] ?? humanizeKey(key);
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
    "reaction_time_ms",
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
  if (typeof value === "boolean") return value ? "Yes" : "No";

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
    (field ? labelFromKey(field) : `Question ${fallbackOrder}`);

  const order = readNumber(obj.order) ?? fallbackOrder;

  return {
    order,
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
    order: order,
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
    return rows.sort((a, b) => a.order - b.order);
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
    return `${seconds.toLocaleString("en-GB", { maximumFractionDigits: 1 })} s`;
  }
  return formatMs(ms);
}
