import { useTranslation } from "react-i18next";
import i18n from "../../i18n";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ParticipantSegmentRow, ParticipantSegmentsOut } from "../../types/api";
import { formatMs, formatPercent } from "../../utils/format";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

/**
 * Translates the stable group keys emitted by the analytics backend
 * (`with_experience`, `without_experience`, `unknown`). Age bands such as
 * "18-25" have no translation key and are shown as-is.
 */
function segmentLabel(group: string): string {
  return i18n.t(`analytics.segments.group.${group}`, { defaultValue: group });
}

function segmentData(rows: ParticipantSegmentRow[]) {
  return rows.map((row) => ({
    group: segmentLabel(row.group),
    accuracy: Math.round(row.avg_accuracy * 1000) / 10,
    rt: row.avg_rt_ms == null ? 0 : Math.round(row.avg_rt_ms),
    n: row.n,
  }));
}

function SegmentChart({ rows }: { rows: ParticipantSegmentRow[] }) {
  const { t } = useTranslation();
  if (rows.length === 0 || rows.some((row) => row.n < 5)) {
    return (
      <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-5 text-sm text-slate-400">
        {t("analytics.common.notEnoughData")}
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={segmentData(rows)} layout="vertical" margin={{ top: 8, right: 12, left: 18, bottom: 8 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
          <XAxis domain={[0, 100]} tick={axisTick} stroke={chartTheme.grid} type="number" />
          <YAxis dataKey="group" tick={axisTick} stroke={chartTheme.grid} type="category" width={110} />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(value: number, name: string, props) => {
              const payload = props.payload as { n: number; rt: number };
              if (name === "accuracy") return [`${value} %`, t("analytics.chart.accuracyWithN", { n: payload.n })];
              return [formatMs(payload.rt), t("analytics.chart.averageRt")];
            }}
          />
          <Bar dataKey="accuracy" fill={chartTheme.positive} name={t("analytics.chart.accuracy")} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ParticipantSegments({ data }: { data: ParticipantSegmentsOut }) {
  const { t } = useTranslation();
  const baseline = data.by_vr_experience.find((row) => !row.exp_vr);
  const experienced = data.by_vr_experience.find((row) => row.exp_vr);
  const diff =
    baseline && experienced && baseline.avg_accuracy > 0
      ? (experienced.avg_accuracy - baseline.avg_accuracy) / baseline.avg_accuracy
      : null;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">{t("analytics.segments.byVrExperience")}</h3>
            <p className="mt-1 text-sm text-slate-500">{t("analytics.segments.byVrExperienceHint")}</p>
          </div>
          {diff != null && (
            <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">
              {diff >= 0 ? "+" : ""}
              {t("analytics.segments.vsNoExperience", { value: formatPercent(diff) })}
            </span>
          )}
        </div>
        <div className="mt-4">
          <SegmentChart rows={data.by_vr_experience} />
        </div>
        <div className="mt-3 grid gap-2 text-sm">
          {data.by_vr_experience.map((row) => (
            <p className="flex justify-between gap-3 text-slate-400" key={row.group}>
              <span>{segmentLabel(row.group)}</span>
              <span>{formatMs(row.avg_rt_ms)}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4">
        <h3 className="text-sm font-semibold text-white">{t("analytics.segments.byAge")}</h3>
        <p className="mt-1 text-sm text-slate-500">{t("analytics.segments.byAgeHint")}</p>
        <div className="mt-4">
          <SegmentChart rows={data.by_age_group} />
        </div>
        <div className="mt-3 grid gap-2 text-sm">
          {data.by_age_group.map((row) => (
            <p className="flex justify-between gap-3 text-slate-400" key={row.group}>
              <span>{segmentLabel(row.group)}</span>
              <span>{formatMs(row.avg_rt_ms)}</span>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

