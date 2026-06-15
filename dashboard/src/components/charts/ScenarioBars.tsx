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
import type { ByScenarioItem } from "../../types/api";
import { formatScenarioLabel } from "../../utils/format";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

export function ScenarioAccuracyChart({ items }: { items: ByScenarioItem[] }) {
  const { t } = useTranslation();
  const data = items.map((i) => ({
    scenario: formatScenarioLabel(i.scenario ?? "unknown scenario"),
    accuracy:
      i.accuracy != null && Number.isFinite(i.accuracy) ? Math.round(i.accuracy * 1000) / 10 : 0,
    sessions: i.sessions,
    trials: i.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-ink-muted">{t("analytics.scenario.noSessionsByScenario")}</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
          <XAxis dataKey="scenario" tick={axisTick} stroke={chartTheme.grid} />
          <YAxis yAxisId="left" domain={[0, 100]} tick={axisTick} stroke={chartTheme.grid} />
          <YAxis yAxisId="right" orientation="right" tick={axisTick} stroke={chartTheme.grid} />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(v: number, name: string) => {
              if (name === "accuracy") return [`${v} %`, t("analytics.chart.accuracyPercent")];
              return [v, name];
            }}
          />
          <Legend wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }} />
          <Bar yAxisId="left" dataKey="accuracy" fill={chartTheme.positive} name={t("analytics.chart.accuracyPercent")} radius={[6, 6, 0, 0]} />
          <Bar yAxisId="right" dataKey="trials" fill={chartTheme.accent} name={t("analytics.scenario.trials")} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

