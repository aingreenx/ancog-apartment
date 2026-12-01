// Flat drawing of a two-storey row of rooms in the palette. A STAND-IN until real
// photos of the building are supplied (see the PR): it shows the idea, not the place.

const DOOR = "#14452F";
const WALL = "#FFFDF8";
const TRIM = "#E3E6E0";
const ROOF = "#C05746";
const INK = "#1E2923";

function Door({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="26" height="46" rx="4" fill={DOOR} />
      <circle cx={x + 20} cy={y + 25} r="1.8" fill={WALL} />
      <rect x={x + 34} y={y + 10} width="18" height="16" rx="2" fill="#D5EADD" />
      <path d={`M${x + 43} ${y + 10}v16M${x + 34} ${y + 18}h18`} stroke={WALL} strokeWidth="2" />
    </g>
  );
}

export function Building({ className = "" }: { className?: string }) {
  const upper = [0, 1, 2, 3, 4, 5].map((i) => 52 + i * 64);
  const lower = [0, 1, 2, 3, 4, 5, 6].map((i) => 30 + i * 62);
  return (
    <svg
      viewBox="0 0 480 360"
      className={className}
      role="img"
      aria-label="Drawing of a two-storey row of apartment rooms"
    >
      {/* ground and path */}
      <rect x="0" y="318" width="480" height="42" fill="#E3E6E0" />
      <rect x="0" y="318" width="480" height="4" fill="#CBD0C8" />
      {/* roof */}
      <path d="M14 70 L240 26 L466 70 Z" fill={ROOF} />
      <rect x="10" y="68" width="460" height="10" rx="3" fill="#9E4130" />
      {/* upper floor */}
      <rect x="24" y="78" width="432" height="104" fill={WALL} />
      {upper.map((x) => (
        <Door key={`u${x}`} x={x} y={118} />
      ))}
      {/* balcony */}
      <rect x="18" y="166" width="444" height="8" rx="2" fill={TRIM} />
      {Array.from({ length: 37 }, (_, i) => (
        <rect key={i} x={22 + i * 12} y="146" width="3" height="20" fill={INK} opacity="0.75" />
      ))}
      <rect x="18" y="142" width="444" height="5" rx="2" fill={INK} opacity="0.8" />
      {/* lower floor */}
      <rect x="24" y="174" width="432" height="144" fill={WALL} />
      <rect x="24" y="174" width="432" height="8" fill={TRIM} />
      {lower.map((x) => (
        <Door key={`l${x}`} x={x} y={262} />
      ))}
      {/* stairs */}
      <path
        d="M440 318 L440 300 L456 300 L456 282 L466 282"
        stroke={INK}
        strokeWidth="4"
        fill="none"
        opacity="0.6"
      />
      {/* plants */}
      {[18, 236, 452].map((x) => (
        <g key={x}>
          <rect x={x - 7} y="304" width="14" height="14" rx="3" fill={ROOF} />
          <circle cx={x - 5} cy="298" r="8" fill="#2C7753" />
          <circle cx={x + 5} cy="296" r="9" fill="#1D5E41" />
          <circle cx={x} cy="289" r="7" fill="#5BA882" />
        </g>
      ))}
    </svg>
  );
}
