import { ApiError } from "../../api/client";
import { Button } from "./Button";

export function ErrorAlert({
  error,
  onRetry,
}: {
  error: ApiError | Error | null;
  onRetry?: () => void;
}) {
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : "ERROR";
  const message = error.message;
  return (
    <div
      role="alert"
      className="rounded-md border border-rose-800/80 bg-rose-950/40 px-4 py-3 text-sm text-rose-100"
    >
      <p className="font-semibold text-rose-200">{code}</p>
      <p className="mt-1 text-rose-100/90">{message}</p>
      {onRetry && (
        <div className="mt-3">
          <Button variant="secondary" type="button" onClick={onRetry}>
            Tornar a intentar
          </Button>
        </div>
      )}
    </div>
  );
}
