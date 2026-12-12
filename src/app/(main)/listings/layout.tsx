import './listings.css'

// The header, footer, fonts and palette come from the (main) layout. This adds the listings-only styles.
export default function ListingsLayout({ children }: { children: React.ReactNode }) {
  return <div className="ls-root">{children}</div>
}
