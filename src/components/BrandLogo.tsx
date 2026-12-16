import type { SVGProps } from "react";

interface BrandLogoProps extends SVGProps<SVGSVGElement> {
  className?: string;
}

export function BrandLogo({ className = "size-9", ...props }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect width="48" height="48" rx="14" fill="#0D3B2E" />
      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="12.5"
        stroke="#E4B962"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      {/* 8-point Rub el Hizb architectural geometry */}
      <rect
        x="14"
        y="14"
        width="20"
        height="20"
        rx="3"
        stroke="#E4B962"
        strokeWidth="2"
      />
      <rect
        x="14"
        y="14"
        width="20"
        height="20"
        rx="3"
        transform="rotate(45 24 24)"
        stroke="#F7FAF8"
        strokeOpacity="0.85"
        strokeWidth="2"
      />
      <circle cx="24" cy="24" r="4.5" fill="#E4B962" />
    </svg>
  );
}
