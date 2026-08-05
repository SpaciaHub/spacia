'use client'

/* Ambient light-table (light mode) / darkroom-desk (dark mode) backdrop.
   Pure CSS — radial glow + a static pre-baked grain tile, no canvas. */
export default function LoupeSurface({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-0 -z-10 ${className}`}>
      <div className="absolute inset-0 bg-[var(--loupe-bg)]" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(80% 60% at 50% -10%, var(--loupe-bg-glow-inner), var(--loupe-bg-glow-outer) 70%)',
        }}
      />
      <div
        className="loupe-grain absolute inset-0"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  )
}
