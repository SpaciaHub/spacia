// Letters roll up one by one on hover: each letter has a copy underneath that slides into place.
// Screen readers get the plain label; the split letters are hidden from them.
export default function RollText({ children, className = '' }: { children: string; className?: string }) {
  const chars = Array.from(children)
  return (
    <span className={`sf-roll ${className}`}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="sf-roll-row">
        {chars.map((c, i) => (
          <span key={i} className="sf-roll-char" style={{ ['--i' as string]: i }} data-c={c === ' ' ? ' ' : c}>
            {c === ' ' ? ' ' : c}
          </span>
        ))}
      </span>
    </span>
  )
}
