import { Response } from 'express'
import { randomUUID } from 'crypto'
import { Types } from 'mongoose'
import Report from '../models/Report'
import { photoAreas, type PhotoArea } from '../utils/photoEvidence'
import { checkChatProof } from '../services/ai-proof.service'
import { normalizeChatPhoto, storeChatPhoto, discardChatPhotos, readChatPhoto } from '../services/chat-photos'
import { notifyAccount } from '../services/email.service'
import Conversation from '../models/Conversation'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'
import { AuthRequest } from '../middleware/auth'

export async function getConversations(req: AuthRequest, res: Response) {
  try {
    const userId = req.user!.id
    const conversations = await Conversation.find({
      $or: [{ student_id: userId }, { landlord_id: userId }],
    })
      .populate('listing_id', 'title photos price_per_year')
      .populate('student_id', 'full_name avatar_url')
      .populate('landlord_id', 'full_name avatar_url')
      .sort({ last_message_at: -1 })

    res.json(conversations)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getConversation(req: AuthRequest, res: Response) {
  try {
    const userId = req.user!.id
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      $or: [{ student_id: userId }, { landlord_id: userId }],
    })
      .populate('listing_id', 'title photos price_per_year address')
      .populate('student_id', 'full_name avatar_url')
      .populate('landlord_id', 'full_name avatar_url verification_status')

    if (!conversation) return res.status(404).json({ message: 'Conversation not found' })
    res.json(conversation)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function startConversation(req: AuthRequest, res: Response) {
  try {
    const { listing_id, content, message } = req.body
    const text = content || message
    if (req.user!.role !== 'student') return res.status(403).json({ message: 'Only students can start an inquiry.' })
    const student_id = req.user!.id
    if (typeof text !== 'string' || !text.trim() || text.length > 2000) return res.status(400).json({ message: 'Use between 1 and 2,000 characters.' })

    const listing = await Listing.findOne({ _id: listing_id, is_demo: { $ne: true }, ...await publicListings() })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    if (String(listing.landlord_id) === student_id) {
      return res.status(400).json({ message: 'You cannot message your own listing' })
    }

    const now = new Date()
    const pair = listing.id + ':' + student_id
    const filter = { listing_id, student_id, landlord_id: listing.landlord_id }
    const update = {
      $set: { pair, last_message_at: now, student_read_at: now },
      $push: { messages: { sender_id: student_id, content: text.trim(), created_at: now } },
    }
    let conversation
    try {
      conversation = await Conversation.findOneAndUpdate(filter, update, { upsert: true, new: true })
    } catch (err: any) {
      if (err.code !== 11000) throw err
      conversation = await Conversation.findOneAndUpdate({ ...filter, pair }, update, { new: true })
    }
    if (!conversation) return res.status(409).json({ message: 'Please refresh the conversation.' })
    if (conversation.messages.length === 1) {
      await Listing.findByIdAndUpdate(listing_id, { $inc: { inquiries: 1 } }, { timestamps: false })
      void notifyAccount(listing.landlord_id, 'New room inquiry', `A student asked about ${listing.title}.`, '/messages')
    }

    await conversation.populate('listing_id', 'title photos price_per_year address')
    await conversation.populate('student_id', 'full_name avatar_url')
    await conversation.populate('landlord_id', 'full_name avatar_url verification_status')
    res.status(201).json(conversation)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

function participant(req: AuthRequest) {
  return { _id: req.params.id, $or: [{ student_id: req.user!.id }, { landlord_id: req.user!.id }] }
}

const proofLabels: Record<PhotoArea, string> = {
  bedroom: 'Bedroom', bathroom: 'Bathroom', kitchen: 'Kitchen', entrance: 'Compound / entrance',
  water_source: 'Water source', meter: 'Meter / power',
}

export async function sendMessage(req: AuthRequest, res: Response) {
  const conversation = await Conversation.findOne(participant(req))
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' })
  const userId = req.user!.id
  const student = String(conversation.student_id) === userId
  const files = (req.files ?? []) as Express.Multer.File[]
  const { content = '', proof_request: requested, proof_reply_to: replyId } = req.body ?? {}
  if (typeof content !== 'string' || content.length > 2000 || (!content.trim() && !files.length && !requested)) {
    return res.status(400).json({ message: 'Add text or photos. Messages can have up to 2,000 characters.' })
  }
  const answered = new Set(conversation.messages.map(m => m.proof_reply_to).filter(Boolean))
  if (requested !== undefined) {
    if (!student || req.user!.role !== 'student') return res.status(403).json({ message: 'Only students can request proof.' })
    if (!photoAreas.includes(requested) || files.length || replyId !== undefined) {
      return res.status(400).json({ message: 'Choose one proof category without attachments.' })
    }
    if (conversation.messages.some(m => m.proof_request === requested && !answered.has(String(m._id)))) {
      return res.status(409).json({ message: 'Already waiting for this photo.' })
    }
  }
  let area: PhotoArea | undefined
  if (replyId !== undefined) {
    if (student || !['agent', 'landlord'].includes(req.user!.role)) return res.status(403).json({ message: 'Only the lister can reply with proof.' })
    const original = conversation.messages.find(m => String(m._id) === replyId)
    if (!files.length || !original?.proof_request || !original.sender_id.equals(conversation.student_id)) {
      return res.status(400).json({ message: 'Select an existing request and attach a photo.' })
    }
    if (answered.has(replyId)) return res.status(409).json({ message: 'This request has already been answered.' })
    area = original.proof_request
  }

  const images: Buffer[] = []
  try {
    for (const file of files) images.push(await normalizeChatPhoto(file))
  } catch {
    return res.status(400).json({ message: 'Please choose valid JPEG, PNG or WebP photos.' })
  }

  const ids = images.map(() => randomUUID())
  const uploads = await Promise.allSettled(images.map((image, index) => storeChatPhoto(ids[index], image)))
  if (uploads.some(upload => upload.status === 'rejected')) {
    await discardChatPhotos(ids)
    return res.status(503).json({ message: 'Photo upload failed. Please try again.' })
  }
  const result = area ? await checkChatProof(images, area) : undefined
  const now = new Date()
  const previous = conversation.messages[conversation.messages.length - 1]
  const summary = requested ? 'Photo requested: ' + proofLabels[requested as PhotoArea]
    : area ? 'Photo proof: ' + proofLabels[area]
    : ids.length === 1 ? 'Photo' : ids.length + ' photos'
  const message = {
    _id: new Types.ObjectId(), sender_id: userId, created_at: now,
    content: content.trim() || summary,
    ...(ids.length ? { photos: ids } : {}),
    ...(requested ? { proof_request: requested } : {}),
    ...(area ? { proof_reply_to: replyId, ...result } : {}),
  }
  // Guard against concurrent replies and never replace the whole thread on send.
  const filter = {
    ...participant(req),
    ...(area ? { 'messages.proof_reply_to': { $ne: replyId } } : {}),
    ...(requested ? { last_message_at: conversation.last_message_at } : {}),
  }
  const updated = await Conversation.findOneAndUpdate(filter, {
    $push: { messages: message },
    $max: { last_message_at: now, [student ? 'student_read_at' : 'landlord_read_at']: now },
  }, { new: true, runValidators: true }).catch(async err => {
    // A lost acknowledgement is ambiguous. Never delete a committed attachment.
    if (ids.length && !await Conversation.exists({ _id: conversation._id, 'messages._id': message._id })) {
      await discardChatPhotos(ids)
    }
    throw err
  })
  if (!updated) {
    await discardChatPhotos(ids)
    return res.status(409).json({ message: 'The conversation changed. Refresh before replying.' })
  }
  if (String(previous?.sender_id) !== userId) {
    void notifyAccount(student ? updated.landlord_id : updated.student_id,
      'New reply on Spacia', 'You have a new reply about a room.', '/messages')
  }
  await updated.populate('listing_id', 'title photos price_per_year address')
  await updated.populate('student_id', 'full_name avatar_url')
  await updated.populate('landlord_id', 'full_name avatar_url verification_status')
  res.json(updated)
}

export async function getPhoto(req: AuthRequest, res: Response) {
  const photo = String(req.params.photo)
  if (!await Conversation.exists({ ...participant(req), 'messages.photos': photo })) {
    return res.status(404).json({ message: 'Photo not found' })
  }
  try {
    const image = await readChatPhoto(photo, req.query.preview === '1')
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }).type('image/jpeg').send(image)
  } catch {
    res.status(503).json({ message: 'Photo temporarily unavailable.' })
  }
}

export async function reportPhoto(req: AuthRequest, res: Response) {
  const photo = String(req.params.photo)
  const thread = await Conversation.findOne({ ...participant(req), 'messages.photos': photo })
  const message = thread?.messages.find(item => item.photos?.includes(photo))
  if (!thread || !message || String(message.sender_id) === req.user!.id) {
    return res.status(404).json({ message: 'Photo not found' })
  }
  const { reason, details = '' } = req.body ?? {}
  if (!['misleading', 'harassment', 'other'].includes(reason) || typeof details !== 'string' || details.length > 500) {
    return res.status(400).json({ message: 'Choose a reason and keep the note under 500 characters.' })
  }
  const target = {
    reporter_id: req.user!.id, conversation_id: thread._id, message_id: message._id,
    photo_number: message.photos!.indexOf(photo) + 1,
  }
  await Report.updateOne(target, { $setOnInsert: {
    ...target, reported_user_id: message.sender_id, reason, details: details.trim(),
  } }, { upsert: true })
  res.status(201).json({ message: 'Photo reported to Spacia.' })
}

export async function markRead(req: AuthRequest, res: Response) {
  const userId = req.user!.id
  const readAt = new Date(req.body.last_message_at)
  if (!Number.isFinite(readAt.getTime())) return res.status(400).json({ message: 'Invalid timestamp.' })
  const conversation = await Conversation.findOne({
    _id: req.params.id, $or: [{ student_id: userId }, { landlord_id: userId }],
  }).select('student_id last_message_at')
  if (!conversation) return res.status(404).json({ message: 'Conversation unavailable.' })
  const field = String(conversation.student_id) === userId ? 'student_read_at' : 'landlord_read_at'
  const seen = new Date(Math.min(readAt.getTime(), conversation.last_message_at.getTime()))
  await Conversation.updateOne({ _id: conversation._id }, { $max: { [field]: seen } }, { timestamps: false })
  res.json({ [field]: seen })
}
