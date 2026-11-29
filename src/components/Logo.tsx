/** Vector version of the Tecniseeds logo. Swap for the original artwork file when available. */
export function LogoMark({ className = 'h-10 w-10', withWordmark = true }: { className?: string; withWordmark?: boolean }) {
  return (
    <svg viewBox="270 210 610 610" className={className} role="img" aria-label="Tecniseeds" style={{ textTransform: 'none' }}>
      <circle cx="575" cy="515" r="296" fill="#fff" />
      <circle cx="575" cy="515" r="284" fill="none" stroke="#00873f" strokeWidth="18" />
      <g strokeLinecap="round" strokeWidth="50" fill="none">
        <path d="M382 453 L578 340" stroke="#00873f" />
        <path d="M598 418 L708 354" stroke="#95c23d" />
        <path d="M509 466 L536 450" stroke="#00873f" />
        <path d="M638 485 L662 471" stroke="#95c23d" />
        <path d="M549 534 L576 518" stroke="#00873f" />
        <path d="M584 604 L696 539" stroke="#95c23d" />
      </g>
      {withWordmark && (
        <text x="575" y="692" textAnchor="middle" fontFamily="'Source Serif 4', Georgia, serif" fontWeight="700" fontSize="80">
          <tspan fill="#00873f">tecni</tspan>
          <tspan fill="#95c23d">seeds</tspan>
        </text>
      )}
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-logo font-bold normal-case tracking-[-0.01em] ${className}`}>
      <span className="text-brand-600">tecni</span>
      <span className="text-leaf-500">seeds</span>
    </span>
  );
}
