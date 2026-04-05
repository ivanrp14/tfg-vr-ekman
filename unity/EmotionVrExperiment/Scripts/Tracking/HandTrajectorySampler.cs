using System.Collections.Generic;
using TfgVrEkman.Tracking;
using UnityEngine;

namespace TfgVrEkman
{
    /// <summary>
    /// TODO(Meta SDK): substituir la font de pose per joints OpenXR/OVRHand.
    /// </summary>
    public sealed class HandTrajectorySampler : MonoBehaviour, IHandTrajectorySampler
    {
        public ApiConfig Config;
        public Transform HandPoseSource;

        private float _t0;
        private readonly List<Vec3Sample> _samples = new();

        public int SampleIntervalMs => Config != null ? Config.HandSampleIntervalMs : 100;

        public void BeginTrial()
        {
            _samples.Clear();
            _t0 = Time.realtimeSinceStartup;
        }

        public void SampleTick()
        {
            var p = HandPoseSource != null ? HandPoseSource.position : Vector3.zero;
            _samples.Add(new Vec3Sample
            {
                x = p.x,
                y = p.y,
                z = p.z,
                t = Time.realtimeSinceStartup - _t0
            });
        }

        public List<Vec3Sample> Consume() => new(_samples);
    }
}
