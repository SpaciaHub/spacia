'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Camera, ImagePlus, ListChecks, LoaderCircle, Plus, X } from 'lucide-react'
import { areaKeys, areas, type PhotoArea } from '@/lib/photoEvidence'
import { api } from '@/lib/api'

export interface ChatMessage {
  _id: string
  sender_id: string
  content: string
  created_at: string
  photos?: string[]
  proof_request?: PhotoArea
  proof_reply_to?: string
  proof_result?: 'matched' | 'not_detected' | 'unavailable'
  proof_photo?: number
}

export function proofLabel(reply?: ChatMessage) {
  if (!reply) return 'Awaiting photo'
  if (reply.proof_result === 'matched') return 'AI detected · Photo ' + reply.proof_photo
  if (reply.proof_result === 'not_detected') return 'Not detected by AI'
  return 'AI unavailable · Review photos'
}

// Resize on the device before uploading. The server independently decodes each file.
async function compress(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose photos under 20 MB each.')
  const img = new Image()
  const url = URL.createObjectURL(file)
  try {
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Photo processing is not available.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const image = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8))
    if (!image || image.size > 3 * 1024 * 1024) throw new Error('Please choose a smaller photo.')
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Draft({ file }: { file: Blob }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt="" width={62} height={62} />
}

interface Props {
  id: string
  other: string
  student: boolean
  pending: ChatMessage[]
  reply?: ChatMessage
  cancelReply: () => void
  onBusy: (busy: boolean) => void
  onSent: (conversation: unknown) => Promise<void>
}

export default function ChatComposer({ id, other, student, pending, reply, cancelReply, onSent, onBusy }: Props) {
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState<Blob[]>([])
  const [menu, setMenu] = useState<'attach' | 'request' | null>(null)
  const [requested, setRequested] = useState<PhotoArea | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)
  useEffect(() => {
    onBusy(Boolean(busy || photos.length || text.trim() || reply))
  }, [busy, photos.length, text, reply, onBusy])
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const replyId = reply?._id
  useEffect(() => {
    if (replyId) {
      setMenu('attach')
      setError('')
    }
  }, [replyId])

  async function choose(field: HTMLInputElement) {
    const files = Array.from(field.files ?? [])
    field.value = ''
    if (!files.length) return
    setMenu(null)
    if (files.length + photos.length > 5) return setError('Choose up to five photos per message.')
    setBusy('Preparing photos...')
    setError('')
    try {
      const images: Blob[] = []
      for (const file of files) images.push(await compress(file))
      setPhotos(prev => [...prev, ...images])
    } catch (err) {
      setError(err instanceof DOMException ? 'Cannot read that photo. Try a JPEG or PNG.' : (err as Error).message)
    } finally { setBusy('') }
  }

  const ready = !busy && (reply ? photos.length > 0 && pending.some(p => p._id === reply._id)
    : Boolean(requested || photos.length || text.trim()))
  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (!ready) return
    setBusy(reply ? 'Sending and checking proof...' : 'Sending...')
    setMenu(null)
    setError('')
    try {
      const data = new FormData()
      if (text.trim()) data.set('content', text.trim())
      if (reply) data.set('proof_reply_to', reply._id)
      for (const photo of photos) data.append('photos', photo, 'photo.jpg')
      const updated = await api.messages.send(id, photos.length ? data : { content: text.trim(), proof_request: requested ?? undefined })
      await onSent(updated)
      if (!mounted.current) return
      setText('')
      setPhotos([])
      setRequested(null)
      cancelReply()
      input.current?.focus()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Message not sent. Try again.')
    } finally { setBusy('') }
  }

  const category = requested ?? reply?.proof_request
  return (
    <form onSubmit={send} className="chat-tools" onKeyDown={event => { if (event.key === 'Escape') setMenu(null) }}>
      <input hidden type="file" ref={gallery} multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label="Choose photos" onChange={e => void choose(e.currentTarget)} />
      <input hidden type="file" ref={camera} accept="image/*" capture="environment" aria-label="Take photo" onChange={e => void choose(e.currentTarget)} />
      {category && <div className="chat-target">
        <div><strong>{reply ? 'Photo proof' : 'Request photo'}: {areas[category]}</strong>
          <p>{reply ? 'OpenAI checks these photos for the requested feature.' : 'The lister’s photo reply will be checked by AI.'}</p>
        </div>
        <button type="button" disabled={!!busy} className="chat-icon" aria-label="Cancel proof" title="Cancel proof" onClick={() => {
          setRequested(null); cancelReply(); setMenu(null); setPhotos([]); setError('')
        }}><X size={18} /></button>
      </div>}
      {photos.length > 0 && <div className="chat-drafts">
        {photos.map((image, i) => <button type="button" key={i} disabled={!!busy} aria-label={'Remove photo ' + (i + 1)} title="Remove photo" onClick={() => { setPhotos(prev => prev.filter(item => item !== image)); setError('') }}>
          <Draft file={image} /><X size={17} />
        </button>)}
      </div>}
      {menu === 'attach' && <div className="chat-options">
        <button type="button" onClick={() => gallery.current?.click()}><ImagePlus size={18} />Photos</button>
        <button type="button" onClick={() => camera.current?.click()}><Camera size={18} />Camera</button>
        {student && !photos.length && <button type="button" onClick={() => setMenu('request')}><ListChecks size={18} />Request photo</button>}
      </div>}
      {menu === 'request' && <div className="chat-options categories" aria-label="Request photo">
        {areaKeys.map(key => {
          const waiting = pending.some(m => m.proof_request === key)
          return <button type="button" key={key} disabled={waiting} onClick={() => { setRequested(key); setMenu(null); setError('') }}>
            {areas[key]}{waiting ? ' · Pending' : ''}
          </button>
        })}
      </div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
      {busy && <p role="status" className="chat-busy">{busy}</p>}
      <div className="rp-compose">
        {!requested && photos.length < 5 && <button type="button" className="chat-icon" disabled={!!busy}
          title={menu ? 'Close options' : student ? 'Add photos or request proof' : 'Add photos'} aria-label={menu ? 'Close options' : 'Add attachment'}
          aria-expanded={!!menu} onClick={() => setMenu(menu ? null : 'attach')}>
          {menu ? <X size={21} /> : <Plus size={22} />}
        </button>}
        <label className="sr-only" htmlFor="rp-compose-input">Message</label>
        <input id="rp-compose-input" ref={input} maxLength={2000} readOnly={!!busy} value={text} onChange={e => setText(e.target.value)}
          placeholder={photos.length || category ? 'Add a note...' : 'Message ' + other.split(' ')[0] + '...'} autoComplete="off" />
        <button type="submit" className="rp-send" disabled={!ready} aria-label="Send" title="Send">
          {busy ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowUp size={18} />}
        </button>
      </div>
    </form>
  )
}
