import type { QuestionnaireOut } from "../../types/api";
import { formatDateTime } from "../../utils/format";
import {
  formatQuestionnaireResponseTime,
  parseQuestionnaireResponses,
  questionnaireTotalResponseTimeMs,
} from "../../utils/questionnaireResponses";

export function QuestionnaireAnswersView({
  questionnaire,
  inheritedFromSessionId,
}: {
  questionnaire: QuestionnaireOut;
  inheritedFromSessionId?: string | null;
}) {
  const rows = parseQuestionnaireResponses(questionnaire.responses);
  const totalTimeMs = questionnaireTotalResponseTimeMs(rows);
  const answeredWithTime = rows.filter((row) => row.responseTimeMs != null).length;

  const meta = questionnaire.responses._questionnaire as
    | Record<string, unknown>
    | undefined;
  const questionnaireTitle =
    (typeof meta?.title === "string" && meta.title) ||
    (typeof questionnaire.responses.title === "string" && questionnaire.responses.title) ||
    null;

  if (rows.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        El qüestionari existeix però no conté respostes llegibles.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {questionnaireTitle && (
          <div className="rounded-xl border border-line bg-surface-subtle p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Qüestionari
            </p>
            <p className="mt-1 text-sm font-medium text-ink">{questionnaireTitle}</p>
          </div>
        )}
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Enviat
          </p>
          <p className="mt-1 text-sm text-ink">{formatDateTime(questionnaire.creat_a)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Preguntes respostes
          </p>
          <p className="mt-1 font-display text-2xl font-medium tabular-nums text-ink">
            {rows.length}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Temps total
          </p>
          <p className="mt-1 font-display text-2xl font-medium tabular-nums text-ink">
            {totalTimeMs == null ? "—" : formatQuestionnaireResponseTime(totalTimeMs)}
          </p>
          {answeredWithTime > 0 && answeredWithTime < rows.length && (
            <p className="mt-1 text-[11px] text-ink-muted">
              Temps registrat en {answeredWithTime} de {rows.length} preguntes
            </p>
          )}
        </div>
      </div>

      {inheritedFromSessionId && (
        <p className="text-xs text-ink-muted">
          Dades originals de la sessió{" "}
          <span className="font-mono text-[11px]">{inheritedFromSessionId}</span>.
        </p>
      )}

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              <th className="w-12 py-2 pr-3 font-semibold">#</th>
              <th className="py-2 pr-3 font-semibold">Pregunta</th>
              <th className="py-2 pr-3 font-semibold">Resposta</th>
              <th className="w-36 py-2 pr-3 font-semibold">Temps de resposta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {rows.map((row, index) => (
              <tr className="align-top" key={`${row.ordre}-${row.question}-${index}`}>
                <td className="py-3 pr-3 tabular-nums text-ink-muted">{row.ordre}</td>
                <td className="py-3 pr-3 font-medium leading-6 text-ink">{row.question}</td>
                <td className="py-3 pr-3 leading-6 text-ink-soft">{row.answer}</td>
                <td className="py-3 pr-3 tabular-nums text-ink-muted">
                  {formatQuestionnaireResponseTime(row.responseTimeMs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
