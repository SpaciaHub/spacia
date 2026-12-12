import Link from 'next/link'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

const sections = [
  {
    title: 'Information we collect',
    body: 'Spacia collects account details, contact information, listing details, uploaded media, messages, viewing requests, reviews, reports, verification documents, and basic device or usage data needed to operate the service.',
  },
  {
    title: 'How we use information',
    body: 'We use this information to help students discover housing, let landlords and agents manage listings, process viewing requests, support verification, prevent abuse, respond to reports, improve the product, and communicate important account updates.',
  },
  {
    title: 'Listings and public content',
    body: 'Property photos, 360 tours, prices, fees, amenities, reviews, lister names, verification status, and listing descriptions may be shown publicly so students can evaluate spaces before contacting a lister.',
  },
  {
    title: 'Messages and safety',
    body: 'In-app messages and viewing records may be reviewed when investigating reports, disputes, suspected fraud, harassment, fake listings, or platform abuse.',
  },
  {
    title: 'Payments and verification providers',
    body: 'When payments, uploads, identity checks, email, SMS, analytics, or hosting are used, trusted service providers may process only the information needed to deliver those services.',
  },
  {
    title: 'Your choices',
    body: 'You can update your account details, edit or remove listings you control, request account support, and ask us to review or remove content where required by law or platform policy.',
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-300 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex">
          <SpaciaLogo size="md" tone="editorial" />
        </Link>

        <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">Privacy Policy</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">How Spacia handles your information</h1>
          <p className="mt-4 text-sm leading-7 text-zinc-400">
            Last updated: May 17, 2026. This policy explains how Spacia collects, uses, and protects information for student housing discovery, listings, viewings, verification, and support.
          </p>

          <div className="mt-8 space-y-6">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold text-white">{section.title}</h2>
                <p className="mt-2 text-sm leading-7 text-zinc-400">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm leading-7 text-zinc-400">
            For privacy requests or safety concerns, contact the Spacia team through the support channel provided in your account or official launch communications.
          </div>
        </div>
      </div>
    </main>
  )
}
