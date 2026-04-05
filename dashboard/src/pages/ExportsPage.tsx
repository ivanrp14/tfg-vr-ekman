import { useState } from "react";
import { ApiError, exportApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { useResearchFilters } from "../hooks/FilterContext";

export default function ExportsPage() {
  const { analyticsQuery } = useResearchFilters();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const q = analyticsQuery;

  async function run(label: string, fn: () => Promise<void>) {
    setError(null);
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "EXPORT_ERROR", String(e)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Exportacions"
        description="Baixa CSV filtrats (mateixos paràmetres que analítiques) o JSON complet del dataset."
      />
      <div className="mb-6">
        <FilterBar />
      </div>

      <ErrorAlert error={error} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="CSV (filtrats)" subtitle={`Query actual: ${q || "(sense filtre)"}`}>
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              disabled={!!busy}
              type="button"
              onClick={() => void run("responses", () => exportApi.responsesCsv(q))}
            >
              {busy === "responses" ? "Generant…" : "responses.csv"}
            </Button>
            <Button
              variant="secondary"
              disabled={!!busy}
              type="button"
              onClick={() => void run("sessions", () => exportApi.sessionsCsv(q))}
            >
              {busy === "sessions" ? "Generant…" : "sessions.csv"}
            </Button>
            <Button
              variant="secondary"
              disabled={!!busy}
              type="button"
              onClick={() => void run("quest", () => exportApi.questionnairesCsv(q))}
            >
              {busy === "questionnaires" ? "Generant…" : "questionnaires.csv"}
            </Button>
            <Button
              variant="secondary"
              disabled={!!busy}
              type="button"
              onClick={() => void run("face", () => exportApi.faceTrackingCsv(q))}
            >
              {busy === "face" ? "Generant…" : "face-tracking.csv"}
            </Button>
          </div>
        </Card>
        <Card
          title="JSON complet"
          subtitle="Sense filtres al servidor (endpoint /export/full.json); pot ser pesat."
        >
          <Button
            variant="primary"
            disabled={!!busy}
            type="button"
            onClick={() => void run("full", () => exportApi.fullJson())}
          >
            {busy === "full" ? "Generant…" : "Baixar export-full.json"}
          </Button>
          <p className="mt-4 text-xs text-slate-500">
            Els CSV respecten data, escenari i participant seleccionats a la barra de filtres.
          </p>
        </Card>
      </div>
    </div>
  );
}
