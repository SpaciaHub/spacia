'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Bot, CheckCircle2, ImageIcon, Upload, X } from 'lucide-react'
import { api, AiProofResult } from '@/lib/api'

interface Props {
  value: string[]
  onChange: (urls: string[]) => void
}

export default function PhotoUploader({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [aiProof, setAiProof] = useState<AiProofResult | null>(null)

  async function handleFiles(files: FileList | null) {
    if (uploading || !files || files.length === 0) return
    if (files.length > 20 || Array.from(files).some(f => f.size > 10 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(f.type))) {
      setError('Select up to 20 JPEG, PNG or WebP images, 10 MB each.')
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setError('')
    setUploading(true)
    try {
      const { urls, ai_proof } = await api.upload.photos(Array.from(files))
      onChange([...value, ...urls])
      setAiProof(ai_proof?.provider === 'openai' ? ai_proof : null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
      setUploading(false)
    }
  }

  function removePhoto(url: string) {
    setAiProof(null)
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

      {aiProof && (
        <div className={`rounded-xl border p-3 ${
          aiProof.status === 'pass'
            ? 'border-emerald-500/25 bg-emerald-500/5'
            : aiProof.status === 'fail'
            ? 'border-red-500/25 bg-red-500/5'
            : 'border-amber-500/25 bg-amber-500/5'
        }`}>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-indigo-300">
              {aiProof.status === 'pass' ? <CheckCircle2 className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">AI Proof score: {aiProof.score}/100</p>
              <p className="mt-1 text-xs leading-5 text-zinc-400">{aiProof.summary}</p>
              {aiProof.warnings.length > 0 && (
                <p className="mt-2 text-xs leading-5 text-amber-200">
                  Improve this: {aiProof.warnings.slice(0, 2).join('; ')}
                </p>
              )}
              <p className="mt-2 text-[11px] text-zinc-600">
                Final verification still depends on saved listing details and admin review.
              </p>
            </div>
          </div>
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
