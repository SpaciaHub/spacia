'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Camera,
  ChevronRight,
  Clock,
  Home,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'
import LandingSearch from '@/components/landing/LandingSearch'
import LandingNav from '@/components/landing/LandingNav'
import HeroWebGL from '@/components/landing/HeroWebGL'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

const featuredListings = [
  {
    title: 'Self-contain near UNILAG Gate',
    area: 'Akoka, Lagos',
    price: 'N350k/year',
    distance: '6 min walk',
    image: '/images/benefit1.svg',
    tags: ['No agency fee', '360 tour'],
  },
  {
    title: 'Shared apartment for students',
    area: 'Yaba, Lagos',
    price: 'N180k/year',
    distance: '10 min walk',
    image: '/images/benefit2.svg',
    tags: ['Direct landlord', 'Security'],
  },
]

const stats = [
  { value: '1', label: 'launch university focus' },
  { value: '360', label: 'virtual tour ready' },
  { value: '24h', label: 'viewing reminders' },
]

const universities = [
  { src: '/images/unilag.svg', alt: 'University of Lagos', className: 'h-8 w-auto' },
  { src: '/images/oau.svg', alt: 'Obafemi Awolowo University', className: 'h-9 w-auto' },
  { src: '/images/futa.svg', alt: 'FUTA', className: 'h-8 w-auto' },
  { src: '/images/lasu.svg', alt: 'Lagos State University', className: 'h-9 w-auto' },
]

const features = [
  {
    icon: ShieldCheck,
    title: 'Verified landlords',
    body: 'Listings are tied to landlord or agent profiles, verification status, and report history.',
  },
  {
    icon: Camera,
    title: '360 previews',
    body: 'Students can inspect rooms, bathrooms, and shared areas before spending transport money.',
  },
  {
    icon: CalendarDays,
    title: 'Viewing requests',
    body: 'Students request dates in-app. Landlords confirm, decline, or suggest next steps.',
  },
  {
    icon: MessageSquare,
    title: 'In-app messaging',
    body: 'Conversations stay on-platform so students have a record if a listing becomes suspicious.',
  },
]

const steps = [
  {
    icon: Search,
    title: 'Search near campus',
    body: 'Filter by university, price, distance, property type, and amenities.',
  },
  {
    icon: BadgeCheck,
    title: 'Check the proof',
    body: 'Review photos, verification status, landlord profile, and virtual tour availability.',
  },
  {
    icon: Clock,
    title: 'Book a viewing',
    body: 'Send a viewing request and keep the conversation in one place.',
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0 },
}

const stagger = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.08,
    },
  },
}

function AnimatedBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(99, 102, 241, 0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(99, 102, 241, 0.35) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        animate={{ backgroundPosition: ['0px 0px', '48px 48px'] }}
        transition={{ duration: 18, ease: 'linear', repeat: Infinity }}
      />
      <motion.div
        className="absolute left-0 top-24 h-px w-full bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent"
        animate={{ x: ['-100%', '100%'], opacity: [0, 1, 0] }}
        transition={{ duration: 7, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.2 }}
      />
      <motion.div
        className="absolute bottom-16 left-0 h-px w-full bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
        animate={{ x: ['100%', '-100%'], opacity: [0, 1, 0] }}
        transition={{ duration: 8, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.6 }}
      />
    </div>
  )
}

function SocialProof() {
  return (
    <motion.section
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.35 }}
      variants={fadeUp}
      transition={{ duration: 0.55 }}
      className="border-y border-zinc-800 bg-zinc-900/70 px-6 py-6 lg:px-[60px] overflow-hidden"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <p className="shrink-0 text-sm text-zinc-500 lg:mr-10">
          Built for student communities around Nigerian universities
        </p>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-zinc-900 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-zinc-900 to-transparent" />
          <motion.div
            className="flex w-max items-center gap-12"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 18, ease: 'linear', repeat: Infinity }}
          >
            {[...universities, ...universities, ...universities].map((school, index) => (
              <motion.img
                key={`${school.alt}-${index}`}
                src={school.src}
                alt={school.alt}
                className={`${school.className} shrink-0 opacity-75 grayscale invert`}
                whileHover={{ y: -3, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </motion.section>
  )
}

function ListingPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotateX: 8 }}
      animate={{ opacity: 1, y: [0, -10, 0], rotateX: 0 }}
      transition={{
        opacity: { duration: 0.7, delay: 0.2 },
        rotateX: { duration: 0.7, delay: 0.2 },
        y: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
      }}
      className="relative mx-auto w-full max-w-[460px] rounded-2xl border border-zinc-800 bg-zinc-900 p-3 shadow-2xl shadow-black/40"
    >
      <motion.div
        className="absolute -inset-px rounded-2xl border border-indigo-400/0"
        animate={{ borderColor: ['rgba(99,102,241,0)', 'rgba(99,102,241,0.45)', 'rgba(16,185,129,0.25)', 'rgba(99,102,241,0)'] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="mb-3 flex items-center justify-between px-2 py-1">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Featured near campus</p>
          <p className="text-sm font-medium text-white">Verified homes</p>
        </div>
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300">
          Live search
        </span>
      </div>

      <div className="space-y-3">
        {featuredListings.map((listing, index) => (
          <motion.div
            key={listing.title}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.45 + index * 0.12 }}
            whileHover={{ y: -4, scale: 1.01 }}
          >
            <Link
              href="/listings"
              className="grid grid-cols-[108px_1fr] gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 transition-colors hover:border-indigo-500/50"
            >
              <img src={listing.image} alt="" className="h-28 w-full rounded-lg bg-zinc-800 object-cover" />
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {listing.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        tag === 'No agency fee' || tag === 'Direct landlord'
                          ? 'bg-emerald-500/10 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="truncate text-sm font-semibold text-white">{listing.title}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                  <MapPin className="h-3 w-3" />
                  {listing.area}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-300">{listing.price}</span>
                  <span className="text-zinc-500">{listing.distance}</span>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-32 lg:px-[60px] lg:pb-24 lg:pt-40">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/images/Hero.svg')" }}
      />
      <div className="absolute inset-0 bg-zinc-950/85" />
      <HeroWebGL />
      <AnimatedBackdrop />
      <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300"
          >
            <Sparkles className="h-4 w-4" />
            Transparent student housing, no mystery move-in fees
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="max-w-3xl text-[44px] font-bold leading-[1.05] text-white sm:text-[56px] lg:text-[72px]"
          >
            Know the real cost before you move.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-6 max-w-2xl text-base leading-7 text-zinc-400 lg:text-xl lg:leading-8"
          >
            Spacia helps Nigerian students find verified off-campus housing with transparent move-in costs, fewer surprise fees, 360 previews, and in-app viewing requests.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-8 max-w-2xl"
          >
            <LandingSearch />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.32 }}
            className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/listings"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              Browse listings
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/signup?role=landlord"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-900"
            >
              List a property
              <Building2 className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="mt-10 grid max-w-xl grid-cols-3 gap-3"
          >
            {stats.map((item) => (
              <motion.div
                key={item.label}
                variants={fadeUp}
                transition={{ duration: 0.45 }}
                whileHover={{ y: -4 }}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4"
              >
                <p className="text-2xl font-bold text-white">{item.value}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{item.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <ListingPreview />
      </div>
    </section>
  )
}

function Features() {
  return (
    <section className="bg-zinc-950 px-6 py-16 lg:px-[60px] lg:py-24">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.35 }}
          variants={fadeUp}
          transition={{ duration: 0.55 }}
          className="mb-10 max-w-2xl"
        >
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">Why it works</p>
          <h2 className="text-3xl font-semibold text-white lg:text-5xl">Less guesswork, fewer wasted inspections.</h2>
          <p className="mt-4 text-base leading-7 text-zinc-400">
            The platform is built around what students actually need when school is about to resume: proof, price clarity, and a way to reach the right person fast.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {features.map(({ icon: Icon, title, body }) => (
            <motion.div
              key={title}
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              whileHover={{ y: -6, borderColor: 'rgba(99,102,241,0.55)' }}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section className="border-y border-zinc-800 bg-zinc-900 px-6 py-16 lg:px-[60px] lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.35 }}
          variants={fadeUp}
          transition={{ duration: 0.55 }}
        >
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">Student flow</p>
          <h2 className="text-3xl font-semibold text-white lg:text-5xl">From search to viewing in three steps.</h2>
        </motion.div>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={stagger}
          className="grid gap-4 md:grid-cols-3"
        >
          {steps.map(({ icon: Icon, title, body }, index) => (
            <motion.div
              key={title}
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              whileHover={{ y: -6, borderColor: 'rgba(16,185,129,0.45)' }}
              className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-indigo-300">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-sm text-zinc-600">0{index + 1}</span>
              </div>
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function LandlordCTA() {
  return (
    <section className="bg-zinc-950 px-6 py-16 lg:px-[60px] lg:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.65 }}
        className="mx-auto grid max-w-7xl gap-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 lg:grid-cols-[1fr_0.8fr] lg:p-10"
      >
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-700 px-3 py-1 text-sm text-zinc-300">
            <Home className="h-4 w-4 text-indigo-300" />
            For landlords and agents
          </div>
          <h2 className="text-3xl font-semibold text-white lg:text-5xl">Get your rooms in front of students before demand peaks.</h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-400">
            Upload property details, add photos or 360 tour links, receive inquiries, and manage viewing requests from one dashboard.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-3 sm:flex-row lg:flex-col">
          <Link
            href="/signup?role=landlord"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            Create landlord account
            <ChevronRight className="h-4 w-4" />
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            See student listings view
          </Link>
        </div>
      </motion.div>
    </section>
  )
}

function Testimonial() {
  return (
    <section className="border-y border-zinc-800 bg-zinc-900 px-6 py-16 lg:px-[60px]">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[320px_1fr] lg:items-center">
        <motion.img
          initial={{ opacity: 0, x: -28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6 }}
          src="/images/omar.svg"
          alt="Student profile"
          className="w-full max-w-[320px] rounded-2xl bg-zinc-800 object-cover"
        />
        <motion.div
          initial={{ opacity: 0, x: 28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, delay: 0.08 }}
        >
          <div className="mb-4 flex gap-1 text-amber-400">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <p className="max-w-3xl text-xl leading-9 text-zinc-300 lg:text-2xl lg:leading-10">
            &ldquo;Close to matriculation, I was unsettled because I had no accommodation. Spacia made it easier to compare areas, budget, and contact the right person.&rdquo;
          </p>
          <p className="mt-6 text-sm font-medium text-white">Amara</p>
          <p className="text-sm text-zinc-500">University of Lagos, Akoka</p>
        </motion.div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-zinc-950 px-6 py-10 lg:px-[60px]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 border-t border-zinc-800 pt-8 md:flex-row md:items-center md:justify-between">
        <div>
          <SpaciaLogo size="md" />
          <p className="mt-2 text-sm text-zinc-500">Student housing made simple.</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-zinc-500">
          <Link href="/listings" className="hover:text-indigo-300">Browse listings</Link>
          <Link href="/signup" className="hover:text-indigo-300">Sign up</Link>
          <Link href="/login" className="hover:text-indigo-300">Log in</Link>
          <Link href="/" className="hover:text-indigo-300">Privacy</Link>
        </div>
        <p className="text-sm text-zinc-600">2026 Spacia. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-zinc-950">
      <LandingNav />
      <Hero />
      <SocialProof />
      <Features />
      <HowItWorks />
      <LandlordCTA />
      <Testimonial />
      <Footer />
    </main>
  )
}
