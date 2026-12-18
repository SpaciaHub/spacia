import { Response } from 'express'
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

export async function sendMessage(req: AuthRequest, res: Response) {
  try {
    const { content } = req.body
    if (typeof content !== 'string' || !content.trim() || content.length > 2000) return res.status(400).json({ message: 'Use between 1 and 2,000 characters.' })
    const userId = req.user!.id
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      $or: [{ student_id: userId }, { landlord_id: userId }],
    })
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' })

    const student = String(conversation.student_id) === userId
    const previous = conversation.messages[conversation.messages.length - 1]
    const now = new Date()
    conversation.messages.push({ sender_id: req.user!.id as any, content: content.trim(), created_at: now })
    conversation.last_message_at = now
    if (student) conversation.student_read_at = now
    else conversation.landlord_read_at = now
    await conversation.save()
    if (String(previous?.sender_id) !== userId) {
      void notifyAccount(student ? conversation.landlord_id : conversation.student_id,
        'New reply on Spacia', 'You have a new reply about a room.', '/messages')
    }

    await conversation.populate('listing_id', 'title photos price_per_year address')
    await conversation.populate('student_id', 'full_name avatar_url')
    await conversation.populate('landlord_id', 'full_name avatar_url verification_status')
    res.json(conversation)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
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
