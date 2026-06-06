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
  const maxSessions = Math.max(...points.map((point) => point.n_sessions), 0);
  if (points.length === 0 || maxSessions < 5) {
    return (
      <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-5 text-sm text-slate-400">
        Dades insuficients per aquesta mètrica.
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
        {delta >= 0 ? "Millora" : "Baixada"} de {formatPercent(Math.abs(delta))} entre la primera i
        la segona meitat de la sessió.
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
                if (name === "accuracy") return [`${value} %`, `Precisió (n=${n})`];
                if (name === "rt") return [formatMs(value), `Temps (n=${n})`];
                return [value, name];
              }}
              labelFormatter={(label) => `Prova ${label}`}
            />
            <Legend wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }} />
            <Area
              dataKey="accuracyUpper"
              fill={chartTheme.positive}
              fillOpacity={0.12}
              name="±1 desviació precisió"
              stroke="none"
              yAxisId="accuracy"
            />
            <Area
              dataKey="rtUpper"
              fill={chartTheme.warning}
              fillOpacity={0.1}
              name="±1 desviació RT"
              stroke="none"
              yAxisId="rt"
            />
            <Line
              activeDot={{ r: 5 }}
              dataKey="accuracy"
              dot={{ r: 3 }}
              name="Precisió (%)"
              stroke={chartTheme.positive}
              strokeWidth={2}
              type="monotone"
              yAxisId="accuracy"
            />
            <Line
              dataKey="rt"
              dot={{ r: 3 }}
              name="Temps de reacció"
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
