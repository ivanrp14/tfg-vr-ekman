import { useTranslation } from "react-i18next";
import { ApiError } from "../../api/client";
import { Button } from "./Button";

export function ErrorAlert({
  error,
  onRetry,
}: {
  error: ApiError | Error | null;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();

  if (!error) return null;

  const code = error instanceof ApiError ? error.code : "ERROR";
  const message =
    error instanceof ApiError
      ? t(`errors.${error.code}`, { defaultValue: error.message })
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
            {t("errors.retry")}
          </Button>
        </div>
      )}
    </div>
  );
}
