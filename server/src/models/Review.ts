import mongoose, { Schema, Document } from 'mongoose'

export interface IReview extends Document {
  listing_id: mongoose.Types.ObjectId
  landlord_id: mongoose.Types.ObjectId
  student_id: mongoose.Types.ObjectId
  rating: number
  accuracy_rating: number
  responsiveness_rating: number
  value_rating: number
  safety_rating: number
  comment: string
}

const ReviewSchema = new Schema<IReview>({
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  landlord_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  student_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  accuracy_rating: { type: Number, required: true, min: 1, max: 5 },
  responsiveness_rating: { type: Number, required: true, min: 1, max: 5 },
  value_rating: { type: Number, required: true, min: 1, max: 5 },
  safety_rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
}, { timestamps: true })

export default mongoose.model<IReview>('Review', ReviewSchema)
