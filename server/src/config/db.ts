import mongoose from 'mongoose'

const RETRY_MS = 10_000

// Connects to MongoDB, retrying until it succeeds. Each failure is logged with the reason,
// so a blocked Atlas IP allowlist or a bad MONGO_URI shows up clearly in the host's logs.
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('[db] MONGO_URI is not set. The API will answer but every database call will fail.')
    return new Promise(() => {})
  }

  for (;;) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000 })
      console.log('MongoDB connected')
      return
    } catch (err: any) {
      console.error(`[db] Could not connect to MongoDB (${err?.name}: ${err?.message}). Retrying in ${RETRY_MS / 1000}s.`)
      if (err?.name === 'MongooseServerSelectionError') {
        console.error('[db] If this is MongoDB Atlas, check Network Access allows this host (Render free has no fixed IP: allow 0.0.0.0/0).')
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
    }
  }
}
