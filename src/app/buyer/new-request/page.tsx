'use client'

import * as React from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { ImageUploader } from '@/components/requests/image-uploader'
import dynamic from 'next/dynamic'
import { fetchCategories, createProductRequest, uploadRequestImage } from '@/lib/api'
import type { Category } from '@/lib/types'
import { UNIT_OPTIONS } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { detectProductCategory } from '@/lib/category-detection'
import { toast } from '@/components/ui/toast'
const LocationPicker = dynamic(
  () =>
    import('@/components/location/location-picker').then(
      (mod) => mod.LocationPicker
    ),
  { ssr: false }
)

const sections = ['Product', 'Details', 'Location'] as const

export default function NewRequestPage() {
  const [step, setStep] = React.useState(0)
  const [categories, setCategories] = React.useState<Category[]>([])
  const [submitting, setSubmitting] = React.useState(false)
  const [success, setSuccess] = React.useState<{ id: string; matched: boolean } | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  // Form state — shared across steps so Back/Continue never loses data
  const [productName, setProductName] = React.useState('')
  const [categoryId, setCategoryId] = React.useState('')
  const [categoryManuallySelected, setCategoryManuallySelected] = React.useState(false)
  const [quantity, setQuantity] = React.useState('')
  const [unit, setUnit] = React.useState('')
  const [brand, setBrand] = React.useState('')
  const [specifications, setSpecifications] = React.useState('')
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [latitude, setLatitude] = React.useState<number | null>(null)
  const [longitude, setLongitude] = React.useState<number | null>(null)
  const [locationText, setLocationText] = React.useState('')
  const [radiusKm, setRadiusKm] = React.useState(10)

  React.useEffect(() => {
    fetchCategories(true)
      .then(setCategories)
      .catch(() => toast.error('Could not load categories'))
  }, [])

  const detectedCategory = React.useMemo(
    () => detectProductCategory([productName, specifications].join(' '), categories),
    [productName, specifications, categories]
  )

  React.useEffect(() => {
    if (!categoryManuallySelected && detectedCategory) setCategoryId(detectedCategory.id)
  }, [categoryManuallySelected, detectedCategory])

  const validateStep = (s: number): boolean => {
    const errs: Record<string, string> = {}
    if (s === 0) {
      if (!productName.trim()) errs.productName = 'Product name is required'
      if (!categoryId) errs.categoryId = 'Please select a category'
    }
    if (s === 1) {
      if (!quantity.trim()) errs.quantity = 'Quantity is required'
      else if (Number.isNaN(Number(quantity)) || Number(quantity) <= 0) errs.quantity = 'Enter a valid quantity greater than 0'
      if (!unit) errs.unit = 'Please select a unit of measurement'
    }
    if (s === 2) {
  if (latitude == null || longitude == null) {
    errs.location = 'Please use your current location or select a location manually.'
  }
}
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, sections.length - 1))
  }

  const handleBack = () => {
    setErrors({})
    setStep((s) => Math.max(s - 1, 0))
  }

  const goToStep = (i: number) => {
    setErrors({})
    setStep(i)
  }

  const handleSubmit = async () => {
    // Re-validate every step before submitting; jump to the first failing step
    if (!validateStep(0)) { setStep(0); return }
if (!validateStep(1)) { setStep(1); return }
if (!validateStep(2)) { setStep(2); return }

const requestLatitude = latitude
const requestLongitude = longitude

if (requestLatitude === null || requestLongitude === null) {
  setStep(2)
  setErrors({
    location: 'Please select a location before submitting.',
  })
  return
}

setSubmitting(true)
    try {
      const request = await createProductRequest({
        product_name: productName.trim(),
        category_id: categoryId,
        quantity: Number(quantity),
        unit,
        brand_preference: brand.trim() || null,
        specifications: specifications.trim() || null,
        image_url: imageUrl,
        location_text: locationText.trim(),
        latitude: requestLatitude,
        longitude: requestLongitude,
        radius_km: radiusKm,
      })
      setSuccess({ id: request.id, matched: request.status !== 'submitted' })
      toast.success('Request sent to nearby sellers!')
    } catch (e) {
  console.error('NearStock request submission error:', e)

  const errorMessage =
    e && typeof e === 'object' && 'message' in e
      ? String(e.message)
      : String(e)

  toast.error('Could not submit request', {
    description: errorMessage,
  })
}
    finally {
      setSubmitting(false)
    }
  }

  // Success screen
  if (success) {
    return (
      <div className="mx-auto max-w-lg py-10 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success-light text-success"
        >
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
        </motion.div>
        <h1 className="heading-3">Request submitted!</h1>
        <p className="body mt-3">
          {success.matched
            ? 'Nearby sellers matching your category and area have been notified. Responses usually arrive within the response window.'
            : 'No verified sellers were found within your current radius. You can expand the search radius from the request page.'}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={`/buyer/requests/${success.id}`}>
            <Button rightIcon={<ArrowRight className="h-4 w-4" />}>Track your request</Button>
          </Link>
          <Link href="/buyer/dashboard">
            <Button variant="secondary">Go to dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <Link href="/buyer/dashboard" className="link caption inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to dashboard
        </Link>
        <h1 className="heading-3 mt-2">New product request</h1>
        <p className="body-sm mt-1">
          Tell nearby sellers what you need. They'll respond with availability and price.
        </p>
      </div>

      {/* Stepper */}
      <ol className="flex items-center gap-2" aria-label="Progress">
        {sections.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => i < step && goToStep(i)}
              disabled={i > step}
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                i < step ? 'bg-success text-white' : i === step ? 'bg-brand-primary text-white' : 'bg-sand-200 text-text-muted'
              )}
              aria-current={i === step ? 'step' : undefined}
              aria-label={`Step ${i + 1}: ${label}`}
            >
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </button>
            <span className={cn('hidden text-sm font-medium sm:block', i === step ? 'text-text-primary' : 'text-text-muted')}>
              {label}
            </span>
            {i < sections.length - 1 && <div className="h-px flex-1 bg-border" aria-hidden="true" />}
          </li>
        ))}
      </ol>

      <div className="card p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {/* Step 1: Product */}
          {step === 0 && (
            <motion.div
              key="product"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <h2 className="heading-4">What are you looking for?</h2>
              <ImageUploader
                imageUrl={imageUrl}
                onUpload={uploadRequestImage}
                onChange={setImageUrl}
              />
              <Input
                label="Product name"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value)
                  setCategoryManuallySelected(false)
                }}
                error={errors.productName}
                placeholder="e.g. CPVC elbow 25mm, Asian Paints Primer…"
                required
              />
              <div>
  <label className="label" htmlFor="product-category">
    Category
  </label>

  <select
    id="product-category"
    value={categoryId}
    onChange={(e) => { setCategoryId(e.target.value); setCategoryManuallySelected(true) }}
    className="input w-full"
    aria-label="Product category"
  >
    <option value="">Select a category</option>
    {categories.map((c) => (
      <option key={c.id} value={c.id}>
        {c.name}
      </option>
    ))}
  </select>

  {detectedCategory && categoryId === detectedCategory.id && !categoryManuallySelected && (\n    <p className="mt-1.5 text-xs text-text-muted">Suggested from your product name. You can change it anytime.</p>\n  )}\n\n  {errors.categoryId && (
    <p className="mt-1.5 text-sm text-error" role="alert">
      {errors.categoryId}
    </p>
  )}
</div>
            </motion.div>
          )}

          {/* Step 2: Details */}
          {step === 1 && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <h2 className="heading-4">Product details</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Required quantity"
                  type="number"
                  min="1"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  error={errors.quantity}
                  placeholder="e.g. 10"
                  required
                />
                <div>
  <label className="label" htmlFor="product-unit">
    Unit of measurement
  </label>

  <select
    id="product-unit"
    value={unit}
    onChange={(e) => setUnit(e.target.value)}
    className="input w-full"
    aria-label="Unit of measurement"
  >
    <option value="">Select a unit</option>
    {UNIT_OPTIONS.map((u) => (
      <option key={u.value} value={u.value}>
        {u.label}
      </option>
    ))}
  </select>

  {errors.unit && (
    <p className="mt-1.5 text-sm text-error" role="alert">
      {errors.unit}
    </p>
  )}
</div>
              </div>
              <Input
                label="Preferred brand (optional)"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Ashirvad, Finolex — or leave blank for any brand"
              />
              <Textarea
                label="Specifications (optional)"
                value={specifications}
                onChange={(e) => setSpecifications(e.target.value)}
                placeholder="Size, model, material, colour codes, part numbers…"
                rows={3}
              />
            </motion.div>
          )}

          {/* Step 3: Location */}
          {step === 2 && (
            <motion.div
              key="location"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <h2 className="heading-4">Where should we search?</h2>
              <LocationPicker
                latitude={latitude}
                longitude={longitude}
                radiusKm={radiusKm}
                locationText={locationText}
                onChange={({ latitude: lat, longitude: lng, locationText: text }) => {
                  if (lat !== undefined) setLatitude(lat)
                  if (lng !== undefined) setLongitude(lng)
                  if (text !== undefined) setLocationText(text)
                }}
                onRadiusChange={setRadiusKm}
              />
              {errors.location && <p className="text-sm text-error" role="alert">{errors.location}</p>}
              {errors.locationText && <p className="text-sm text-error" role="alert">{errors.locationText}</p>}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={step === 0}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
          {step < sections.length - 1 ? (
            <Button onClick={handleNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Continue
            </Button>
          ) : (
            <Button onClick={handleSubmit} isLoading={submitting} leftIcon={<Send className="h-4 w-4" />}>
              Send Request to Nearby Sellers
            </Button>
          )}
        </div>
      </div>

      <p className="caption text-center">
        Requests stay open for 30 minutes by default. Nearby verified sellers
        dealing in your selected category will be notified instantly.
      </p>
    </div>
  )
}