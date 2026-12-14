interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'h-8 w-8 shrink-0' }: LogoMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        fill="#17191D"
        stroke="#26292F"
        strokeWidth="1"
      />
      <rect x="6" y="7.5" width="20" height="4.5" rx="2.25" fill="#0E7C66" />
      <rect x="6" y="14.25" width="13.5" height="4" rx="2" fill="#59606A" />
      <rect x="6" y="20.75" width="8.5" height="4" rx="2" fill="#9AA3AD" />
    </svg>
  );
}
