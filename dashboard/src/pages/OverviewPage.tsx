import { analyticsApi, questionnaireApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { SummaryCards } from "../components/dashboard/SummaryCards";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatPercent } from "../utils/format";

export default function OverviewPage() {
  const { analyticsQuery } = useResearchFilters();

  const overview = useAsyncResource(`overview:${analyticsQuery}`, () =>
    analyticsApi.overview(analyticsQuery),
  );

  const qAgg = useAsyncResource("questionnaire-aggregate", () => questionnaireApi.aggregate());

  return (
    <div>
      <PageHeader
        title="Resum de l’estudi"
        description="Mètriques agregades des de l’API. Ajusta filtres per restringir sessions i respostes."
      />
      <div className="mb-6 space-y-4">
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
          <SummaryCards
            participants={overview.data.participants}
            sessions={overview.data.sessions}
            trials={overview.data.trials}
            meanAccuracy={overview.data.mean_accuracy}
            meanRtMs={overview.data.mean_rt_ms}
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Card title="Qüestionaris (global)" subtitle="Camp opcional nivell_ansietat">
              {qAgg.loading && (
                <div className="flex justify-center py-6">
                  <Spinner className="h-6 w-6" />
                </div>
              )}
              <ErrorAlert error={qAgg.error} onRetry={qAgg.refetch} />
              {qAgg.data && !qAgg.loading && (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-slate-500">Total qüestionaris</dt>
                    <dd className="text-lg font-semibold text-slate-100">{qAgg.data.total_questionnaires}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Amb ansietat numèrica</dt>
                    <dd className="text-lg font-semibold text-slate-100">{qAgg.data.with_nivell_ansietat}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Mitjana nivell ansietat</dt>
                    <dd className="text-lg font-semibold text-slate-100">
                      {qAgg.data.mean_nivell_ansietat != null
                        ? qAgg.data.mean_nivell_ansietat.toFixed(2)
                        : "—"}
                    </dd>
                  </div>
                </dl>
              )}
            </Card>
            <Card title="Filtres actius" subtitle="Eco del que rep l’API">
              <pre className="max-h-40 overflow-auto rounded-md bg-slate-950 p-3 text-xs text-slate-400 scrollbar-thin">
                {JSON.stringify(overview.data.meta?.filters ?? null, null, 2)}
              </pre>
              <p className="mt-3 text-xs text-slate-500">
                Precisió mitjana global (filtre):{" "}
                <span className="font-medium text-slate-300">
                  {formatPercent(overview.data.mean_accuracy)}
                </span>
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
