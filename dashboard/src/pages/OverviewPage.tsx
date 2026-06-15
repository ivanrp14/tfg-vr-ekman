import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  Sparkles,
  Target,
  Users,
  Waves,
} from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { analyticsApi, formResponseApi, sessionsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { navigationItems } from "../components/layout/Sidebar";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { Sparkline } from "../components/ui/Sparkline";
import { Spinner } from "../components/ui/Spinner";
import { StatCard } from "../components/ui/StatCard";
import { StatusPill } from "../components/ui/StatusPill";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type { AnalyticsMetaFilter, SessionOut } from "../types/api";
import { emotionColors, formatEmotionLabel } from "../utils/emotions";
import {
  formatDateTime,
  formatMs,
  formatPercent,
  formatScenarioLabel,
} from "../utils/format";

function buildFilterLabels(
  filters: AnalyticsMetaFilter | null | undefined,
  t: (key: string, options?: Record<string, unknown>) => string,
): string[] {
  if (!filters) return [];
  return [
    filters.date_from ? t("overview.filters.from", { date: filters.date_from }) : null,
    filters.date_to ? t("overview.filters.until", { date: filters.date_to }) : null,
    filters.scenario
      ? t("overview.filters.scenario", {
          scenario: formatScenarioLabel(filters.scenario),
        })
      : null,
    filters.participant_id
      ? t("overview.filters.participant", { participant: filters.participant_id })
      : null,
  ].filter(Boolean) as string[];
}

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

function ActivityRow({
  session,
  t,
}: {
  session: SessionOut;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  const scenarioLabel = formatScenarioLabel(session.scenario);
  const tone = statusToTone(session.status);

  return (
    <Link
      className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2.5 transition hover:border-line hover:bg-surface-subtle"
      to={`/sessions/${session.id}`}
    >
      <span
        aria-hidden
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-muted font-mono text-[11px] font-medium text-ink"
        title={session.participant_id}
      >
        {session.participant_id.slice(0, 2).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-medium text-ink">
          {scenarioLabel}
          <span className="text-ink-muted/60">-</span>
          <span className="font-normal text-ink-muted">
            {t("overview.activity.responses", { count: session.n_responses })}
          </span>
        </p>
        <p className="mt-0.5 truncate text-xs text-ink-muted">
          {formatDateTime(session.started_at)}
        </p>
      </div>
      <StatusPill tone={tone}>{session.status}</StatusPill>
      <ArrowRight
        aria-hidden
        className="h-4 w-4 shrink-0 text-ink-muted/50 transition group-hover:translate-x-0.5 group-hover:text-ink"
        strokeWidth={2}
      />
    </Link>
  );
}

export default function OverviewPage() {
  const { t, i18n } = useTranslation();
  const { analyticsQuery } = useResearchFilters();

  const overview = useAsyncResource(`overview:${analyticsQuery}`, () =>
    analyticsApi.overview(analyticsQuery),
  );
  const qAgg = useAsyncResource("form-responses-aggregate", () =>
    formResponseApi.aggregate(),
  );
  const byEmotion = useAsyncResource(`ae:${analyticsQuery}`, () =>
    analyticsApi.byEmotion(analyticsQuery),
  );
  const recentSessions = useAsyncResource("recent-sessions", () =>
    sessionsApi.list("?skip=0&limit=5"),
  );

  const sparklineValues = useMemo(() => {
    if (!byEmotion.data?.items?.length) return [] as number[];
    return byEmotion.data.items.map((it) =>
      Number.isFinite(it.accuracy) ? it.accuracy * 100 : 0,
    );
  }, [byEmotion.data]);

  const bestEmotion = useMemo(() => {
    if (!byEmotion.data?.items?.length) return null;
    return [...byEmotion.data.items].sort((a, b) => b.accuracy - a.accuracy)[0];
  }, [byEmotion.data]);

  const worstEmotion = useMemo(() => {
    if (!byEmotion.data?.items?.length) return null;
    return [...byEmotion.data.items].sort((a, b) => a.accuracy - b.accuracy)[0];
  }, [byEmotion.data]);

  const filterLabels = buildFilterLabels(
    overview.data?.meta?.filters ?? null,
    t,
  );
  const quickLinks = navigationItems
    .filter((item) =>
      ["/participants", "/sessions", "/analytics", "/exports"].includes(
        item.to,
      ),
    )
    .map((item) => ({
      ...item,
      icon: item.icon,
    }));

  const lastUpdated = useMemo(() => new Date(), [overview.data]);

  if (overview.loading && !overview.data) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl bg-hero-navy p-8 text-surface shadow-hero sm:p-10">
        <div
          aria-hidden
          className="absolute inset-0 bg-grid-faint bg-grid-faint opacity-[0.25]"
        />
        <div
          aria-hidden
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-surface/[0.06] blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-surface/[0.04] blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.4fr),minmax(0,1fr)] lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/20 bg-surface/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-surface/80">
                <Sparkles className="h-3 w-3" strokeWidth={2} />
                {t("overview.hero.eyebrow")}
              </span>
              <StatusPill pulse tone="success">
                {t("overview.hero.liveData")}
              </StatusPill>
            </div>

            <h1 className="mt-5 font-display text-[44px] font-medium leading-[1.02] tracking-tight text-surface sm:text-[56px]">
              {t("overview.hero.title")}
              <span className="block italic text-surface/70">
                {t("overview.hero.titleEmphasis")}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-7 text-surface/75">
              {t("overview.hero.description")}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2 text-[11px] text-surface/70">
              <span className="font-mono">
                {formatDateTime(lastUpdated.toISOString())}
              </span>
              <span aria-hidden>-</span>
              <span>
                {filterLabels.length === 0
                  ? t("overview.filters.none")
                  : t("overview.filters.applied", {
                      count: filterLabels.length,
                    })}
              </span>
            </div>
          </div>

          {overview.data && (
            <div className="relative grid gap-4 rounded-2xl border border-surface/15 bg-surface/[0.04] p-6 backdrop-blur-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-surface/60">
                    {t("overview.hero.recordedTrials")}
                  </p>
                  <p className="mt-2 font-display text-[68px] font-medium leading-none tracking-tight text-surface">
                    {overview.data.trials.toLocaleString(i18n.resolvedLanguage)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-1 text-[11px] font-medium text-emerald-100">
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2.5} />
                  {formatPercent(overview.data.mean_accuracy)}
                </span>
              </div>

              <div className="text-surface/80">
                <Sparkline
                  className="w-full"
                  height={48}
                  stroke="rgba(255, 255, 255, 0.9)"
                  fill="rgba(255, 255, 255, 0.12)"
                  values={sparklineValues.length > 1 ? sparklineValues : [10, 30, 25, 60, 45, 70, 65]}
                  width={280}
                />
              </div>

              <p className="text-xs text-surface/70">
                {t("overview.hero.accuracyPoints", {
                  count: byEmotion.data?.items.length ?? 0,
                })}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* FILTER BAR */}
      <FilterBar />

      <ErrorAlert error={overview.error} onRetry={overview.refetch} />

      {overview.data && (
        <>
          {/* KPI STRIP */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Users}
              label={t("overview.kpi.participants")}
              tone="primary"
              value={overview.data.participants}
              hint={t("overview.kpi.participantsHint")}
            />
            <StatCard
              icon={Waves}
              label={t("overview.kpi.sessions")}
              tone="info"
              value={overview.data.sessions}
              hint={t("overview.kpi.sessionsHint")}
            />
            <StatCard
              icon={Target}
              label={t("overview.kpi.averageAccuracy")}
              tone="positive"
              value={formatPercent(overview.data.mean_accuracy)}
              hint={
                bestEmotion
                  ? t("overview.kpi.bestEmotion", {
                      emotion: formatEmotionLabel(bestEmotion.ground_truth),
                      value: formatPercent(bestEmotion.accuracy, 0),
                    })
                  : t("overview.kpi.aggregateAccuracy")
              }
            />
            <StatCard
              icon={Clock}
              label={t("overview.kpi.responseTime")}
              tone="warning"
              value={formatMs(overview.data.mean_rt_ms)}
              hint={t("overview.kpi.responseTimeHint")}
            />
          </div>

          {/* MAIN GRID */}
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr),minmax(0,1fr)]">
            {/* ACTIVITY FEED */}
            <Card
              icon={Activity}
              title={t("overview.activity.title")}
              subtitle={t("overview.activity.subtitle")}
              actions={
                <Link
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-soft transition hover:text-ink"
                  to="/sessions"
                >
                  {t("overview.activity.viewAll")}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              }
              bodyClassName="p-2"
            >
              {recentSessions.loading && (
                <div className="flex justify-center py-8">
                  <Spinner className="h-6 w-6" />
                </div>
              )}
              <ErrorAlert
                error={recentSessions.error}
                onRetry={recentSessions.refetch}
              />
              {recentSessions.data && !recentSessions.loading && (
                <div className="flex flex-col">
                  {recentSessions.data.items.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-ink-muted">
                      {t("overview.activity.empty")}
                    </p>
                  ) : (
                    recentSessions.data.items
                      .slice(0, 5)
                      .map((session) => (
                        <ActivityRow key={session.id} session={session} t={t} />
                      ))
                  )}
                </div>
              )}
            </Card>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-5">
              {/* INSIGHT CARD */}
              {bestEmotion && worstEmotion && (
                <Card
                  icon={BarChart3}
                  tone="primary"
                  title={t("overview.insight.title")}
                  subtitle={t("overview.insight.subtitle")}
                >
                  <div className="space-y-4">
                    <div className="rounded-xl border border-line bg-surface-subtle p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                        {t("overview.insight.bestRecognition")}
                      </p>
                      <div className="mt-2 flex items-baseline justify-between gap-3">
                        <p className="flex items-center gap-2 text-base font-semibold text-ink">
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                emotionColors[bestEmotion.ground_truth] ??
                                "#16284D",
                            }}
                          />
                          {formatEmotionLabel(bestEmotion.ground_truth)}
                        </p>
                        <p className="font-display text-2xl font-medium text-ink">
                          {formatPercent(bestEmotion.accuracy, 0)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-line bg-surface-subtle p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                        {t("overview.insight.needsImprovement")}
                      </p>
                      <div className="mt-2 flex items-baseline justify-between gap-3">
                        <p className="flex items-center gap-2 text-base font-semibold text-ink">
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                emotionColors[worstEmotion.ground_truth] ??
                                "#6B7280",
                            }}
                          />
                          {formatEmotionLabel(worstEmotion.ground_truth)}
                        </p>
                        <p className="font-display text-2xl font-medium text-ink">
                          {formatPercent(worstEmotion.accuracy, 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              <Card
                title={t("overview.forms.title")}
                subtitle={t("overview.forms.subtitle")}
              >
                {qAgg.loading && (
                  <div className="flex justify-center py-4">
                    <Spinner className="h-5 w-5" />
                  </div>
                )}
                <ErrorAlert error={qAgg.error} onRetry={qAgg.refetch} />
                {qAgg.data && !qAgg.loading && (
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="font-display text-[40px] font-medium leading-none tracking-tight text-ink">
                        {qAgg.data.total_form_responses}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {t("overview.forms.submittedResponses")}
                      </p>
                    </div>
                    <Link
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/30 hover:bg-surface-subtle"
                      to="/analytics/forms"
                    >
                      {t("overview.forms.analyze")}
                      <ArrowRight className="h-3 w-3" strokeWidth={2.5} />
                    </Link>
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* QUICK ACTIONS GRID */}
          <section className="space-y-3">
            <header className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                  {t("overview.quick.eyebrow")}
                </p>
                <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-ink">
                  {t("overview.quick.title")}
                </h2>
              </div>
            </header>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {quickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-ink-soft/30 hover:shadow-elevated"
                    key={item.to}
                    to={item.to}
                  >
                    <span
                      aria-hidden
                      className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-surface-muted opacity-0 transition group-hover:opacity-100"
                    />
                    <div className="relative flex items-center justify-between">
                      {Icon && (
                        <span
                          aria-hidden
                          className="grid h-10 w-10 place-items-center rounded-xl bg-surface-muted text-ink"
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                      )}
                      <ArrowRight
                        aria-hidden
                        className="h-4 w-4 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink"
                        strokeWidth={2}
                      />
                    </div>
                    <div className="relative">
                      <p className="text-sm font-semibold text-ink">
                        {t(`nav.${item.navKey}`)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-ink-muted">
                        {t(`nav_desc.${item.navKey}`)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* FILTERS APPLIED SUMMARY */}
          {filterLabels.length > 0 && (
            <section className="rounded-2xl border border-line bg-surface px-5 py-4 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  {t("overview.filters.active")}
                </p>
                <span className="text-xs text-ink-muted">-</span>
                <div className="flex flex-wrap gap-1.5">
                  {filterLabels.map((label) => (
                    <span
                      className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-xs text-ink-soft"
                      key={label}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
