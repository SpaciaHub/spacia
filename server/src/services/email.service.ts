import { Resend } from 'resend'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY)
}

const FROM = () => process.env.EMAIL_FROM || 'onboarding@resend.dev'
const CLIENT_URL = () => process.env.CLIENT_URL || 'http://localhost:3001'

export async function sendVerificationEmail(email: string, name: string, token: string) {
  const link = `${CLIENT_URL()}/verify-email?token=${token}`

  await getResend().emails.send({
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
  const link = `${CLIENT_URL()}/reset-password?token=${token}`
  await getResend().emails.send({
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

export async function sendWelcomeEmail(email: string, name: string) {
  await getResend().emails.send({
    from: `Spacia <${FROM()}>`,
    to: email,
    subject: 'Welcome to Spacia!',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fff;border-radius:16px;">
        <h1 style="font-size:24px;font-weight:700;color:#818cf8;margin:0 0 8px;">Spacia</h1>
        <h2 style="font-size:18px;font-weight:600;margin:24px 0 8px;">You're in, ${name.split(' ')[0]}! 🎉</h2>
        <p style="color:#a1a1aa;font-size:14px;margin:0 0 24px;">
          Your email is verified. Start browsing student accommodation near your university.
        </p>
        <a href="${CLIENT_URL()}/listings" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:14px;font-weight:600;">
          Browse listings
        </a>
      </div>
    `,
  })
}
