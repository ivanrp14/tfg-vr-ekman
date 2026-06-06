import { useTranslation } from "react-i18next";

type Lang = "ca" | "es" | "en";

const languageOptions: { value: Lang; label: string }[] = [
  { value: "ca", label: "CA" },
  { value: "es", label: "ES" },
  { value: "en", label: "EN" },
];

/**
 * Global language selector. When used inside pages that previously relied on
 * usePageLanguage, it now drives the global i18n language instead.
 */
export function LanguageSelector({ ariaLabel = "Language" }: { ariaLabel?: string }) {
  const { i18n } = useTranslation();
  const current = (i18n.resolvedLanguage ?? i18n.language ?? "ca") as Lang;

  return (
    <div
      aria-label={ariaLabel}
      className="inline-flex h-10 overflow-hidden rounded-xl border border-line-strong bg-surface p-0.5"
      role="group"
    >
      {languageOptions.map((option) => (
        <button
          aria-pressed={current === option.value}
          className={`min-w-10 rounded-lg px-2.5 text-xs font-semibold transition ${
            current === option.value
              ? "bg-ink-soft text-surface shadow-card"
              : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
          }`}
          key={option.value}
          onClick={() => void i18n.changeLanguage(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
