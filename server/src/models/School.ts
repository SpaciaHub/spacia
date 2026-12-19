import mongoose, { Schema } from 'mongoose'

// A request becomes a directory entry in place, so concurrent decisions cannot publish it twice.
const schoolSchema = new Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  city: { type: String, required: true },
  country: { type: String, default: 'NG' },
  code: { type: String, unique: true, sparse: true },
  kind: String,
  status: { type: String, enum: ['pending', 'approved', 'dismissed'], default: 'pending' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

const interestSchema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  frequency: { type: String, enum: ['off', 'instant', 'weekly'], default: 'off' },
  maxRent: { type: Number, default: 0 },
  roomType: { type: String, default: '' },
  emailSince: Date,
  unsubscribeToken: String,
  mailLease: Date,
  code: { type: String, required: true },
}, { timestamps: true })
interestSchema.index({ code: 1, student: 1 }, { unique: true })

export const School = mongoose.model('School', schoolSchema)
export const SchoolInterest = mongoose.model('SchoolInterest', interestSchema)
