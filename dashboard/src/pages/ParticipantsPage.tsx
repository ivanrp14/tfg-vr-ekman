import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { formatDateTime } from "../utils/format";
import { isParticipantRegistrationPending } from "../utils/participantLabels";
import { buildParticipantListQuery } from "../utils/queryParams";

export default function ParticipantsPage() {
  const { t } = useTranslation();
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
        eyebrow={t("participants.page.eyebrow")}
        title={t("participants.page.title")}
        description={t("participants.page.description")}
        actions={
          <Link
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink-soft bg-ink-soft px-3 py-2 text-sm font-semibold text-surface shadow-card transition hover:border-ink hover:bg-ink"
            to="/participants/new"
          >{t("participants.page.newParticipant")}</Link>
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
                {t("participants.list.visible", { count: resource.data.items.length })}
              </span>
            }
            subtitle={t("participants.list.subtitle", { limit })}
            title={t("participants.list.title", { count: resource.data.total })}
          >
            {resource.data.items.length === 0 ? (
              <EmptyState
                hint={t("participants.empty.hint")}
                title={t("participants.empty.title")}
              />
            ) : (
              <>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.code")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.status")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.id")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.age")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.created")}</th>
                        <th className="py-3 text-right font-semibold">{t("participants.table.action")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {resource.data.items.map((participant) => {
                        const pending = isParticipantRegistrationPending(participant);
                        return (
                          <tr
                            className="transition hover:bg-surface-subtle"
                            key={participant.id}
                          >
                            <td className="py-3 pr-3 font-semibold text-ink">
                              {participant.code}
                            </td>
                            <td className="py-3 pr-3">
                              {pending ? (
                                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-900/70 px-2 py-1 text-[11px] font-medium text-amber-100">{t("participants.status.pending")}</span>
                              ) : (
                                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-1 text-[11px] font-medium text-emerald-100">{t("participants.status.registered")}</span>
                              )}
                            </td>
                            <td className="max-w-[16rem] truncate py-3 pr-3 font-mono text-[11px] text-ink-muted">
                              {participant.id}
                            </td>
                            <td className="py-3 pr-3 tabular-nums text-ink-soft">
                              {participant.age ?? "-"}
                            </td>
                            <td className="py-3 pr-3 text-ink-soft">
                              {formatDateTime(participant.created_at)}
                            </td>
                            <td className="py-3 text-right">
                              <Link
                                className="inline-flex rounded-lg border border-line-strong bg-surface px-3 py-1 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                                to={`/sessions?participant=${encodeURIComponent(participant.id)}`}
                              >{t("participants.table.sessions")}</Link>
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
                  >{t("common.previous")}</Button>

                  <span className="text-sm text-ink-muted">
                    <span className="font-mono text-ink">
                      {skip + 1}-{Math.min(skip + limit, resource.data.total)}
                    </span>{" "}
                    {t("common.of")} {resource.data.total}
                  </span>

                  <Button
                    disabled={skip + limit >= resource.data.total}
                    onClick={() => setSkip((value) => value + limit)}
                    type="button"
                    variant="secondary"
                  >{t("common.next")}</Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}


