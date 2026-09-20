import { useTranslation } from "react-i18next";
import type { VsLiteratureOut } from "../../types/api";
import { formatPercent } from "../../utils/format";

export function LiteratureComparison({ data }: { data: VsLiteratureOut }) {
  const { t } = useTranslation();
  const study = data.study_mean_accuracy;
  const ek = data.literature.ekman_friesen_1971;
  const range = ek?.reported_accuracy_range ?? [0.86, 0.98];
  const [lo, hi] = range;

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-slate-700 bg-slate-950/50 p-4">
        <p className="text-xs font-medium uppercase text-slate-500">
          {t("analytics.page.cards.literature.thisStudy")}
        </p>
        <p className="mt-1 text-2xl font-semibold text-indigo-300">{formatPercent(study)}</p>
        <p className="mt-2 text-xs text-slate-500">
          {t("analytics.page.cards.literature.thisStudyHint")}
        </p>
      </div>
      <div className="rounded-md border border-slate-700 bg-slate-950/50 p-4">
        <p className="text-xs font-medium text-slate-400">
          {t("analytics.page.cards.literature.referenceRange")}
        </p>
        <p className="mt-1 text-lg text-slate-200">
          {formatPercent(lo, 0)} &ndash; {formatPercent(hi, 0)}
        </p>
        {ek?.notes && <p className="mt-2 text-xs text-slate-500">{ek.notes}</p>}
      </div>
      <div className="relative h-8 w-full overflow-hidden rounded-md bg-slate-800">
        <div
          className="absolute inset-y-0 bg-slate-600/50"
          style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }}
        />
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-500 shadow"
          style={{ left: `${Math.min(100, Math.max(0, study * 100))}%` }}
          title={t("analytics.page.cards.literature.studyMarker", {
            value: formatPercent(study),
          })}
        />
      </div>
      <p className="text-[11px] leading-relaxed text-amber-200/80">
        {(data.meta as { warning?: string }).warning ??
          t("analytics.page.cards.literature.defaultWarning")}
      </p>
    </div>
  );
}
