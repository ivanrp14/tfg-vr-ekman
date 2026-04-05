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
import type { ByScenarioItem } from "../../types/api";
import { formatScenarioLabel } from "../../utils/format";

export function ScenarioAccuracyChart({ items }: { items: ByScenarioItem[] }) {
  const data = items.map((i) => ({
    escenari: formatScenarioLabel(i.escenari),
    precisió: i.accuracy != null && Number.isFinite(i.accuracy) ? Math.round(i.accuracy * 1000) / 10 : 0,
    sessions: i.sessions,
    trials: i.trials,
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-slate-500">Sense sessions per escenari.</p>;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="escenari" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis yAxisId="left" domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(v: number, name: string) => {
              if (name === "precisió") return [`${v} %`, "Precisió"];
              return [v, name];
            }}
          />
          <Legend />
          <Bar yAxisId="left" dataKey="precisió" fill="#34d399" name="Precisió (%)" radius={[4, 4, 0, 0]} />
          <Bar yAxisId="right" dataKey="trials" fill="#64748b" name="Trials" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScenarioQuestionnaireChart({
  items,
}: {
  items: { escenari: string; mean_ansietat: number | null; n: number }[];
}) {
  const data = items.map((i) => ({
    escenari: formatScenarioLabel(i.escenari),
    ansietat: i.mean_ansietat ?? 0,
    n: i.n,
  }));

  if (!data.length) {
    return (
      <p className="text-center text-sm text-slate-500">
        Sense camp numèric `nivell_ansietat` al qüestionari previ.
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="escenari" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(v: number, _n, p) => [`${v.toFixed(2)}`, `Mitjana (n=${(p.payload as { n: number }).n})`]}
          />
          <Bar dataKey="ansietat" fill="#fbbf24" name="Ansietat mitjana" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
