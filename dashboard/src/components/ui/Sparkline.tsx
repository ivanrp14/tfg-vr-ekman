/**
 * Tiny inline sparkline. Uses an SVG path so it renders crisp at any size
 * and avoids dragging Recharts into the layout shell.
 */
export function Sparkline({
  values,
  width = 120,
  height = 36,
  stroke = "currentColor",
  fill = "none",
  strokeWidth = 1.75,
  className = "",
}: {
  values: readonly number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  className?: string;
}) {
  if (values.length < 2) {
    return (
      <svg
        aria-hidden
        className={className}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      />
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = width / (values.length - 1);

  const points = values.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return [x, y] as const;
  });

  const line = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(" ");

  const area =
    fill !== "none"
      ? `${line} L${width} ${height} L0 ${height} Z`
      : null;

  return (
    <svg
      aria-hidden
      className={className}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
    >
      {area && <path d={area} fill={fill} stroke="none" />}
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={points[points.length - 1][0]}
        cy={points[points.length - 1][1]}
        fill={stroke}
        r={strokeWidth + 0.5}
      />
    </svg>
  );
}
