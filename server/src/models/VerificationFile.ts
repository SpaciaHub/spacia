import mongoose from 'mongoose'

// These files never enter the public gallery, CDN, image optimizer or AI analysis.
const schema = new mongoose.Schema({
  applicant: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  mime: { type: String, required: true },
  bytes: { type: Buffer, select: false, required: true },
}, { timestamps: true })

export default mongoose.model('VerificationFile', schema)
