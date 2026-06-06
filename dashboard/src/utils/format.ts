import i18n from "../i18n";

export function formatPercent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return "-";
  return `${(x * 100).toFixed(digits)} %`;
}

export function formatMs(x: number | null | undefined): string {
  if (x == null || !Number.isFinite(x)) return "-";
  return `${Math.round(x)} ms`;
}

export function formatScenarioLabel(apiSlug: string): string {
  const normalized: Record<string, string> = {
    museum: "museum",
    museu: "museum",
    relaxed: "relaxed",
    relaxat: "relaxed",
    forest: "relaxed",
    bosc: "relaxed",
    tension: "tension",
    tensio: "tension",
    ui: "ui",
    sense_vr: "ui",
  };
  const key = normalized[apiSlug];
  if (key) {
    return i18n.t(`scenario.${key}`, { defaultValue: apiSlug });
  }
  return apiSlug;
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const lng = i18n.resolvedLanguage ?? i18n.language ?? "ca";
    const localeMap: Record<string, string> = {
      ca: "ca-ES",
      es: "es-ES",
      en: "en-GB",
    };
    const locale = localeMap[lng] ?? "ca-ES";
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: "short",
    }).format(d);
  } catch {
    return iso;
  }
}
