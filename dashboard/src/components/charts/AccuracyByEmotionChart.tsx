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
  const data = items.map((item) => ({
    emocio: item.ground_truth,
    precisio: Number.isFinite(item.accuracy) ? Math.round(item.accuracy * 1000) / 10 : 0,
    trials: item.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-slate-500">Sense dades per aquest filtre.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
          <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
          <XAxis dataKey="emocio" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis
            domain={[0, 100]}
            label={{ value: "% encert", angle: -90, position: "insideLeft", fill: "#64748b" }}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(value: number, _name, props) => [
              `${value} %`,
              `Precisió (${props.payload.trials} trials)`,
            ]}
            labelStyle={{ color: "#e2e8f0" }}
          />
          <Bar dataKey="precisio" fill="#6366f1" name="Precisió (%)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
