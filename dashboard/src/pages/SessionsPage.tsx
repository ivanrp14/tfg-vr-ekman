import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { sessionsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatDateTime, formatScenarioLabel } from "../utils/format";
import { buildSessionListQuery } from "../utils/queryParams";

function getStatusClassName(status: string) {
  const value = status.toLowerCase();

  if (value.includes("complete") || value.includes("done") || value.includes("final")) {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-200";
  }

  if (value.includes("cancel") || value.includes("error") || value.includes("fail")) {
    return "border-rose-400/20 bg-rose-400/10 text-rose-200";
  }

  return "border-amber-400/20 bg-amber-400/10 text-amber-200";
}

export default function SessionsPage() {
  const { filters, setFilters } = useResearchFilters();
  const [searchParams] = useSearchParams();
  const [skip, setSkip] = useState(0);
  const limit = 30;

  useEffect(() => {
    const participant = searchParams.get("participant");
    if (participant) {
      setFilters({ participantId: participant });
    }
  }, [searchParams, setFilters]);

  useEffect(() => {
    setSkip(0);
  }, [filters.dateFrom, filters.dateTo, filters.scenario, filters.participantId]);

  const query = buildSessionListQuery(filters, { skip, limit });
  const resource = useAsyncResource(`sessions:${query}`, () => sessionsApi.list(query));

  return (
    <div>
      <PageHeader
        eyebrow="Seguiment"
        title="Sessions"
        description="Execucions del protocol amb estat, escenari i accés al detall."
      />

      <div className="mt-4">
        <FilterBar compact />
      </div>

      {resource.loading && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={resource.error} onRetry={resource.refetch} />

      {resource.data && !resource.loading && (
        <div className="mt-5">
          <Card
            actions={
              <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs text-slate-300">
                Pàgina {Math.floor(skip / limit) + 1}
              </span>
            }
            subtitle={`Mostrant fins a ${limit} sessions per pàgina.`}
            title={`Sessions (${resource.data.total})`}
          >
            {resource.data.items.length === 0 ? (
              <EmptyState
                hint="Amplia dates, neteja el participant o canvia l'escenari."
                title="No hi ha sessions amb aquests filtres"
              />
            ) : (
              <>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
                        <th className="py-3 pr-3">Inici</th>
                        <th className="py-3 pr-3">Escenari</th>
                        <th className="py-3 pr-3">Estat</th>
                        <th className="py-3 pr-3">Respostes</th>
                        <th className="py-3 pr-3 font-mono text-[11px]">Participant</th>
                        <th className="py-3 text-right">Acció</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {resource.data.items.map((session) => (
                        <tr className="transition hover:bg-slate-950/40" key={session.id}>
                          <td className="py-3 pr-3 text-slate-300">
                            {formatDateTime(session.inici_a)}
                          </td>
                          <td className="py-3 pr-3 text-slate-300">
                            {formatScenarioLabel(session.scenario)}
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(session.status)}`}
                            >
                              {session.status}
                            </span>
                          </td>
                          <td className="py-3 pr-3 tabular-nums text-slate-400">
                            {session.n_respostes}
                          </td>
                          <td className="max-w-[12rem] truncate py-3 pr-3 font-mono text-[11px] text-slate-500">
                            {session.participant_id}
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              className="inline-flex rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20"
                              to={`/sessions/${session.id}`}
                            >
                              Detall
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    disabled={skip <= 0}
                    onClick={() => setSkip((value) => Math.max(0, value - limit))}
                    type="button"
                    variant="secondary"
                  >
                    Anterior
                  </Button>

                  <span className="text-sm text-slate-500">
                    {skip + 1} - {Math.min(skip + limit, resource.data.total)} de{" "}
                    {resource.data.total}
                  </span>

                  <Button
                    disabled={skip + limit >= resource.data.total}
                    onClick={() => setSkip((value) => value + limit)}
                    type="button"
                    variant="secondary"
                  >
                    Següent
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
