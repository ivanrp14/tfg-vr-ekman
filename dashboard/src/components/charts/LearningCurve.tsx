import {
  Area,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslation } from "react-i18next";
import type { LearningCurvePoint } from "../../types/api";
import { formatMs, formatPercent } from "../../utils/format";
import {
  axisTick,
  chartTheme,
  tooltipContentStyle,
  tooltipLabelStyle,
} from "./chartTheme";

function average(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function LearningCurve({ points }: { points: LearningCurvePoint[] }) {
  const { t } = useTranslation();
  const maxSessions = Math.max(...points.map((point) => point.n_sessions), 0);
  if (points.length === 0 || maxSessions < 5) {
    return (
      <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-5 text-sm text-slate-400">
        {t("analytics.common.notEnoughData")}
      </p>
    );
  }

  const data = points.map((point) => ({
    position: point.position,
    accuracy: Math.round(point.avg_accuracy * 1000) / 10,
    accuracyUpper: Math.min(100, Math.round((point.avg_accuracy + point.std_accuracy) * 1000) / 10),
    rt: Math.round(point.avg_rt_ms),
    rtUpper: Math.round(point.avg_rt_ms + point.std_rt_ms),
    n: point.n,
  }));

  const midpoint = Math.max(1, Math.floor(points.length / 2));
  const firstHalf = points.slice(0, midpoint);
  const secondHalf = points.slice(midpoint);
  const firstAccuracy = average(firstHalf.map((point) => point.avg_accuracy));
  const secondAccuracy = average(secondHalf.map((point) => point.avg_accuracy));
  const delta = secondAccuracy - firstAccuracy;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-800 bg-slate-950/35 px-4 py-3 text-sm text-slate-300">
        {t(delta >= 0 ? "analytics.learning.improvement" : "analytics.learning.drop", { value: formatPercent(Math.abs(delta)) })}
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer height="100%" width="100%">
          <LineChart data={data} margin={{ top: 8, right: 18, left: 0, bottom: 8 }}>
            <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
            <XAxis dataKey="position" tick={axisTick} stroke={chartTheme.grid} />
            <YAxis
              domain={[0, 100]}
              tick={axisTick}
              stroke={chartTheme.grid}
              yAxisId="accuracy"
            />
            <YAxis
              orientation="right"
              tick={axisTick}
              stroke={chartTheme.grid}
              yAxisId="rt"
            />
            <Tooltip
              contentStyle={tooltipContentStyle}
              labelStyle={tooltipLabelStyle}
              formatter={(value: number, name: string, props) => {
                const n = (props.payload as { n: number }).n;
                if (name === "accuracy") return [`${value} %`, t("analytics.chart.accuracyWithN", { n })];
                if (name === "rt") return [formatMs(value), t("analytics.chart.timeWithN", { n })];
                return [value, name];
              }}
              labelFormatter={(label) => t("analytics.chart.trial", { trial: label })}
            />
            <Legend wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }} />
            <Area
              dataKey="accuracyUpper"
              fill={chartTheme.positive}
              fillOpacity={0.12}
              name={t("analytics.learning.accuracyDeviation")}
              stroke="none"
              yAxisId="accuracy"
            />
            <Area
              dataKey="rtUpper"
              fill={chartTheme.warning}
              fillOpacity={0.1}
              name={t("analytics.learning.rtDeviation")}
              stroke="none"
              yAxisId="rt"
            />
            <Line
              activeDot={{ r: 5 }}
              dataKey="accuracy"
              dot={{ r: 3 }}
              name={t("analytics.chart.accuracyPercent")}
              stroke={chartTheme.positive}
              strokeWidth={2}
              type="monotone"
              yAxisId="accuracy"
            />
            <Line
              dataKey="rt"
              dot={{ r: 3 }}
              name={t("analytics.chart.reactionTime")}
              stroke={chartTheme.warning}
              strokeDasharray="6 4"
              strokeWidth={2}
              type="monotone"
              yAxisId="rt"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

