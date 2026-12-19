import mongoose, { Schema } from 'mongoose'

const schema = new Schema({
  student: { type: Schema.Types.ObjectId, required: true },
  interest: { type: Schema.Types.ObjectId, required: true },
  listing: { type: Schema.Types.ObjectId, required: true },
  code: { type: String, required: true },
  read: { type: Boolean, default: false },
  due: Date,
  failures: { type: Number, default: 0 },
  emailed: Date,
}, { timestamps: true })
schema.index({ student: 1, listing: 1 }, { unique: true })
schema.index({ student: 1, read: 1, createdAt: -1 })
schema.index({ due: 1 }, { sparse: true })
schema.index({ interest: 1, due: 1 })

export default mongoose.model('RoomAlert', schema)
