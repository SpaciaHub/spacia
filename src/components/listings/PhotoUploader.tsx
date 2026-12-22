'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ImageIcon, Upload, X } from 'lucide-react'
import { api } from '@/lib/api'
import { areas, areaKeys, type Scan } from '@/lib/photoEvidence'

interface Props {
  initial?: Scan
  tour?: boolean
  value: string[]
  onChange: (urls: string[]) => void
}

export default function PhotoUploader({ value, onChange, initial, tour = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [checks, setChecks] = useState(() => {
    const rows = initial?.provider === 'openai' ? initial.evidence ?? [] : []
    return new Map(rows.map(row => [value[row.photo - 1], row.detected]))
  })
  const detected = areaKeys.filter(key => value.some(url => checks.get(url)?.includes(key)))
  const checked = value.filter(url => checks.has(url)).length

  async function handleFiles(files: FileList | null) {
    if (uploading || !files || files.length === 0) return
    if (value.length + files.length > 20 || Array.from(files).some(f => f.size > 10 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) {
      setError('Select up to 20 JPEG, PNG or WebP images, 10 MB each.')
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setError('')
    setUploading(true)
    try {
      const { urls, ai_proof } = await api.upload.photos(Array.from(files), tour)
      onChange([...value, ...urls])
      if (ai_proof?.provider === 'openai') {
        const next = new Map(checks)
        for (const row of ai_proof.evidence ?? []) next.set(urls[row.photo - 1], row.detected)
        setChecks(next)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
      setUploading(false)
    }
  }

  function removePhoto(url: string) {
    onChange(value.filter((u) => u !== url))
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div className="space-y-3">
      {/* Previews */}
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((url) => (
            <div key={url} className="relative group h-28 rounded-xl overflow-hidden bg-zinc-800">
              <Image src={url} alt="" fill sizes="180px" className="object-cover" />
              <button
                type="button"
                disabled={uploading}
                aria-label="Remove photo"
                onClick={() => removePhoto(url)}
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-zinc-900/90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border border-zinc-700"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:border-indigo-500 transition-colors cursor-pointer"
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-zinc-400">Uploading…</p>
          </div>
        ) : (
          <>
            <Upload className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
            <p className="text-sm text-zinc-400">Click to upload or drag and drop</p>
            <p className="text-xs text-zinc-600 mt-1">PNG, JPG, WebP up to 10MB each</p>
            {value.length > 0 && (
              <p className="text-xs text-indigo-400 mt-2 flex items-center justify-center gap-1">
                <ImageIcon className="w-3 h-3" />
                {value.length} photo{value.length !== 1 ? 's' : ''} added
              </p>
            )}
          </>
        )}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {!tour && value.length > 0 && (
        <div className="border-t border-zinc-800 pt-3 text-sm text-zinc-400" role="status">
          {checked > 0 && (
            <>
              <p className="font-semibold text-white">AI photo check · {checked} of {value.length} photos reviewed</p>
              <p className="mt-1">{detected.length ? detected.map(key => areas[key]).join(' · ') : 'No clear matches.'}</p>
            </>
          )}
          {checked < value.length && <p>{checked ? 'Remaining photos need manual review.' : 'AI check unavailable. Photos can still be reviewed manually.'}</p>}
        </div>
      )}

      <input
        ref={inputRef}
        disabled={uploading}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  )
}
