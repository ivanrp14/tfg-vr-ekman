/**
 * Custom geometric mark for the panel. Two overlapping rounded squares
 * evoke a stereo (VR) lens pair without resorting to a generic letter
 * monogram — gives the brand a bit of personality without dragging in an
 * asset pipeline.
 */
export function BrandMark({
  size = 36,
  className = "",
  tone = "navy",
}: {
  size?: number;
  className?: string;
  tone?: "navy" | "light";
}) {
  const isLight = tone === "light";
  const bg = isLight ? "#FFFFFF" : "#16284D";
  const fg = isLight ? "#16284D" : "#FFFFFF";
  const accent = isLight ? "#1F2937" : "#F2F3F5";

  return (
    <svg
      aria-hidden
      className={className}
      height={size}
      viewBox="0 0 40 40"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="40" height="40" rx="10" fill={bg} />
      <circle cx="14" cy="20" r="6" fill={fg} opacity="0.95" />
      <circle cx="26" cy="20" r="6" fill={accent} opacity="0.85" />
      <circle cx="20" cy="20" r="2.6" fill={bg} />
    </svg>
  );
}
