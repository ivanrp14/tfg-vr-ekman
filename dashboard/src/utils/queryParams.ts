import type { ResearchFilters } from "../types/filters";

function appendDateFilters(p: URLSearchParams, f: Pick<ResearchFilters, "dateFrom" | "dateTo">): void {
  if (f.dateFrom.trim()) {
    p.set("date_from", `${f.dateFrom.trim()}T00:00:00`);
  }
  if (f.dateTo.trim()) {
    p.set("date_to", `${f.dateTo.trim()}T23:59:59.999`);
  }
}

/** Query string for analytics and CSV exports (optional filters). */
export function buildAnalyticsQuery(f: ResearchFilters): string {
  const p = new URLSearchParams();
  appendDateFilters(p, f);
  if (f.scenario.trim()) {
    p.set("scenario", f.scenario.trim());
  }
  if (f.participantId.trim()) {
    p.set("participant_id", f.participantId.trim());
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function buildSessionListQuery(
  f: ResearchFilters,
  pagination: { skip: number; limit: number },
): string {
  const p = new URLSearchParams();
  p.set("skip", String(pagination.skip));
  p.set("limit", String(pagination.limit));
  appendDateFilters(p, f);
  if (f.scenario.trim()) {
    p.set("scenario", f.scenario.trim());
  }
  if (f.participantId.trim()) {
    p.set("participant_id", f.participantId.trim());
  }
  return `?${p.toString()}`;
}

export function buildParticipantListQuery(
  f: Pick<ResearchFilters, "dateFrom" | "dateTo">,
  pagination: { skip: number; limit: number },
): string {
  const p = new URLSearchParams();
  p.set("skip", String(pagination.skip));
  p.set("limit", String(pagination.limit));
  appendDateFilters(p, f);
  return `?${p.toString()}`;
}
