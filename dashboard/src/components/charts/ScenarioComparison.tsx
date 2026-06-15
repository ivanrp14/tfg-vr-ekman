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
import type { AnovaResult, ScenarioComparisonOut } from "../../types/api";
import { emotionOrder, formatEmotionLabel } from "../../utils/emotions";
import { formatMs, formatPercent, formatScenarioLabel } from "../../utils/format";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

const scenarioColors: Record<string, string> = {
  museum: "#0EA5E9",
  tension: "#F87171",
  relaxed: "#10B981",
  ui: "#8B5CF6",
};

function TestBadge({ label, result }: { label: string; result: AnovaResult | null }) {
  const { t } = useTranslation();
  if (!result) {
    return (
      <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs text-slate-400">
        {label}: {t("analytics.common.notEnoughData")}
      </span>
    );
  }

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs ${
        result.significant
          ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-100"
          : "border-slate-700 bg-slate-950 text-slate-300"
      }`}
    >
      {result.significant ? t("analytics.scenario.significantDifference") : t("analytics.scenario.noSignificance")} (
      {label}, p={result.p_value.toFixed(3)})
    </span>
  );
}

export function ScenarioComparison({ data }: { data: ScenarioComparisonOut }) {
  const { t } = useTranslation();
  if (data.scenarios.length === 0) {
    return <p className="text-center text-sm text-slate-500">{t("analytics.scenario.noData")}</p>;
  }

  const chartAllowed = data.scenarios.every((scenario) => scenario.n_sessions >= 5);
  const chartData = emotionOrder.map((emotion) => {
    const row: Record<string, string | number> = { emotion: formatEmotionLabel(emotion) };
    data.scenarios.forEach((scenario) => {
      row[scenario.scenario] = Math.round((scenario.per_emotion[emotion] ?? 0) * 1000) / 10;
    });
    return row;
  });

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {data.scenarios.map((scenario) => (
          <div className="rounded-lg border border-slate-800 bg-slate-950/35 p-4" key={scenario.scenario}>
            <p className="text-sm font-semibold text-white">{formatScenarioLabel(scenario.scenario)}</p>
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{t("analytics.chart.accuracyPercent")}</dt>
                <dd className="font-semibold text-emerald-200">
                  {scenario.avg_accuracy == null ? "-" : formatPercent(scenario.avg_accuracy)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{t("analytics.chart.averageRt")}</dt>
                <dd className="font-semibold text-amber-200">{formatMs(scenario.avg_rt_ms)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{t("sessions.page.title")}</dt>
                <dd className="font-semibold text-slate-200">{scenario.n_sessions}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <TestBadge label={t("analytics.chart.accuracy")} result={data.statistical_tests.anova_accuracy} />
        <TestBadge label={t("analytics.cross.rt")} result={data.statistical_tests.anova_rt} />
      </div>

      {!chartAllowed ? (
        <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-5 text-sm text-slate-400">
          {t("analytics.common.notEnoughData")}
        </p>
      ) : (
        <div className="h-80 w-full">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
              <XAxis dataKey="emotion" tick={axisTick} stroke={chartTheme.grid} />
              <YAxis domain={[0, 100]} tick={axisTick} stroke={chartTheme.grid} />
              <Tooltip
                contentStyle={tooltipContentStyle}
                labelStyle={tooltipLabelStyle}
                formatter={(value: number, name: string) => [`${value} %`, formatScenarioLabel(name)]}
              />
              <Legend wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }} />
              {data.scenarios.map((scenario) => (
                <Bar
                  dataKey={scenario.scenario}
                  fill={scenarioColors[scenario.scenario] ?? chartTheme.muted}
                  key={scenario.scenario}
                  name={formatScenarioLabel(scenario.scenario)}
                  radius={[6, 6, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs leading-5 text-slate-500">
        {t("analytics.scenario.anovaNote")}
      </p>
    </div>
  );
}

