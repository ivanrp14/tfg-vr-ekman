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

export function formatEmotionLabel(value: string): string {
  const labels: Record<string, string> = {
    alegria: "Alegria",
    tristesa: "Tristesa",
    por: "Por",
    enfado: "Enfadat",
    sorpresa: "Sorpresa",
    fastig: "Fàstic",
    neutral: "Neutral",
  };
  return labels[value] ?? value;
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
  const labels: Record<Valence, string> = {
    positive: "Positiva",
    neutral: "Neutra",
    negative: "Negativa",
  };
  return labels[value];
}
