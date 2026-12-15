'use client'

import {
  Toaster as SonnerToaster,
  toast as sonnerToast,
  type ToasterProps,
  type ToastT,
} from 'sonner'

export type Toast = ToastT

export function Toaster(props?: ToasterProps) {
  return (
    <SonnerToaster
      position="top-right"
      theme="light"
      toastOptions={{
        classNames: {
          toast: 'bg-card border border-border rounded-card-lg shadow-card-hover p-4',
          title: 'heading-4',
          description: 'body-sm text-text-muted',
          actionButton: 'btn btn-sm bg-brand-primary text-white hover:bg-brand-primary-hover',
          cancelButton: 'btn btn-sm btn-ghost',
          closeButton: 'text-text-muted hover:text-text-primary',
        },
      }}
      {...props}
    />
  )
}

export const toast = sonnerToast

export function useToast() {
  return {
    toast: sonnerToast,
    dismiss: sonnerToast.dismiss,
  }
}