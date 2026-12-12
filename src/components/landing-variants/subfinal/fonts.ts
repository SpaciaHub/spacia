import { Caveat, Instrument_Serif, Inter_Tight, JetBrains_Mono } from 'next/font/google'

// Same type as Moment, plus the handwriting used on the receipt note.
const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-landing-sans', display: 'swap' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-landing-serif', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-landing-mono', display: 'swap' })
const hand = Caveat({ subsets: ['latin'], variable: '--font-landing-hand', display: 'swap' })

export const subFinalFonts = `${interTight.variable} ${serif.variable} ${mono.variable} ${hand.variable}`
