export function LensMark({
  color = "#0565ff",
  size = 34,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="-18 -18 36 36" aria-hidden="true">
      <g fill={color}>
        <path
          fillRule="evenodd"
          d="M17 0A17 17 0 1 0 0 17Z M0 -11A11 11 0 1 1 0 11A11 11 0 1 1 0 -11"
        />
        <path d="M17 2A17 17 0 0 1 2 17Z" />
        <circle cx="3" cy="-4" r="2.4" />
      </g>
    </svg>
  );
}

export function LensGear({ color = "#0b1928" }: { color?: string }) {
  return (
    <svg width="24" height="24" viewBox="-14 -14 28 28" aria-hidden="true">
      <g fill="none" stroke={color} strokeLinejoin="round" strokeWidth="2">
        <path d="M-2 -12H2L3 -9 6 -7 9 -8 12 -4 9 -1V2L12 5 9 9 6 8 3 9 2 12H-2L-3 9 -6 8 -9 9 -12 5 -9 2V-1L-12 -4 -9 -8 -6 -7 -3 -9Z" />
        <circle r="4" />
      </g>
    </svg>
  );
}
