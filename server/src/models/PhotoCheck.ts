import mongoose, { Schema } from 'mongoose'

// Server-only staging for ordinary upload batches. Saved listings keep their
// own evidence, so expiry here cannot change a published assessment.
const schema = new Schema({
  owner: { type: Schema.Types.ObjectId, required: true },
  url: { type: String, required: true },
  detected: { type: [String], required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
})
schema.index({ owner: 1, url: 1 }, { unique: true })
export default mongoose.model('PhotoCheck', schema)
