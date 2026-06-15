import i18n from "../i18n";

export const emotionOrder = [
  "joy",
  "sadness",
  "fear",
  "anger",
  "surprise",
  "disgust",
  "neutral",
];

export const emotionColors: Record<string, string> = {
  joy: "#EF9F27",
  sadness: "#378ADD",
  fear: "#7F77DD",
  anger: "#E24B4A",
  surprise: "#1D9E75",
  disgust: "#D4537E",
  neutral: "#888780",
};

/** Returns the localised display label for a backend emotion key. */
export function formatEmotionLabel(value: string): string {
  return i18n.t(`emotion.${value}`, { defaultValue: value });
}

export type Valence = "positive" | "neutral" | "negative";

export const valenceOrder: Valence[] = ["positive", "neutral", "negative"];

const valenceByEmotion: Record<string, Valence> = {
  joy: "positive",
  surprise: "positive",
  neutral: "neutral",
  sadness: "negative",
  fear: "negative",
  disgust: "negative",
  anger: "negative",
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
