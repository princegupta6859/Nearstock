'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Package, Pencil, Trash2, Save, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { fetchMyBusiness, fetchCategories } from '@/lib/api'
import type { Category } from '@/lib/types'
import { formatPrice } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

interface SellerProduct {
  id: string
  seller_id: string
  category_id: string | null
  name: string
  brand: string | null
  description: string | null
  price: number | null
  stock_status: 'in_stock' | 'limited_stock' | 'needs_confirmation'
  is_active: boolean
}

const emptyForm = {
  name: '',
  brand: '',
  price: '',
  category_id: '',
  stock_status: 'in_stock' as SellerProduct['stock_status'],
  description: '',
}

export default function SellerProductsPage() {
  const [products, setProducts] = React.useState<SellerProduct[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<SellerProduct | null>(null)
  const [form, setForm] = React.useState(emptyForm)
  const [saving, setSaving] = React.useState(false)

  const load = React.useCallback(async () => {
    const business = await fetchMyBusiness()
    if (!business) {
      setLoading(false)
      return
    }
    const supabase = createClient()
    const [{ data: prods }, cats] = await Promise.all([
      supabase
        .from('seller_products')
        .select('*')
        .eq('seller_id', business.id)
        .order('created_at', { ascending: false }),
      fetchCategories(false),
    ])
    setProducts((prods as SellerProduct[]) || [])
    setCategories(cats)
    setLoading(false)
  }, [])

  React.useEffect(() => {
    load()
  }, [load])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (p: SellerProduct) => {
    setEditing(p)
    setForm({
      name: p.name,
      brand: p.brand || '',
      price: p.price != null ? String(p.price) : '',
      category_id: p.category_id || '',
      stock_status: p.stock_status,
      description: p.description || '',
    })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Product name is required')
      return
    }
    setSaving(true)
    try {
      const business = await fetchMyBusiness()
      if (!business) throw new Error('Business profile not found')
      const supabase = createClient()
      const values = {
        seller_id: business.id,
        name: form.name.trim(),
        brand: form.brand || null,
        price: form.price ? Number(form.price) : null,
        category_id: form.category_id || null,
        stock_status: form.stock_status,
        description: form.description || null,
      }
      if (editing) {
        await supabase.from('seller_products').update(values).eq('id', editing.id)
      } else {
        await supabase.from('seller_products').insert(values)
      }
      toast.success(editing ? 'Product updated' : 'Product added')
      setDialogOpen(false)
      load()
    } catch (err) {
      toast.error('Could not save product', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    const supabase = createClient()
    await supabase.from('seller_products').delete().eq('id', id)
    setProducts((p) => p.filter((x) => x.id !== id))
    toast.success('Product removed')
  }

  const stockBadge = (status: string) => {
    switch (status) {
      case 'in_stock': return <Badge variant="success">In stock</Badge>
      case 'limited_stock': return <Badge variant="warning">Limited</Badge>
      default: return <Badge variant="neutral">Confirm on call</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-3">My products</h1>
          <p className="body-sm mt-1">
            Optionally list products you regularly stock — helps buyers find you faster.
          </p>
        </div>
        <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" />}>Add product</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-card" />)}</div>
      ) : products.length === 0 ? (
        <div className="card p-10 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
          <h3 className="heading-4 mb-2">No products listed</h3>
          <p className="body-sm mb-6">
            This is optional — you can use NearStock fully by just responding to requests.
            But listing common products helps buyers discover your shop.
          </p>
          <Button onClick={openAdd}>Add your first product</Button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {products.map((p) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="card flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-text-primary">{p.name}</h3>
                    {stockBadge(p.stock_status)}
                  </div>
                  <p className="caption mt-0.5">
                    {p.brand && `${p.brand} · `}
                    {categories.find((c) => c.id === p.category_id)?.name || 'Uncategorised'}
                    {p.price != null && ` · ${formatPrice(p.price)}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)} className="text-error hover:text-error" aria-label={`Delete ${p.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit product' : 'Add product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Product name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. CPVC pipe 25mm (3m length)"
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Brand" value={form.brand} onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))} />
              <Input label="Price (₹)" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="label">Category</span>
                <Select value={form.category_id} onValueChange={(v) => setForm((f) => ({ ...f, category_id: v }))}>
                  <SelectTrigger aria-label="Category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <span className="label">Stock status</span>
                <Select value={form.stock_status} onValueChange={(v) => setForm((f) => ({ ...f, stock_status: v as typeof f.stock_status }))}>
                  <SelectTrigger aria-label="Stock status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_stock">In stock</SelectItem>
                    <SelectItem value="limited_stock">Limited stock</SelectItem>
                    <SelectItem value="needs_confirmation">Confirm on call</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Textarea
              label="Description (optional)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                {editing ? 'Save changes' : 'Add product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}