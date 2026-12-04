/** Progress ring in the style of the app's Goodwill score. Pure SVG. */
export function Ring({ value, max, label, sublabel, color = "#d7f24b", size = 132 }: { value: number; max: number; label: string; sublabel: string; color?: string; size?: number }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.min(Math.max(value / max, 0), 1);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${value} of ${max}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#2a2934" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * frac} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="48%" textAnchor="middle" fontSize={30} fontWeight={800} fill={color} className="font-display">
        {value}
      </text>
      <text x="50%" y="64%" textAnchor="middle" fontSize={11} fill="#a3a1ae">
        {sublabel}
      </text>
    </svg>
  );
}
