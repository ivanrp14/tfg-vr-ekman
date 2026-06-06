import type { PageLanguage } from "../../hooks/usePageLanguage";

const languageOptions: { value: PageLanguage; label: string }[] = [
  { value: "ca", label: "CA" },
  { value: "es", label: "ES" },
  { value: "en", label: "EN" },
];

export function LanguageSelector({
  language,
  onChange,
  ariaLabel = "Language",
}: {
  language: PageLanguage;
  onChange: (language: PageLanguage) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      aria-label={ariaLabel}
      className="inline-flex h-10 overflow-hidden rounded-xl border border-line-strong bg-surface p-0.5"
      role="group"
    >
      {languageOptions.map((option) => (
        <button
          aria-pressed={language === option.value}
          className={`min-w-10 rounded-lg px-2.5 text-xs font-semibold transition ${
            language === option.value
              ? "bg-ink-soft text-surface shadow-card"
              : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
          }`}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
