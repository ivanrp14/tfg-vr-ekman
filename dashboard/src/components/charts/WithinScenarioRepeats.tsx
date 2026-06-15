import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslation } from "react-i18next";
import { formatEmotionLabel } from "../../utils/emotions";
import { formatPercent, formatScenarioLabel } from "../../utils/format";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

type RepeatRow = {
  scenario?: string;
  real_emotion?: string;
  n_pairs: number;
  consistency_rate: number;
  accuracy_1st: number;
  accuracy_2nd: number;
  median_rt_1st_ms: number;
  median_rt_2nd_ms: number;
};

type Props = {
  data: {
    total_repeat_pairs: number;
    overall_consistency_rate: number | null;
    by_scenario: RepeatRow[];
    by_emotion: RepeatRow[];
  };
};

function RepeatTable({ rows, labelFn }: { rows: RepeatRow[]; labelFn: (r: RepeatRow) => string }) {
  const { t } = useTranslation();

  if (!rows.length) return null;

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
            <th className="py-2 pr-4 font-semibold">{t("analytics.withinRepeats.scenario")}</th>
            <th className="py-2 pr-4 font-semibold text-right">{t("analytics.withinRepeats.consistencyRate")}</th>
            <th className="py-2 pr-4 font-semibold text-right">{t("analytics.withinRepeats.accuracy1st")}</th>
            <th className="py-2 pr-4 font-semibold text-right">{t("analytics.withinRepeats.accuracy2nd")}</th>
            <th className="py-2 pr-4 font-semibold text-right">{t("analytics.withinRepeats.medianRt1st")}</th>
            <th className="py-2 font-semibold text-right">{t("analytics.withinRepeats.medianRt2nd")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {rows.map((row, i) => (
            <tr key={i}>
              <td className="py-2 pr-4 font-medium text-ink">{labelFn(row)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{formatPercent(row.consistency_rate)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{formatPercent(row.accuracy_1st)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{formatPercent(row.accuracy_2nd)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{Math.round(row.median_rt_1st_ms)} ms</td>
              <td className="py-2 text-right tabular-nums">{Math.round(row.median_rt_2nd_ms)} ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WithinScenarioRepeats({ data }: Props) {
  const { t } = useTranslation();

  if (!data.total_repeat_pairs) {
    return (
      <p className="py-6 text-center text-sm text-ink-muted">
        {t("analytics.withinRepeats.noPairs")}
      </p>
    );
  }

  const chartDataScenario = data.by_scenario.map((r) => ({
    name: formatScenarioLabel(r.scenario ?? ""),
    [t("analytics.withinRepeats.firstPresentation")]: Math.round(r.accuracy_1st * 100),
    [t("analytics.withinRepeats.secondPresentation")]: Math.round(r.accuracy_2nd * 100),
    [t("analytics.withinRepeats.consistencyRate")]: Math.round(r.consistency_rate * 100),
  }));

  const chartDataEmotion = data.by_emotion.map((r) => ({
    name: formatEmotionLabel(r.real_emotion ?? ""),
    [t("analytics.withinRepeats.firstPresentation")]: Math.round(r.accuracy_1st * 100),
    [t("analytics.withinRepeats.secondPresentation")]: Math.round(r.accuracy_2nd * 100),
    [t("analytics.withinRepeats.consistencyRate")]: Math.round(r.consistency_rate * 100),
  }));

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface-subtle px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {t("analytics.withinRepeats.totalPairs")}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
            {data.total_repeat_pairs}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-subtle px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {t("analytics.withinRepeats.consistency")}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
            {data.overall_consistency_rate != null
              ? formatPercent(data.overall_consistency_rate)
              : "—"}
          </p>
        </div>
      </div>

      {/* By scenario chart */}
      {chartDataScenario.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-semibold text-ink">
            {t("analytics.withinRepeats.byScenario")}
          </h4>
          <ResponsiveContainer height={220} width="100%">
            <BarChart data={chartDataScenario} barCategoryGap="30%">
              <CartesianGrid stroke={chartTheme.grid} vertical={false} />
              <XAxis dataKey="name" tick={axisTick} />
              <YAxis
                domain={[0, 100]}
                tick={axisTick}
                tickFormatter={(v) => `${v}%`}
                width={40}
              />
              <Tooltip
                contentStyle={tooltipContentStyle}
                formatter={(value: number) => `${value}%`}
                labelStyle={tooltipLabelStyle}
              />
              <Legend />
              <Bar dataKey={t("analytics.withinRepeats.firstPresentation")} fill={chartTheme.info} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t("analytics.withinRepeats.secondPresentation")} fill={chartTheme.positive} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t("analytics.withinRepeats.consistencyRate")} fill={chartTheme.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <RepeatTable
            rows={data.by_scenario}
            labelFn={(r) => formatScenarioLabel(r.scenario ?? "")}
          />
        </div>
      )}

      {/* By emotion chart */}
      {chartDataEmotion.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-semibold text-ink">
            {t("analytics.withinRepeats.byEmotion")}
          </h4>
          <ResponsiveContainer height={240} width="100%">
            <BarChart data={chartDataEmotion} barCategoryGap="30%">
              <CartesianGrid stroke={chartTheme.grid} vertical={false} />
              <XAxis dataKey="name" tick={axisTick} />
              <YAxis
                domain={[0, 100]}
                tick={axisTick}
                tickFormatter={(v) => `${v}%`}
                width={40}
              />
              <Tooltip
                contentStyle={tooltipContentStyle}
                formatter={(value: number) => `${value}%`}
                labelStyle={tooltipLabelStyle}
              />
              <Legend />
              <Bar dataKey={t("analytics.withinRepeats.firstPresentation")} fill={chartTheme.info} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t("analytics.withinRepeats.secondPresentation")} fill={chartTheme.positive} radius={[4, 4, 0, 0]} />
              <Bar dataKey={t("analytics.withinRepeats.consistencyRate")} fill={chartTheme.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <RepeatTable
            rows={data.by_emotion}
            labelFn={(r) => formatEmotionLabel(r.real_emotion ?? "")}
          />
        </div>
      )}
    </div>
  );
}
