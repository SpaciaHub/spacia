import 'dotenv/config'
import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import { emailConfigIssues } from './services/email.service'
import { connectDB } from './config/db'
import { stripMongoOperators } from './middleware/sanitize'
import alertRoutes from './routes/alerts.routes'
import { startRoomAlerts } from './services/room-alerts'
import schoolRoutes from './routes/schools.routes'
import authRoutes from './routes/auth.routes'
import listingsRoutes from './routes/listings.routes'
import messagesRoutes from './routes/messages.routes'
import adminRoutes from './routes/admin.routes'
import uploadRoutes from './routes/upload.routes'
import verificationRoutes from './routes/verification.routes'
import reviewsRoutes from './routes/reviews.routes'
import savedRoutes from './routes/saved.routes'
import paymentsRoutes from './routes/payments.routes'
import { startPaymentWorker } from './controllers/payments.controller'
import viewingsRoutes from './routes/viewings.routes'
import reportsRoutes from './routes/reports.routes'
import copilotRoutes from './routes/copilot.routes'
import listersRoutes from './routes/listers.routes'
import reservationsRoutes from './routes/reservations.routes'
import payoutRoutes from './routes/payout.routes'
import { startViewingReminderWorker } from './services/viewing-reminders.service'
import { startListingReminderWorker } from './services/listing-reminders.service'

// Without these the API starts but core features fail with a bare "Server error"
// (e.g. no JWT_SECRET: signup saves the user, then issuing the login token throws).
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL', 'PAYSTACK_SECRET_KEY', 'RESEND_API_KEY']
const missingEnv = REQUIRED_ENV.filter((name) => !process.env[name])
if (missingEnv.length) {
  console.error(`[config] Missing environment variables: ${missingEnv.join(', ')}`)
}
if (!process.env.JWT_SECRET) {
  throw new Error('[config] JWT_SECRET is required before starting the API')
}

const app = express()
const PORT = process.env.PORT || 5000

// Render (and most hosts) sit behind one proxy; needed for correct client IPs in rate limiting.
app.set('trust proxy', 1)

const DEFAULT_CLIENT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'https://spacia.life',
  'https://www.spacia.life',
  'https://spacia-phi.vercel.app',
]

const allowedOrigins = [
  ...DEFAULT_CLIENT_ORIGINS,
  ...(process.env.CLIENT_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean),
]

app.use(cors({
  origin(origin, callback) {
    let hostname = ''
    try {
      hostname = origin ? new URL(origin).hostname : ''
    } catch {}

    // Vercel preview deployments of this project only (spacia-*.vercel.app).
    if (!origin || allowedOrigins.includes(origin) || /^spacia[a-z0-9-]*\.vercel\.app$/.test(hostname)) {
      callback(null, true)
      return
    }
    callback(null, false)
  },
}))

// Keep the raw body so the Paystack webhook signature can be checked against the exact bytes sent.
// 5mb leaves room for the base64 selfie sent to identity verification.
app.use(express.json({
  limit: '5mb',
  verify: (req, _res, buf) => { (req as any).rawBody = buf },
}))
app.use(stripMongoOperators)

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false })
const sensitiveLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false })

app.use('/api/auth/login', authLimiter)
app.use('/api/auth/signup', authLimiter)
app.use('/api/auth/forgot-password', sensitiveLimiter)
app.use('/api/auth/resend-verification', sensitiveLimiter)
app.use('/api/auth/reset-password', authLimiter)
app.use('/api/verification/submit', sensitiveLimiter)
app.use('/api/verification/in-person', sensitiveLimiter)

app.use('/api/payments/initialize', authLimiter)
app.use('/api/payout', authLimiter)
app.use('/api/upload', authLimiter)
app.use('/api/conversations', rateLimit({
  windowMs: 60_000, limit: 30, skip: req => req.method !== 'POST',
}))
app.use('/api/alerts', alertRoutes)
app.use('/api/schools', schoolRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/listings', listingsRoutes)
app.use('/api/conversations', messagesRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/verification', verificationRoutes)
app.use('/api/listings/:id/reviews', reviewsRoutes)
app.use('/api/saved', savedRoutes)
app.use('/api/payments', paymentsRoutes)
app.use('/api/viewings', viewingsRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api/copilot', copilotRoutes)
app.use('/api/listers', listersRoutes)
app.use('/api/reservations', reservationsRoutes)
app.use('/api/payout', payoutRoutes)

app.get('/api/health', (_, res) => {
  const db = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  const email = emailConfigIssues().length === 0
  const photos = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].every(key => process.env[key]?.trim())
  res.status(db === 'connected' ? 200 : 503).json({
    status: db === 'connected' ? 'ok' : 'degraded', db, release: process.env.RENDER_GIT_COMMIT?.slice(0, 12),
    configured: { email, photos },
  })
})

app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Not found' })
})

// Always answer with JSON, including for malformed bodies and oversized payloads.
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.name === 'CastError' || err?.name === 'ValidationError') return res.status(400).json({ message: 'Check your details and try again.' })
  const status = Number(err?.status || err?.statusCode) || 500
  if (status >= 500) console.error('[error]', _req.method, err?.name, err?.code)
  res.status(status).json({ message: status >= 500 ? 'Server error' : err?.message || 'Bad request' })
})

// Start listening straight away so the host sees a live service and /api/health can report
// the database state, instead of the process hanging or crashing silently while Mongo is unreachable.
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  connectDB().then(() => {
    startViewingReminderWorker()
    startListingReminderWorker()
    startRoomAlerts()
    startPaymentWorker()
  })
})
