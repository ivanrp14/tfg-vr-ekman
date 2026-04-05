import { analyticsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { AccuracyByEmotionChart } from "../components/charts/AccuracyByEmotionChart";
import { ConfusionMatrix } from "../components/charts/ConfusionMatrix";
import { ReactionTimesChart } from "../components/charts/ReactionTimesChart";
import { LiteratureComparison } from "../components/charts/LiteratureComparison";
import { FaceConcordanceChart } from "../components/charts/FaceConcordanceChart";
import {
  ScenarioAccuracyChart,
  ScenarioQuestionnaireChart,
} from "../components/charts/ScenarioBars";
import { QuestionnaireDistributionChart } from "../components/charts/QuestionnaireDistributionChart";
import { QuestionnaireVsResultsScatter } from "../components/charts/QuestionnaireVsResultsScatter";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatPercent } from "../utils/format";

export default function AnalyticsPage() {
  const { analyticsQuery } = useResearchFilters();
  const qk = analyticsQuery;

  const byEmotion = useAsyncResource(`ae:${qk}`, () => analyticsApi.byEmotion(qk));
  const confusion = useAsyncResource(`cm:${qk}`, () => analyticsApi.confusion(qk));
  const rt = useAsyncResource(`rt:${qk}`, () => analyticsApi.reactionTimes(qk));
  const hesitation = useAsyncResource(`hz:${qk}`, () => analyticsApi.hesitation(qk));
  const vsLit = useAsyncResource(`vl:${qk}`, () => analyticsApi.vsLiterature(qk));
  const byScen = useAsyncResource(`bs:${qk}`, () => analyticsApi.byScenario(qk));
  const scenQ = useAsyncResource(`sq:${qk}`, () => analyticsApi.scenarioVsQuestionnaire(qk));
  const qVsR = useAsyncResource(`qr:${qk}`, () => analyticsApi.questionnaireVsResults(qk));
  const qDist = useAsyncResource(`qd:${qk}`, () => analyticsApi.questionnaireDistribution(qk));
  const faceC = useAsyncResource(`fc:${qk}`, () => analyticsApi.faceConcordance(qk));

  return (
    <div>
      <PageHeader
        title="Analítiques"
        description="Visualitzacions lleugeres sobre dades ja agregades al servidor (SQL)."
      />
      <div className="mb-6">
        <FilterBar />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Acierto per emoció (ground truth)" subtitle="Mitjana encert i TR per emoció correcta">
          {byEmotion.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={byEmotion.error} onRetry={byEmotion.refetch} />
          {byEmotion.data && !byEmotion.loading && (
            <AccuracyByEmotionChart items={byEmotion.data.items} />
          )}
        </Card>

        <Card title="Matriu de confusió" subtitle="Comptatge ground truth × resposta">
          {confusion.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={confusion.error} onRetry={confusion.refetch} />
          {confusion.data && !confusion.loading && <ConfusionMatrix cells={confusion.data.cells} />}
        </Card>

        <Card title="Temps de reacció" subtitle="Mediana i p90 per emoció">
          {rt.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={rt.error} onRetry={rt.refetch} />
          {rt.data && !rt.loading && <ReactionTimesChart rows={rt.data.by_ground_truth_emotion} />}
        </Card>

        <Card
          title="Hesitació"
          subtitle={(hesitation.data?.meta as { definition?: string } | undefined)?.definition}
        >
          {hesitation.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={hesitation.error} onRetry={hesitation.refetch} />
          {hesitation.data && !hesitation.loading && (
            <div className="space-y-2 text-sm">
              <p>
                Taxa:{" "}
                <span className="text-lg font-semibold text-amber-200">
                  {formatPercent(hesitation.data.hesitation_rate)}
                </span>
              </p>
              <p className="text-slate-400">
                Trials hesitants: {hesitation.data.hesitant_trials} / {hesitation.data.total_trials}
              </p>
            </div>
          )}
        </Card>

        <Card title="VR vs literatura" subtitle="Referència orientativa (no equivalència experimental)">
          {vsLit.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={vsLit.error} onRetry={vsLit.refetch} />
          {vsLit.data && !vsLit.loading && <LiteratureComparison data={vsLit.data} />}
        </Card>

        <Card title="Comparativa per escenari" subtitle="Sessions, trials i precisió">
          {byScen.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={byScen.error} onRetry={byScen.refetch} />
          {byScen.data && !byScen.loading && <ScenarioAccuracyChart items={byScen.data.items} />}
        </Card>

        <Card title="Escenari vs qüestionari" subtitle="Mitjana nivell_ansietat per escenari">
          {scenQ.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={scenQ.error} onRetry={scenQ.refetch} />
          {scenQ.data && !scenQ.loading && <ScenarioQuestionnaireChart items={scenQ.data.items} />}
        </Card>

        <Card title="Qüestionari vs resultats" subtitle="Dispersió per sessió">
          {qVsR.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={qVsR.error} onRetry={qVsR.refetch} />
          {qVsR.data && !qVsR.loading && <QuestionnaireVsResultsScatter rows={qVsR.data.sessions} />}
        </Card>

        <Card title="Distribució del qüestionari" subtitle="Histograma nivell_ansietat (0–10)">
          {qDist.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={qDist.error} onRetry={qDist.refetch} />
          {qDist.data && !qDist.loading && (
            <QuestionnaireDistributionChart buckets={qDist.data.histogram_ansietat_0_10} />
          )}
        </Card>

        <Card title="Concordància face tracking" subtitle="Mitjana magnitud numèrica JSON per encert">
          {faceC.loading && (
            <div className="flex justify-center py-10">
              <Spinner className="h-7 w-7" />
            </div>
          )}
          <ErrorAlert error={faceC.error} onRetry={faceC.refetch} />
          {faceC.data && !faceC.loading && <FaceConcordanceChart rows={faceC.data.by_encert} />}
        </Card>
      </div>
    </div>
  );
}
