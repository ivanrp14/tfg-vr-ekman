import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { QuestionnaireDistributionBucket } from "../../types/api";

export function QuestionnaireDistributionChart({
  buckets,
}: {
  buckets: QuestionnaireDistributionBucket[];
}) {
  const data = buckets.map((b) => ({
    bin: `Bin ${b.bucket}`,
    count: Number(b.count),
  }));

  if (!data.length) {
    return <p className="text-center text-sm text-slate-500">Sense respostes amb nivell d’ansietat.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="bin" tick={{ fill: "#94a3b8", fontSize: 10 }} />
          <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            labelFormatter={(label) => {
              const idx = data.findIndex((d) => d.bin === label);
              const bucket = idx >= 0 ? buckets[idx]?.bucket : undefined;
              return `Rang 0–10 (bucket ${bucket ?? label})`;
            }}
          />
          <Bar dataKey="count" fill="#38bdf8" name="Nombre" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
