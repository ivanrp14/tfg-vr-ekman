using UnityEngine;

namespace TfgVrEkman
{
    [CreateAssetMenu(menuName = "TFG/Api Config", fileName = "ApiConfig")]
    public sealed class ApiConfig : ScriptableObject
    {
        [Tooltip("Ex: http://192.168.1.10:8000")]
        public string BaseUrl = "http://localhost:8000";

        [Tooltip("Mateix valor que UNITY_API_TOKEN al backend")]
        public string UnityToken = "change-me-unity-long-random";

        public int HandSampleIntervalMs = 100;
    }
}
