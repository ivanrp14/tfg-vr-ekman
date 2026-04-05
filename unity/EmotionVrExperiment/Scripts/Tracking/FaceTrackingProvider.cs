using System.Collections.Generic;
using TfgVrEkman.Tracking;
using UnityEngine;

namespace TfgVrEkman
{
    /// <summary>TODO(Meta Face Tracking): substituir valors reals d’AU o blendshapes.</summary>
    public sealed class FaceTrackingProvider : MonoBehaviour, IFaceTrackingProvider
    {
        public Dictionary<string, float> CaptureSnapshot()
        {
            return new Dictionary<string, float> { ["AU6"] = 0f, ["AU12"] = 0f };
        }
    }
}
