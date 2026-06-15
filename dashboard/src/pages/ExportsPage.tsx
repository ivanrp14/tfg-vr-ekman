import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const { filters, analyticsQuery } = useResearchFilters();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const filterLabels = [
    filters.dateFrom ? t("overview.filters.from", { date: filters.dateFrom }) : null,
    filters.dateTo ? t("overview.filters.until", { date: filters.dateTo }) : null,
    filters.scenario ? formatScenarioLabel(filters.scenario) : null,
    filters.participantId ? t("overview.filters.participant", { participant: filters.participantId }) : null,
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
      description: t("exports.files.responses"),
      run: () => exportApi.responsesCsv(analyticsQuery),
    },
    {
      id: "sessions",
      label: "sessions.csv",
      description: t("exports.files.sessions"),
      run: () => exportApi.sessionsCsv(analyticsQuery),
    },
    {
      id: "forms",
      label: "forms.csv",
      description: t("exports.files.forms"),
      run: () => exportApi.formsCsv(analyticsQuery),
    },
    {
      id: "face",
      label: "face-tracking.csv",
      description: t("exports.files.face"),
      run: () => exportApi.faceTrackingCsv(analyticsQuery),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={t("exports.page.eyebrow")}
        title={t("exports.page.title")}
        description={t("exports.page.description")}
      />

      <div className="mt-4">
        <FilterBar />
      </div>

      <div className="mt-6">
        <Card
          subtitle={t("exports.center.subtitle")}
          title={t("exports.center.title")}
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface-subtle p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">{t("exports.center.filteredCsvs")}</p>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                {t("exports.center.filteredCsvsHint")}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface-subtle p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">{t("overview.filters.active")}</p>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                {filterLabels.length > 0
                  ? t("exports.center.filtersApplied", { count: filterLabels.length })
                  : t("exports.center.noFilters")}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-900/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-100/90">{t("exports.full.badge")}</p>
              <p className="mt-3 text-sm leading-6 text-amber-100">
                {t("exports.full.badgeHint")}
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
          subtitle={t("exports.filtered.subtitle")}
          title={t("exports.filtered.title")}
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {filterLabels.length > 0 ? (
              filterLabels.map((label) => (
                <span
                  className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft"
                  key={label}
                >
                  {label}
                </span>
              ))
            ) : (
              <span className="inline-flex items-center rounded-full border border-dashed border-line-strong bg-surface-subtle px-3 py-1 text-xs text-ink-muted">
                {t("exports.center.noActiveFilters")}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {csvExports.map((item) => (
              <div
                className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-subtle p-4 md:flex-row md:items-center md:justify-between"
                key={item.id}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{item.label}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-muted">
                    {item.description}
                  </p>
                </div>
                <Button
                  className="md:shrink-0"
                  disabled={!!busy}
                  onClick={() => void run(item.id, item.run)}
                  type="button"
                  variant="secondary"
                >
                  {busy === item.id ? t("exports.preparing") : t("exports.download")}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card
          subtitle={t("exports.full.subtitle")}
          title={t("exports.full.title")}
        >
          <div className="rounded-2xl border border-amber-200 bg-amber-900/70 p-4">
            <p className="text-sm leading-6 text-amber-100">
              {t("exports.full.warning")}
            </p>
          </div>

          <Button
            className="mt-4 w-full"
            disabled={!!busy}
            onClick={() => void run("full", () => exportApi.fullJson())}
            type="button"
            variant="primary"
          >
            {busy === "full" ? t("exports.preparing") : t("exports.full.download")}
          </Button>

          <p className="mt-4 text-sm leading-6 text-ink-muted">
            {t("exports.full.hint")}
          </p>
        </Card>
      </div>
    </div>
  );
}


