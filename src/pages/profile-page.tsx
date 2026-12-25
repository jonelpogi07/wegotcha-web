import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Camera, ChevronRight, LogOut, MapPin, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { VerifiedBadge } from '@/components/badges'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EditProfileDialog } from '@/components/edit-profile-dialog'
import { GigCoinBadge } from '@/components/GigCoinBadge'
import { IdCheckNote } from '@/components/id-check-note'
import { PageHeader } from '@/components/layout/app-shell'
import { RequireAuth } from '@/components/require-auth'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { useMyMerchant, useMyPartnerRider, useMyProperties, useMyServiceProvider } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { ME_KEY, useAuth } from '@/lib/auth'
import { formatLocation } from '@/lib/format'
import { profileMenu } from '@/lib/profile-menu'
import { uploadProfileImage } from '@/lib/upload'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import type { UserDTO } from '@/types'

export function ProfilePage() {
  useDocumentTitle('Profile')
  return (
    <>
      <PageHeader title="Profile" action={<GigCoinBadge />} />
      <RequireAuth title="Log in to view your profile">
        <ProfileContent />
      </RequireAuth>
    </>
  )
}

function ProfileContent() {
  const { user, signOut } = useAuth()
  const { data: merchant } = useMyMerchant()
  const { data: serviceProvider } = useMyServiceProvider()
  const { data: properties } = useMyProperties()
  const { data: rider } = useMyPartnerRider()
  const { mutate } = useSWRConfig()
  const [editing, setEditing] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!user) return null

  async function onPickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const profileImage = await uploadProfileImage(file)
      await api.users.updateMe({ profileImage })
      await mutate([ME_KEY, tokenStorage.get()])
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error('Could not update photo', {
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setUploading(false)
    }
    e.target.value = ''
  }

  const admin = user.role === 'ADMIN'
  const address = formatLocation(user.barangay, user.city)
  const businesses = [merchant?.name, serviceProvider?.name, ...(properties ?? []).map((p) => p.name), rider ? 'Rider' : null].filter((n): n is string => Boolean(n))

  return (
    <div className="flex flex-col gap-3 px-4 pt-3 pb-4">
      <section aria-label="Your profile" className="rounded-2xl border border-border bg-card">
        <div className="flex items-start gap-3 p-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="relative shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
            aria-label="Change profile picture"
          >
            <UserAvatar user={user} className="size-16 text-2xl" />
            <span className="absolute -right-0.5 -bottom-0.5 rounded-full bg-primary p-1.5 text-primary-foreground ring-2 ring-card">
              <Camera className="size-3.5" aria-hidden="true" />
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />

          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <h2 className="line-clamp-2 text-lg leading-snug font-extrabold [overflow-wrap:anywhere]">{user.fullName}</h2>
            {address ? (
              <p className="flex max-w-full items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{address}</span>
              </p>
            ) : null}
            <div className="mt-0.5 flex flex-wrap gap-1.5">
              {user.idVerified ? <VerifiedBadge kind="id" /> : null}
              {user.phoneVerified ? (
                <VerifiedBadge />
              ) : admin ? null : (
                <Link to="/verify-phone" className="relative inline-flex min-h-8 items-center gap-1 rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold text-foreground underline after:absolute after:-inset-1.5 after:content-['']">
                  <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
                  {user.phone ? 'Phone not verified. Verify now' : 'Add your mobile number'}
                </Link>
              )}
            </div>
          </div>

          <Button variant="outline" className="h-11 shrink-0 px-4" onClick={() => setEditing(true)} aria-label="Edit profile">
            Edit
          </Button>
        </div>
        {admin ? null : <Stats user={user} />}
      </section>

      {admin ? null : <IdCheckNote />}

      <nav aria-label="Profile menu">
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {profileMenu({ admin, businesses }).map((row) => (
            <li key={row.id}>
              <Link
                to={`/profile/${row.id}`}
                className="flex min-h-12 items-center gap-3 px-4 py-2 outline-none transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-secondary"
              >
                <span className="shrink-0 text-[15px] font-semibold">{row.title}</span>
                <span className="min-w-0 flex-1 truncate text-right text-[13px] text-muted-foreground">{row.detail}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Button
        variant="ghost"
        className="h-11 w-full bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setConfirmLogout(true)}
      >
        <LogOut aria-hidden="true" />
        Log out
      </Button>

      {editing ? <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} /> : null}
      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        intent="destructive"
        title="Log out of wegotcha?"
        description="You can sign back in anytime with your email and password."
        confirmLabel="Log out"
        cancelLabel="Stay signed in"
        onConfirm={() => {
          setConfirmLogout(false)
          signOut()
        }}
      />
    </div>
  )
}

function Stats({ user }: { user: UserDTO }) {
  const items = [
    { label: 'Rating', value: user.ratingCount ? user.ratingAverage.toFixed(1) : '—' },
    { label: 'Reviews', value: String(user.ratingCount ?? 0) },
    { label: 'Gigs done', value: String(user.completedGigs ?? 0) },
  ]
  return (
    <dl className="grid grid-cols-3 divide-x divide-border border-t border-border py-2.5">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col items-center gap-0.5">
          <dd className="text-lg leading-tight font-extrabold">{i.value}</dd>
          <dt className="text-xs font-medium text-muted-foreground">{i.label}</dt>
        </div>
      ))}
    </dl>
  )
}
