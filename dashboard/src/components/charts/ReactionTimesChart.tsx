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
import type { ReactionTimeRow } from "../../types/api";
import { formatMs } from "../../utils/format";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

export function ReactionTimesChart({ rows }: { rows: ReactionTimeRow[] }) {
  const data = rows.map((r) => ({
    emoció: r.ground_truth,
    p50: r.p50_ms ?? 0,
    p90: r.p90_ms ?? 0,
    n: r.n,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-ink-muted">Sense temps de reacció.</p>;
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
          <XAxis dataKey="emoció" tick={axisTick} stroke={chartTheme.grid} />
          <YAxis
            tick={axisTick}
            stroke={chartTheme.grid}
            label={{ value: "ms", angle: -90, position: "insideLeft", fill: chartTheme.axisLabel }}
          />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(v: number, name: string, p) => {
              const n = (p.payload as { n: number }).n;
              return [formatMs(v), `${name} (n=${n})`];
            }}
          />
          <Legend wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }} />
          <Bar dataKey="p50" fill={chartTheme.info} name="Mediana (p50)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="p90" fill={chartTheme.accent} name="p90" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
