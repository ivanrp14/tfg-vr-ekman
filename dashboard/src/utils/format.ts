export function formatPercent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return "-";
  return `${(x * 100).toFixed(digits)} %`;
}

export function formatMs(x: number | null | undefined): string {
  if (x == null || !Number.isFinite(x)) return "-";
  return `${Math.round(x)} ms`;
}

export function formatScenarioLabel(apiSlug: string): string {
  const map: Record<string, string> = {
    museum: "Museu",
    forest: "Bosc",
    relaxed: "Relaxat",
    ui: "UI (sense VR)",
    tension: "Tensió",
    museu: "Museu",
    bosc: "Bosc",
    relaxat: "Relaxat",
    sense_vr: "UI (sense VR)",
    tensio: "Tensió",
  };
  return map[apiSlug] ?? apiSlug;
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("ca-ES", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(d);
  } catch {
    return iso;
  }
}
