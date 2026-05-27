'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { ArrowLeft, Search, Send, MessageSquare } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'

interface Message {
  _id: string
  sender_id: string
  content: string
  created_at: string
}

interface Participant {
  _id: string
  full_name: string
  avatar_url?: string
}

interface Conversation {
  _id: string
  student_id: Participant
  landlord_id: Participant
  listing_id?: { _id: string; title: string; photos: string[]; price_per_year: number }
  messages: Message[]
  last_message_at: string
}

function MessagesContent() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [active, setActive] = useState<Conversation | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.messages.getAll().then((data) => {
      const list = data as Conversation[]
      setConversations(list)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [active?.messages.length])

  function otherParticipant(conv: Conversation): Participant {
    return conv.student_id._id === user?.id ? conv.landlord_id : conv.student_id
  }

  function lastMessage(conv: Conversation) {
    const msgs = conv.messages
    if (!msgs.length) return 'No messages yet'
    const last = msgs[msgs.length - 1]
    const mine = last.sender_id === user?.id
    return (mine ? 'You: ' : '') + last.content
  }

  function formatTime(dateStr: string) {
    const d = new Date(dateStr)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000)
    if (diffDays === 0) return d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return d.toLocaleDateString('en-NG', { weekday: 'short' })
    return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || !active) return
    setSending(true)
    try {
      const updated = await api.messages.send(active._id, { content: text }) as Conversation
      setActive(updated)
      setConversations((prev) => prev.map((c) => c._id === updated._id ? updated : c))
      setText('')
      inputRef.current?.focus()
    } catch {}
    finally { setSending(false) }
  }

  function handleSelect(conv: Conversation) {
    setActive(conv)
    setText('')
  }

  function closeMobileConversation() {
    setActive(null)
    setText('')
  }

  const filtered = conversations.filter((c) => {
    const other = otherParticipant(c).full_name.toLowerCase()
    const title = c.listing_id?.title.toLowerCase() ?? ''
    const q = search.toLowerCase()
    return other.includes(q) || title.includes(q)
  })

  function Avatar({ name, url, size = 'md' }: { name: string; url?: string; size?: 'sm' | 'md' }) {
    const sz = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'
    if (url) {
      return (
        <span className={`${sz} relative block overflow-hidden rounded-full shrink-0`}>
          <Image src={url} alt={name} fill sizes={size === 'sm' ? '32px' : '40px'} className="object-cover" />
        </span>
      )
    }
    return (
      <div className={`${sz} rounded-full bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center font-semibold text-indigo-300 shrink-0`}>
        {name[0]?.toUpperCase()}
      </div>
    )
  }

  return (
    <div className="h-[100dvh] w-full max-w-full bg-zinc-950 flex overflow-hidden">
      {/* Sidebar */}
      <div className={`${active ? 'hidden md:flex' : 'flex'} min-w-0 w-full shrink-0 border-r border-zinc-800 flex-col bg-zinc-900 md:w-80`}>
        <div className="p-4 border-b border-zinc-800">
          <h1 className="font-semibold text-white mb-3">Messages</h1>
          <div className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              placeholder="Search conversations…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-base text-white placeholder-zinc-500 outline-none sm:text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="space-y-1 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-3 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-zinc-800 rounded w-2/3" />
                    <div className="h-2 bg-zinc-800 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-sm text-zinc-600 pt-12 px-4">
              {search ? 'No conversations match your search' : 'No conversations yet'}
            </p>
          ) : (
            filtered.map((conv) => {
              const other = otherParticipant(conv)
              const isActive = active?._id === conv._id
              return (
                <button
                  key={conv._id}
                  onClick={() => handleSelect(conv)}
                  className={`w-full text-left px-4 py-3 border-b border-zinc-800 hover:bg-zinc-800/60 transition-colors flex items-start gap-3 ${isActive ? 'bg-zinc-800' : ''}`}
                >
                  <Avatar name={other.full_name} url={other.avatar_url} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <p className="text-sm font-medium text-white truncate">{other.full_name}</p>
                      <span className="text-xs text-zinc-600 shrink-0">{formatTime(conv.last_message_at)}</span>
                    </div>
                    {conv.listing_id && (
                      <p className="text-xs text-indigo-400 truncate mb-0.5">{conv.listing_id.title}</p>
                    )}
                    <p className="text-xs text-zinc-500 truncate">{lastMessage(conv)}</p>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Chat window */}
      {active ? (
        <div className="flex-1 flex flex-col min-w-0 max-w-full">
          {/* Header */}
          <div className="px-4 py-4 border-b border-zinc-800 bg-zinc-900 flex items-center gap-3 sm:px-6">
            <button
              type="button"
              onClick={closeMobileConversation}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-700 text-zinc-300 md:hidden"
              aria-label="Back to conversations"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <Avatar name={otherParticipant(active).full_name} url={otherParticipant(active).avatar_url} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">{otherParticipant(active).full_name}</p>
              {active.listing_id && (
                <p className="mt-0.5 truncate text-xs text-indigo-400">{active.listing_id.title}</p>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 sm:px-6">
            {active.messages.length === 0 && (
              <p className="text-center text-sm text-zinc-600 pt-8">No messages yet — say hello!</p>
            )}
            {active.messages.map((msg, i) => {
              const mine = msg.sender_id === user?.id
              const showTime = i === 0 || new Date(msg.created_at).getTime() - new Date(active.messages[i - 1].created_at).getTime() > 5 * 60 * 1000
              return (
                <div key={msg._id ?? i}>
                  {showTime && (
                    <p className="text-center text-xs text-zinc-600 my-2">{formatTime(msg.created_at)}</p>
                  )}
                  <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[82vw] break-words whitespace-pre-wrap px-4 py-2.5 rounded-2xl text-sm leading-relaxed sm:max-w-sm ${
                      mine
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-zinc-800 text-zinc-100 rounded-bl-sm'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="px-4 py-4 border-t border-zinc-800 flex gap-3 bg-zinc-900 sm:px-6">
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message…"
              className="min-w-0 flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-base text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl hover:bg-indigo-500 transition-colors disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center text-center px-6 md:flex">
          <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mb-4">
            <MessageSquare className="w-7 h-7 text-zinc-600" />
          </div>
          <h2 className="font-semibold text-white mb-1">Your messages</h2>
          <p className="text-sm text-zinc-500 max-w-xs">Inquire about a listing to start a conversation with a landlord.</p>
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
