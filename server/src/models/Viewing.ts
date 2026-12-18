import mongoose, { Schema, Document } from 'mongoose'

export interface IViewing extends Document {
  listing_id: mongoose.Types.ObjectId
  student_id: mongoose.Types.ObjectId
  landlord_id: mongoose.Types.ObjectId
  requested_date: Date
  active_pair?: string
  message?: string
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled'
  reminder_24h_sent: boolean
  reminder_2h_sent: boolean
}

const ViewingSchema = new Schema<IViewing>({
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  student_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  landlord_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  requested_date: { type: Date, required: true },
  active_pair: { type: String, unique: true, sparse: true, select: false },
  message: String,
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'declined', 'cancelled'],
    default: 'pending',
  },
  reminder_24h_sent: { type: Boolean, default: false },
  reminder_2h_sent: { type: Boolean, default: false },
}, { timestamps: true })

export default mongoose.model<IViewing>('Viewing', ViewingSchema)
