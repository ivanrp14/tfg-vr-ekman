import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { sessionsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Button } from "../components/ui/Button";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatDateTime, formatScenarioLabel } from "../utils/format";
import { buildSessionListQuery } from "../utils/queryParams";

export default function SessionsPage() {
  const { filters, setFilters } = useResearchFilters();
  const [searchParams] = useSearchParams();
  const [skip, setSkip] = useState(0);
  const limit = 30;

  useEffect(() => {
    const p = searchParams.get("participant");
    if (p) {
      setFilters({ participantId: p });
    }
  }, [searchParams, setFilters]);

  useEffect(() => {
    setSkip(0);
  }, [filters.dateFrom, filters.dateTo, filters.scenario, filters.participantId]);

  const q = buildSessionListQuery(filters, { skip, limit });
  const res = useAsyncResource(`sessions:${q}`, () => sessionsApi.list(q));

  return (
    <div>
      <PageHeader
        title="Sessions"
        description="Estat del protocol VR, enllaç al detall i al qüestionari."
      />
      <div className="mb-6">
        <FilterBar />
      </div>

      {res.loading && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={res.error} onRetry={res.refetch} />

      {res.data && !res.loading && (
        <Card title={`Sessions (${res.data.total})`} subtitle={`Mostrant fins a ${limit} per pàgina`}>
          {res.data.items.length === 0 ? (
            <EmptyState title="Cap sessió amb aquests filtres" hint="Prova a treure el participant o ampliar dates." />
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Inici</th>
                      <th className="py-2 pr-3">Escenari</th>
                      <th className="py-2 pr-3">Estat</th>
                      <th className="py-2 pr-3">Respostes</th>
                      <th className="py-2 pr-3 font-mono text-[10px]">Participant</th>
                      <th className="py-2 pr-3 text-right">Accions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.data.items.map((s) => (
                      <tr key={s.id} className="border-b border-slate-800/80">
                        <td className="py-2 pr-3 text-slate-300">{formatDateTime(s.inici_a)}</td>
                        <td className="py-2 pr-3 text-slate-300">{formatScenarioLabel(s.scenario)}</td>
                        <td className="py-2 pr-3">
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">{s.status}</span>
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-slate-400">{s.n_respostes}</td>
                        <td className="max-w-[8rem] truncate py-2 pr-3 font-mono text-[10px] text-slate-500">
                          {s.participant_id}
                        </td>
                        <td className="py-2 text-right">
                          <Link className="text-indigo-400 hover:underline" to={`/sessions/${s.id}`}>
                            Detall
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Button variant="secondary" disabled={skip <= 0} type="button" onClick={() => setSkip((x) => Math.max(0, x - limit))}>
                  Anterior
                </Button>
                <span className="text-xs text-slate-500">
                  {skip + 1}–{Math.min(skip + limit, res.data.total)} de {res.data.total}
                </span>
                <Button
                  variant="secondary"
                  disabled={skip + limit >= res.data.total}
                  type="button"
                  onClick={() => setSkip((x) => x + limit)}
                >
                  Següent
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
