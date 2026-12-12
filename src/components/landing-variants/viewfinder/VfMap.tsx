// Stylised walking map from a sample room to UNILAG Gate 2. Not to scale.
export default function VfMap({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="1600" height="900" fill="#101310" />
      <g stroke="#2a2f2a" strokeWidth="2" fill="none">
        {Array.from({ length: 18 }).map((_, i) => (
          <path key={`h${i}`} d={`M0 ${i * 55 + 20} L1600 ${i * 55 + 20 + (i % 3) * 14}`} />
        ))}
        {Array.from({ length: 24 }).map((_, i) => (
          <path key={`v${i}`} d={`M${i * 72 + 10} 0 L${i * 72 + 30 - (i % 4) * 8} 900`} />
        ))}
      </g>
      {/* Campus */}
      <path d="M980 120 L1520 90 L1560 520 L1100 600 L960 420 Z" fill="#163524" stroke="#2f6b4a" strokeWidth="2" />
      <text x="1230" y="330" fill="#8fd3ae" fontFamily="var(--font-landing-mono)" fontSize="26" letterSpacing="4" textAnchor="middle">UNILAG</text>
      {/* Main roads */}
      <path d="M0 640 C400 600 700 700 1600 640" stroke="#3a4038" strokeWidth="14" fill="none" />
      <path d="M520 0 C560 300 500 600 560 900" stroke="#3a4038" strokeWidth="10" fill="none" />
      {/* Walk rings */}
      <circle cx="560" cy="560" r="180" fill="none" stroke="#f2f1ec" strokeOpacity="0.25" strokeDasharray="6 10" strokeWidth="2" />
      <circle cx="560" cy="560" r="360" fill="none" stroke="#f2f1ec" strokeOpacity="0.15" strokeDasharray="6 10" strokeWidth="2" />
      <text x="560" y="372" fill="#9a9c96" fontFamily="var(--font-landing-mono)" fontSize="18" textAnchor="middle">5 MIN</text>
      <text x="560" y="192" fill="#9a9c96" fontFamily="var(--font-landing-mono)" fontSize="18" textAnchor="middle">10 MIN</text>
      {/* Route */}
      <path d="M560 560 C700 560 760 520 860 500 S1000 470 1030 440" stroke="#8fd3ae" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="2 14" />
      <circle cx="560" cy="560" r="18" fill="#f2f1ec" />
      <circle cx="560" cy="560" r="8" fill="#0b0c0b" />
      <circle cx="1030" cy="440" r="14" fill="#8fd3ae" />
      <text x="1060" y="448" fill="#f2f1ec" fontFamily="var(--font-landing-mono)" fontSize="22">GATE 2</text>
      <text x="590" y="600" fill="#f2f1ec" fontFamily="var(--font-landing-mono)" fontSize="20">SAMPLE ROOM · AKOKA</text>
    </svg>
  )
}
