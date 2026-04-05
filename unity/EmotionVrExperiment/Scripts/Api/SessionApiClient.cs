using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace TfgVrEkman.Api
{
    /// <summary>Client REST amb capçalera X-Unity-Token (token fix al dispositiu).</summary>
    public sealed class SessionApiClient : MonoBehaviour
    {
        public ApiConfig Config;

        public IEnumerator PostJson(string path, string json, Action<long, string> onDone)
        {
            var url = $"{Config.BaseUrl.TrimEnd('/')}{path}";
            using var req = new UnityWebRequest(url, UnityWebRequest.kHttpVerbPOST);
            var body = Encoding.UTF8.GetBytes(json ?? "{}");
            req.uploadHandler = new UploadHandlerRaw(body);
            req.downloadHandler = new DownloadHandlerBuffer();
            req.SetRequestHeader("Content-Type", "application/json");
            req.SetRequestHeader("X-Unity-Token", Config.UnityToken);
            yield return req.SendWebRequest();
            onDone?.Invoke(req.responseCode, req.downloadHandler?.text ?? string.Empty);
        }

        public IEnumerator PatchJson(string path, string json, Action<long, string> onDone)
        {
            var url = $"{Config.BaseUrl.TrimEnd('/')}{path}";
            using var req = new UnityWebRequest(url, "PATCH");
            var body = Encoding.UTF8.GetBytes(json ?? "{}");
            req.uploadHandler = new UploadHandlerRaw(body);
            req.downloadHandler = new DownloadHandlerBuffer();
            req.SetRequestHeader("Content-Type", "application/json");
            req.SetRequestHeader("X-Unity-Token", Config.UnityToken);
            yield return req.SendWebRequest();
            onDone?.Invoke(req.responseCode, req.downloadHandler?.text ?? string.Empty);
        }
    }
}
