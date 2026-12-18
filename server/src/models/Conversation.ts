import mongoose, { Schema, Document } from 'mongoose'

export interface IMessage {
  sender_id: mongoose.Types.ObjectId
  content: string
  created_at: Date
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
