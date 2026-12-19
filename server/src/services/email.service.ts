import { Resend } from 'resend'
import User from '../models/User'

import { clientUrl as CLIENT_URL } from './paystack'

function FROM() {
  const value = process.env.EMAIL_FROM?.trim() || ''
  return value.match(/^[^<>\r\n]*<([^<>]+)>$/)?.[1] || value
}

export function emailConfigIssues() {
  const issues: string[] = []
  if (!process.env.RESEND_API_KEY?.trim().startsWith('re_')) issues.push('RESEND_API_KEY')
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(FROM()) || /@resend\.dev$/i.test(FROM())) issues.push('EMAIL_FROM')
  try {
    const url = new URL(CLIENT_URL())
    if (url.protocol !== 'https:' || url.origin !== CLIENT_URL()) issues.push('CLIENT_URL')
  } catch { issues.push('CLIENT_URL') }
  return issues
}

async function deliver(message: { from: string; to: string; subject: string; html: string }, idempotencyKey?: string) {
  if (process.env.NODE_ENV === 'production' && emailConfigIssues().length) {
    throw new Error('Check email settings in launch readiness')
  }
  const provider = new Resend(process.env.RESEND_API_KEY?.trim())
  const result = await provider.emails.send(message, { idempotencyKey })
  if (result.error || !result.data?.id) throw new Error('Email provider did not accept delivery')
}

// User-supplied text (names, titles, addresses) must never be read as HTML in our emails.
function esc(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export async function sendVerificationEmail(email: string, name: string, token: string) {
  name = esc(name)
  const link = `${CLIENT_URL()}/verify-email?token=${token}`

  await deliver({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: 'Verify your Spacia account',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <h2 style="font-size:18px;font-weight:600;margin:24px 0 8px;">Verify your email</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 24px;">
          Hi ${name}, thanks for signing up. Click the button below to verify your email address.
        </p>
        <a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          Verify email
        </a>
        <p style="color:#52525b;font-size:12px;margin:24px 0 0;">
          This link expires in 24 hours. If you didn't create an account, ignore this email.
        </p>
      </div>
    `,
  })
}

export async function sendPasswordResetEmail(email: string, name: string, token: string) {
  name = esc(name)
  const link = `${CLIENT_URL()}/reset-password?token=${token}`
  await deliver({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: 'Reset your Spacia password',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <h2 style="font-size:18px;font-weight:600;margin:24px 0 8px;">Reset your password</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 24px;">
          Hi ${name}, click the button below to reset your password. This link expires in 1 hour.
        </p>
        <a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          Reset password
        </a>
        <p style="color:#52525b;font-size:12px;margin:24px 0 0;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  })
}

export async function sendWelcomeEmail(email: string, name: string, role: string) {
  const lister = role === 'agent' || role === 'landlord'
  name = esc(name)
  await deliver({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: 'Welcome to Spacia!',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <h2 style="font-size:18px;font-weight:600;margin:24px 0 8px;">You're in, ${name.split(' ')[0]}! 🎉</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 24px;">
          Your email is verified. ${lister ? 'Complete your identity check to list your first room.' : 'Start browsing student accommodation near your university.'}
        </p>
        <a href="${CLIENT_URL()}${lister ? '/dashboard/verify' : '/listings'}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          ${lister ? 'Continue verification' : 'Browse listings'}
        </a>
      </div>
    `,
  })
}

export async function sendListingReconfirmEmail(
  email: string,
  name: string,
  listing: { listingTitle: string; daysSince: number }
) {
  const subjectTitle = listing.listingTitle
  name = esc(name)
  listing = { ...listing, listingTitle: esc(listing.listingTitle) }
  const link = `${CLIENT_URL()}/dashboard/listings`
  await deliver({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: `Still available? Confirm your listing: ${subjectTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <h2 style="font-size:18px;font-weight:600;margin:20px 0 8px;">Is this room still available?</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 18px;">
          Hi ${name.split(' ')[0]}, it's been about ${listing.daysSince} days since you confirmed availability for your listing.
          Tap below to confirm it's still available — fresh listings rank higher and stay fully visible to students.
          Unconfirmed listings get flagged and ranked lower until you confirm.
        </p>
        <div style="border:1px solid #27272a;background:#18181b;border-radius:14px;padding:16px;margin:0 0 20px;">
          <p style="font-size:15px;font-weight:700;margin:0;color:#fff;">${listing.listingTitle}</p>
        </div>
        <a href="${link}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          Confirm availability
        </a>
        <p style="color:#71717a;font-size:12px;line-height:1.6;margin:20px 0 0;">
          If the room is no longer available, you can mark it rented or edit it from your dashboard.
        </p>
      </div>
    `,
  })
}

export async function sendViewingReminderEmail(
  email: string,
  name: string,
  role: 'student' | 'landlord',
  viewing: {
    listingTitle: string
    address: string
    requestedDate: Date
    counterpartName: string
    windowLabel: string
  }
) {
  const subjectTitle = viewing.listingTitle
  name = esc(name)
  viewing = {
    ...viewing,
    listingTitle: esc(viewing.listingTitle),
    address: esc(viewing.address),
    counterpartName: esc(viewing.counterpartName),
  }
  const when = viewing.requestedDate.toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  })
  const dashboardLink = `${CLIENT_URL()}/dashboard/viewings`
  const roleCopy = role === 'student'
    ? `You have a viewing with ${viewing.counterpartName}.`
    : `${viewing.counterpartName} is coming for a viewing.`

  await deliver({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: `Viewing reminder: ${subjectTitle}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <p style="color:#a5b4fc;font-size:12px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 18px;">
          ${viewing.windowLabel} reminder
        </p>
        <h2 style="font-size:18px;font-weight:600;margin:0 0 8px;">Viewing coming up</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 20px;">
          Hi ${name.split(' ')[0]}, ${roleCopy}
        </p>
        <div style="border:1px solid #27272a;background:#18181b;border-radius:14px;padding:16px;margin:0 0 20px;">
          <p style="font-size:15px;font-weight:700;margin:0 0 8px;color:#fff;">${viewing.listingTitle}</p>
          <p style="font-size:13px;color:#a1a1aa;margin:0 0 6px;">${viewing.address}</p>
          <p style="font-size:13px;color:#fff;margin:0;">${when}</p>
        </div>
        <a href="${dashboardLink}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          View booking
        </a>
        <p style="color:#71717a;font-size:12px;line-height:1.6;margin:20px 0 0;">
          Safety note: confirm the route before leaving, do not pay outside a verified agreement, and report suspicious behavior on Spacia.
        </p>
      </div>
    `,
  })
}

// Never put chat contents, bank details or identity numbers in notifications.
export async function notifyAccount(id: unknown, subject: string, text: string, path: string) {
  if (!process.env.RESEND_API_KEY) return
  try {
    const user = await User.findOne({ _id: id, is_active: true }).select('email')
    if (!user) return
    await deliver({
      from: `Spacia <${FROM()}>`, to: user.email, subject,
      html: `<div style="font:16px/1.6 Arial,sans-serif;max-width:530px;margin:auto">
        <h2>${esc(subject)}</h2><p>${esc(text)}</p>
        <a href="${esc(CLIENT_URL() + path)}">Open Spacia</a></div>`,
    })
  } catch {
    console.warn('[email] notification failed:', subject)
  }
}

export interface RoomEmail {
  id: string
  title: string
  rent: number
  minutes: number
  tour: boolean
}

export async function sendRoomAlert(email: string, code: string, rooms: RoomEmail[], token: string, key: string) {
  const base = esc(CLIENT_URL())
  const subject = rooms.length === 1 ? 'New room near ' + code : rooms.length + ' new listings near ' + code
  const cards = rooms.slice(0, 10).map(room => `
    <section style="padding:15px 0;border-top:1px solid #ddd">
      <strong>${esc(room.title)}</strong><br>
      NGN ${room.rent.toLocaleString('en-NG')}/year &middot; ${room.minutes} min walk &middot; Verified lister${room.tour ? ' &middot; 360&deg; tour' : ''}<br>
      <a href="${base}/listings/${room.id}">View listing</a>
    </section>`).join('')
  await deliver({
    from: `Spacia <${FROM()}>`, to: email, subject,
    html: `<div style="font:16px/1.55 Arial,sans-serif;max-width:540px;margin:auto">
      <b>Spacia</b><h2>${esc(subject)}</h2>${cards}
      <p><a href="${base}/dashboard/alerts">All matches and alert settings</a></p>
      <p style="font-size:13px">You requested room alerts for ${esc(code)}.
      <a href="${base}/unsubscribe#${token}">Unsubscribe from these emails</a></p></div>`,
  }, key)
}
