import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { participantsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type { ParticipantOut } from "../types/api";
import { formatDateTime } from "../utils/format";
import { buildParticipantListQuery } from "../utils/queryParams";

const pendingValues = new Set(["", "na", "web_pending", "pendent"]);

function isParticipantPending(participant: ParticipantOut): boolean {
  return (
    participant.edat == null ||
    pendingValues.has(participant.genere ?? "") ||
    pendingValues.has(participant.pais ?? "") ||
    pendingValues.has(participant.ciutat ?? "") ||
    pendingValues.has(participant.ambit ?? "") ||
    pendingValues.has(participant.estudis ?? "") ||
    pendingValues.has(participant.exp_vr ?? "") ||
    pendingValues.has(participant.ma_dominant ?? "") ||
    pendingValues.has(participant.correccio_visual ?? "") ||
    pendingValues.has(participant.mareig_vr ?? "")
  );
}

export default function ParticipantsPage() {
  const { filters } = useResearchFilters();
  const [skip, setSkip] = useState(0);
  const limit = 40;

  useEffect(() => {
    setSkip(0);
  }, [filters.dateFrom, filters.dateTo]);

  const query = buildParticipantListQuery(filters, { skip, limit });
  const resource = useAsyncResource(`participants:${query}`, () => participantsApi.list(query));

  return (
    <div>
      <PageHeader
        eyebrow="Mostra"
        title="Participants"
        description="Llistat de persones registrades i accés ràpid a les seves sessions."
        actions={
          <Link
            className="inline-flex rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/20"
            to="/participants/complete"
          >
            Nou registre
          </Link>
        }
      />

      <div className="mt-4">
        <FilterBar compact showParticipant={false} showScenario={false} />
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
                {resource.data.items.length} visibles
              </span>
            }
            subtitle={`Mostrant fins a ${limit} registres per pàgina.`}
            title={`Participants (${resource.data.total})`}
          >
            {resource.data.items.length === 0 ? (
              <EmptyState
                hint="Amplia el rang de dates o crea un registre inicial."
                title="No hi ha participants en aquest rang"
              />
            ) : (
              <>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
                        <th className="py-3 pr-3">Codi</th>
                        <th className="py-3 pr-3">Estat</th>
                        <th className="py-3 pr-3">Id</th>
                        <th className="py-3 pr-3">Edat</th>
                        <th className="py-3 pr-3">Creat</th>
                        <th className="py-3 text-right">Acció</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {resource.data.items.map((participant) => {
                        const pending = isParticipantPending(participant);
                        return (
                          <tr className="transition hover:bg-slate-950/40" key={participant.id}>
                            <td className="py-3 pr-3 font-semibold text-white">{participant.codi}</td>
                            <td className="py-3 pr-3">
                              {pending ? (
                                <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-1 text-xs font-medium text-amber-100">
                                  Pendent
                                </span>
                              ) : (
                                <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-1 text-xs font-medium text-emerald-100">
                                  Registrat
                                </span>
                              )}
                            </td>
                            <td className="max-w-[16rem] truncate py-3 pr-3 font-mono text-[11px] text-slate-500">
                              {participant.id}
                            </td>
                            <td className="py-3 pr-3 text-slate-400">{participant.edat ?? "-"}</td>
                            <td className="py-3 pr-3 text-slate-400">
                              {formatDateTime(participant.creat_a)}
                            </td>
                            <td className="py-3 text-right">
                              {pending ? (
                                <Link
                                  className="inline-flex rounded-lg border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-100 transition hover:bg-amber-300/20"
                                  to={`/participants/complete?code=${encodeURIComponent(participant.codi)}`}
                                >
                                  Registra
                                </Link>
                              ) : (
                                <Link
                                  className="inline-flex rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20"
                                  to={`/sessions?participant=${encodeURIComponent(participant.id)}`}
                                >
                                  Sessions
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })}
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
