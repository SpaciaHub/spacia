'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import Link from 'next/link'
import LandingSearch from '@/components/landing/LandingSearch'
import LandingNav from '@/components/landing/LandingNav'

/* ─── Social Proof ─────────────────────────────────────────────── */
function SocialProof() {
  return (
    <aside className="w-full bg-zinc-900 border-y border-zinc-800 lg:py-6 lg:px-[60px] py-3 px-8 overflow-hidden">
      <div className="lg:flex justify-between items-center block">
        <p className="text-zinc-500 font-normal text-[12px] lg:text-[14px] leading-[22px] lg:mr-[200px] mb-2 lg:mb-0">
          Trusted by students from
        </p>
        <motion.div
          animate={{ x: ['110%', '-110%'] }}
          transition={{ duration: 10, ease: 'linear', repeat: Infinity }}
          className="flex items-center gap-8 w-full"
        >
          {[
            { src: '/images/unilag.svg', alt: 'University of Lagos', cls: 'w-[80px]' },
            { src: '/images/oau.svg',    alt: 'Obafemi Awolowo University', cls: 'w-[32px] lg:w-[40px]' },
            { src: '/images/futa.svg',   alt: 'FUTA', cls: 'w-[100px]' },
            { src: '/images/lasu.svg',   alt: 'Lagos State University', cls: 'w-[30px] lg:w-[40px]' },
          ].map(({ src, alt, cls }) => (
            <img key={src} src={src} alt={alt} className={cls} />
          ))}
        </motion.div>
      </div>
    </aside>
  )
}

/* ─── Single Benefit Card ───────────────────────────────────────── */
function BenefitCard({ title, body, img, reverse }: {
  title: string; body: string; img: string; reverse: boolean
}) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })

  return (
    <motion.div
      ref={ref}
      transition={{ duration: 1, ease: 'easeOut' }}
      initial={{ x: reverse ? '-100%' : '100%' }}
      animate={inView ? { x: '0%' } : {}}
      className={`relative mx-auto lg:p-[40px] lg:max-w-[90%] bg-zinc-900 border border-zinc-800 rounded-2xl
        sm:w-[296px] w-[240px] p-4 lg:flex lg:items-center lg:justify-between
        md:w-[694px] md:px-6 md:py-8 ${reverse ? 'lg:flex-row-reverse' : ''}`}
    >
      <div className="lg:w-[544px] font-main mb-6 lg:mb-0">
        <h2 className="text-white font-normal lg:text-[32px] lg:leading-[48px] text-[24px] leading-[36px] mb-3">
          {title}
        </h2>
        <p className="text-zinc-400 font-normal lg:text-2xl lg:leading-9 text-[16px] leading-[24px]">
          {body}
        </p>
      </div>
      <div>
        <img
          src={img}
          alt={title}
          className="lg:w-[480px] lg:h-[480px] w-[240px] h-[280px] rounded-xl object-cover bg-zinc-800"
        />
      </div>
    </motion.div>
  )
}

/* ─── Benefits Section ──────────────────────────────────────────── */
const BENEFITS = [
  {
    title: 'Any location, anywhere.',
    body: 'Chat with homeowners and set up a viewing appointment at your own convenience — from anywhere in Nigeria.',
    img: '/images/benefit1.svg',
    reverse: false,
  },
  {
    title: 'What you see is what you get.',
    body: 'Photos of apartments and amenities are real — landlords are verified before they can list.',
    img: '/images/benefit2.svg',
    reverse: true,
  },
  {
    title: 'You have options.',
    body: 'Self-contained, shared rooms, mini-flats and full apartments — all available based on your budget and preference.',
    img: '/images/benefit3.svg',
    reverse: false,
  },
]

function Benefits() {
  return (
    <section className="bg-zinc-950 w-full overflow-hidden py-8 lg:py-[72px] space-y-8 lg:space-y-[72px]">
      {BENEFITS.map((b) => (
        <BenefitCard key={b.title} {...b} />
      ))}
    </section>
  )
}

/* ─── Features Section ──────────────────────────────────────────── */
const FEATURES = [
  { icon: '📍', title: 'Location', body: 'Filter by university or area to see only relevant listings near your school.' },
  { icon: '🖼️', title: 'Real Images', body: 'View real-time photos of apartments and amenities — no stock photos.' },
  { icon: '💰', title: 'Transparent Pricing', body: 'Rent price, payment terms, and negotiation openness shown upfront.' },
  { icon: '💬', title: 'Direct Contact', body: 'Reach landlords and agents directly for questions, viewings, and deals.' },
]

function Features() {
  return (
    <section className="w-full bg-zinc-900 border-y border-zinc-800 py-12 lg:py-20 px-8 lg:px-[60px]">
      <h1 className="text-white font-normal lg:text-[40px] lg:leading-[60px] text-[32px] leading-[48px] mb-2">
        How it works
      </h1>
      <p className="text-zinc-400 font-normal lg:text-[20px] lg:leading-[30px] text-[16px] leading-[24px] mb-12">
        Features that ensure a convenient rental process for Nigerian students.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {FEATURES.map(({ icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="text-3xl mb-3">{icon}</div>
            <h3 className="font-normal text-2xl leading-9 text-white mb-2">{title}</h3>
            <p className="text-zinc-400 font-normal lg:text-xl lg:leading-[30px] text-[16px] leading-[24px]">{body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─── Reviews Section ───────────────────────────────────────────── */
function Reviews() {
  return (
    <>
      <div className="w-full lg:h-[72px] h-6 bg-zinc-950" />
      <section className="w-full bg-zinc-900 border-y border-zinc-800 lg:py-[60px] py-10 px-8 lg:px-[60px]">
        <h1 className="text-white font-normal lg:text-[40px] lg:leading-[60px] text-[32px] leading-[48px] mb-2">
          Our Clients, Our Trust
        </h1>
        <p className="text-zinc-400 font-normal lg:text-xl lg:leading-[30px] text-[16px] leading-[24px] mb-10">
          Testimonials from students across Nigerian universities.
        </p>
        <div className="flex flex-col-reverse md:flex-row gap-8 items-start">
          <img
            src="/images/omar.svg"
            alt="student"
            className="rounded-2xl lg:w-[400px] sm:w-[296px] w-[230px] object-cover bg-zinc-800"
          />
          <div>
            <h3 className="font-normal text-[24px] leading-[36px] text-white">Amara</h3>
            <p className="text-indigo-300 lg:text-[20px] font-normal text-[16px] mb-4">
              University of Lagos, Akoka
            </p>
            <p className="text-zinc-400 lg:text-[20px] lg:leading-[30px] font-normal text-[16px] leading-[24px] lg:max-w-[577px]">
              &ldquo;Close to matriculation, I was unsettled because I had no accommodation. Finding Spacia, I located exactly what I wanted — the right area, within my budget. I matriculated with a real sense of stability.&rdquo;
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

/* ─── CTA Section ───────────────────────────────────────────────── */
function CTASection() {
  return (
    <>
      <div className="w-full lg:h-[72px] h-8 bg-zinc-950" />
      <section
        className="w-full lg:h-[547px] h-[468px] bg-no-repeat bg-cover bg-center overflow-hidden relative z-20"
        style={{ backgroundImage: "url('/images/cta.svg')" }}
      >
        <div className="absolute inset-0 bg-zinc-950/75" />
        <div className="relative z-10 text-center px-8">
          <h1 className="text-white font-bold mx-auto lg:text-[48px] lg:leading-[72px]
            text-[40px] leading-[60px] lg:w-[701px] pt-[72px] lg:pt-[170px] mb-10 lg:mb-0">
            Find your perfect space now.
          </h1>
          <div className="relative lg:top-[50px] flex justify-center mx-auto lg:max-w-[900px]">
            <LandingSearch />
          </div>
        </div>
      </section>
    </>
  )
}

/* ─── Footer ────────────────────────────────────────────────────── */
function Footer() {
  return (
    <>
      <footer className="w-full lg:pt-[72px] pt-12 pb-9 lg:px-[60px] px-8 bg-zinc-950 lg:flex block justify-between gap-8">
        <div className="lg:mb-0 mb-10">
          <span className="text-2xl font-bold text-white">Spacia</span>
          <p className="text-zinc-500 text-sm mt-2 max-w-[200px]">Student housing made simple.</p>
        </div>

        <div className="flex gap-12 flex-wrap">
          {[
            {
              heading: 'About',
              links: [
                { label: 'About Spacia', href: '/' },
                { label: 'How it works', href: '/' },
                { label: 'Careers', href: '/' },
                { label: 'Blog', href: '/' },
              ],
            },
            {
              heading: 'Quick Links',
              links: [
                { label: 'Browse listings', href: '/listings' },
                { label: 'Sign up as student', href: '/signup' },
                { label: 'List your property', href: '/signup' },
                { label: 'FAQ', href: '/' },
              ],
            },
            {
              heading: 'Support',
              links: [
                { label: 'Help Center', href: '/' },
                { label: 'Contact us', href: '/' },
                { label: 'Privacy Policy', href: '/' },
                { label: 'Terms of service', href: '/' },
              ],
            },
          ].map(({ heading, links }) => (
            <ul key={heading} className="flex flex-col gap-3">
              <li className="text-zinc-300 font-normal text-[20px] leading-[30px]">{heading}</li>
              {links.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-zinc-500 text-base hover:text-indigo-300 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </footer>

      <div className="w-full h-[1px] bg-zinc-800" />

      <div className="w-full h-[72px] py-4 lg:px-[60px] px-8 bg-zinc-950 flex justify-between items-center">
        <div className="flex items-center gap-5">
          <img src="/images/twitter.svg" alt="Twitter" className="w-6 h-6 opacity-70 invert" />
          <img src="/images/instagram.svg" alt="Instagram" className="w-6 h-6 opacity-70 invert" />
          <img src="/images/facebook.svg" alt="Facebook" className="w-6 h-6 opacity-70 invert" />
        </div>
        <p className="text-zinc-500 text-sm">© 2025 Spacia. All rights reserved.</p>
      </div>
    </>
  )
}

/* ─── Page ──────────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <main className="w-full overflow-hidden bg-zinc-950">
      <LandingNav />

      {/* Hero */}
      <section
        className="lg:h-[654px] h-[468px] w-full bg-no-repeat bg-cover bg-center relative z-10 top-[66px] mb-16"
        style={{ backgroundImage: "url('/images/Hero.svg')" }}
      >
        <div className="absolute inset-0 bg-zinc-950/70" />
        <div className="absolute lg:w-[54%] w-full h-full bg-zinc-950/70" />
        <div className="relative z-10 text-white">
          <motion.h1
            animate={{ x: '0rem' }}
            initial={{ x: '100rem' }}
            transition={{ duration: 0.5 }}
            className="font-bold absolute
              lg:text-5xl lg:leading-[72px] lg:w-[565px] lg:top-[150px] lg:left-[60px]
              sm:text-[40px] sm:leading-[60px] sm:top-[60px] sm:w-[296px]
              text-[35px] leading-[44px] top-[120px] left-[32px] w-[250px]"
          >
            Find your space before you resume
          </motion.h1>

          <motion.p
            animate={{ x: '0rem' }}
            initial={{ x: '100rem' }}
            transition={{ duration: 1 }}
            className="absolute text-zinc-300 font-normal
              lg:text-xl lg:w-[490px] lg:top-[310px] lg:left-[60px]
              sm:w-[296px] sm:top-[228px]
              text-base left-[32px] top-[248px] w-[240px]"
          >
            Verified student housing near Nigerian universities. Browse 360° virtual tours and connect with vetted landlords.
          </motion.p>

          <motion.div
            animate={{ x: '0rem' }}
            initial={{ x: '100rem' }}
            transition={{ duration: 1.5 }}
            className="absolute
              lg:top-[420px] lg:left-[60px] lg:w-[600px]
              left-[32px] top-[368px] w-[280px] sm:w-[296px]"
          >
            <LandingSearch />
          </motion.div>
        </div>
      </section>

      <SocialProof />
      <Benefits />
      <Features />
      <Reviews />
      <CTASection />
      <Footer />
    </main>
  )
}
