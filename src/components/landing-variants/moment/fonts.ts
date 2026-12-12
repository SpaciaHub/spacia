import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from 'next/font/google'

// Moment re-points the shared --font-landing-* variables, so font-display / font-editorial / font-label follow it.
const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-landing-sans', display: 'swap' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-landing-serif', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-landing-mono', display: 'swap' })

export const momentFonts = `${interTight.variable} ${serif.variable} ${mono.variable}`
