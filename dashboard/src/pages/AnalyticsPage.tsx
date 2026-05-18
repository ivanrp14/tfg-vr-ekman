import { analyticsApi } from "../api/client";
import { AccuracyByEmotionChart } from "../components/charts/AccuracyByEmotionChart";
import { ConfusionMatrix } from "../components/charts/ConfusionMatrix";
import { FaceConcordanceChart } from "../components/charts/FaceConcordanceChart";
import { LiteratureComparison } from "../components/charts/LiteratureComparison";
import { ReactionTimesChart } from "../components/charts/ReactionTimesChart";
import { ScenarioAccuracyChart } from "../components/charts/ScenarioBars";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type {
  ComparisonValue,
  QuestionnaireRegistrationOut,
  RegistrationComparisonGroup,
} from "../types/api";
import { formatMs, formatPercent, formatScenarioLabel } from "../utils/format";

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
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300/70">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-semibold text-white">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{description}</p>
    </div>
  );
}

const statisticExplanations = [
  {
    title: "Participants",
    text: "Nombre de persones registrades a la base de dades. Serveix per veure la mida de la mostra.",
  },
  {
    title: "Sessions",
    text: "Execucions del protocol que compleixen els filtres actius de data, escenari o participant.",
  },
  {
    title: "Proves",
    text: "Total de respostes individuals guardades a respostes. Cada imatge contestada compta com una prova.",
  },
  {
    title: "Precisió",
    text: "Mitjana del camp encert. Comptem 1 si l'emoció resposta coincideix amb l'emoció real de la imatge i 0 si no.",
  },
  {
    title: "Temps de reacció",
    text: "Temps en mil·lisegons enviat per Unity. La gràfica usa mediana i percentil 90 per no dependre només de valors extrems.",
  },
  {
    title: "Vacil·lació",
    text: "Una prova és vacil·lant si supera el màxim entre 2000 ms i el percentil 75 del conjunt filtrat.",
  },
  {
    title: "Qüestionari inicial",
    text: "Només comparem respostes dins del mateix qüestionari: mateix identificador, versió, escenari i mode. Si falta aquesta metadata, separem per forma de preguntes.",
  },
  {
    title: "Registre",
    text: "Agrupem edat, gènere, país, ciutat, àmbit, estudis i experiència VR, i comparem cada grup amb precisió i temps de les sessions.",
  },
];

function MetricInfo() {
  return (
    <Card title="Què és cada estadística i com la comptem">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {statisticExplanations.map((item) => (
          <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4" key={item.title}>
            <p className="text-sm font-semibold text-white">{item.title}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">{item.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function formatAccuracy(value: number | null): string {
  return value == null ? "-" : formatPercent(value);
}

const registrationValueLabels: Record<string, Record<string, string>> = {
  genere: {
    home: "Home",
    dona: "Dona",
    no_binari: "No-binari",
    altre: "Altre",
    prefereixo_no_dir: "Prefereixo no dir-ho",
    na: "Pendent",
    web_pending: "Pendent",
  },
  pais: {
    espanya: "Espanya",
    franca: "França",
    italia: "Itàlia",
    alemanya: "Alemanya",
    portugal: "Portugal",
    regne_unit: "Regne Unit",
    paisos_baixos: "Països Baixos",
    altres: "Altres",
  },
  ciutat: {
    barcelona: "Barcelona",
    lhospitalet: "L'Hospitalet",
    badalona: "Badalona",
    terrassa: "Terrassa",
    sabadell: "Sabadell",
    sant_cugat: "Sant Cugat",
    girona: "Girona",
    lleida: "Lleida",
    tarragona: "Tarragona",
    madrid: "Madrid",
    valencia: "València",
    altres: "Altres",
  },
  ambit: {
    estudiant_grau: "Estudiant de grau",
    estudiant_master: "Estudiant de màster",
    estudiant_doctorat: "Estudiant de doctorat",
    professorat: "Professorat",
    recerca: "Personal de recerca",
    professional_tecnic: "Professional tècnic",
    professional_no_tecnic: "Professional no tècnic",
    altres: "Altres",
  },
  estudis: {
    secundaria: "Secundària o batxillerat",
    fp: "Formació professional",
    grau: "Grau universitari",
    master: "Màster",
    doctorat: "Doctorat",
    altres: "Altres",
  },
  exp_vr: {
    cap: "Cap",
    una_mica: "Una mica",
    em_defenso: "Em defenso",
    molta: "Molta",
    expert: "Soc experimentat/da",
    web_pending: "Pendent",
  },
  ma_dominant: {
    dreta: "Dreta",
    esquerra: "Esquerra",
    ambidextre: "Ambidextre",
  },
  correccio_visual: {
    cap: "Cap",
    ulleres: "Ulleres",
    lents_contacte: "Lents de contacte",
    cirurgia: "Cirurgia refractiva",
    altres: "Altres",
  },
  mareig_vr: {
    mai: "Mai",
    alguna_vegada: "Alguna vegada",
    sovint: "Sovint",
    molt_sovint: "Molt sovint",
  },
};

function formatRegistrationValue(field: string | undefined, value: string): string {
  if (!field || value === "Sense valor") return value;
  return registrationValueLabels[field]?.[value] ?? value;
}

function ComparisonTable({
  values,
  registrationField,
}: {
  values: ComparisonValue[];
  registrationField?: string;
}) {
  if (values.length === 0) {
    return <p className="text-sm text-slate-500">Sense dades comparables.</p>;
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
            <th className="py-2 pr-3">Valor</th>
            <th className="py-2 pr-3">Participants</th>
            <th className="py-2 pr-3">Sessions</th>
            <th className="py-2 pr-3">Proves</th>
            <th className="py-2 pr-3">Precisió</th>
            <th className="py-2 pr-3">Temps</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80">
          {values.map((value) => (
            <tr key={value.value}>
              <td className="py-2 pr-3 font-medium text-slate-200">
                {formatRegistrationValue(registrationField, value.value)}
              </td>
              <td className="py-2 pr-3 tabular-nums text-slate-400">{value.participants}</td>
              <td className="py-2 pr-3 tabular-nums text-slate-400">{value.sessions}</td>
              <td className="py-2 pr-3 tabular-nums text-slate-400">{value.trials}</td>
              <td className="py-2 pr-3 text-slate-300">{formatAccuracy(value.accuracy)}</td>
              <td className="py-2 pr-3 text-slate-300">{formatMs(value.mean_rt_ms)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RegistrationComparison({ groups }: { groups: RegistrationComparisonGroup[] }) {
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4" key={group.field}>
          <h3 className="text-sm font-semibold text-white">{group.label}</h3>
          <div className="mt-3">
            <ComparisonTable registrationField={group.field} values={group.values} />
          </div>
        </div>
      ))}
    </div>
  );
}

function QuestionnaireComparison({ data }: { data: QuestionnaireRegistrationOut }) {
  if (data.questionnaire_groups.length === 0) {
    return <p className="text-sm text-slate-500">Encara no hi ha qüestionaris inicials enviats.</p>;
  }

  return (
    <div className="space-y-4">
      {data.questionnaire_groups.map((group) => (
        <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4" key={group.key}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {group.title || group.questionnaire_id || "Qüestionari sense nom"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {group.questionnaire_id || group.key} · v{group.version || "-"} ·{" "}
                {group.scenario ? formatScenarioLabel(group.scenario) : "-"} / {group.mode || "-"}
              </p>
            </div>
            <p className="text-xs text-slate-400">
              {group.sessions} sessions · {group.participants} participants
            </p>
          </div>

          <div className="mt-4 space-y-4">
            {group.questions.map((question) => (
              <div key={question.key}>
                <h4 className="text-sm font-medium text-slate-200">{question.label}</h4>
                <div className="mt-2">
                  <ComparisonTable values={question.values} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { analyticsQuery } = useResearchFilters();
  const queryKey = analyticsQuery;

  const byEmotion = useAsyncResource(`ae:${queryKey}`, () => analyticsApi.byEmotion(queryKey));
  const confusion = useAsyncResource(`cm:${queryKey}`, () => analyticsApi.confusion(queryKey));
  const reactionTimes = useAsyncResource(`rt:${queryKey}`, () => analyticsApi.reactionTimes(queryKey));
  const hesitation = useAsyncResource(`hz:${queryKey}`, () => analyticsApi.hesitation(queryKey));
  const vsLiterature = useAsyncResource(`vl:${queryKey}`, () => analyticsApi.vsLiterature(queryKey));
  const byScenario = useAsyncResource(`bs:${queryKey}`, () => analyticsApi.byScenario(queryKey));
  const questionnaireRegistration = useAsyncResource(`qr:${queryKey}`, () =>
    analyticsApi.questionnaireRegistration(queryKey),
  );
  const faceConcordance = useAsyncResource(`fc:${queryKey}`, () =>
    analyticsApi.faceConcordance(queryKey),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Anàlisi"
        title="Analítiques"
        description="Gràfiques lleugeres per llegir el comportament agregat de l'estudi. La idea és prioritzar comprensió i no només acumulació de panells."
      />

      <div className="mt-4">
        <FilterBar />
      </div>

      <div className="mt-6">
        <MetricInfo />
      </div>

      <div className="mt-8 space-y-8">
        <section className="space-y-4">
          <SectionHeading
            description="Comparació directa de l'encert per emoció, matriu de confusió i diferències entre escenaris."
            eyebrow="Bloc 1"
            title="Exactitud i classificació"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Precisió per emoció" subtitle="Mitjana d'encert i temps de reacció per emoció correcta">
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

            <Card title="Matriu de confusió" subtitle="Creuament entre emoció real i emoció contestada">
              {confusion.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={confusion.error} onRetry={confusion.refetch} />
              {confusion.data && !confusion.loading && (
                <ConfusionMatrix cells={confusion.data.cells} />
              )}
            </Card>

            <Card title="Comparativa per escenari" subtitle="Sessions, proves i precisió per escenari">
              {byScenario.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={byScenario.error} onRetry={byScenario.refetch} />
              {byScenario.data && !byScenario.loading && (
                <ScenarioAccuracyChart items={byScenario.data.items} />
              )}
            </Card>
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="Lectura complementària sobre velocitat de resposta, vacil·lació i concordança del face tracking."
            eyebrow="Bloc 2"
            title="Càrrega i dinàmica de resposta"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Temps de reacció" subtitle="Mediana i percentil 90 per emoció">
              {reactionTimes.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={reactionTimes.error} onRetry={reactionTimes.refetch} />
              {reactionTimes.data && !reactionTimes.loading && (
                <ReactionTimesChart rows={reactionTimes.data.by_ground_truth_emotion} />
              )}
            </Card>

            <Card
              subtitle={(hesitation.data?.meta as { definition?: string } | undefined)?.definition}
              title="Vacil·lació"
            >
              {hesitation.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={hesitation.error} onRetry={hesitation.refetch} />
              {hesitation.data && !hesitation.loading && (
                <div className="space-y-3 text-sm">
                  <p className="text-slate-300">
                    Taxa observada:{" "}
                    <span className="text-2xl font-semibold text-amber-200">
                      {formatPercent(hesitation.data.hesitation_rate)}
                    </span>
                  </p>
                  <p className="text-slate-400">
                    Proves vacil·lants: {hesitation.data.hesitant_trials} de{" "}
                    {hesitation.data.total_trials}
                  </p>
                </div>
              )}
            </Card>

            <Card title="Concordança del face tracking" subtitle="Magnitud mitjana segons encert o error">
              {faceConcordance.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={faceConcordance.error} onRetry={faceConcordance.refetch} />
              {faceConcordance.data && !faceConcordance.loading && (
                <FaceConcordanceChart rows={faceConcordance.data.by_correctness} />
              )}
            </Card>
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="Comparació de respostes del qüestionari inicial i de les dades de registre amb rendiment, sessions i temps."
            eyebrow="Bloc 3"
            title="Qüestionari inicial i registre"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card
              title="Qüestionari inicial"
              subtitle="Agrupat només quan el qüestionari és el mateix."
            >
              {questionnaireRegistration.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert
                error={questionnaireRegistration.error}
                onRetry={questionnaireRegistration.refetch}
              />
              {questionnaireRegistration.data && !questionnaireRegistration.loading && (
                <>
                  <p className="mb-4 text-sm leading-6 text-slate-400">
                    {questionnaireRegistration.data.meta.questionnaire_grouping}
                  </p>
                  <QuestionnaireComparison data={questionnaireRegistration.data} />
                </>
              )}
            </Card>

            <Card
              title="Dades del registre"
              subtitle="Cada camp del registre es compara amb els resultats de les sessions filtrades."
            >
              {questionnaireRegistration.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert
                error={questionnaireRegistration.error}
                onRetry={questionnaireRegistration.refetch}
              />
              {questionnaireRegistration.data && !questionnaireRegistration.loading && (
                <>
                  <p className="mb-4 text-sm leading-6 text-slate-400">
                    {questionnaireRegistration.data.meta.registration_grouping}
                  </p>
                  <RegistrationComparison groups={questionnaireRegistration.data.registration_groups} />
                </>
              )}
            </Card>
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            description="Comparació orientativa amb la literatura i lectura final del context experimental."
            eyebrow="Bloc 4"
            title="Context i interpretació"
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="VR davant la literatura" subtitle="Referència orientativa, no equivalència experimental">
              {vsLiterature.loading && (
                <div className="flex justify-center py-10">
                  <Spinner className="h-7 w-7" />
                </div>
              )}
              <ErrorAlert error={vsLiterature.error} onRetry={vsLiterature.refetch} />
              {vsLiterature.data && !vsLiterature.loading && (
                <LiteratureComparison data={vsLiterature.data} />
              )}
            </Card>

            <Card title="Lectura final" subtitle="Com interpretar les comparacions">
              <p className="text-sm leading-6 text-slate-400">
                Les comparacions entre registre, qüestionari i rendiment indiquen associacions del
                conjunt filtrat. No són causalitat: serveixen per detectar patrons que després es
                poden validar amb una anàlisi estadística més formal.
              </p>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
