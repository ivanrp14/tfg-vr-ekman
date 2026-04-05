using System;
using System.Collections.Generic;

namespace TfgVrEkman
{
    [Serializable]
    public sealed class ParticipantCreateDto
    {
        public string codi;
        public int edat;
        public string genere;
        public string origen;
        public string exp_vr;
        public int exp_vr_hores;
    }

    [Serializable]
    public sealed class ParticipantResponseDto
    {
        public string id;
        public string codi;
    }

    [Serializable]
    public sealed class SessionCreateDto
    {
        public string participant_id;
        public string escenari = "museu";
        public string notes;
    }

    [Serializable]
    public sealed class ImatgeTrialDto
    {
        public string imatge_id;
        public string emocio;
        public string url;
    }

    [Serializable]
    public sealed class SessionCreateResponseDto
    {
        public string session_id;
        public ImatgeTrialDto[] imatges;
    }

    [Serializable]
    public sealed class Vec3Sample
    {
        public float x;
        public float y;
        public float z;
        public float t;
    }

    [Serializable]
    public sealed class TrialPayload
    {
        public string imatge_id;
        public int ordre;
        public string emocio_resposta;
        public int temps_reaccio_ms;
        public List<Vec3Sample> trajectoria_ma;
        public Dictionary<string, float> face_tracking;
    }

    [Serializable]
    public sealed class BulkRespostesDto
    {
        public List<TrialPayload> respostes = new();
    }

    [Serializable]
    public sealed class SessionEstatPatchDto
    {
        public string estat;
        public string notes;
    }
}
