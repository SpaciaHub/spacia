import mongoose, { Schema, Document } from 'mongoose'

export interface IReport extends Document {
  reporter_id: mongoose.Types.ObjectId
  reported_user_id?: mongoose.Types.ObjectId
  reported_listing_id?: mongoose.Types.ObjectId
  conversation_id?: mongoose.Types.ObjectId
  message_id?: mongoose.Types.ObjectId
  photo_number?: number
  details?: string
  reason: 'scam' | 'misleading' | 'harassment' | 'fake_listing' | 'hidden_fee' | 'wrong_location' | 'already_rented' | 'unsafe_agent' | 'price_changed' | 'photos_dont_match' | 'other'
  evidence_url?: string
  notes?: string
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed'
  action_taken?: string
  reviewed_by?: mongoose.Types.ObjectId
}

const ReportSchema = new Schema<IReport>({
  reporter_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reported_user_id: { type: Schema.Types.ObjectId, ref: 'User' },
  reported_listing_id: { type: Schema.Types.ObjectId, ref: 'Listing' },
  conversation_id: { type: Schema.Types.ObjectId, ref: 'Conversation' },
  message_id: Schema.Types.ObjectId,
  photo_number: Number,
  details: String,
  reason: {
    type: String,
    enum: ['scam', 'misleading', 'harassment', 'fake_listing', 'hidden_fee', 'wrong_location', 'already_rented', 'unsafe_agent', 'price_changed', 'photos_dont_match', 'other'],
    required: true,
  },
  evidence_url: String,
  notes: String,
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'resolved', 'dismissed'],
    default: 'pending',
  },
  action_taken: String,
  reviewed_by: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

export default mongoose.model<IReport>('Report', ReportSchema)
