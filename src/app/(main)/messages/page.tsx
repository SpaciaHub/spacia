'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, Send } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'

interface Message {
  _id: string
  sender_id: string
  content: string
  createdAt: string
}

interface Conversation {
  _id: string
  participants: { _id: string; full_name: string }[]
  listing_id?: { title: string }
  messages: Message[]
  updatedAt: string
}

function MessagesContent() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [active, setActive] = useState<Conversation | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.messages.getAll().then((data) => {
      const list = data as Conversation[]
      setConversations(list)
      if (list.length > 0) setActive(list[0])
    }).catch(() => {})
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [active?.messages])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || !active) return
    setSending(true)
    try {
      const updated = await api.messages.send(active._id, { content: text }) as Conversation
      setActive(updated)
      setConversations((prev) => prev.map((c) => c._id === updated._id ? updated : c))
      setText('')
    } catch {}
    finally { setSending(false) }
  }

  function otherParticipant(conv: Conversation) {
    return conv.participants.find((p) => p._id !== user?.id)?.full_name ?? 'Unknown'
  }

  function lastMessage(conv: Conversation) {
    const msgs = conv.messages
    return msgs.length > 0 ? msgs[msgs.length - 1].content : 'No messages yet'
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Conversation list */}
      <div className="w-80 border-r border-zinc-800 flex flex-col bg-zinc-900">
        <div className="p-4 border-b border-zinc-800">
          <h1 className="font-semibold text-white mb-3">Messages</h1>
          <div className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-zinc-500" />
            <input type="text" placeholder="Search conversations..." className="bg-transparent outline-none text-sm flex-1 text-white placeholder-zinc-500" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="text-center text-sm text-zinc-600 pt-12 px-4">No conversations yet</p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv._id}
                onClick={() => setActive(conv)}
                className={`w-full text-left px-4 py-3 border-b border-zinc-800 hover:bg-zinc-800 transition-colors ${active?._id === conv._id ? 'bg-zinc-800' : ''}`}
              >
                <p className="text-sm font-medium text-white truncate">{otherParticipant(conv)}</p>
                {conv.listing_id && (
                  <p className="text-xs text-indigo-400 truncate mt-0.5">{conv.listing_id.title}</p>
                )}
                <p className="text-xs text-zinc-500 truncate mt-0.5">{lastMessage(conv)}</p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat window */}
      {active ? (
        <div className="flex-1 flex flex-col">
          <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900">
            <p className="font-semibold text-white">{otherParticipant(active)}</p>
            {active.listing_id && <p className="text-xs text-indigo-400 mt-0.5">{active.listing_id.title}</p>}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            {active.messages.map((msg) => {
              const mine = msg.sender_id === user?.id
              return (
                <div key={msg._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm ${mine ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-100'}`}>
                    {msg.content}
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="px-6 py-4 border-t border-zinc-800 flex gap-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message…"
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mb-4">
            <Send className="w-8 h-8 text-zinc-600" />
          </div>
          <h2 className="font-semibold text-white mb-1">Your messages</h2>
          <p className="text-sm text-zinc-500 max-w-xs">Inquire about a listing to start a conversation with a landlord or agent.</p>
        </div>
      )}
    </div>
  )
}

export default function MessagesPage() {
  return (
    <RequireAuth>
      <MessagesContent />
    </RequireAuth>
  )
}
