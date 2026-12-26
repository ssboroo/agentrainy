export function RainyLogo({
  className = "",
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M32 6C32 6 12 27.4 12 39.4C12 50.2 20.8 58 32 58C43.2 58 52 50.2 52 39.4C52 27.4 32 6 32 6Z"
          fill="#1764FF"
        />
        <path
          d="M32 16C32 16 19.5 31.2 19.5 39.2C19.5 46.2 25 51 32 51C39 51 44.5 46.2 44.5 39.2C44.5 31.2 32 16 32 16Z"
          fill="#38BDF8"
        />
        <ellipse
          cx="27"
          cy="34.5"
          rx="4"
          ry="6"
          fill="white"
          fillOpacity="0.55"
        />
      </svg>
      {markOnly ? null : (
        <span className="logo-wordmark text-[15px] font-extrabold tracking-[0.18em]">
          RAINY
        </span>
      )}
    </span>
  );
}
