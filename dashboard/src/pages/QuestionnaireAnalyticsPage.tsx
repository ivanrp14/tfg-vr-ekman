import { analyticsApi } from "../api/client";
import { FilterBar } from "../components/filters/FilterBar";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useResearchFilters } from "../hooks/FilterContext";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type {
  ComparisonValue,
  QuestionnaireComparisonGroup,
  QuestionnaireQuestionComparison,
  QuestionnaireRegistrationOut,
  RegistrationComparisonGroup,
} from "../types/api";
import { formatMs, formatPercent, formatScenarioLabel } from "../utils/format";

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

const registrationFieldLabels: Record<string, string> = {
  edat: "Edat",
  genere: "Gènere",
  pais: "País",
  ciutat: "Ciutat",
  ambit: "Àmbit",
  estudis: "Estudis",
  exp_vr: "Experiència VR",
  ma_dominant: "Mà dominant",
  correccio_visual: "Correcció visual",
  mareig_vr: "Mareig en VR",
};

const quickGuide = [
  {
    title: "Grup",
    text: "Una resposta del qüestionari o una dada de registre.",
  },
  {
    title: "Mostra",
    text: "Quantes persones, sessions i proves entren en aquesta fila.",
  },
  {
    title: "Encerts",
    text: "Percentatge de proves respostes correctament. Abans apareixia com a precisió.",
  },
  {
    title: "Temps mitjà",
    text: "Mitjana del temps que triga el participant a respondre.",
  },
];

function formatAccuracy(value: number | null): string {
  return value == null ? "-" : formatPercent(value);
}

function formatValue(value: string, registrationField?: string): string {
  if (value === "Sense valor") return "Sense dada";
  if (registrationField) return registrationValueLabels[registrationField]?.[value] ?? value;
  if (value === "true") return "Sí";
  if (value === "false") return "No";
  return value;
}

function formatCount(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

function SummaryTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
        {label}
      </p>
      <p className="mt-3 font-display text-3xl font-medium tracking-tight text-ink">
        {value}
      </p>
    </div>
  );
}

function Summary({ data }: { data: QuestionnaireRegistrationOut }) {
  const questionCount = data.questionnaire_groups.reduce(
    (total, group) => total + group.questions.length,
    0,
  );
  const sessions = data.questionnaire_groups.reduce((total, group) => total + group.sessions, 0);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryTile label="Qüestionaris" value={data.questionnaire_groups.length} />
      <SummaryTile label="Preguntes" value={questionCount} />
      <SummaryTile label="Sessions" value={sessions} />
      <SummaryTile label="Dades de registre" value={data.registration_groups.length} />
    </div>
  );
}

function QuickGuide() {
  return (
    <Card
      subtitle="Cada taula compara grups. Serveix per veure pistes, no per afirmar causalitat."
      title="Guia ràpida"
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {quickGuide.map((item) => (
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

function ComparisonTable({
  values,
  registrationField,
}: {
  values: ComparisonValue[];
  registrationField?: string;
}) {
  if (values.length === 0) {
    return <p className="text-sm text-ink-muted">Sense dades comparables.</p>;
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
            <th className="py-2 pr-3 font-semibold">Grup</th>
            <th className="py-2 pr-3 font-semibold">Mostra</th>
            <th className="py-2 pr-3 font-semibold">Encerts</th>
            <th className="py-2 pr-3 font-semibold">Temps mitjà</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {values.map((value, index) => (
            <tr key={`${value.value}-${index}`}>
              <td className="max-w-[18rem] py-2 pr-3 font-medium text-ink">
                {formatValue(value.value, registrationField)}
              </td>
              <td className="py-2 pr-3 text-ink-soft">
                <span className="block font-medium text-ink">
                  {formatCount(value.participants, "persona", "persones")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {formatCount(value.sessions, "sessió", "sessions")} ·{" "}
                  {formatCount(value.trials, "prova", "proves")}
                </span>
              </td>
              <td className="py-2 pr-3 tabular-nums text-ink-soft">
                {formatAccuracy(value.accuracy)}
              </td>
              <td className="py-2 pr-3 tabular-nums text-ink-soft">
                {formatMs(value.mean_rt_ms)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuestionBlock({ question }: { question: QuestionnaireQuestionComparison }) {
  return (
    <div className="rounded-xl border border-line bg-surface-subtle p-4">
      <h4 className="text-sm font-semibold text-ink">{question.label}</h4>
      <div className="mt-3">
        <ComparisonTable values={question.values} />
      </div>
    </div>
  );
}

function QuestionnaireGroupCard({ group }: { group: QuestionnaireComparisonGroup }) {
  const title = group.title || group.questionnaire_id || "Qüestionari sense nom";
  const scenario = group.scenario ? formatScenarioLabel(group.scenario) : "Sense escenari";

  return (
    <Card
      actions={
        <span className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft">
          {group.sessions} sessions
        </span>
      }
      subtitle={`${group.questionnaire_id || group.key} · v${group.version || "-"} · ${scenario} · ${
        group.mode || "-"
      }`}
      title={title}
    >
      {group.questions.length === 0 ? (
        <EmptyState title="Sense preguntes comparables" />
      ) : (
        <div className="grid gap-4">
          {group.questions.map((question) => (
            <QuestionBlock key={question.key} question={question} />
          ))}
        </div>
      )}
    </Card>
  );
}

function QuestionnaireSection({ groups }: { groups: QuestionnaireComparisonGroup[] }) {
  if (groups.length === 0) {
    return (
      <Card title="Qüestionari inicial">
        <EmptyState
          hint="Quan hi hagi qüestionaris enviats, apareixeran aquí agrupats per definició."
          title="Encara no hi ha dades de qüestionari"
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <QuestionnaireGroupCard group={group} key={group.key} />
      ))}
    </div>
  );
}

function RegistrationSection({ groups }: { groups: RegistrationComparisonGroup[] }) {
  if (groups.length === 0) return null;

  return (
    <Card
      subtitle="Són dades del participant. Estan separades per no barrejar-les amb les preguntes del qüestionari."
      title="Dades de registre"
    >
      <div className="grid gap-3">
        {groups.map((group) => (
          <details
            className="rounded-xl border border-line bg-surface-subtle p-4 transition open:bg-surface"
            key={group.field}
          >
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              {registrationFieldLabels[group.field] ?? group.label}
            </summary>
            <div className="mt-3">
              <ComparisonTable registrationField={group.field} values={group.values} />
            </div>
          </details>
        ))}
      </div>
    </Card>
  );
}

export default function QuestionnaireAnalyticsPage() {
  const { analyticsQuery } = useResearchFilters();
  const resource = useAsyncResource(`questionnaire-analytics:${analyticsQuery}`, () =>
    analyticsApi.questionnaireRegistration(analyticsQuery),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Qüestionaris"
        title="Qüestionaris i registre"
        description="Resum senzill de com es relacionen les respostes del qüestionari i les dades de registre amb els resultats de l'experiment."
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
          <Summary data={resource.data} />
          <QuickGuide />

          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                Bloc principal
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink">
                Respostes del qüestionari
              </h2>
            </div>
            <QuestionnaireSection groups={resource.data.questionnaire_groups} />
          </section>

          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                Context
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink">
                Dades de registre
              </h2>
            </div>
            <RegistrationSection groups={resource.data.registration_groups} />
          </section>
        </div>
      )}
    </div>
  );
}
