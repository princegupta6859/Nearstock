'use client'

import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type NativeSelectOption = { value: string; label: string }
type NativeSelectProps = {
  value: string
  onValueChange: (value: string) => void
  options: NativeSelectOption[]
  ariaLabel: string
  className?: string
}

export function NativeSelect({ value, onValueChange, options, ariaLabel, className }: NativeSelectProps) {
  return (
    <div className={cn('relative', className)}>
      <select
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-label={ariaLabel}
        className="input w-full appearance-none pr-10 text-left"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
    </div>
  )
}
