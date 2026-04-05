using System;
using System.Collections;
using TfgVrEkman;
using TfgVrEkman.Api;
using TfgVrEkman.Tracking;
using TfgVrEkman.UI;
using UnityEngine;

namespace TfgVrEkman.Experiment
{
    /// <summary>
    /// Flux: participant → sessió → qüestionari → trials (buffer) → bulk → PATCH estat.
    /// </summary>
    public sealed class SessionFlow : MonoBehaviour
    {
        public SessionApiClient Api;
        public QuestionnaireManager Questionnaire;
        public HandTrajectorySampler HandSampler;
        public FaceTrackingProvider FaceProvider;
        public EmotionResponsePanel Panel;
        public ResultBuffer Buffer;

        private string _participantId;
        private string _sessionId;
        private ImatgeTrialDto[] _trials;

        private IHandTrajectorySampler Hand => HandSampler;
        private IFaceTrackingProvider Face => FaceProvider;

        private void Start()
        {
            StartCoroutine(RunExperimentDemo());
        }

        private IEnumerator RunExperimentDemo()
        {
            var p = new ParticipantCreateDto
            {
                codi = $"P{UnityEngine.Random.Range(1000, 9999)}",
                edat = 22,
                genere = "nb",
                origen = "UPC",
                exp_vr = "mitja",
                exp_vr_hores = 10
            };

            long code = 0;
            string body = null;
            yield return Api.PostJson("/api/unity/participants", JsonUtility.ToJson(p), (c, b) =>
            {
                code = c;
                body = b;
            });
            if (code is < 200 or >= 300)
            {
                Debug.LogError($"Create participant failed {code}: {body}");
                yield break;
            }
            _participantId = JsonUtility.FromJson<ParticipantResponseDto>(body).id;

            var s = new SessionCreateDto { participant_id = _participantId, escenari = "museu" };
            yield return Api.PostJson("/api/unity/sessions", JsonUtility.ToJson(s), (c, b) =>
            {
                code = c;
                body = b;
            });
            if (code is < 200 or >= 300)
            {
                Debug.LogError($"Create session failed {code}: {body}");
                yield break;
            }
            var sess = JsonUtility.FromJson<SessionCreateResponseDto>(body);
            _sessionId = sess.session_id;
            _trials = sess.imatges ?? Array.Empty<ImatgeTrialDto>();

            var qDict = Questionnaire.BuildResponses();
            var qBody = $"{{\"respostes_json\":{MiniJson.Serialize(qDict)}}}";
            yield return Api.PostJson($"/api/unity/sessions/{_sessionId}/questionari-previ", qBody, (c, b) =>
            {
                code = c;
                body = b;
            });
            if (code is < 200 or >= 300)
            {
                Debug.LogError($"Questionari failed {code}: {body}");
                yield break;
            }

            Buffer.Clear();
            for (var i = 0; i < _trials.Length; i++)
            {
                yield return RunSingleTrial(_trials[i], i + 1);
            }

            var bulkJson = MiniJson.WrapBulk(Buffer.BuildBulk());
            yield return Api.PostJson($"/api/unity/sessions/{_sessionId}/respostes", bulkJson, (c, b) =>
            {
                code = c;
                body = b;
            });
            if (code is < 200 or >= 300)
            {
                Debug.LogError($"Bulk respostes failed {code}: {body}");
                yield return Api.PatchJson(
                    $"/api/unity/sessions/{_sessionId}/estat",
                    JsonUtility.ToJson(new SessionEstatPatchDto { estat = "error", notes = body }),
                    (_, __) => { });
                yield break;
            }

            yield return Api.PatchJson(
                $"/api/unity/sessions/{_sessionId}/estat",
                JsonUtility.ToJson(new SessionEstatPatchDto { estat = "completada" }),
                (_, __) => { });
        }

        private IEnumerator RunSingleTrial(ImatgeTrialDto trial, int ordre)
        {
            Hand.BeginTrial();
            var elapsed = 0f;
            var interval = Hand.SampleIntervalMs / 1000f;
            while (elapsed < 0.5f)
            {
                Hand.SampleTick();
                elapsed += interval;
                yield return new WaitForSeconds(interval);
            }

            var traj = Hand.Consume();
            var face = Face.CaptureSnapshot();

            Buffer.Add(
                new TrialPayload
                {
                    imatge_id = trial.imatge_id,
                    ordre = ordre,
                    emocio_resposta = Panel.SelectedEmotion,
                    temps_reaccio_ms = Panel.LastReactionTimeMs,
                    trajectoria_ma = traj,
                    face_tracking = face
                });
        }
    }
}
