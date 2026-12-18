import mongoose from 'mongoose'

// Separate from revenue. One pilot slot, even if the listing is later deleted.
const schema = new mongoose.Schema({
  _id: String,
  listing_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Listing' },
  landlord_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
  approved_by: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
}, { timestamps: true })

export const FIRST_LISTING = 'first-agent-listing'
export default mongoose.model('PilotWaiver', schema)
