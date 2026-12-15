'use client'

import * as React from 'react'
import { Plus, Package, Pencil, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { fetchCategories } from '@/lib/api'
import type { Category } from '@/lib/types'
import { toast } from '@/components/ui/toast'

export default function AdminCategoriesPage() {
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Category | null>(null)
  const [form, setForm] = React.useState({ name: '', description: '', is_active: false })
  const [saving, setSaving] = React.useState(false)

  const load = React.useCallback(async () => {
    try {
      const cats = await fetchCategories(false)
      setCategories(cats)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => { load() }, [load])

  const openAdd = () => {
    setEditing(null)
    setForm({ name: '', description: '', is_active: true })
    setDialogOpen(true)
  }

  const openEdit = (c: Category) => {
    setEditing(c)
    setForm({ name: c.name, description: c.description || '', is_active: c.is_active })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    const supabase = createClient()
    const slug = form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const values = { name: form.name.trim(), slug, description: form.description || null, is_active: form.is_active }

    if (editing) {
      await supabase.from('categories').update(values).eq('id', editing.id)
    } else {
      await supabase.from('categories').insert(values)
    }
    toast.success(editing ? 'Category updated' : 'Category added')
    setSaving(false)
    setDialogOpen(false)
    load()
  }

  const toggleActive = async (id: string, current: boolean) => {
    const supabase = createClient()
    await supabase.from('categories').update({ is_active: !current }).eq('id', id)
    toast.success('Category status updated')
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-3">Category management</h1>
          <p className="body-sm mt-1">Activate categories as new supply verticals open up.</p>
        </div>
        <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" />}>Add category</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-card" />)}</div>
      ) : (
        <div className="space-y-3">
          {categories.map((c) => (
            <div key={c.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-text-primary">{c.name}</h3>
                  {c.is_active ? <Badge variant="success">Active</Badge> : <Badge variant="neutral">Inactive</Badge>}
                  {c.is_launch_category && <Badge variant="primary">Launch category</Badge>}
                </div>
                <p className="body-sm mt-1">{c.description || 'No description'}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleActive(c.id, c.is_active)}>
                  {c.is_active ? 'Deactivate' : 'Activate'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit category' : 'Add category'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Category name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <Textarea
              label="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="h-4 w-4 rounded border-border text-brand-primary focus:ring-brand-primary"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-text-primary">
                Active (visible to buyers and sellers)
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                {editing ? 'Save changes' : 'Add category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}