import mongoose, { Schema, Document } from 'mongoose'

export interface IUser extends Document {
  full_name: string
  email: string
  phone: string
  password: string
  session_version: number
  role: 'student' | 'landlord' | 'agent' | 'admin'
  avatar_url?: string
  university?: string
  level?: string
  student_id?: string
  business_name?: string
  nin?: string
  cac_number?: string
  verification_docs?: string[]
  verification_note?: string
  verification_method?: 'in_person' | 'automated'
  verification_id_checked?: boolean
  verification_authority_checked?: boolean
  verification_consent_at?: Date
  verification_reviewed_at?: Date
  verification_reviewed_by?: mongoose.Types.ObjectId
  email_verified: boolean
  email_verification_token?: string
  email_verification_expires?: Date
  password_reset_token?: string
  password_reset_expires?: Date
  saved_listings: mongoose.Types.ObjectId[]
  verification_status: 'unverified' | 'pending' | 'verified' | 'suspended'
  universities?: string[]
  is_active: boolean
  created_at: Date
  // Payout (landlords/agents) — where Spacia sends released deposits via Paystack Transfers
  bank_code?: string
  bank_name?: string
  bank_account_number?: string
  bank_account_name?: string
  payout_recipient_code?: string
}

const UserSchema = new Schema<IUser>({
  full_name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  session_version: { type: Number, default: 0 },
  role: { type: String, enum: ['student', 'landlord', 'agent', 'admin'], required: true },
  avatar_url: String,
  university: String,
  level: String,
  student_id: String,
  business_name: String,
  nin: String,
  cac_number: String,
  verification_docs: [String],
  verification_note: String,
  verification_method: { type: String, enum: ['in_person', 'automated'] },
  verification_id_checked: Boolean,
  verification_authority_checked: Boolean,
  verification_consent_at: Date,
  verification_reviewed_at: Date,
  verification_reviewed_by: { type: Schema.Types.ObjectId, ref: 'User' },
  email_verified: { type: Boolean, default: false },
  email_verification_token: String,
  email_verification_expires: Date,
  password_reset_token: String,
  password_reset_expires: Date,
  saved_listings: [{ type: Schema.Types.ObjectId, ref: 'Listing' }],
  verification_status: {
    type: String,
    enum: ['unverified', 'pending', 'verified', 'suspended'],
    default: 'unverified',
  },
  universities: [String],
  is_active: { type: Boolean, default: true },
  bank_code: String,
  bank_name: String,
  bank_account_number: String,
  bank_account_name: String,
  payout_recipient_code: String,
}, { timestamps: true })

export default mongoose.model<IUser>('User', UserSchema)
