import mongoose, { Schema, Document } from 'mongoose'

export interface IListing extends Document {
  updatedAt: Date
  landlord_id: mongoose.Types.ObjectId
  title: string
  property_type: 'single_room' | 'self_contain' | 'mini_flat' | 'flat' | 'shared_room'
  address: string
  nearest_university: string
  nearest_gate?: string
  transport_cost?: number
  route_note?: string
  distance_minutes: number
  location?: { lat: number; lng: number } | null
  price_per_year: number
  agency_fee: number
  agreement_fee: number
  caution_fee: number
  service_charge: number
  other_fees: number
  total_move_in_cost: number
  lister_type: 'direct_owner' | 'landlord' | 'agent'
  availability_date: Date
  min_stay_months: number
  rooms_available: number
  bathroom_type: 'shared' | 'private'
  furnishing: 'furnished' | 'semi_furnished' | 'unfurnished'
  gender_policy: 'mixed' | 'female_only' | 'male_only'
  utilities: string[]
  amenities: string[]
  house_rules?: string
  room_proof?: {
    bedroom: boolean
    bathroom: boolean
    kitchen: boolean
    entrance: boolean
    water_source: boolean
    meter: boolean
  }
  photos: string[]
  has_360_tour: boolean
  tour_photos?: string[]
  tour_url?: string
  video_url?: string
  status: 'active' | 'pending' | 'rented' | 'expired' | 'flagged'
  views: number
  inquiries: number
  availability_confirmed_at?: Date
  published_at?: Date
  alerts_processed?: boolean
  reconfirm_reminder_sent_at?: Date
  proof_verified: boolean
  visited_by_spacia: boolean
  pilot_status?: 'requested' | 'approved' | 'declined'
  is_demo: boolean
  suspicious: boolean
  ai_proof?: {
    score: number
    status: 'not_run' | 'pass' | 'review' | 'fail'
    provider: 'openai' | 'heuristic'
    evidence?: { photo: number; detected: string[] }[]
    detected: string[]
    missing: string[]
    matched_amenities: string[]
    unverified_amenities: string[]
    warnings: string[]
    summary: string
    analyzed_at: Date
  }
}

const ListingSchema = new Schema<IListing>({
  landlord_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  property_type: {
    type: String,
    enum: ['single_room', 'self_contain', 'mini_flat', 'flat', 'shared_room'],
    required: true,
  },
  address: { type: String, required: true },
  nearest_university: { type: String, required: true },
  nearest_gate: String,
  transport_cost: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  route_note: String,
  // The exact spot the lister pinned on the map. Optional: listings without one show an approximate pin.
  // Bounds keep pins inside Nigeria.
  location: {
    type: new Schema({
      lat: { type: Number, required: true, min: 4, max: 14 },
      lng: { type: Number, required: true, min: 2.5, max: 15 },
    }, { _id: false }),
    default: undefined,
  },
  distance_minutes: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  price_per_year: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  agency_fee: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  agreement_fee: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  caution_fee: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  service_charge: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  other_fees: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  total_move_in_cost: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  lister_type: {
    type: String,
    enum: ['direct_owner', 'landlord', 'agent'],
    default: 'agent',
  },
  availability_date: { type: Date, required: true },
  min_stay_months: { type: Number, default: 6 },
  rooms_available: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  bathroom_type: { type: String, enum: ['shared', 'private'], required: true },
  furnishing: { type: String, enum: ['furnished', 'semi_furnished', 'unfurnished'], required: true },
  gender_policy: { type: String, enum: ['mixed', 'female_only', 'male_only'], default: 'mixed' },
  utilities: [String],
  amenities: [String],
  house_rules: String,
  room_proof: {
    bedroom: { type: Boolean, default: false },
    bathroom: { type: Boolean, default: false },
    kitchen: { type: Boolean, default: false },
    entrance: { type: Boolean, default: false },
    water_source: { type: Boolean, default: false },
    meter: { type: Boolean, default: false },
  },
  photos: [String],
  has_360_tour: { type: Boolean, default: false },
  tour_photos: [String],
  tour_url: String,
  video_url: String,
  status: {
    type: String,
    enum: ['active', 'pending', 'rented', 'expired', 'flagged'],
    default: 'active',
  },
  views: { type: Number, default: 0 },
  inquiries: { type: Number, default: 0 },
  availability_confirmed_at: { type: Date, default: Date.now },
  published_at: Date,
  alerts_processed: Boolean,
  reconfirm_reminder_sent_at: Date,
  proof_verified: { type: Boolean, default: false },
  visited_by_spacia: { type: Boolean, default: false },
  pilot_status: { type: String, enum: ['requested', 'approved', 'declined'] },
  is_demo: { type: Boolean, default: false },
  suspicious: { type: Boolean, default: false },
  ai_proof: {
    score: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['not_run', 'pass', 'review', 'fail'],
      default: 'not_run',
    },
    provider: {
      type: String,
      enum: ['openai', 'heuristic'],
      default: 'heuristic',
    },
    evidence: [{ _id: false, photo: Number, detected: [String] }],
    detected: [String],
    missing: [String],
    matched_amenities: [String],
    unverified_amenities: [String],
    warnings: [String],
    summary: String,
    analyzed_at: Date,
  },
}, { timestamps: true })

ListingSchema.index({ nearest_university: 1, status: 1 })
ListingSchema.index({ published_at: 1 }, { partialFilterExpression: { alerts_processed: false } })
ListingSchema.index({ price_per_year: 1 })
ListingSchema.index({ total_move_in_cost: 1 })
ListingSchema.index({ distance_minutes: 1 })
ListingSchema.index({ lister_type: 1 })
ListingSchema.index({ availability_confirmed_at: -1 })

ListingSchema.pre('save', function (next) {
  this.total_move_in_cost =
    (this.price_per_year || 0) +
    (this.agency_fee || 0) +
    (this.agreement_fee || 0) +
    (this.caution_fee || 0) +
    (this.service_charge || 0) +
    (this.other_fees || 0)
  next()
})

export default mongoose.model<IListing>('Listing', ListingSchema)
