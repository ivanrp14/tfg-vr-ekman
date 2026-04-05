using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace TfgVrEkman
{
    /// <summary>JSON mínim sense Newtonsoft (substituïble al projecte Unity).</summary>
    public static class MiniJson
    {
        public static string Serialize(Dictionary<string, object> dict)
        {
            var sb = new StringBuilder();
            sb.Append('{');
            var first = true;
            foreach (var kv in dict)
            {
                if (!first) sb.Append(',');
                first = false;
                sb.Append('"').Append(Escape(kv.Key)).Append("\":");
                sb.Append(ValueToJson(kv.Value));
            }
            sb.Append('}');
            return sb.ToString();
        }

        private static string ValueToJson(object v)
        {
            return v switch
            {
                int i => i.ToString(),
                float f => f.ToString(CultureInfo.InvariantCulture),
                double d => d.ToString(CultureInfo.InvariantCulture),
                string s => $"\"{Escape(s)}\"",
                bool b => b ? "true" : "false",
                _ => $"\"{Escape(v?.ToString() ?? "")}\""
            };
        }

        public static string SerializeVecSamples(List<Vec3Sample> list)
        {
            if (list == null || list.Count == 0) return "[]";
            var sb = new StringBuilder();
            sb.Append('[');
            for (var i = 0; i < list.Count; i++)
            {
                if (i > 0) sb.Append(',');
                var s = list[i];
                sb.Append("{\"x\":")
                    .Append(s.x.ToString(CultureInfo.InvariantCulture))
                    .Append(",\"y\":")
                    .Append(s.y.ToString(CultureInfo.InvariantCulture))
                    .Append(",\"z\":")
                    .Append(s.z.ToString(CultureInfo.InvariantCulture))
                    .Append(",\"t\":")
                    .Append(s.t.ToString(CultureInfo.InvariantCulture))
                    .Append('}');
            }
            sb.Append(']');
            return sb.ToString();
        }

        public static string SerializeFloatDict(Dictionary<string, float> d)
        {
            if (d == null || d.Count == 0) return "{}";
            var sb = new StringBuilder();
            sb.Append('{');
            var first = true;
            foreach (var kv in d)
            {
                if (!first) sb.Append(',');
                first = false;
                sb.Append('"').Append(Escape(kv.Key)).Append("\":")
                    .Append(kv.Value.ToString(CultureInfo.InvariantCulture));
            }
            sb.Append('}');
            return sb.ToString();
        }

        private static string Escape(string s) => s.Replace("\\", "\\\\").Replace("\"", "\\\"");

        public static string SerializeTrial(TrialPayload t)
        {
            var traj = SerializeVecSamples(t.trajectoria_ma);
            var face = SerializeFloatDict(t.face_tracking);
            return
                $"{{\"imatge_id\":\"{t.imatge_id}\",\"ordre\":{t.ordre},\"emocio_resposta\":\"{t.emocio_resposta}\",\"temps_reaccio_ms\":{t.temps_reaccio_ms},\"trajectoria_ma\":{traj},\"face_tracking\":{face}}}";
        }

        public static string WrapBulk(BulkRespostesDto bulk)
        {
            var sb = new StringBuilder();
            sb.Append("{\"respostes\":[");
            for (var i = 0; i < bulk.respostes.Count; i++)
            {
                if (i > 0) sb.Append(',');
                sb.Append(SerializeTrial(bulk.respostes[i]));
            }
            sb.Append("]}");
            return sb.ToString();
        }
    }
}
