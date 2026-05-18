import { Link } from "react-router-dom";
import { analyticsApi, questionnaireApi } from "../api/client";
import { navigationItems } from "../components/layout/Sidebar";
import { FilterBar } from "../components/filters/FilterBar";
import { SummaryCards } from "../components/dashboard/SummaryCards";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type { AnalyticsMetaFilter } from "../types/api";
import { formatMs, formatPercent, formatScenarioLabel } from "../utils/format";

function buildFilterLabels(filters: AnalyticsMetaFilter | null | undefined): string[] {
  if (!filters) return [];

  return [
    filters.date_from ? `Des de ${filters.date_from}` : null,
    filters.date_to ? `Fins a ${filters.date_to}` : null,
    filters.scenario ? `Escenari ${formatScenarioLabel(filters.scenario)}` : null,
    filters.participant_id ? `Participant ${filters.participant_id}` : null,
  ].filter(Boolean) as string[];
}

export default function OverviewPage() {
  const { analyticsQuery } = useResearchFilters();

  const overview = useAsyncResource(`overview:${analyticsQuery}`, () =>
    analyticsApi.overview(analyticsQuery),
  );
  const qAgg = useAsyncResource("questionnaire-aggregate", () => questionnaireApi.aggregate());

  const quickLinks = navigationItems.filter((item) => item.to !== "/");
  const filterLabels = buildFilterLabels(overview.data?.meta?.filters ?? null);

  return (
    <div>
      <PageHeader
        eyebrow="Inici"
        title="Resum de l'estudi"
        description="Una vista ràpida per entendre el volum de dades, el rendiment general i des d'on continuar la revisió."
      />

      <div className="mt-4">
        <FilterBar />
      </div>

      {overview.loading && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={overview.error} onRetry={overview.refetch} />

      {overview.data && !overview.loading && (
        <>
          <div className="mt-6">
            <SummaryCards
              meanAccuracy={overview.data.mean_accuracy}
              meanRtMs={overview.data.mean_rt_ms}
              participants={overview.data.participants}
              sessions={overview.data.sessions}
              trials={overview.data.trials}
            />
          </div>

          <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.35fr),minmax(0,0.95fr)]">
            <Card
              actions={
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs text-slate-300">
                  {overview.data.sessions} sessions actives
                </span>
              }
              subtitle="Aquesta lectura intenta respondre ràpid a les preguntes més habituals del seguiment."
              title="Lectura ràpida"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Cobertura
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    El conjunt actual agrupa {overview.data.sessions} sessions repartides entre{" "}
                    {overview.data.participants} participants.
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Rendiment
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    La precisió mitjana del conjunt filtrat és{" "}
                    <span className="font-semibold text-white">
                      {formatPercent(overview.data.mean_accuracy)}
                    </span>
                    .
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Temps
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    El temps mitjà de resposta queda en{" "}
                    <span className="font-semibold text-white">
                      {formatMs(overview.data.mean_rt_ms)}
                    </span>
                    .
                  </p>
                </div>
              </div>
            </Card>

            <Card
              subtitle="Accessos per continuar amb la tasca següent sense perdre temps."
              title="Accessos ràpids"
            >
              <div className="grid gap-3">
                {quickLinks.map((item) => (
                  <Link
                    className="rounded-[1.25rem] border border-slate-800 bg-slate-950/35 px-4 py-4 transition hover:border-cyan-300/30 hover:bg-cyan-300/8"
                    key={item.to}
                    to={item.to}
                  >
                    <p className="text-sm font-semibold text-white">{item.label}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-400">{item.description}</p>
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr),minmax(0,0.9fr)]">
            <Card
              subtitle="Resum operatiu del qüestionari previ, sense explotar cap camp concret del JSON."
              title="Qüestionaris"
            >
              {qAgg.loading && (
                <div className="flex justify-center py-8">
                  <Spinner className="h-6 w-6" />
                </div>
              )}
              <ErrorAlert error={qAgg.error} onRetry={qAgg.refetch} />

              {qAgg.data && !qAgg.loading && (
                <>
                  <div className="grid gap-3 sm:grid-cols-1">
                    <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/40 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                        Total
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-white">
                        {qAgg.data.total_questionnaires}
                      </p>
                    </div>
                  </div>
                  {qAgg.data.meta?.note && (
                    <p className="mt-4 text-sm leading-6 text-slate-400">{qAgg.data.meta.note}</p>
                  )}
                </>
              )}
            </Card>

            <Card
              subtitle="Això és exactament el que està fent servir l'API en aquest moment."
              title="Filtres actius"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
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

                <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Resum operatiu
                  </p>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    Hi ha {filterLabels.length} filtres aplicats i la precisió mitjana del conjunt
                    actual és{" "}
                    <span className="font-semibold text-white">
                      {formatPercent(overview.data.mean_accuracy)}
                    </span>
                    .
                  </p>
                </div>

                <details className="rounded-[1.25rem] border border-slate-800 bg-slate-950/30 p-4">
                  <summary className="list-none cursor-pointer text-sm font-semibold text-slate-200">
                    Veure eco tècnic
                  </summary>
                  <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-slate-950/80 p-3 text-xs text-slate-400 scrollbar-thin">
                    {JSON.stringify(overview.data.meta?.filters ?? null, null, 2)}
                  </pre>
                </details>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
