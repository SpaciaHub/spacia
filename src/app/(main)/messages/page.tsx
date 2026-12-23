'use client'

import { useTabData } from '@/lib/useTabData'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Camera, Search } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import RefreshNotice from '@/components/dashboard/RefreshNotice'
import '@/components/roofline/roofline.css'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'

import ChatComposer, { proofLabel, type ChatMessage } from '@/components/messages/ChatComposer'
import ChatPhotos from '@/components/messages/ChatPhotos'
import { areas } from '@/lib/photoEvidence'
import '@/components/messages/chat.css'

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
  messages: ChatMessage[]
  last_message_at: string
  student_read_at?: string
  landlord_read_at?: string
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000)
  if (diffDays === 0) return d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return d.toLocaleDateString('en-NG', { weekday: 'short' })
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

function Avatar({ name, url }: { name: string; url?: string }) {
  return (
    <span className="rp-av" aria-hidden="true">
      {url ? <Image src={url} alt="" fill sizes="42px" className="object-cover" /> : name[0]?.toUpperCase()}
    </span>
  )
}

function MessagesContent() {
  const { user } = useAuth()
  const [activeId, setActiveId] = useState<string | null>(null)
  const { data: conversations = [], isLoading: loading, mutate, error: loadError, isValidating } = useTabData<Conversation[]>('messages', activeId ? 6000 : 18000)
  const active = conversations.find(c => c._id === activeId)
  const [reply, setReply] = useState<ChatMessage>()
  const [composing, setComposing] = useState(false)
  const [search, setSearch] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const answers = new Map<string, ChatMessage>()
  for (const message of active?.messages ?? []) {
    if (message.proof_reply_to) answers.set(message.proof_reply_to, message)
  }
  const pending = active?.messages.filter(m => m.proof_request && !answers.has(m._id)) ?? []

  function unread(c: Conversation) {
    const last = c.messages.at(-1)
    const seen = c.student_id?._id === user?.id ? c.student_read_at : c.landlord_read_at
    return Boolean(last && last.sender_id !== user?.id && (!seen || c.last_message_at > seen))
  }

  const unseen = active && unread(active) ? active.last_message_at : null
  useEffect(() => {
    if (!activeId || !unseen) return
    void api.messages.markRead(activeId, unseen).then(field =>
      mutate((prev = []) => prev.map(c => c._id === activeId ? { ...c, ...field } : c), { revalidate: false })
    ).catch(() => {})
  }, [activeId, unseen, mutate])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [active?._id, active?.messages.length])

  function otherParticipant(conv: Conversation): Participant {
    return (conv.student_id?._id === user?.id ? conv.landlord_id : conv.student_id) ?? { _id: '', full_name: 'Former user' }
  }

  function lastMessage(conv: Conversation) {
    const msgs = conv.messages
    if (!msgs.length) return 'No messages yet'
    const last = msgs[msgs.length - 1]
    const mine = last.sender_id === user?.id
    return (mine ? 'You: ' : '') + last.content
  }

  function handleSelect(conv?: Conversation) {
    if (conv?._id === activeId) return
    setActiveId(conv?._id ?? null)
    setReply(undefined)
    setComposing(false)
  }

  const filtered = conversations.filter((c) => {
    const other = otherParticipant(c).full_name.toLowerCase()
    const title = c.listing_id?.title.toLowerCase() ?? ''
    const q = search.toLowerCase()
    return other.includes(q) || title.includes(q)
  })

  const isLister = user?.role === 'landlord' || user?.role === 'agent'
  const other = active ? otherParticipant(active) : null

  return (
    <DashboardShell
      title="Messages"
      description={isLister ? 'Questions from students about your rooms.' : 'Ask about the room before you travel. Never pay before inspecting.'}
    >
      <div className="rp-chat">
        <div className="rp-chat-list">
          <label className="rp-chat-search">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Search conversations</span>
            <input type="text" placeholder="Search by name or room" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <div className="rp-chat-scroll">
            <RefreshNotice subject="your inbox" error={loadError} busy={isValidating} retry={mutate} />
            {loading ? (
              [1, 2, 3].map((n) => <div key={n} className="db-skel" aria-hidden="true" />)
            ) : filtered.length === 0 ? loadError ? null : (
              <p className="db-empty">
                {search ? 'Nothing matches that search.' : isLister ? 'No messages yet.' : <>No messages yet. <Link href="/listings">Find a room</Link> and message the lister.</>}
              </p>
            ) : (
              filtered.map((conv) => {
                const person = otherParticipant(conv)
                const on = active?._id === conv._id
                return (
                  <button key={conv._id} type="button" onClick={() => handleSelect(conv)} className={`rp-conv ${on ? 'on' : ''}`} aria-current={on ? 'true' : undefined}>
                    <Avatar name={person.full_name} url={person.avatar_url} />
                    <span className="rp-conv-main">
                      <span className="rp-conv-top">
                        <span className="rp-conv-n">{unread(conv) && <span className="text-[var(--mo-signal)]" aria-label="Unread">● </span>}{person.full_name}</span>
                        <span className="rp-conv-time">{formatTime(conv.last_message_at)}</span>
                      </span>
                      {conv.listing_id && <span className="rp-conv-l">{conv.listing_id.title}</span>}
                      <span className="rp-conv-p">{lastMessage(conv)}</span>
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {active && other ? (
          <div className="rp-thread" key={active._id}>
            <div className="rp-thread-h">
              <button type="button" onClick={() => handleSelect()} className="rp-thread-back" aria-label="Back to conversations">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <Avatar name={other.full_name} url={other.avatar_url} />
              <div className="min-w-0">
                <p className="t truncate">{other.full_name}</p>
                {active.listing_id && <Link href={`/listings/${active.listing_id._id}`} className="l">{active.listing_id.title} →</Link>}
              </div>
            </div>

            <div className="rp-msgs">
              {active.messages.length === 0 && <p className="rp-day">Say hello. Ask about the room, the fees or a viewing time.</p>}
              {active.messages.map((msg, i) => {
                const mine = msg.sender_id === user?.id
                const answer = answers.get(msg._id)
                const original = msg.proof_reply_to ? active.messages.find(item => item._id === msg.proof_reply_to) : undefined
                const category = msg.proof_request ?? original?.proof_request
                const label = category && areas[category]
                const autoText = msg.proof_request ? 'Photo requested: ' + label
                  : original ? 'Photo proof: ' + label : msg.photos?.length === 1 ? 'Photo' : String(msg.photos?.length) + ' photos'
                const showTime = i === 0 || new Date(msg.created_at).getTime() - new Date(active.messages[i - 1].created_at).getTime() > 5 * 60 * 1000
                return (
                  <div key={msg._id ?? i} className="contents">
                    {showTime && <p className="rp-day">{formatTime(msg.created_at)}</p>}
                    <div className={`rp-msg ${mine ? 'me' : 'them'} ${label || msg.photos?.length ? 'chat-media' : ''}`}>
                      {label && <div className="chat-proof">
                        <strong>{msg.proof_request ? 'Photo requested' : 'Photo proof'}: {label}</strong>
                        <span>{proofLabel(msg.proof_request ? answer : msg)}</span>
                        {msg.proof_request && !answer && isLister && !mine && (
                          <button type="button" disabled={composing} title={composing ? 'Finish the current message first' : 'Reply with photos'} onClick={() => setReply(msg)}>
                            <Camera size={16} />Reply with photos
                          </button>
                        )}
                      </div>}
                      {!!msg.photos?.length && <ChatPhotos id={active._id} photos={msg.photos} mine={mine} match={msg.proof_photo} />}
                      {(!(label || msg.photos?.length) || msg.content !== autoText) && <p>{msg.content}</p>}
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>

            <ChatComposer key={active._id} id={active._id} student={user?.role === 'student'} other={other.full_name}
              pending={pending} reply={reply} cancelReply={() => setReply(undefined)} onBusy={setComposing}
              onSent={async result => {
                const updated = result as Conversation
                await mutate((prev = []) => [updated, ...prev.filter(c => c._id !== updated._id)], { revalidate: false })
              }} />
          </div>
        ) : (
          <div className="rp-thread blank rp-blank">
            <p className="rp-label">No conversation open</p>
            <p className="mt-3 max-w-sm text-[15px] leading-6 text-ink-muted">
              {isLister ? 'Pick a conversation to reply.' : 'Pick a conversation, or message a lister from any room page.'}
            </p>
          </div>
        )}
      </div>
    </DashboardShell>
  )
}

export default function MessagesPage() {
  return (
    <RequireAuth>
      <MessagesContent />
    </RequireAuth>
  )
}
