import { useState } from "react";
import { ApiError, exportApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { useResearchFilters } from "../hooks/FilterContext";
import { formatScenarioLabel } from "../utils/format";

type ExportOption = {
  id: string;
  label: string;
  description: string;
  run: () => Promise<void>;
};

export default function ExportsPage() {
  const { filters, analyticsQuery } = useResearchFilters();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const filterLabels = [
    filters.dateFrom ? `Des de ${filters.dateFrom}` : null,
    filters.dateTo ? `Fins a ${filters.dateTo}` : null,
    filters.scenario ? formatScenarioLabel(filters.scenario) : null,
    filters.participantId ? `Participant ${filters.participantId}` : null,
  ].filter(Boolean) as string[];

  async function run(label: string, fn: () => Promise<void>) {
    setError(null);
    setBusy(label);

    try {
      await fn();
    } catch (eventError) {
      setError(
        eventError instanceof ApiError
          ? eventError
          : new ApiError(0, "EXPORT_ERROR", String(eventError)),
      );
    } finally {
      setBusy(null);
    }
  }

  const csvExports: ExportOption[] = [
    {
      id: "responses",
      label: "responses.csv",
      description: "Totes les respostes individuals segons la selecció actual.",
      run: () => exportApi.responsesCsv(analyticsQuery),
    },
    {
      id: "sessions",
      label: "sessions.csv",
      description: "Sessions amb estat, dates i metadades del flux VR.",
      run: () => exportApi.sessionsCsv(analyticsQuery),
    },
    {
      id: "questionnaires",
      label: "questionnaires.csv",
      description: "Qüestionaris previs associats a les sessions filtrades.",
      run: () => exportApi.questionnairesCsv(analyticsQuery),
    },
    {
      id: "face",
      label: "face-tracking.csv",
      description: "Dades exportables del face tracking per a una anàlisi posterior.",
      run: () => exportApi.faceTrackingCsv(analyticsQuery),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Descàrregues"
        title="Exportacions"
        description="Prepara fitxers llestos per a anàlisi externa. Els CSV usen els mateixos filtres que veus aplicats a la resta del panell."
      />

      <div className="mt-4">
        <FilterBar />
      </div>

      <div className="mt-6">
        <Card
          subtitle="Tria una sortida ràpida per a l'anàlisi diària o el dataset complet si vols treballar fora del panell."
          title="Centre de descàrregues"
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-[1.25rem] border border-cyan-400/20 bg-cyan-400/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-100/80">
                CSV filtrats
              </p>
              <p className="mt-3 text-sm leading-6 text-cyan-50">
                Ideals per revisar una cohort concreta sense arrossegar soroll extra.
              </p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/35 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                Filtres actius
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                {filterLabels.length > 0
                  ? `${filterLabels.length} aplicats sobre sessions, analítiques i exportacions.`
                  : "No hi ha filtres aplicats ara mateix."}
              </p>
            </div>
            <div className="rounded-[1.25rem] border border-amber-400/20 bg-amber-400/8 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-100/80">
                Export complet
              </p>
              <p className="mt-3 text-sm leading-6 text-amber-50/90">
                Millor per a lliuraments finals, còpies de seguretat o anàlisis globals.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <ErrorAlert error={error} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.25fr),360px]">
        <Card
          subtitle="Aquests fitxers respecten exactament la selecció actual del panell."
          title="Exports filtrats"
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {filterLabels.length > 0 ? (
              filterLabels.map((label) => (
                <span
                  className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs text-slate-300"
                  key={label}
                >
                  {label}
                </span>
              ))
            ) : (
              <span className="rounded-full border border-slate-800 bg-slate-950/50 px-3 py-1 text-xs text-slate-500">
                Sense filtres actius
              </span>
            )}
          </div>

          <div className="space-y-3">
            {csvExports.map((item) => (
              <div
                className="flex flex-col gap-3 rounded-[1.25rem] border border-slate-800 bg-slate-950/35 p-4 md:flex-row md:items-center md:justify-between"
                key={item.id}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">{item.description}</p>
                </div>
                <Button
                  className="md:shrink-0"
                  disabled={!!busy}
                  onClick={() => void run(item.id, item.run)}
                  type="button"
                  variant="secondary"
                >
                  {busy === item.id ? "Preparant..." : "Descarregar"}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card
          subtitle="Aquest endpoint ignora filtres i retorna el dataset complet."
          title="Dataset complet"
        >
          <div className="rounded-[1.25rem] border border-amber-400/20 bg-amber-400/8 p-4">
            <p className="text-sm leading-6 text-amber-100">
              Pot trigar més i generar un fitxer pesat. Fes-lo servir quan necessitis el conjunt
              complet per a l'anàlisi fora del panell.
            </p>
          </div>

          <Button
            className="mt-4 w-full"
            disabled={!!busy}
            onClick={() => void run("full", () => exportApi.fullJson())}
            type="button"
            variant="primary"
          >
            {busy === "full" ? "Preparant..." : "Descarregar export-full.json"}
          </Button>

          <p className="mt-4 text-sm leading-6 text-slate-400">
            Si només necessites revisar una cohort concreta, és millor fer servir primer els CSV
            filtrats per treballar amb menys soroll.
          </p>
        </Card>
      </div>
    </div>
  );
}
