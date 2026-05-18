export function Spinner({ className = "" }: { className?: string }) {
  return (
    <div
      aria-label="Cargando"
      className={`h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-300 ${className}`}
      role="status"
    />
  );
}
