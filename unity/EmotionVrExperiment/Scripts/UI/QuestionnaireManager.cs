using System.Collections.Generic;
using UnityEngine;

namespace TfgVrEkman.UI
{
    public sealed class QuestionnaireManager : MonoBehaviour
    {
        public Dictionary<string, object> BuildResponses()
        {
            return new Dictionary<string, object>
            {
                ["nivell_ansietat"] = 3,
                ["estat_anim"] = "neutre"
            };
        }
    }
}
