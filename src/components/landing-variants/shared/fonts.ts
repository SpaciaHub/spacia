import { Archivo, Bricolage_Grotesque, Figtree, Geist, Geist_Mono, IBM_Plex_Mono } from 'next/font/google'

// Each design re-points the --font-landing-* variables, so font-display / font-label follow the variant.
const geist = Geist({ subsets: ['latin'], variable: '--font-landing-sans', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-landing-mono', display: 'swap' })
export const viewfinderFonts = `${geist.variable} ${geistMono.variable}`

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-landing-sans', display: 'swap' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-landing-mono', display: 'swap' })
export const wayfinderFonts = `${archivo.variable} ${plexMono.variable}`

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-landing-serif', display: 'swap' })
const figtree = Figtree({ subsets: ['latin'], variable: '--font-landing-sans', display: 'swap' })
export const openHouseFonts = `${bricolage.variable} ${figtree.variable} ${geistMono.variable}`
