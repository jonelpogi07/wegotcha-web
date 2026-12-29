import { useState } from 'react'
import { Package, Search, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { useAdminProductCounts, useAdminProducts } from '@/hooks/use-admin-api'
import { formatManilaDateTime } from '@/lib/date-time'
import { formatPeso } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { AdminProductDTO } from '@/types'
import { Choices, EmptyState, Loading, Pagination, useDebouncedValue } from './admin-shared'

type Stock = 'all' | 'in' | 'out'

/** Every store's products in one list. The admin can switch stock or remove one that breaks the rules. */
export function AdminProductsTab() {
  const [query, setQuery] = useState('')
  const [stock, setStock] = useState<Stock>('all')
  const [store, setStore] = useState<{ id: number; name: string } | null>(null)
  const [page, setPage] = useState(0)
  const [markingOut, setMarkingOut] = useState<AdminProductDTO | null>(null)
  const [removing, setRemoving] = useState<AdminProductDTO | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const { mutate: refresh } = useSWRConfig()
  const q = useDebouncedValue(query).trim()
  const { data: counts } = useAdminProductCounts()
  const { data, error, isLoading, mutate } = useAdminProducts({
    q: q || undefined,
    inStock: stock === 'all' ? undefined : stock === 'in',
    merchantId: store?.id,
    page,
    size: 20,
  })
  const rows = data?.content ?? []

  async function setInStock(product: AdminProductDTO, inStock: boolean) {
    setSavingId(product.id)
    try {
      await api.admin.setProductStock(product.id, inStock)
      toast.success(`${product.name} is ${inStock ? 'back in stock' : 'out of stock'}`)
      setMarkingOut(null)
      await Promise.all([mutate(), refresh('/admin/products/counts')])
    } catch (cause) {
      toast.error('Could not change the stock', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSavingId(null)
    }
  }

  async function remove(product: AdminProductDTO) {
    setSavingId(product.id)
    try {
      await api.admin.removeProduct(product.id)
      toast.success(`${product.name} was removed`)
      setRemoving(null)
      if (rows.length === 1 && page > 0) setPage(page - 1)
      await Promise.all([mutate(), refresh('/admin/products/counts')])
    } catch (cause) {
      toast.error('Could not remove the product', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSavingId(null)
    }
  }

  const count = (n: number | undefined) => (n === undefined ? '' : ` ${n}`)

  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2 px-4">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0) }}
            placeholder="Search product or store"
            aria-label="Search products"
            className="h-11 pl-9"
          />
        </div>
        <Choices
          label="Stock"
          value={stock}
          onChange={(value) => { setStock(value); setPage(0) }}
          options={[
            { value: 'all', label: `All${count(counts && counts.inStock + counts.outOfStock)}` },
            { value: 'in', label: `In stock${count(counts?.inStock)}` },
            { value: 'out', label: `Out${count(counts?.outOfStock)}` },
          ]}
        />
        {store ? (
          <Button variant="outline" className="h-11 max-w-full self-start" onClick={() => { setStore(null); setPage(0) }} aria-label={`Showing only ${store.name}. Show all stores`}>
            <span className="truncate">Only {store.name}</span>
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {error && !data ? (
        <EmptyState title="Could not load products" body={error.message} onRetry={() => void mutate()} />
      ) : isLoading && !data ? (
        <Loading label="Loading products" />
      ) : rows.length === 0 ? (
        <EmptyState title="No products found" body="Products show up here when stores add them. Try another search." />
      ) : (
        <ul className="mx-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((product) => (
            <li key={product.id} className="flex items-center gap-3 px-3 py-3">
              {product.image ? (
                <img src={product.image} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl bg-muted object-cover" />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Package className="size-6" aria-hidden="true" /></span>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold break-words">{product.name} <span className="font-medium tabular-nums text-muted-foreground">{formatPeso(product.price)}</span></h3>
                <button
                  type="button"
                  onClick={() => { setStore({ id: product.merchantId, name: product.merchantName }); setPage(0) }}
                  className="-my-2.5 min-h-11 max-w-full truncate text-left text-xs font-medium text-[var(--accent-ink)] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {product.merchantName}
                </button>
                {product.updatedAt ? <p className="text-xs text-muted-foreground">Changed {formatManilaDateTime(product.updatedAt, { dateStyle: 'medium' })}</p> : null}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1 [&>button]:after:absolute [&>button]:after:-inset-x-2 [&>button]:after:-inset-y-3">
                <ToggleSwitch
                  checked={product.inStock}
                  disabled={savingId === product.id}
                  onChange={(next) => { if (next) void setInStock(product, true); else setMarkingOut(product) }}
                  aria-label={`${product.name} in stock`}
                />
                <span className={cn('text-xs font-semibold', product.inStock ? 'text-success-ink' : 'text-warning-ink')}>{product.inStock ? 'In stock' : 'Out'}</span>
              </div>
              <Button variant="destructive" size="icon" className="size-11 shrink-0" disabled={savingId === product.id} onClick={() => setRemoving(product)} aria-label={`Remove ${product.name}`}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={data?.number ?? page} totalPages={data?.totalPages ?? 1} totalElements={data?.totalElements ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        open={markingOut !== null}
        onOpenChange={(open) => !open && setMarkingOut(null)}
        title={`Mark ${markingOut?.name} out of stock?`}
        description="Customers can't order it until the store or an admin switches it back on. The store will be told."
        cancelLabel="Go back"
        confirmLabel="Mark out of stock"
        loading={savingId !== null}
        onConfirm={() => { if (markingOut) void setInStock(markingOut, false) }}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        description={`It is deleted from ${removing?.merchantName} and you cannot undo it. The rest of the store stays open. The store will be told that it breaks the rules.`}
        cancelLabel="Go back"
        confirmLabel="Remove product"
        intent="destructive"
        loading={savingId !== null}
        onConfirm={() => { if (removing) void remove(removing) }}
      />
    </div>
  )
}
