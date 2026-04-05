import { Link } from "react-router-dom";
import { participantsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { Button } from "../components/ui/Button";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { buildParticipantListQuery } from "../utils/queryParams";
import { formatDateTime } from "../utils/format";
import { useEffect, useState } from "react";

export default function ParticipantsPage() {
  const { filters } = useResearchFilters();
  const [skip, setSkip] = useState(0);
  const limit = 40;
  const q = buildParticipantListQuery(filters, { skip, limit });
  const key = `participants:${q}`;

  useEffect(() => {
    setSkip(0);
  }, [filters.dateFrom, filters.dateTo]);

  const res = useAsyncResource(key, () => participantsApi.list(q));

  return (
    <div>
      <PageHeader
        title="Participants"
        description="Registres creats des de Unity. Els filtres de data s’apliquen a creat_a."
      />
      <div className="mb-6">
        <FilterBar showParticipant={false} showScenario={false} />
      </div>

      {res.loading && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={res.error} onRetry={res.refetch} />

      {res.data && !res.loading && (
        <Card title={`Llistat (${res.data.total} total)`} subtitle={`Mostrant ${res.data.items.length} files`}>
          {res.data.items.length === 0 ? (
            <EmptyState title="No hi ha participants" hint="Prova a ampliar el rang de dates." />
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Codi</th>
                      <th className="py-2 pr-3">Id</th>
                      <th className="py-2 pr-3">Edat</th>
                      <th className="py-2 pr-3">Creat</th>
                      <th className="py-2 pr-3 text-right">Sessions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.data.items.map((p) => (
                      <tr key={p.id} className="border-b border-slate-800/80">
                        <td className="py-2 pr-3 font-medium text-slate-200">{p.codi}</td>
                        <td className="py-2 pr-3 font-mono text-xs text-slate-500">{p.id}</td>
                        <td className="py-2 pr-3 text-slate-400">{p.edat ?? "—"}</td>
                        <td className="py-2 pr-3 text-slate-400">{formatDateTime(p.creat_a)}</td>
                        <td className="py-2 text-right">
                          <Link
                            to={`/sessions?participant=${encodeURIComponent(p.id)}`}
                            className="text-indigo-400 hover:underline"
                          >
                            Veure sessions
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Button variant="secondary" disabled={skip <= 0} type="button" onClick={() => setSkip((s) => Math.max(0, s - limit))}>
                  Anterior
                </Button>
                <span className="text-xs text-slate-500">
                  {skip + 1}–{Math.min(skip + limit, res.data.total)} de {res.data.total}
                </span>
                <Button
                  variant="secondary"
                  disabled={skip + limit >= res.data.total}
                  type="button"
                  onClick={() => setSkip((s) => s + limit)}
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
