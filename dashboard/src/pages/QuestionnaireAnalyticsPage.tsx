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
    home: "Hombre",
    dona: "Mujer",
    no_binari: "No binario",
    altre: "Otro",
    prefereixo_no_dir: "Prefiero no decirlo",
    na: "Pendiente",
    web_pending: "Pendiente",
  },
  pais: {
    espanya: "España",
    franca: "Francia",
    italia: "Italia",
    alemanya: "Alemania",
    portugal: "Portugal",
    regne_unit: "Reino Unido",
    paisos_baixos: "Países Bajos",
    altres: "Otros",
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
    valencia: "Valencia",
    altres: "Otros",
  },
  ambit: {
    estudiant_grau: "Estudiante de grado",
    estudiant_master: "Estudiante de máster",
    estudiant_doctorat: "Estudiante de doctorado",
    professorat: "Profesorado",
    recerca: "Personal de investigación",
    professional_tecnic: "Profesional técnico",
    professional_no_tecnic: "Profesional no técnico",
    altres: "Otros",
  },
  estudis: {
    secundaria: "Secundaria o bachillerato",
    fp: "Formación profesional",
    grau: "Grado universitario",
    master: "Máster",
    doctorat: "Doctorado",
    altres: "Otros",
  },
  exp_vr: {
    cap: "Ninguna",
    una_mica: "Un poco",
    em_defenso: "Me defiendo",
    molta: "Mucha",
    expert: "Tengo experiencia",
    web_pending: "Pendiente",
  },
  ma_dominant: {
    dreta: "Derecha",
    esquerra: "Izquierda",
    ambidextre: "Ambidiestro/a",
  },
  correccio_visual: {
    cap: "Ninguna",
    ulleres: "Gafas",
    lents_contacte: "Lentes de contacto",
    cirurgia: "Cirugía refractiva",
    altres: "Otros",
  },
  mareig_vr: {
    mai: "Nunca",
    alguna_vegada: "Alguna vez",
    sovint: "A menudo",
    molt_sovint: "Muy a menudo",
  },
};

const registrationFieldLabels: Record<string, string> = {
  edat: "Edad",
  genere: "Género",
  pais: "País",
  ciutat: "Ciudad",
  ambit: "Ámbito",
  estudis: "Estudios",
  exp_vr: "Experiencia VR",
  ma_dominant: "Mano dominante",
  correccio_visual: "Corrección visual",
  mareig_vr: "Mareo en VR",
};

const quickGuide = [
  {
    title: "Grupo",
    text: "Una respuesta del cuestionario o un dato de registro.",
  },
  {
    title: "Muestra",
    text: "Cuántas personas, sesiones y pruebas entran en esa fila.",
  },
  {
    title: "Aciertos",
    text: "Porcentaje de pruebas respondidas correctamente. Antes aparecía como precisión.",
  },
  {
    title: "Tiempo medio",
    text: "Media de lo que tarda el participante en responder.",
  },
];

function formatAccuracy(value: number | null): string {
  return value == null ? "-" : formatPercent(value);
}

function formatValue(value: string, registrationField?: string): string {
  if (value === "Sense valor") return "Sin dato";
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
      <SummaryTile label="Cuestionarios" value={data.questionnaire_groups.length} />
      <SummaryTile label="Preguntas" value={questionCount} />
      <SummaryTile label="Sesiones" value={sessions} />
      <SummaryTile label="Datos de registro" value={data.registration_groups.length} />
    </div>
  );
}

function QuickGuide() {
  return (
    <Card
      subtitle="Cada tabla compara grupos. Sirve para ver pistas, no para afirmar causalidad."
      title="Guía rápida"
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
    return <p className="text-sm text-ink-muted">Sin datos comparables.</p>;
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
            <th className="py-2 pr-3 font-semibold">Grupo</th>
            <th className="py-2 pr-3 font-semibold">Muestra</th>
            <th className="py-2 pr-3 font-semibold">Aciertos</th>
            <th className="py-2 pr-3 font-semibold">Tiempo medio</th>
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
                  {formatCount(value.participants, "persona", "personas")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {formatCount(value.sessions, "sesión", "sesiones")} ·{" "}
                  {formatCount(value.trials, "prueba", "pruebas")}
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
  const title = group.title || group.questionnaire_id || "Cuestionario sin nombre";
  const scenario = group.scenario ? formatScenarioLabel(group.scenario) : "Sin escenario";

  return (
    <Card
      actions={
        <span className="inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-soft">
          {group.sessions} sesiones
        </span>
      }
      subtitle={`${group.questionnaire_id || group.key} · v${group.version || "-"} · ${scenario} · ${
        group.mode || "-"
      }`}
      title={title}
    >
      {group.questions.length === 0 ? (
        <EmptyState title="Sin preguntas comparables" />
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
      <Card title="Cuestionario inicial">
        <EmptyState
          hint="Cuando haya cuestionarios enviados, aparecerán aquí agrupados por definición."
          title="Todavía no hay datos de cuestionario"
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
      subtitle="Son datos del participante. Están separados para no mezclarlos con las preguntas del cuestionario."
      title="Datos de registro"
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
        eyebrow="Cuestionarios"
        title="Cuestionarios y registro"
        description="Resumen sencillo de cómo se relacionan las respuestas del cuestionario y los datos de registro con los resultados del experimento."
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
                Bloque principal
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink">
                Respuestas del cuestionario
              </h2>
            </div>
            <QuestionnaireSection groups={resource.data.questionnaire_groups} />
          </section>

          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                Contexto
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink">
                Datos de registro
              </h2>
            </div>
            <RegistrationSection groups={resource.data.registration_groups} />
          </section>
        </div>
      )}
    </div>
  );
}
