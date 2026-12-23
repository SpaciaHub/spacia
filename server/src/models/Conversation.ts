import mongoose, { Schema, Document } from 'mongoose'
import { photoAreas, type PhotoArea } from '../utils/photoEvidence'

export interface IMessage {
  _id: mongoose.Types.ObjectId
  sender_id: mongoose.Types.ObjectId
  content: string
  created_at: Date
  photos?: string[]
  proof_request?: PhotoArea
  proof_reply_to?: string
  proof_result?: 'matched' | 'not_detected' | 'unavailable'
  proof_photo?: number
}

export interface IConversation extends Document {
  listing_id: mongoose.Types.ObjectId
  student_id: mongoose.Types.ObjectId
  landlord_id: mongoose.Types.ObjectId
  messages: IMessage[]
  pair?: string
  student_read_at?: Date
  landlord_read_at?: Date
  last_message_at: Date
}

const MessageSchema = new Schema<IMessage>({
  sender_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  created_at: { type: Date, default: Date.now },
  photos: { type: [String], default: undefined },
  proof_request: { type: String, enum: photoAreas },
  proof_reply_to: String,
  proof_result: { type: String, enum: ['matched', 'not_detected', 'unavailable'] },
  proof_photo: Number,
})

const ConversationSchema = new Schema<IConversation>({
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  student_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  landlord_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  messages: [MessageSchema],
  pair: { type: String, unique: true, sparse: true },
  student_read_at: Date,
  landlord_read_at: Date,
  last_message_at: { type: Date, default: Date.now },
}, { timestamps: true })

export default mongoose.model<IConversation>('Conversation', ConversationSchema)
