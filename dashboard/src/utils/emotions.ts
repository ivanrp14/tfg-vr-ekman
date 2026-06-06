import i18n from "../i18n";

export const emotionOrder = [
  "alegria",
  "tristesa",
  "por",
  "enfado",
  "sorpresa",
  "fastig",
  "neutral",
];

export const emotionColors: Record<string, string> = {
  alegria: "#EF9F27",
  tristesa: "#378ADD",
  por: "#7F77DD",
  enfado: "#E24B4A",
  sorpresa: "#1D9E75",
  fastig: "#D4537E",
  neutral: "#888780",
};

/** Returns the localised display label for a backend emotion key. */
export function formatEmotionLabel(value: string): string {
  return i18n.t(`emotion.${value}`, { defaultValue: value });
}

export type Valence = "positive" | "neutral" | "negative";

export const valenceOrder: Valence[] = ["positive", "neutral", "negative"];

const valenceByEmotion: Record<string, Valence> = {
  alegria: "positive",
  sorpresa: "positive",
  neutral: "neutral",
  tristesa: "negative",
  por: "negative",
  fastig: "negative",
  enfado: "negative",
};

export function valenceOf(emotion: string): Valence | null {
  return valenceByEmotion[emotion] ?? null;
}

export const valenceColors: Record<Valence, string> = {
  positive: "#1D9E75",
  neutral: "#888780",
  negative: "#E24B4A",
};

export function valenceLabel(value: Valence): string {
  return i18n.t(`valence.${value}`, { defaultValue: value });
}
