'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Flag, ImageOff, LoaderCircle, X } from 'lucide-react'
import { api } from '@/lib/api'

function PrivateImage({ id, photo, preview, number }: { id: string; photo: string; preview?: boolean; number: number }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const container = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl = ''
    function load() {
      api.messages.photo(id, photo, !!preview, controller.signal).then(blob => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(item => item.isIntersecting)) return
      observer.disconnect()
      load()
    }, { rootMargin: '200px' })
    observer.observe(container.current!)
    return () => {
      observer.disconnect()
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id, photo, preview, attempt])
  return <span className="chat-image" ref={container}>
    {failed ? preview ? <ImageOff aria-label="Preview unavailable" /> :
      <button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1) }}>Retry photo</button>
      : url ?
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={'Photo ' + number} onError={() => setFailed(true)} />
        : <LoaderCircle className="animate-spin" size={19} />}
  </span>
}

function PhotoReport({ id, photo, cancel }: { id: string; photo: string; cancel: () => void }) {
  const [reason, setReason] = useState('misleading')
  const [details, setDetails] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  if (status === 'sent') return <div className="chat-report">
    <p role="status">Photo reported to Spacia.</p><button type="button" onClick={cancel}>Done</button>
  </div>
  return <form className="chat-report" onSubmit={async e => {
    e.preventDefault()
    setStatus('sending')
    try {
      await api.messages.reportPhoto(id, photo, reason, details)
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError((err as Error).message)
    }
  }}>
    <strong>Report photo</strong>
    <select aria-label="Reason" value={reason} onChange={e => setReason(e.target.value)}>
      <option value="misleading">Misleading photo</option>
      <option value="harassment">Inappropriate or abusive</option>
      <option value="other">Other</option>
    </select>
    <textarea aria-label="Details" maxLength={500} rows={3} placeholder="Details (optional)" value={details} onChange={e => setDetails(e.target.value)} />
    {error && <p role="alert">{error}</p>}
    <div><button type="button" onClick={cancel}>Cancel</button>
      <button type="submit" disabled={status === 'sending'}>Submit report</button>
    </div>
  </form>
}

export default function ChatPhotos({ id, photos, mine, match }: { id: string; photos: string[]; mine: boolean; match?: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const start = useRef(0)
  const [index, setIndex] = useState<number | null>(null)
  const [report, setReport] = useState(false)
  const move = (by: number) => setIndex(i => i === null ? null : (i + photos.length + by) % photos.length)
  return <>
    <div className="chat-gallery" data-count={photos.length}>
      {photos.map((photo, i) => <button type="button" key={photo} aria-label={'Open photo ' + (i + 1)} onClick={() => {
        setIndex(i)
        dialog.current?.showModal()
      }}>
        <PrivateImage id={id} photo={photo} preview number={i + 1} />
        {(match === i + 1 || photos.length > 1) && <span className="chat-number">{match === i + 1 ? 'AI · ' : ''}{i + 1}</span>}
      </button>)}
    </div>
    <dialog ref={dialog} className="chat-viewer" aria-label="Chat photos" onClose={() => { setIndex(null); setReport(false) }}
      onKeyDown={e => {
        if (report) return
        if (e.key === 'ArrowLeft') move(-1)
        if (e.key === 'ArrowRight') move(1)
      }}>
      {index !== null && <>
        <header>
          <span>{index + 1} / {photos.length}</span>
          {!mine && !report && <button type="button" onClick={() => setReport(true)}><Flag size={16} />Report photo</button>}
          <button type="button" aria-label="Close" title="Close" onClick={() => dialog.current?.close()}><X /></button>
        </header>
        {report ? <PhotoReport id={id} photo={photos[index]} cancel={() => setReport(false)} /> :
          <div className="chat-slide" onTouchStart={e => { start.current = e.touches[0].clientX }} onTouchEnd={e => {
            const delta = e.changedTouches[0].clientX - start.current
            if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1)
          }}>
            <PrivateImage key={photos[index]} id={id} photo={photos[index]} number={index + 1} />
            {photos.length > 1 && <>
              <button type="button" aria-label="Previous photo" title="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>
              <button type="button" aria-label="Next photo" title="Next photo" onClick={() => move(1)}><ChevronRight /></button>
            </>}
          </div>}
      </>}
    </dialog>
  </>
}
