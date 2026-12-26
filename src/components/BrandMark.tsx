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
        fill="#0B0B0D"
        stroke="#F1EDE4"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy="60"
        r="45"
        fill="none"
        stroke="#F1EDE4"
        strokeOpacity="0.26"
        strokeWidth="2.2"
      />
      <path
        d="M 39.86 40.55 A 28 28 0 0 1 80.14 40.55"
        fill="none"
        stroke="#C89B54"
        strokeWidth="7"
        strokeLinecap="butt"
      />
      <path
        d="M 86.92 52.28 A 28 28 0 0 1 66.77 87.17"
        fill="none"
        stroke="#F1EDE4"
        strokeWidth="7"
        strokeLinecap="butt"
      />
      <path
        d="M 53.23 87.17 A 28 28 0 0 1 33.08 52.28"
        fill="none"
        stroke="#F1EDE4"
        strokeWidth="7"
        strokeLinecap="butt"
      />
      <circle cx="60" cy="60" r="5.5" fill="#C89B54" />
    </svg>
  );
}
