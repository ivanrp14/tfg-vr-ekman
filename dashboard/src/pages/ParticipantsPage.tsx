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
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink-soft bg-ink-soft px-3 py-2 text-sm font-semibold text-surface shadow-card transition hover:border-ink hover:bg-ink"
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
              <span className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft">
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
                      <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                        <th className="py-3 pr-3 font-semibold">Codi</th>
                        <th className="py-3 pr-3 font-semibold">Estat</th>
                        <th className="py-3 pr-3 font-semibold">Id</th>
                        <th className="py-3 pr-3 font-semibold">Edat</th>
                        <th className="py-3 pr-3 font-semibold">Creat</th>
                        <th className="py-3 text-right font-semibold">Acció</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {resource.data.items.map((participant) => {
                        const pending = isParticipantPending(participant);
                        return (
                          <tr
                            className="transition hover:bg-surface-subtle"
                            key={participant.id}
                          >
                            <td className="py-3 pr-3 font-semibold text-ink">
                              {participant.codi}
                            </td>
                            <td className="py-3 pr-3">
                              {pending ? (
                                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-900/70 px-2 py-1 text-[11px] font-medium text-amber-100">
                                  Pendent
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-1 text-[11px] font-medium text-emerald-100">
                                  Registrat
                                </span>
                              )}
                            </td>
                            <td className="max-w-[16rem] truncate py-3 pr-3 font-mono text-[11px] text-ink-muted">
                              {participant.id}
                            </td>
                            <td className="py-3 pr-3 tabular-nums text-ink-soft">
                              {participant.edat ?? "-"}
                            </td>
                            <td className="py-3 pr-3 text-ink-soft">
                              {formatDateTime(participant.creat_a)}
                            </td>
                            <td className="py-3 text-right">
                              {pending ? (
                                <Link
                                  className="inline-flex rounded-lg border border-amber-200 bg-amber-900/70 px-3 py-1 text-xs font-semibold text-amber-100 transition hover:opacity-90"
                                  to={`/participants/complete?code=${encodeURIComponent(participant.codi)}`}
                                >
                                  Registra
                                </Link>
                              ) : (
                                <Link
                                  className="inline-flex rounded-lg border border-line-strong bg-surface px-3 py-1 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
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

                  <span className="text-sm text-ink-muted">
                    <span className="font-mono text-ink">
                      {skip + 1}–{Math.min(skip + limit, resource.data.total)}
                    </span>{" "}
                    de {resource.data.total}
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
