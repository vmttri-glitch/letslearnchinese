/** 海水江崖: the striped sea-and-cliff hem found on opera robes. Used as the app's one recurring ornament. */
const RINGS = ['#0b4a52', '#0f8f8c', '#7fd6d2', '#fffaf2', '#e9739b', '#f2b01e'];
export default function Waves({ className = '' }: { className?: string }) {
  return (
    <svg className={`waves ${className}`} height="44" width="100%" aria-hidden="true">
      <defs>
        <pattern id="hem" width="72" height="44" patternUnits="userSpaceOnUse">
          {[[-36, 0], [36, 0], [108, 0], [0, 16], [72, 16]].map(([x, y]) =>
            RINGS.map((c, i) => <circle key={`${x}${y}${i}`} cx={x} cy={48 + y} r={42 - i * 6.4} fill={c} />),
          )}
        </pattern>
      </defs>
      <rect width="100%" height="44" fill="url(#hem)" />
    </svg>
  );
}
