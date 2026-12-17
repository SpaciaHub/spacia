import { Response } from 'express'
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
    const student_id = req.user!.id
    if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ message: 'Message is empty' })

    const listing = await Listing.findOne({ _id: listing_id, ...await publicListings() })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    if (String(listing.landlord_id) === student_id) {
      return res.status(400).json({ message: 'You cannot message your own listing' })
    }

    let conversation = await Conversation.findOne({ listing_id, student_id })

    if (!conversation) {
      conversation = await Conversation.create({
        listing_id,
        student_id,
        landlord_id: listing.landlord_id,
        messages: [{ sender_id: student_id, content: text }],
        last_message_at: new Date(),
      })
      await Listing.findByIdAndUpdate(listing_id, { $inc: { inquiries: 1 } })
    } else {
      conversation.messages.push({ sender_id: student_id as any, content: text, created_at: new Date() })
      conversation.last_message_at = new Date()
      await conversation.save()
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
    if (typeof content !== 'string' || !content.trim()) return res.status(400).json({ message: 'Message is empty' })
    const userId = req.user!.id
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      $or: [{ student_id: userId }, { landlord_id: userId }],
    })
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' })

    conversation.messages.push({ sender_id: req.user!.id as any, content, created_at: new Date() })
    conversation.last_message_at = new Date()
    await conversation.save()

    await conversation.populate('listing_id', 'title photos price_per_year address')
    await conversation.populate('student_id', 'full_name avatar_url')
    await conversation.populate('landlord_id', 'full_name avatar_url verification_status')
    res.json(conversation)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
