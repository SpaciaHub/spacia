import { Caveat, Instrument_Sans, Instrument_Serif, JetBrains_Mono } from 'next/font/google'

export const landingSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-landing-sans',
  display: 'swap',
})

export const landingSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-landing-serif',
  display: 'swap',
})

export const landingMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-landing-mono',
  display: 'swap',
})

export const landingHand = Caveat({
  subsets: ['latin'],
  variable: '--font-landing-hand',
  display: 'swap',
})

export const landingFontVariables = `${landingSans.variable} ${landingSerif.variable} ${landingMono.variable} ${landingHand.variable}`
