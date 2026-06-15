import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { sessionsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { StatusPill } from "../components/ui/StatusPill";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatDateTime, formatScenarioLabel } from "../utils/format";
import { buildSessionListQuery } from "../utils/queryParams";

function statusToTone(
  status: string,
): "success" | "warning" | "danger" | "info" {
  const v = status.toLowerCase();
  if (v.includes("complete") || v.includes("done") || v.includes("final"))
    return "success";
  if (v.includes("cancel") || v.includes("error") || v.includes("fail"))
    return "danger";
  if (v.includes("progress") || v.includes("active") || v.includes("running"))
    return "info";
  return "warning";
}

export default function SessionsPage() {
  const { t } = useTranslation();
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
        eyebrow={t("sessions.page.eyebrow")}
        title={t("sessions.page.title")}
        description={t("sessions.page.description")}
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
              <span className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft">
                {t("common.page", { page: Math.floor(skip / limit) + 1 })}
              </span>
            }
            subtitle={t("sessions.list.subtitle", { limit })}
            title={t("sessions.list.title", { count: resource.data.total })}
          >
            {resource.data.items.length === 0 ? (
              <EmptyState
                hint={t("sessions.empty.hint")}
                title={t("sessions.empty.title")}
              />
            ) : (
              <>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                        <th className="py-3 pr-3 font-semibold">{t("sessions.table.started")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("filter.scenario")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("participants.table.status")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("sessions.table.responses")}</th>
                        <th className="py-3 pr-3 font-semibold">{t("filter.participant")}</th>
                        <th className="py-3 text-right font-semibold">{t("participants.table.action")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {resource.data.items.map((session) => (
                        <tr className="transition hover:bg-surface-subtle" key={session.id}>
                          <td className="py-3 pr-3 text-ink-soft">
                            {formatDateTime(session.started_at)}
                          </td>
                          <td className="py-3 pr-3 text-ink-soft">
                            {formatScenarioLabel(session.scenario)}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusPill tone={statusToTone(session.status)}>
                              {session.status}
                            </StatusPill>
                          </td>
                          <td className="py-3 pr-3 tabular-nums text-ink-muted">
                            {session.n_responses}
                          </td>
                          <td className="max-w-[12rem] truncate py-3 pr-3 font-mono text-[11px] text-ink-muted">
                            {session.participant_id}
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/30 hover:bg-surface-subtle"
                              to={`/sessions/${session.id}`}
                            >{t("sessions.table.detail")}<ArrowRight className="h-3 w-3" strokeWidth={2.5} />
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
                    icon={ChevronLeft}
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
                    iconRight={ChevronRight}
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

