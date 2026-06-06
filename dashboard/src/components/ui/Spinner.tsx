export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div
      aria-label="Carregant"
      className={`h-8 w-8 animate-spin rounded-full border-2 border-line border-t-ink ${className}`}
      role="status"
    />
  );
}
