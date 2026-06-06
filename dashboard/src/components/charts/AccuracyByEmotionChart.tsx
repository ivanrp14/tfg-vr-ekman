import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ByEmotionItem } from "../../types/api";
import { emotionColors } from "../../utils/emotions";
import {
  axisTick,
  chartTheme,
  tooltipContentStyle,
  tooltipLabelStyle,
} from "./chartTheme";

export function AccuracyByEmotionChart({ items }: { items: ByEmotionItem[] }) {
  const data = items.map((item) => ({
    emocio: item.ground_truth,
    precisio: Number.isFinite(item.accuracy) ? Math.round(item.accuracy * 1000) / 10 : 0,
    trials: item.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-ink-muted">Sense dades per aquest filtre.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
          <XAxis dataKey="emocio" tick={axisTick} stroke={chartTheme.grid} />
          <YAxis
            domain={[0, 100]}
            label={{ value: "% encert", angle: -90, position: "insideLeft", fill: chartTheme.axisLabel }}
            tick={axisTick}
            stroke={chartTheme.grid}
          />
          <Tooltip
            contentStyle={tooltipContentStyle}
            formatter={(value: number, _name, props) => [
              `${value} %`,
              `Precisió (${props.payload.trials} proves)`,
            ]}
            labelStyle={tooltipLabelStyle}
          />
          <Bar dataKey="precisio" name="Precisió (%)" radius={[6, 6, 0, 0]}>
            {data.map((item) => (
              <Cell fill={emotionColors[item.emocio] ?? chartTheme.accent} key={item.emocio} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
