export function RainyLogo({
  className = "",
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <svg
      role="img"
      aria-label="rainy"
      className={`rainy-signature ${className}`}
      width={markOnly ? 40 : 136}
      height="40"
      viewBox={markOnly ? "0 0 64 64" : "0 0 223 64"}
      fill="#071337"
    >
      <path d="M32 2C23 13 6 27 6 39a26 24 0 0 0 52 0C58 27 41 13 32 2Z" />
      <path d="M15 37v6m8.5-12v18M32 25v30m8.5-24v18M49 37v6"
        stroke="white" strokeWidth="5" strokeLinecap="round" />
      {!markOnly && (
        <g transform="translate(5 0)">
          <path d="M68 19h10v6q3-7 12-7v10q-11-1-11 10v14H68Z" />
          <path fillRule="evenodd" d="M92 23q6-5 16-5 15 0 15 14v20h-10v-4q-3 5-11 5-11 0-11-10 0-12 21-12 0-5-6-5-5 0-10 4Zm20 14q-11 0-11 5 0 3.5 4 3.5 7 0 7-8.5Z" />
          <circle cx="134" cy="9" r="6" />
          <path d="M128.5 19h11v33h-11zm17 0H156v4q4-5 11-5 11 0 11 13v21h-11V34q0-7-5-7-6 0-6 8v17h-10.5ZM180 19h12l7 20 7-20h11l-14 35q-4 10-14 10-5 0-8-2l3-8q7 3 9-3Z" />
        </g>
      )}
    </svg>
  );
}
