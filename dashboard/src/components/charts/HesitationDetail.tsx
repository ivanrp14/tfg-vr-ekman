import { useTranslation } from "react-i18next";
import type { HesitationOut } from "../../types/api";
import { formatEmotionLabel } from "../../utils/emotions";
import { formatMs, formatPercent } from "../../utils/format";

function bestInsight(data: HesitationOut, t: (key: string, options?: Record<string, unknown>) => string): string | null {
  const rows = data.by_emotion ?? [];
  const candidates = rows
    .filter((row) => row.accuracy_hesitant != null && row.accuracy_confident != null)
    .map((row) => ({
      emotion: row.emotion,
      drop: (row.accuracy_confident ?? 0) - (row.accuracy_hesitant ?? 0),
    }))
    .filter((row) => row.drop > 0)
    .sort((a, b) => b.drop - a.drop);

  if (!candidates.length) return null;
  const first = candidates[0];
  return t("analytics.hesitation.insight", { emotion: formatEmotionLabel(first.emotion), value: formatPercent(first.drop) });
}

export function HesitationDetail({ data }: { data: HesitationOut }) {
  const { t } = useTranslation();
  const rows = data.by_emotion ?? [];
  const insight = bestInsight(data, t);

  return (
    <div className="space-y-4">
      <div className="space-y-3 text-sm">
        <p className="text-slate-300">
          {t("analytics.hesitation.observedRate")}:{" "}
          <span className="text-2xl font-semibold text-amber-200">
            {formatPercent(data.hesitation_rate)}
          </span>
        </p>
        <p className="text-slate-400">
          {t("analytics.hesitation.hesitantTrials", { hesitant: data.hesitant_trials, total: data.total_trials })}
        </p>
      </div>

      {insight && (
        <div className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          {insight}
        </div>
      )}

      <details className="rounded-lg border border-slate-800 bg-slate-950/35 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-white">
          {t("analytics.hesitation.detailByEmotion")}
        </summary>
        {rows.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t("analytics.hesitation.noEmotionDetail")}</p>
        ) : (
          <div className="mt-4 overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
                  <th className="py-2 pr-3">{t("analytics.hesitation.emotion")}</th>
                  <th className="py-2 pr-3">{t("analytics.hesitation.hesitation")}</th>
                  <th className="py-2 pr-3">{t("analytics.hesitation.hesitantRt")}</th>
                  <th className="py-2 pr-3">{t("analytics.hesitation.confidentRt")}</th>
                  <th className="py-2 pr-3">{t("analytics.hesitation.hesitantAccuracy")}</th>
                  <th className="py-2 pr-3">{t("analytics.hesitation.confidentAccuracy")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rows.map((row) => (
                  <tr key={row.emotion}>
                    <td className="py-2 pr-3 font-medium text-slate-200">
                      {formatEmotionLabel(row.emotion)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {formatPercent(row.hesitation_rate)}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {formatMs(row.avg_rt_hesitant_ms)}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {formatMs(row.avg_rt_confident_ms)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {row.accuracy_hesitant == null ? "-" : formatPercent(row.accuracy_hesitant)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {row.accuracy_confident == null ? "-" : formatPercent(row.accuracy_confident)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}

