import { analyticsApi, withinRepeatsApi } from "../api/client";
import { AccuracyByEmotionChart } from "../components/charts/AccuracyByEmotionChart";
import { ConfusionMatrix } from "../components/charts/ConfusionMatrix";
import { CrossScenarioRepeats } from "../components/charts/CrossScenarioRepeats";
import { FaceConcordanceChart } from "../components/charts/FaceConcordanceChart";
import { HesitationDetail } from "../components/charts/HesitationDetail";
import { LearningCurve } from "../components/charts/LearningCurve";
import { LiteratureComparison } from "../components/charts/LiteratureComparison";
import { ParticipantSegments } from "../components/charts/ParticipantSegments";
import { WithinScenarioRepeats } from "../components/charts/WithinScenarioRepeats";
import { ReactionTimesChart } from "../components/charts/ReactionTimesChart";
import { ScenarioComparison } from "../components/charts/ScenarioComparison";
import { ValenceDistributionChart } from "../components/charts/ValenceDistribution";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ink-soft" />
        {eyebrow}
      </span>
      <h2 className="font-display text-[28px] font-medium leading-tight tracking-tight text-ink">
        {title}
      </h2>
      <p className="max-w-3xl text-sm leading-6 text-ink-muted">{description}</p>
    </div>
  );
}

function LoadingBlock() {
  return (
    <div className="flex justify-center py-10">
      <Spinner className="h-7 w-7" />
    </div>
  );
}

const analyticsSectionKeys = [
  { href: "#performance", key: "performance" as const },
  { href: "#timing", key: "timing" as const },
  { href: "#participants", key: "participants" as const },
  { href: "#context", key: "context" as const },
  { href: "/analytics/forms", key: "forms" as const, route: true },
];

function AnalyticsJumpNav() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-2 shadow-card">
      {analyticsSectionKeys.map((section) =>
        section.route ? (
          <Link
            className="inline-flex h-9 items-center rounded-xl px-4 text-sm font-semibold text-ink-soft transition hover:bg-surface-subtle hover:text-ink"
            key={section.href}
            to={section.href}
          >
            {t(`analytics.page.nav.${section.key}`)}
          </Link>
        ) : (
          <a
            className="inline-flex h-9 items-center rounded-xl px-4 text-sm font-semibold text-ink-soft transition hover:bg-surface-subtle hover:text-ink"
            href={section.href}
            key={section.href}
          >
            {t(`analytics.page.nav.${section.key}`)}
          </a>
        ),
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const { t } = useTranslation();
  const { analyticsQuery } = useResearchFilters();
  const queryKey = analyticsQuery;

  const byEmotion = useAsyncResource(`ae:${queryKey}`, () => analyticsApi.byEmotion(queryKey));
  const confusion = useAsyncResource(`cm:${queryKey}`, () => analyticsApi.confusion(queryKey));
  const valence = useAsyncResource(`vd:${queryKey}`, () =>
    analyticsApi.valenceDistribution(queryKey),
  );
  const reactionTimes = useAsyncResource(`rt:${queryKey}`, () =>
    analyticsApi.reactionTimes(queryKey),
  );
  const hesitation = useAsyncResource(`hz:${queryKey}`, () => analyticsApi.hesitation(queryKey));
  const learningCurve = useAsyncResource(`lc:${queryKey}`, () =>
    analyticsApi.learningCurve(queryKey),
  );
  const scenarioComparison = useAsyncResource(`sc:${queryKey}`, () =>
    analyticsApi.scenarioComparison(queryKey),
  );
  const participantSegments = useAsyncResource(`ps:${queryKey}`, () =>
    analyticsApi.participantSegments(queryKey),
  );
  const faceConcordance = useAsyncResource(`fc:${queryKey}`, () =>
    analyticsApi.faceConcordance(queryKey),
  );
  const crossScenario = useAsyncResource(`csr:${queryKey}`, () =>
    analyticsApi.crossScenarioRepeats(queryKey),
  );
  const vsLiterature = useAsyncResource(`vl:${queryKey}`, () =>
    analyticsApi.vsLiterature(queryKey),
  );
  const withinRepeats = useAsyncResource(`wr:${queryKey}`, () =>
    withinRepeatsApi.get(queryKey),
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        description={t("analytics.page.description")}
        eyebrow={t("analytics.page.eyebrow")}
        title={t("analytics.page.title")}
      />

      <FilterBar />

      <AnalyticsJumpNav />

      <div className="space-y-10">
        <section className="scroll-mt-6 space-y-4" id="performance">
          <SectionHeading
            description={t("analytics.page.sections.performance.description")}
            eyebrow={t("analytics.page.sections.performance.eyebrow")}
            title={t("analytics.page.sections.performance.title")}
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card
              subtitle={t("analytics.page.cards.accuracyByEmotion.subtitle")}
              title={t("analytics.page.cards.accuracyByEmotion.title")}
            >
              {byEmotion.loading && <LoadingBlock />}
              <ErrorAlert error={byEmotion.error} onRetry={byEmotion.refetch} />
              {byEmotion.data && !byEmotion.loading && (
                <AccuracyByEmotionChart items={byEmotion.data.items} />
              )}
            </Card>

            <Card
              subtitle={t("analytics.page.cards.confusionMatrix.subtitle")}
              title={t("analytics.page.cards.confusionMatrix.title")}
            >
              {confusion.loading && <LoadingBlock />}
              <ErrorAlert error={confusion.error} onRetry={confusion.refetch} />
              {confusion.data && !confusion.loading && (
                <ConfusionMatrix data={confusion.data} />
              )}
            </Card>

            <Card
              subtitle={t("analytics.page.cards.valence.subtitle")}
              title={t("analytics.page.cards.valence.title")}
            >
              {valence.loading && <LoadingBlock />}
              <ErrorAlert error={valence.error} onRetry={valence.refetch} />
              {valence.data && !valence.loading && (
                <ValenceDistributionChart data={valence.data} />
              )}
            </Card>

            <Card
              subtitle={t("analytics.page.cards.scenarioComparison.subtitle")}
              title={t("analytics.page.cards.scenarioComparison.title")}
            >
              {scenarioComparison.loading && <LoadingBlock />}
              <ErrorAlert error={scenarioComparison.error} onRetry={scenarioComparison.refetch} />
              {scenarioComparison.data && !scenarioComparison.loading && (
                <ScenarioComparison data={scenarioComparison.data} />
              )}
            </Card>
          </div>

          <Card
            subtitle={t("analytics.page.cards.crossScenarioRepeats.subtitle")}
            title={t("analytics.page.cards.crossScenarioRepeats.title")}
          >
            {crossScenario.loading && <LoadingBlock />}
            <ErrorAlert
              error={crossScenario.error}
              onRetry={crossScenario.refetch}
            />
            {crossScenario.data && !crossScenario.loading && (
              <CrossScenarioRepeats data={crossScenario.data} />
            )}
          </Card>

          <Card
            subtitle={t("analytics.page.cards.withinRepeats.subtitle")}
            title={t("analytics.page.cards.withinRepeats.title")}
          >
            {withinRepeats.loading && <LoadingBlock />}
            <ErrorAlert error={withinRepeats.error} onRetry={withinRepeats.refetch} />
            {withinRepeats.data != null && !withinRepeats.loading && (
              <WithinScenarioRepeats data={withinRepeats.data as Parameters<typeof WithinScenarioRepeats>[0]["data"]} />
            )}
          </Card>
        </section>

        <section className="scroll-mt-6 space-y-4" id="timing">
          <SectionHeading
            description={t("analytics.page.sections.timing.description")}
            eyebrow={t("analytics.page.sections.timing.eyebrow")}
            title={t("analytics.page.sections.timing.title")}
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card
              subtitle={t("analytics.page.cards.learningCurve.subtitle")}
              title={t("analytics.page.cards.learningCurve.title")}
            >
              {learningCurve.loading && <LoadingBlock />}
              <ErrorAlert error={learningCurve.error} onRetry={learningCurve.refetch} />
              {learningCurve.data && !learningCurve.loading && (
                <LearningCurve points={learningCurve.data.by_trial_position} />
              )}
            </Card>

            <Card
              subtitle={t("analytics.page.cards.reactionTimes.subtitle")}
              title={t("analytics.page.cards.reactionTimes.title")}
            >
              {reactionTimes.loading && <LoadingBlock />}
              <ErrorAlert error={reactionTimes.error} onRetry={reactionTimes.refetch} />
              {reactionTimes.data && !reactionTimes.loading && (
                <ReactionTimesChart rows={reactionTimes.data.by_ground_truth_emotion} />
              )}
            </Card>

            <Card
              subtitle={(hesitation.data?.meta as { definition?: string } | undefined)?.definition}
              title={t("analytics.page.cards.hesitation.title")}
            >
              {hesitation.loading && <LoadingBlock />}
              <ErrorAlert error={hesitation.error} onRetry={hesitation.refetch} />
              {hesitation.data && !hesitation.loading && (
                <HesitationDetail data={hesitation.data} />
              )}
            </Card>

            <Card
              subtitle={t("analytics.page.cards.faceTracking.subtitle")}
              title={t("analytics.page.cards.faceTracking.title")}
            >
              {faceConcordance.loading && <LoadingBlock />}
              <ErrorAlert error={faceConcordance.error} onRetry={faceConcordance.refetch} />
              {faceConcordance.data && !faceConcordance.loading && (
                <FaceConcordanceChart rows={faceConcordance.data.by_correctness} />
              )}
            </Card>
          </div>
        </section>

        <section className="scroll-mt-6 space-y-4" id="participants">
          <SectionHeading
            description={t("analytics.page.sections.participants.description")}
            eyebrow={t("analytics.page.sections.participants.eyebrow")}
            title={t("analytics.page.sections.participants.title")}
          />

          <Card
            subtitle={t("analytics.page.cards.participantSegments.subtitle")}
            title={t("analytics.page.cards.participantSegments.title")}
          >
            {participantSegments.loading && <LoadingBlock />}
            <ErrorAlert error={participantSegments.error} onRetry={participantSegments.refetch} />
            {participantSegments.data && !participantSegments.loading && (
              <ParticipantSegments data={participantSegments.data} />
            )}
          </Card>
        </section>

        <section className="scroll-mt-6 space-y-4" id="context">
          <SectionHeading
            description={t("analytics.page.sections.context.description")}
            eyebrow={t("analytics.page.sections.context.eyebrow")}
            title={t("analytics.page.sections.context.title")}
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card
              subtitle={t("analytics.page.cards.literature.subtitle")}
              title={t("analytics.page.cards.literature.title")}
            >
              {vsLiterature.loading && <LoadingBlock />}
              <ErrorAlert error={vsLiterature.error} onRetry={vsLiterature.refetch} />
              {vsLiterature.data && !vsLiterature.loading && (
                <LiteratureComparison data={vsLiterature.data} />
              )}
            </Card>

            <Card title={t("analytics.page.cards.formsLink.title")}>
              <div className="space-y-4">
                <p className="text-sm leading-6 text-ink-muted">
                  {t("analytics.page.cards.formsLink.body")}
                </p>
                <Link
                  className="inline-flex items-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                  to="/analytics/forms"
                >
                  {t("analytics.page.cards.formsLink.action")}
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
