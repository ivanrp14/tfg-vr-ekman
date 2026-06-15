import { useTranslation } from "react-i18next";
import type { FormResponseOut } from "../../types/api";
import { formatDateTime } from "../../utils/format";
import {
  formTotalResponseTimeMs,
  formatFormResponseTime,
  parseFormResponses,
} from "../../utils/formResponses";

export function FormResponseAnswersView({
  formResponse,
  inheritedFromSessionId,
}: {
  formResponse: FormResponseOut;
  inheritedFromSessionId?: string | null;
}) {
  const { t } = useTranslation();
  const rows = parseFormResponses(formResponse.responses);
  const totalTimeMs = formTotalResponseTimeMs(rows);
  const answeredWithTime = rows.filter((row) => row.responseTimeMs != null).length;

  const meta = formResponse.responses._form as Record<string, unknown> | undefined;
  const formTitle =
    (typeof meta?.title === "string" && meta.title) ||
    (typeof formResponse.responses.title === "string" && formResponse.responses.title) ||
    null;

  if (rows.length === 0) {
    return (
      <p className="text-sm text-ink-muted">{t("analytics.forms.detail.noReadableAnswers")}</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {formTitle && (
          <div className="rounded-xl border border-line bg-surface-subtle p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {t("analytics.forms.detail.form")}
            </p>
            <p className="mt-1 text-sm font-medium text-ink">{formTitle}</p>
          </div>
        )}
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {t("analytics.forms.detail.submitted")}
          </p>
          <p className="mt-1 text-sm text-ink">{formatDateTime(formResponse.created_at)}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {t("analytics.forms.detail.answeredFields")}
          </p>
          <p className="mt-1 font-display text-2xl font-medium tabular-nums text-ink">
            {rows.length}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-subtle p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {t("analytics.forms.detail.totalTime")}
          </p>
          <p className="mt-1 font-display text-2xl font-medium tabular-nums text-ink">
            {totalTimeMs == null ? "-" : formatFormResponseTime(totalTimeMs)}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-ink-muted">
            {t("analytics.forms.detail.totalTimeHint")}
          </p>
          {answeredWithTime > 0 && answeredWithTime < rows.length && (
            <p className="mt-1 text-[11px] text-ink-muted">
              {t("analytics.forms.detail.partialTiming", {
                withTime: answeredWithTime,
                total: rows.length,
              })}
            </p>
          )}
        </div>
      </div>

      {inheritedFromSessionId && (
        <p className="text-xs text-ink-muted">
          {t("analytics.forms.detail.inheritedFrom", { sessionId: inheritedFromSessionId })}
        </p>
      )}

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              <th className="w-12 py-2 pr-3 font-semibold">#</th>
              <th className="py-2 pr-3 font-semibold">{t("analytics.forms.detail.columnField")}</th>
              <th className="py-2 pr-3 font-semibold">
                {t("analytics.forms.detail.columnAnswer")}
              </th>
              <th className="w-40 py-2 pr-3 font-semibold">
                <span className="block">{t("analytics.forms.detail.columnQuestionTime")}</span>
                <span className="mt-0.5 block text-[10px] font-normal normal-case tracking-normal text-ink-muted/80">
                  {t("analytics.forms.detail.columnQuestionTimeHint")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {rows.map((row, index) => (
              <tr className="align-top" key={`${row.order}-${row.question}-${index}`}>
                <td className="py-3 pr-3 tabular-nums text-ink-muted">{row.order}</td>
                <td className="py-3 pr-3 font-medium leading-6 text-ink">{row.question}</td>
                <td className="py-3 pr-3 leading-6 text-ink-soft">{row.answer}</td>
                <td className="py-3 pr-3 tabular-nums text-ink-muted">
                  {formatFormResponseTime(row.responseTimeMs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
