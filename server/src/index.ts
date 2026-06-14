import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { connectDB } from './config/db'
import authRoutes from './routes/auth.routes'
import listingsRoutes from './routes/listings.routes'
import messagesRoutes from './routes/messages.routes'
import adminRoutes from './routes/admin.routes'
import uploadRoutes from './routes/upload.routes'
import verificationRoutes from './routes/verification.routes'
import reviewsRoutes from './routes/reviews.routes'
import savedRoutes from './routes/saved.routes'
import paymentsRoutes from './routes/payments.routes'
import viewingsRoutes from './routes/viewings.routes'
import reportsRoutes from './routes/reports.routes'
import copilotRoutes from './routes/copilot.routes'
import listersRoutes from './routes/listers.routes'
import reservationsRoutes from './routes/reservations.routes'
import payoutRoutes from './routes/payout.routes'
import { startViewingReminderWorker } from './services/viewing-reminders.service'
import { startListingReminderWorker } from './services/listing-reminders.service'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

const DEFAULT_CLIENT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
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

    if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(hostname)) {
      callback(null, true)
      return
    }
    callback(new Error('Not allowed by CORS'))
  },
}))
app.use(express.json())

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

app.get('/api/health', (_, res) => res.json({ status: 'ok' }))

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
    startViewingReminderWorker()
    startListingReminderWorker()
  })
})
