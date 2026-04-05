using System.Collections.Generic;
using TfgVrEkman;
using UnityEngine;

namespace TfgVrEkman.Experiment
{
    public sealed class ResultBuffer : MonoBehaviour
    {
        private readonly List<TrialPayload> _items = new();

        public void Clear() => _items.Clear();

        public void Add(TrialPayload trial) => _items.Add(trial);

        public BulkRespostesDto BuildBulk() => new() { respostes = new List<TrialPayload>(_items) };
    }
}
