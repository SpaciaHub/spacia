'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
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
import PurpleDust from '@/components/effects/PurpleDust'
import { ScrollProgress, Spotlight, TiltCard, Magnetic, GradientText, Parallax } from '@/components/motion/Interactions'
import { useAuth } from '@/context/AuthContext'

const featuredListings = [
  {
    title: 'Self-contain near UNILAG gate',
    area: 'Akoka, Lagos',
    price: 'N350k/year',
    distance: '6 min walk',
    image: '/images/benefit1.svg',
    tags: ['Total cost shown', '360 tour'],
  },
  {
    title: 'Direct landlord room in Yaba',
    area: 'Yaba, Lagos',
    price: 'N180k/year',
    distance: '10 min walk',
    image: '/images/benefit2.svg',
    tags: ['No surprise fees', 'Verified'],
  },
]

const stats = [
  { value: '3', label: 'spaces compared at once' },
  { value: '360', label: 'room previews before travel' },
  { value: '0', label: 'mystery fees tolerated' },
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
    title: 'Verified listers',
    body: 'Every serious listing is tied to a landlord or agent profile with verification status and report history.',
  },
  {
    icon: Camera,
    title: 'Inspect before you travel',
    body: 'Photos, walkthroughs, and 360 previews help students avoid wasting transport money on bad rooms.',
  },
  {
    icon: CalendarDays,
    title: 'Book viewings safely',
    body: 'Students request a date in-app, while landlords confirm, decline, or suggest a better time.',
  },
  {
    icon: MessageSquare,
    title: 'Proof in one place',
    body: 'Messages, viewing requests, and listing details stay on-platform for accountability if anything feels off.',
  },
]

const steps = [
  {
    icon: Search,
    title: 'Search by school area',
    body: 'Filter by university, rent, distance from campus, property type, gender policy, and amenities.',
  },
  {
    icon: BadgeCheck,
    title: 'Check cost and proof',
    body: 'Review photos, lister verification, rent details, tour availability, and what extra fees may apply.',
  },
  {
    icon: Clock,
    title: 'Compare, then view',
    body: 'Save up to three options, compare them side by side, then book a viewing with the best fit.',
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

function useListPropertyAction() {
  const router = useRouter()
  const { user } = useAuth()
  const href = user ? '/dashboard/listings/new' : '/signup?role=landlord'

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token'))
    if (!user && !hasToken) return

    e.preventDefault()
    router.push('/dashboard/listings/new')
  }

  return { href, handleClick }
}

function TypewriterHeadline() {
  const text = 'Know the real cost before you move.'
  const [visibleText, setVisibleText] = useState('')

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisibleText(text)
      return
    }

    let index = 0
    let deleting = false
    let timeout = 0

    function tick() {
      index += deleting ? -1 : 1
      setVisibleText(text.slice(0, index))

      if (!deleting && index === text.length) {
        deleting = true
        timeout = window.setTimeout(tick, 1700)
        return
      }

      if (deleting && index === 0) {
        deleting = false
        timeout = window.setTimeout(tick, 650)
        return
      }

      timeout = window.setTimeout(tick, deleting ? 24 : 42)
    }

    timeout = window.setTimeout(tick, 350)

    return () => window.clearTimeout(timeout)
  }, [])

  return (
    <span className="relative inline-block">
      <span aria-hidden="true" className="invisible">
        {text}
      </span>
      <span className="absolute inset-0">
        <GradientText>{visibleText}</GradientText>
        <motion.span
          aria-hidden="true"
          className="ml-1 inline-block h-[0.82em] w-[3px] translate-y-[0.08em] bg-indigo-300"
          animate={{ opacity: [1, 0.2, 1] }}
          transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </span>
    </span>
  )
}

function HeroLightBeam() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute left-0 top-24 h-px w-full bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent"
        animate={{ x: ['-100%', '100%'], opacity: [0, 1, 0] }}
        transition={{ duration: 7, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.2 }}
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
              <span className="relative block h-28 w-full overflow-hidden rounded-lg bg-zinc-800">
                <Image src={listing.image} alt="" fill sizes="108px" className="object-cover" />
              </span>
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {listing.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        tag === 'Total cost shown' || tag === 'No surprise fees'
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
  const listProperty = useListPropertyAction()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.92])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0])
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -64])

  return (
    <section ref={ref} className="relative overflow-hidden px-6 pb-20 pt-32 lg:px-[60px] lg:pb-24 lg:pt-40">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/images/Hero.svg')" }}
      />
      <div className="absolute inset-0 bg-zinc-950/85" />
      <HeroWebGL />
      <HeroLightBeam />
      <Parallax distance={90} className="pointer-events-none absolute -right-24 top-16 h-72 w-72">
        <div className="h-full w-full rounded-full bg-indigo-600/25 blur-[110px]" />
      </Parallax>
      <Parallax distance={-70} className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64">
        <div className="h-full w-full rounded-full bg-emerald-500/15 blur-[110px]" />
      </Parallax>
      <Spotlight className="mx-auto max-w-7xl" size={620}>
        <motion.div style={{ scale: heroScale, opacity: heroOpacity, y: heroY }} className="grid gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300"
          >
            <Sparkles className="h-4 w-4" />
            Student housing with rent, fees, proof, and viewings in one place
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="max-w-3xl text-[44px] font-bold leading-[1.05] text-white sm:text-[56px] lg:text-[72px]"
          >
            <TypewriterHeadline />
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-6 max-w-2xl text-base leading-7 text-zinc-400 lg:text-xl lg:leading-8"
          >
            Spacia helps Nigerian students find off-campus rooms near school, understand the real move-in cost, compare saved options, inspect spaces remotely, and book viewings without messy WhatsApp back-and-forth.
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
            <Magnetic className="inline-flex">
              <Link
                href="/listings"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-colors hover:bg-indigo-500"
              >
                Find rooms near school
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Magnetic>
            <Magnetic className="inline-flex">
              <Link
                href={listProperty.href}
                onClick={listProperty.handleClick}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:bg-zinc-900"
              >
                List student housing
                <Building2 className="h-4 w-4" />
              </Link>
            </Magnetic>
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
                whileHover={{ y: -4, borderColor: 'rgba(99,102,241,0.4)' }}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4"
              >
                <motion.p
                  className="text-2xl font-bold text-white"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.5 }}
                >
                  {item.value}
                </motion.p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{item.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

          <Parallax distance={48}>
            <TiltCard>
              <ListingPreview />
            </TiltCard>
          </Parallax>
        </motion.div>
      </Spotlight>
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
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">Built for resumption season</p>
          <h2 className="text-3xl font-semibold text-white lg:text-5xl">No more choosing rooms from blurry WhatsApp photos.</h2>
          <p className="mt-4 text-base leading-7 text-zinc-400">
            Students need clarity before they spend money: rent, agency or agreement fees, distance from campus, landlord credibility, and enough media to know whether a space is worth seeing.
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
            <motion.div key={title} variants={fadeUp} transition={{ duration: 0.5 }}>
              <TiltCard className="group h-full rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-indigo-500/55">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300 transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-zinc-400">{body}</p>
              </TiltCard>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function ScrollStep({ progress, index, total, icon: Icon, title, body }: {
  progress: MotionValue<number>
  index: number
  total: number
  icon: React.ElementType
  title: string
  body: string
}) {
  const seg = 1 / total
  const center = (index + 0.5) * seg
  const lo = Math.max(0, center - seg)
  const hi = Math.min(1, center + seg)
  const opacity = useTransform(progress, [lo, center, hi], [0.25, 1, 0.25])
  const scale = useTransform(progress, [lo, center, hi], [0.95, 1, 0.95])

  return (
    <motion.div style={{ opacity, scale }} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300">
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-2xl font-bold text-zinc-800">0{index + 1}</span>
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-400">{body}</p>
    </motion.div>
  )
}

function HowItWorks() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const lineWidth = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  return (
    <section ref={ref} className="relative bg-zinc-900" style={{ height: '300vh' }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden border-y border-zinc-800 px-6 lg:px-[60px]">
        <div className="mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-indigo-300">Student flow</p>
            <h2 className="text-3xl font-semibold text-white lg:text-5xl">From campus search to confident viewing.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-zinc-400">Keep scrolling — each step lights up as you go.</p>
            <div className="mt-6 h-1.5 w-44 overflow-hidden rounded-full bg-zinc-800">
              <motion.div style={{ width: lineWidth }} className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400" />
            </div>
          </div>
          <div className="space-y-3">
            {steps.map((s, i) => (
              <ScrollStep key={s.title} progress={scrollYProgress} index={i} total={steps.length} icon={s.icon} title={s.title} body={s.body} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function LandlordCTA() {
  const listProperty = useListPropertyAction()

  return (
    <section className="bg-zinc-950 px-6 py-16 lg:px-[60px] lg:py-24">
      <Spotlight className="mx-auto max-w-7xl overflow-hidden rounded-2xl" color="rgba(99,102,241,0.20)" size={640}>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.65 }}
        className="grid gap-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 lg:grid-cols-[1fr_0.8fr] lg:p-10"
      >
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-700 px-3 py-1 text-sm text-zinc-300">
            <Home className="h-4 w-4 text-indigo-300" />
            For landlords, agents, and direct property owners
          </div>
          <h2 className="text-3xl font-semibold text-white lg:text-5xl">Reach students before resumption pressure pushes them elsewhere.</h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-400">
            Publish clear rent and move-in information, add photos or 360 tour links, receive serious inquiries, and manage viewing requests from one dashboard.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-3 sm:flex-row lg:flex-col">
          <Link
            href={listProperty.href}
            onClick={listProperty.handleClick}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            Create lister account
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
      </Spotlight>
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
            &ldquo;Before resumption, I did not just need a room. I needed to know the real amount, whether the person was legit, and if the place was worth visiting. Spacia made that comparison easier.&rdquo;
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
          <p className="mt-2 text-sm text-zinc-500">Student housing with fewer surprises.</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-zinc-500">
          <Link href="/listings" className="hover:text-indigo-300">Find rooms</Link>
          <Link href="/signup" className="hover:text-indigo-300">Sign up</Link>
          <Link href="/login" className="hover:text-indigo-300">Log in</Link>
          <Link href="/privacy" className="hover:text-indigo-300">Privacy</Link>
        </div>
        <p className="text-sm text-zinc-600">2026 Spacia. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950">
      <ScrollProgress />
      <PurpleDust />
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
