import mongoose, { Schema, Document } from 'mongoose'

export type ReservationStatus =
  | 'pending'   // student clicked Secure, deposit not yet paid
  | 'held'      // deposit paid, a room slot is reserved for this student
  | 'released'  // student confirmed move-in, deposit released to the landlord (minus fee)
  | 'refunded'  // deposit returned to the student (fake listing / no-show / lost the race)
  | 'refunding' // room released, refund has not been confirmed
  | 'cancelled' // abandoned before payment
  | 'processing' // internal: a payment/refund/release is being applied right now

export interface IReservation extends Document {
  listing_id: mongoose.Types.ObjectId
  student_id: mongoose.Types.ObjectId
  landlord_id: mongoose.Types.ObjectId
  reference: string
  deposit_amount: number   // naira — credited toward the student's rent
  platform_fee: number     // naira — Spacia's cut, taken from the landlord side on release
  landlord_amount: number  // naira — what the landlord nets from the deposit on release
  status: ReservationStatus
  expires_at: Date         // when the unpaid hold lapses (display/cleanup only)
  payout_status: 'none' | 'pending' | 'processing' | 'paid' | 'failed' // landlord payout state on release
  payout_reference?: string // Paystack transfer reference
  payout_recipient?: string
  reconcile_at?: Date
  settlement_version?: number
  refund_status: 'none' | 'processing' | 'done' | 'failed' // deposit refund state
  refund_reference?: string
}

const ReservationSchema = new Schema<IReservation>({
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  student_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  landlord_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reference: { type: String, required: true, unique: true },
  deposit_amount: { type: Number, required: true },
  platform_fee: { type: Number, default: 0 },
  landlord_amount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'held', 'released', 'refunding', 'refunded', 'cancelled', 'processing'],
    default: 'pending',
  },
  expires_at: { type: Date, required: true },
  payout_status: { type: String, enum: ['none', 'pending', 'processing', 'paid', 'failed'], default: 'none' },
  payout_reference: String,
  payout_recipient: { type: String, select: false },
  reconcile_at: { type: Date, index: true },
  settlement_version: Number,
  refund_status: { type: String, enum: ['none', 'processing', 'done', 'failed'], default: 'none' },
  refund_reference: String,
}, { timestamps: true })

ReservationSchema.index({ student_id: 1, createdAt: -1 })
ReservationSchema.index({ listing_id: 1, status: 1 })

export default mongoose.model<IReservation>('Reservation', ReservationSchema)
