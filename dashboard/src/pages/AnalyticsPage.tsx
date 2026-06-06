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

const metricNotes = [
  {
    title: "Precisió",
    text: "Mitjana del camp encert, calculat al backend a partir de l'emoció real de la imatge.",
  },
  {
    title: "Confusió",
    text: "Creua emoció real i resposta per veure patrons d'error, no només percentatges globals.",
  },
  {
    title: "València",
    text: "Compara la proporció de respostes positives/neutres/negatives amb la composició real dels estímuls per detectar biaix de resposta.",
  },
  {
    title: "Temps",
    text: "Usa mediana i p90 per evitar que els valors extrems dominin la lectura.",
  },
  {
    title: "Repeticions",
    text: "Imatges que apareixen en més d'un escenari per al mateix participant. Control intra-subjecte de l'efecte del context.",
  },
];

function MetricInfo() {
  return (
    <Card
      title="Lectura de les mètriques"
      subtitle="Aquesta pàgina se centra només en el rendiment experimental."
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {metricNotes.map((item) => (
          <div
            className="rounded-xl border border-line bg-surface-subtle p-4"
            key={item.title}
          >
            <p className="text-sm font-semibold text-ink">{item.title}</p>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{item.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function AnalyticsPage() {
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
        eyebrow="Anàlisi"
        title="Analítiques experimentals"
        description="Rendiment, errors, temps de resposta i senyals de tracking. Els qüestionaris tenen ara una secció pròpia."
      />

      <FilterBar />

      <MetricInfo />

      <div className="space-y-10">
        <section className="space-y-4">
          <SectionHeading
            description="Primer mira si el participant encerta, en què s'equivoca i si l'escenari modifica el resultat."
            eyebrow="Rendiment"
            title="Exactitud i errors"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Precisió per emoció" subtitle="Encert mitjà per emoció correcta">
              {byEmotion.loading && <LoadingBlock />}
              <ErrorAlert error={byEmotion.error} onRetry={byEmotion.refetch} />
              {byEmotion.data && !byEmotion.loading && (
                <AccuracyByEmotionChart items={byEmotion.data.items} />
              )}
            </Card>

            <Card title="Matriu de confusió" subtitle="Emoció real contra emoció contestada">
              {confusion.loading && <LoadingBlock />}
              <ErrorAlert error={confusion.error} onRetry={confusion.refetch} />
              {confusion.data && !confusion.loading && (
                <ConfusionMatrix data={confusion.data} />
              )}
            </Card>

            <Card
              subtitle="Proporció de respostes positives/neutres/negatives i biaix respecte als estímuls presentats"
              title="Distribució per valència"
            >
              {valence.loading && <LoadingBlock />}
              <ErrorAlert error={valence.error} onRetry={valence.refetch} />
              {valence.data && !valence.loading && (
                <ValenceDistributionChart data={valence.data} />
              )}
            </Card>

            <Card title="Comparativa entre escenaris" subtitle="Inclou ANOVA quan hi ha mostra suficient">
              {scenarioComparison.loading && <LoadingBlock />}
              <ErrorAlert error={scenarioComparison.error} onRetry={scenarioComparison.refetch} />
              {scenarioComparison.data && !scenarioComparison.loading && (
                <ScenarioComparison data={scenarioComparison.data} />
              )}
            </Card>
          </div>

          <Card
            title="Imatges repetides entre escenaris"
            subtitle="Imatges que un mateix participant ha vist en més d'un entorn: serveixen com a control intra-subjecte per saber si el context VR canvia la resposta."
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
            title="Fiabilitat test-retest (dins l'escenari)"
            subtitle="Consistència, encert i temps de reacció entre la 1a presentació d'una imatge i la seva repetició dins la mateixa sessió."
          >
            {withinRepeats.loading && <LoadingBlock />}
            <ErrorAlert error={withinRepeats.error} onRetry={withinRepeats.refetch} />
            {withinRepeats.data != null && !withinRepeats.loading && (
              <WithinScenarioRepeats data={withinRepeats.data as Parameters<typeof WithinScenarioRepeats>[0]["data"]} />
            )}
          </Card>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="Aquest bloc separa encert de velocitat: un participant pot encertar i tot i així dubtar."
            eyebrow="Dinàmica"
            title="Temps, dubte i tracking"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card
              title="Efecte d'aprenentatge i fatiga durant la sessió"
              subtitle="Evolució per posició de la prova"
            >
              {learningCurve.loading && <LoadingBlock />}
              <ErrorAlert error={learningCurve.error} onRetry={learningCurve.refetch} />
              {learningCurve.data && !learningCurve.loading && (
                <LearningCurve points={learningCurve.data.by_trial_position} />
              )}
            </Card>

            <Card title="Temps de reacció" subtitle="Mediana i percentil 90 per emoció">
              {reactionTimes.loading && <LoadingBlock />}
              <ErrorAlert error={reactionTimes.error} onRetry={reactionTimes.refetch} />
              {reactionTimes.data && !reactionTimes.loading && (
                <ReactionTimesChart rows={reactionTimes.data.by_ground_truth_emotion} />
              )}
            </Card>

            <Card
              subtitle={(hesitation.data?.meta as { definition?: string } | undefined)?.definition}
              title="Vacil·lació"
            >
              {hesitation.loading && <LoadingBlock />}
              <ErrorAlert error={hesitation.error} onRetry={hesitation.refetch} />
              {hesitation.data && !hesitation.loading && (
                <HesitationDetail data={hesitation.data} />
              )}
            </Card>

            <Card title="Face tracking" subtitle="Magnitud mitjana segons encert o error">
              {faceConcordance.loading && <LoadingBlock />}
              <ErrorAlert error={faceConcordance.error} onRetry={faceConcordance.refetch} />
              {faceConcordance.data && !faceConcordance.loading && (
                <FaceConcordanceChart rows={faceConcordance.data.by_correctness} />
              )}
            </Card>
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="Segmenta resultats per variables simples del registre per detectar possibles diferències de mostra."
            eyebrow="Perfil"
            title="Participants"
          />

          <Card title="Segmentació del participant" subtitle="Experiència prèvia en VR i franja d'edat">
            {participantSegments.loading && <LoadingBlock />}
            <ErrorAlert error={participantSegments.error} onRetry={participantSegments.refetch} />
            {participantSegments.data && !participantSegments.loading && (
              <ParticipantSegments data={participantSegments.data} />
            )}
          </Card>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="La comparació amb literatura és només orientativa: ajuda a explicar context, no a validar equivalència directa."
            eyebrow="Context"
            title="Marc interpretatiu"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="VR davant la literatura" subtitle="Referència orientativa, no equivalència experimental">
              {vsLiterature.loading && <LoadingBlock />}
              <ErrorAlert error={vsLiterature.error} onRetry={vsLiterature.refetch} />
              {vsLiterature.data && !vsLiterature.loading && (
                <LiteratureComparison data={vsLiterature.data} />
              )}
            </Card>

            <Card title="Com llegir aquesta pàgina">
              <p className="text-sm leading-6 text-ink-muted">
                Usa aquesta vista per revisar comportament experimental general. Si vols mirar
                com respostes del qüestionari o variables del registre es relacionen amb el
                rendiment, ves a la nova secció d'anàlisi de qüestionaris.
              </p>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
