interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 32, className }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <rect
        x="1"
        y="1"
        width="118"
        height="118"
        rx="24"
        fill="#09090B"
        stroke="#F3F1EC"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy="60"
        r="44"
        fill="none"
        stroke="#F3F1EC"
        strokeOpacity="0.32"
        strokeWidth="2.5"
      />
      <polyline
        points="28,45 43,79 60,37 77,79 92,45"
        fill="none"
        stroke="#F3F1EC"
        strokeWidth="6.5"
        strokeLinejoin="miter"
        strokeLinecap="butt"
      />
      <line
        x1="50"
        y1="68"
        x2="70"
        y2="68"
        stroke="#E03C31"
        strokeWidth="6"
        strokeLinecap="butt"
      />
    </svg>
  );
}
