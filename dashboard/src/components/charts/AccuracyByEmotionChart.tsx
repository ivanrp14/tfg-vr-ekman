import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ByEmotionItem } from "../../types/api";

export function AccuracyByEmotionChart({ items }: { items: ByEmotionItem[] }) {
  const data = items.map((i) => ({
    emoció: i.ground_truth,
    precisió: Number.isFinite(i.accuracy) ? Math.round(i.accuracy * 1000) / 10 : 0,
    trials: i.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-slate-500">Sense dades per aquest filtre.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="emoció" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            label={{ value: "% encert", angle: -90, position: "insideLeft", fill: "#64748b" }}
          />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            labelStyle={{ color: "#e2e8f0" }}
            formatter={(value: number, _name, props) => [
              `${value} %`,
              `Precisió (${props.payload.trials} trials)`,
            ]}
          />
          <Bar dataKey="precisió" fill="#6366f1" radius={[4, 4, 0, 0]} name="Precisió (%)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
