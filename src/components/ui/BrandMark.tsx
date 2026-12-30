export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="6" fill="#282A29" />
      <path d="M7 8h18v16H7V8zm2 2v12h7v-6h7v-6H9zm9 8v4h5v-4h-5z" fill="#EAE6DC" />
      <circle cx="19.5" cy="12.5" r="2" fill="#B9664D" />
    </svg>
  );
}
