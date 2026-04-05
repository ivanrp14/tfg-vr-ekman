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

export function ReactionTimesChart({ rows }: { rows: ReactionTimeRow[] }) {
  const data = rows.map((r) => ({
    emoció: r.ground_truth,
    p50: r.p50_ms ?? 0,
    p90: r.p90_ms ?? 0,
    n: r.n,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-slate-500">Sense temps de reacció.</p>;
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="emoció" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} label={{ value: "ms", angle: -90, position: "insideLeft", fill: "#64748b" }} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(v: number, name: string, p) => {
              const n = (p.payload as { n: number }).n;
              return [formatMs(v), `${name} (n=${n})`];
            }}
          />
          <Legend />
          <Bar dataKey="p50" fill="#22d3ee" name="Mediana (p50)" radius={[2, 2, 0, 0]} />
          <Bar dataKey="p90" fill="#a78bfa" name="p90" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
