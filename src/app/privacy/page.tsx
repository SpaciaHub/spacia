import RooflinePage from '@/components/roofline/RooflinePage'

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
    body: 'Chat photos are stored on Cloudinary and accessible in Spacia only to the two participants. Photos sent as a reply to a proof request are also processed by OpenAI to check for the requested feature. Ordinary chat photos are not sent for AI analysis. Reports share the photo reference and your description with moderators. Messages and viewing records may be reviewed when investigating reports or disputes.',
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
    <RooflinePage
      bare
      eyebrow={<>Privacy policy <span>· Updated 17 May 2026</span></>}
      title="How Spacia handles your information."
      description="What we collect, why, and what you can change, for housing search, listings, viewings, verification and support."
    >
      <div className="rp-prose">
        {sections.map((section, i) => (
          <section key={section.title}>
            <span className="n">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </div>
          </section>
        ))}
        <p className="foot">
          For privacy requests or safety concerns, contact the Spacia team through the support channel in your account or our official launch communications.
        </p>
      </div>
    </RooflinePage>
  )
}
