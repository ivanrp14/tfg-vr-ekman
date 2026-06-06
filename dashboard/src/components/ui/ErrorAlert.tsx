import { ApiError } from "../../api/client";
import { Button } from "./Button";

const catalanMessages: Record<string, string> = {
  BEARER_REQUIRED: "Cal iniciar sessió per continuar.",
  DUPLICATE_ORDER: "Hi ha ordres repetits en les proves.",
  FILE_AUTH_REQUIRED: "Cal iniciar sessió o usar el token de Unity.",
  IMAGE_CODE_EXISTS: "Ja existeix una imatge amb aquest codi.",
  IMAGE_FILE_EMPTY: "La imatge pujada és buida.",
  IMAGE_FILE_INVALID: "El fitxer ha de ser una imatge compatible.",
  IMAGE_FILE_MISSING: "El fitxer no es troba al servidor.",
  IMAGE_FILE_REQUIRED: "Selecciona una imatge abans de pujar-la.",
  IMAGE_METADATA_INVALID: "El codi i el tipus de la imatge són obligatoris.",
  IMAGE_NOT_FOUND: "No s'ha trobat la imatge.",
  INVALID_EMOTION: "L'emoció indicada no és vàlida.",
  INVALID_ORDER_SEQUENCE: "L'ordre de les proves ha de ser consecutiu.",
  INVALID_REGISTRATION_STATUS: "El filtre de registre no és vàlid.",
  INVALID_SCENARIO: "L'escenari indicat no és vàlid.",
  INVALID_SESSION_STATUS: "L'estat de la sessió no és vàlid.",
  LOGIN_FAILED: "Usuari o contrasenya incorrectes.",
  MISSING_ORDER: "Falta una prova en l'ordre enviat.",
  NO_ACTIVE_IMAGES: "No hi ha imatges actives per crear una sessió.",
  PARTICIPANT_CODE_EXISTS: "Ja existeix un participant amb aquest codi.",
  PARTICIPANT_CODE_REQUIRED: "El codi del participant és obligatori.",
  PARTICIPANT_NOT_FOUND: "No s'ha trobat cap participant amb aquest codi.",
  QUESTIONNAIRE_DEFINITION_CONFLICT: "Ja existeix una definició equivalent del qüestionari.",
  QUESTIONNAIRE_DEFINITION_NOT_FOUND: "No s'ha trobat la definició del qüestionari.",
  QUESTIONNAIRE_EXISTS: "Aquest qüestionari ja s'ha enviat per a la sessió.",
  QUESTIONNAIRE_NOT_FOUND: "No s'ha trobat cap qüestionari per a aquesta sessió.",
  RESULTS_ALREADY_UPLOADED: "Els resultats d'aquesta sessió ja s'han pujat.",
  SESSION_ALREADY_REGISTERED: "Aquesta sessió ja té el registre del participant complet.",
  SESSION_NOT_FOUND: "No s'ha trobat la sessió.",
  TOKEN_INVALID: "La sessió ha caducat. Torna a entrar.",
  UNITY_TOKEN_INVALID: "El token de Unity no és vàlid o no s'ha enviat.",
  VALIDATION_ERROR: "Revisa els camps del formulari.",
};

export function ErrorAlert({
  error,
  onRetry,
}: {
  error: ApiError | Error | null;
  onRetry?: () => void;
}) {
  if (!error) return null;

  const code = error instanceof ApiError ? error.code : "ERROR";
  const message =
    error instanceof ApiError
      ? catalanMessages[error.code] ?? error.message
      : error.message;

  return (
    <div
      className="rounded-xl border border-rose-700 bg-rose-950 px-4 py-3 text-sm text-rose-100"
      role="alert"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-200">
        {code}
      </p>
      <p className="mt-1 leading-6 text-rose-100">{message}</p>
      {onRetry && (
        <div className="mt-3">
          <Button onClick={onRetry} type="button" variant="secondary">
            Torna-ho a provar
          </Button>
        </div>
      )}
    </div>
  );
}
