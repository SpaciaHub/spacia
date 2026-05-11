import mongoose, { Schema, Document } from 'mongoose'

export interface IPayment extends Document {
  listing_id: mongoose.Types.ObjectId
  user_id: mongoose.Types.ObjectId
  reference: string
  amount: number
  status: 'pending' | 'success' | 'failed'
}

const PaymentSchema = new Schema<IPayment>({
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reference: { type: String, required: true, unique: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
}, { timestamps: true })

export default mongoose.model<IPayment>('Payment', PaymentSchema)
