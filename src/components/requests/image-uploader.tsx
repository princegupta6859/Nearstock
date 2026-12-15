'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { UploadCloud, X, ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ImageUploaderProps {
  imageUrl: string | null
  onUpload: (file: File) => Promise<string>
  onChange: (url: string | null) => void
}

const MAX_SIZE_MB = 5
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function ImageUploader({ imageUrl, onUpload, onChange }: ImageUploaderProps) {
  const [preview, setPreview] = React.useState<string | null>(imageUrl)
  const [uploading, setUploading] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [error, setError] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)

  const handleFile = async (file: File) => {
    setError('')

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Image must be under ${MAX_SIZE_MB}MB.`)
      return
    }

    setUploading(true)
    setProgress(10)
    // Simulated smooth progress while the actual upload happens
    const progressTimer = setInterval(() => {
      setProgress((p) => Math.min(p + 12, 90))
    }, 150)

    try {
      const url = await onUpload(file)
      clearInterval(progressTimer)
      setProgress(100)
      setPreview(url)
      onChange(url)
    } catch (e) {
      clearInterval(progressTimer)
      setError(e instanceof Error ? e.message : 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      setTimeout(() => setProgress(0), 500)
    }
  }

  const handleRemove = () => {
    setPreview(null)
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleReplace = () => {
    inputRef.current?.click()
  }

  return (
    <div>
      <span className="label">Product photo (optional)</span>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
        }}
        aria-label="Upload product image"
      />

      <AnimatePresence mode="wait">
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative overflow-hidden rounded-card border border-border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Product preview" className="h-48 w-full object-cover" />
            <div className="absolute right-2 top-2 flex gap-2">
              <button
                type="button"
                onClick={handleReplace}
                className="rounded-lg bg-card/95 px-3 py-1.5 text-xs font-medium text-text-primary shadow-card hover:bg-card transition-colors"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-lg bg-error/95 p-1.5 text-white shadow-card hover:bg-error transition-colors"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="dropzone"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              'flex w-full flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed p-8 transition-colors',
              'border-border hover:border-brand-primary hover:bg-brand-primary/[0.03]',
              uploading && 'pointer-events-none opacity-60'
            )}
            disabled={uploading}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-text-primary">
              {uploading ? 'Uploading…' : 'Click to upload a photo'}
            </p>
            <p className="caption">JPG, PNG or WebP · up to {MAX_SIZE_MB}MB · helps sellers identify the product</p>
          </motion.button>
        )}
      </AnimatePresence>

      {uploading && progress > 0 && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sand-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <motion.div
            className="h-full rounded-full bg-brand-primary"
            animate={{ width: `${progress}%` }}
            transition={{ ease: 'easeOut' }}
          />
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-error" role="alert">{error}</p>
      )}
    </div>
  )
}