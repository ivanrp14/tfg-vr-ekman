import { analyticsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { useTranslation } from "react-i18next";
import type {
  ComparisonValue,
  FormAnalyticsOut,
  FormComparisonGroup,
  FormQuestionComparison,
} from "../types/api";
import { formatMs, formatScenarioLabel } from "../utils/format";

function withLanguage(query: string, language: string): string {
  const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
  params.set("lang", language);
  const out = params.toString();
  return out ? `?${out}` : "";
}

function formatRawValue(value: string, t: (key: string) => string): string {
  if (value === "Sense valor") return t("common.noData");
  if (value === "true") return t("common.yes");
  if (value === "false") return t("common.no");
  return value;
}

function formatValue(value: ComparisonValue, t: (key: string) => string): string {
  return value.label || formatRawValue(value.value, t);
}

function Summary({ data }: { data: FormAnalyticsOut }) {
  const { t } = useTranslation();
  const fieldCount = data.form_groups.reduce(
    (total, group) => total + group.questions.length,
    0,
  );
  const sessions = data.form_groups.reduce((total, group) => total + group.sessions, 0);
  const participants = data.form_groups.reduce(
    (total, group) => total + group.participants,
    0,
  );
  const valueCount = data.form_groups.reduce(
    (total, group) =>
      total +
      group.questions.reduce(
        (questionTotal, question) => questionTotal + question.values.length,
        0,
      ),
    0,
  );

  const tiles = [
    { label: t("analytics.forms.summary.forms"), value: data.form_groups.length },
    { label: t("analytics.forms.summary.fields"), value: fieldCount },
    { label: t("analytics.forms.summary.sessions"), value: sessions },
    { label: t("analytics.forms.summary.participants"), value: participants },
    { label: t("analytics.forms.summary.values"), value: valueCount },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {tiles.map((tile) => (
        <div
          className="rounded-2xl border border-line bg-surface p-4 shadow-card"
          key={tile.label}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {tile.label}
          </p>
          <p className="mt-3 font-display text-3xl font-medium tracking-tight text-ink">
            {tile.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function questionResponseCount(field: FormQuestionComparison): number {
  return field.values.reduce((total, value) => total + value.responses, 0);
}

function questionTimedResponseCount(field: FormQuestionComparison): number {
  return field.values.reduce((total, value) => total + value.timed_responses, 0);
}

function questionMedianResponseTimeMs(field: FormQuestionComparison): number | null {
  const weighted = field.values.reduce(
    (acc, value) => {
      if (value.mean_response_time_ms == null || value.timed_responses === 0) {
        return acc;
      }
      return {
        total: acc.total + value.mean_response_time_ms * value.timed_responses,
        count: acc.count + value.timed_responses,
      };
    },
    { total: 0, count: 0 },
  );

  return weighted.count === 0 ? null : weighted.total / weighted.count;
}

function QuickInsight({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface-subtle p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
        {label}
      </p>
      <p className="mt-2 text-base font-semibold text-ink">{value}</p>
      <p className="mt-2 text-sm leading-6 text-ink-muted">{hint}</p>
    </div>
  );
}

function QuickInsights({ groups }: { groups: FormComparisonGroup[] }) {
  const { t } = useTranslation();
  const largestForm = [...groups].sort((a, b) => b.sessions - a.sessions)[0];
  const questions = groups.flatMap((group) =>
    group.questions.map((field) => ({
      group,
      field,
      medianTimeMs: questionMedianResponseTimeMs(field),
      timedResponses: questionTimedResponseCount(field),
    })),
  );
  const slowestQuestion = questions
    .filter((item) => item.medianTimeMs != null)
    .sort((a, b) => (b.medianTimeMs ?? 0) - (a.medianTimeMs ?? 0))[0];
  const slowestValue = groups
    .flatMap((group) =>
      group.questions.flatMap((field) =>
        field.values.map((value) => ({ group, field, value })),
      ),
    )
    .filter((item) => item.value.mean_response_time_ms != null)
    .sort(
      (a, b) =>
        (b.value.mean_response_time_ms ?? 0) - (a.value.mean_response_time_ms ?? 0),
    )[0];

  if (!largestForm && !slowestQuestion && !slowestValue) return null;

  return (
    <Card
      subtitle={t("analytics.forms.quickRead.subtitle")}
      title={t("analytics.forms.quickRead.title")}
    >
      <div className="grid gap-3 lg:grid-cols-3">
        <QuickInsight
          hint={
            largestForm
              ? `${largestForm.sessions} ${t("analytics.forms.summary.sessions").toLowerCase()} · ${largestForm.participants} ${t("analytics.forms.summary.participants").toLowerCase()}`
              : t("analytics.forms.quickRead.noForms")
          }
          label={t("analytics.forms.quickRead.mostSample")}
          value={largestForm?.title || largestForm?.form_name || "-"}
        />
        <QuickInsight
          hint={
            slowestQuestion?.medianTimeMs != null
              ? `${slowestQuestion.group.title || slowestQuestion.group.form_name || t("analytics.forms.summary.forms")}: ${formatMs(
                  slowestQuestion.medianTimeMs,
                )} (${slowestQuestion.timedResponses} ${t("analytics.forms.table.responses")})`
              : t("analytics.forms.quickRead.noTiming")
          }
          label={t("analytics.forms.quickRead.slowestQuestion")}
          value={slowestQuestion?.field.label ?? "-"}
        />
        <QuickInsight
          hint={
            slowestValue?.value.mean_response_time_ms != null
              ? `${slowestValue.field.label}: ${formatMs(
                  slowestValue.value.mean_response_time_ms,
                )}`
              : t("analytics.forms.quickRead.noComparableTiming")
          }
          label={t("analytics.forms.quickRead.slowestAnswer")}
          value={slowestValue ? formatValue(slowestValue.value, t) : "-"}
        />
      </div>
    </Card>
  );
}

function ComparisonTable({ values }: { values: ComparisonValue[] }) {
  const { t } = useTranslation();

  if (values.length === 0) {
    return <p className="text-sm text-ink-muted">{t("analytics.forms.table.noData")}</p>;
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
            <th className="py-2 pr-3 font-semibold">{t("analytics.forms.table.answer")}</th>
            <th className="py-2 pr-3 font-semibold">{t("analytics.forms.table.sample")}</th>
            <th className="py-2 pr-3 font-semibold">
              <span className="block">{t("analytics.forms.table.questionTime")}</span>
              <span className="mt-0.5 block text-[10px] font-normal normal-case tracking-normal text-ink-muted/80">
                {t("analytics.forms.table.questionTimeHint")}
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {values.map((value, index) => (
            <tr key={`${value.value}-${index}`}>
              <td className="max-w-[18rem] py-2 pr-3 font-medium text-ink">
                {formatValue(value, t)}
              </td>
              <td className="py-2 pr-3 text-ink-soft">
                <span className="block font-medium text-ink">
                  {value.participants}{" "}
                  {value.participants === 1
                    ? t("analytics.forms.table.person")
                    : t("analytics.forms.table.people")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {value.sessions}{" "}
                  {value.sessions === 1
                    ? t("analytics.forms.table.session")
                    : t("analytics.forms.table.sessions")}{" "}
                  / {value.responses}{" "}
                  {value.responses === 1
                    ? t("analytics.forms.table.response")
                    : t("analytics.forms.table.responses")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {value.timed_responses > 0
                    ? t("analytics.forms.table.withTime", { count: value.timed_responses })
                    : t("analytics.forms.table.noTime")}
                </span>
              </td>
              <td className="py-2 pr-3 tabular-nums text-ink-soft">
                {formatMs(value.mean_response_time_ms)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FieldBlock({ field }: { field: FormQuestionComparison }) {
  const { t } = useTranslation();
  const medianTimeMs = questionMedianResponseTimeMs(field);
  const responses = questionResponseCount(field);

  return (
    <details className="rounded-xl border border-line bg-surface-subtle p-4 transition open:bg-surface">
      <summary className="cursor-pointer text-sm font-semibold text-ink">
        {field.label}
        <span className="ml-2 text-xs font-medium text-ink-muted">
          {field.values.length} {t("analytics.forms.table.groups")} / {responses}{" "}
          {responses === 1
            ? t("analytics.forms.table.response")
            : t("analytics.forms.table.responses")}
          {medianTimeMs == null ? "" : ` / ${formatMs(medianTimeMs)}`}
        </span>
      </summary>
      <div className="mt-3">
        <ComparisonTable values={field.values} />
      </div>
    </details>
  );
}

function groupSubtitle(group: FormComparisonGroup): string {
  return [
    group.form_name || group.key,
    group.version ? `v${group.version}` : null,
    group.scenario ? formatScenarioLabel(group.scenario) : null,
    group.moment,
  ]
    .filter(Boolean)
    .join(" / ");
}

function FormGroupCard({ group }: { group: FormComparisonGroup }) {
  const { t } = useTranslation();
  const title = group.title || group.form_name || t("analytics.forms.empty.unnamed");

  return (
    <Card
      actions={
        <span className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft">
          {group.sessions} {t("analytics.forms.summary.sessions").toLowerCase()}
        </span>
      }
      subtitle={groupSubtitle(group)}
      title={title}
    >
      {group.questions.length === 0 ? (
        <EmptyState title={t("analytics.forms.empty.noFields")} />
      ) : (
        <div className="grid gap-3">
          {group.questions.map((field) => (
            <FieldBlock field={field} key={field.key} />
          ))}
        </div>
      )}
    </Card>
  );
}

function FormSection({ groups }: { groups: FormComparisonGroup[] }) {
  const { t } = useTranslation();

  if (groups.length === 0) {
    return (
      <Card title={t("analytics.forms.summary.forms")}>
        <EmptyState
          hint={t("analytics.forms.empty.hint")}
          title={t("analytics.forms.empty.title")}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <FormGroupCard group={group} key={group.key} />
      ))}
    </div>
  );
}

export default function FormResponsesAnalyticsPage() {
  const { analyticsQuery } = useResearchFilters();
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? "ca").split("-")[0];
  const query = withLanguage(analyticsQuery, language);
  const resource = useAsyncResource(`form-responses-analytics:${query}`, () =>
    analyticsApi.formResponses(query),
  );

  return (
    <div>
      <PageHeader
        description={t("analytics.forms.description")}
        eyebrow={t("analytics.forms.eyebrow")}
        title={t("analytics.forms.title")}
      />

      <div className="mt-4">
        <FilterBar />
      </div>

      {resource.loading && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={resource.error} onRetry={resource.refetch} />

      {resource.data && !resource.loading && (
        <div className="mt-6 space-y-6">
          <p className="rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm leading-6 text-ink-muted">
            {t("analytics.forms.timingNote")}
          </p>
          <Summary data={resource.data} />
          <QuickInsights groups={resource.data.form_groups} />
          <FormSection groups={resource.data.form_groups} />
        </div>
      )}
    </div>
  );
}
