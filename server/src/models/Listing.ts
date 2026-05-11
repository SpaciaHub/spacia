import mongoose, { Schema, Document } from 'mongoose'

export interface IListing extends Document {
  landlord_id: mongoose.Types.ObjectId
  title: string
  property_type: 'single_room' | 'self_contain' | 'mini_flat' | 'flat' | 'shared_room'
  address: string
  nearest_university: string
  distance_minutes: number
  price_per_year: number
  availability_date: Date
  min_stay_months: number
  rooms_available: number
  bathroom_type: 'shared' | 'private'
  furnishing: 'furnished' | 'semi_furnished' | 'unfurnished'
  gender_policy: 'mixed' | 'female_only' | 'male_only'
  utilities: string[]
  amenities: string[]
  house_rules?: string
  photos: string[]
  has_360_tour: boolean
  tour_photos?: string[]
  tour_url?: string
  video_url?: string
  status: 'active' | 'pending' | 'rented' | 'expired' | 'flagged'
  views: number
  inquiries: number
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
  distance_minutes: { type: Number, required: true },
  price_per_year: { type: Number, required: true },
  availability_date: { type: Date, required: true },
  min_stay_months: { type: Number, default: 6 },
  rooms_available: { type: Number, required: true },
  bathroom_type: { type: String, enum: ['shared', 'private'], required: true },
  furnishing: { type: String, enum: ['furnished', 'semi_furnished', 'unfurnished'], required: true },
  gender_policy: { type: String, enum: ['mixed', 'female_only', 'male_only'], default: 'mixed' },
  utilities: [String],
  amenities: [String],
  house_rules: String,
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
}, { timestamps: true })

ListingSchema.index({ nearest_university: 1, status: 1 })
ListingSchema.index({ price_per_year: 1 })
ListingSchema.index({ distance_minutes: 1 })

export default mongoose.model<IListing>('Listing', ListingSchema)
