import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FaceConcordanceRow } from "../../types/api";

export function FaceConcordanceChart({ rows }: { rows: FaceConcordanceRow[] }) {
  const data = rows.map((r) => ({
    grup: (r.is_correct ?? r.encert) ? "Encert" : "Error",
    magnitud: r.mean_au_magnitude ?? 0,
    n: r.n_values,
  }));

  if (!data.length) {
    return (
      <p className="text-center text-sm text-slate-500">
        Sense dades de face tracking numèriques (JSON buit o no disponible).
      </p>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="grup" tick={{ fill: "#94a3b8", fontSize: 12 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(v: number, _n, p) => [`${v.toFixed(4)}`, `Mitjana AU (${(p.payload as { n: number }).n} valors)`]}
          />
          <Bar dataKey="magnitud" fill="#f472b6" radius={[4, 4, 0, 0]} name="Mitjana |AU|" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
