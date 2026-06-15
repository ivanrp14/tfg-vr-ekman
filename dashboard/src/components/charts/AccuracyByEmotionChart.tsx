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
    emotion: item.ground_truth,
    accuracy: Number.isFinite(item.accuracy) ? Math.round(item.accuracy * 1000) / 10 : 0,
    trials: item.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-ink-muted">No data for this filter.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
          <XAxis dataKey="emotion" tick={axisTick} stroke={chartTheme.grid} />
          <YAxis
            domain={[0, 100]}
            label={{ value: "% is_correct", angle: -90, position: "insideLeft", fill: chartTheme.axisLabel }}
            tick={axisTick}
            stroke={chartTheme.grid}
          />
          <Tooltip
            contentStyle={tooltipContentStyle}
            formatter={(value: number, _name, props) => [
              `${value} %`,
              `Accuracy (${props.payload.trials} trials)`,
            ]}
            labelStyle={tooltipLabelStyle}
          />
          <Bar dataKey="accuracy" name="Accuracy (%)" radius={[6, 6, 0, 0]}>
            {data.map((item) => (
              <Cell fill={emotionColors[item.emotion] ?? chartTheme.accent} key={item.emotion} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
