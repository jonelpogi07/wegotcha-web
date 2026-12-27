import { t } from '@/lib/t'
import { MessageCircle, MessageCircleMore, MessageSquareText, Phone, Send, Smartphone } from 'lucide-react'
import { toE164 } from '@/lib/format'
import type { ContactInfoDTO } from '@/types'

export const NO_CONTACT: ContactInfoDTO = { phoneNumber: '', viberNumber: null, messengerUsername: null }

export function ContactBar({ contact, name }: { contact: ContactInfoDTO; name: string }) {
  const e164 = contact.phoneNumber ? toE164(contact.phoneNumber) : null
  const actions = [
    e164 && { label: t('Call'), href: `tel:${e164}`, icon: Phone, className: 'bg-success text-white' },
    e164 && { label: 'SMS', href: `sms:${e164}`, icon: MessageSquareText, className: 'bg-foreground text-background' },
    contact.viberNumber && {
      label: t('Viber'),
      href: `viber://chat?number=${encodeURIComponent(toE164(contact.viberNumber))}`,
      icon: Smartphone,
      className: 'bg-[#7360F2] text-white',
    },
    contact.whatsappNumber && {
      label: t('WhatsApp'),
      href: `https://wa.me/${toE164(contact.whatsappNumber).slice(1)}`,
      icon: MessageCircleMore,
      className: 'bg-[#075E54] text-white',
    },
    contact.messengerUsername && {
      label: t('Messenger'),
      href: `https://m.me/${contact.messengerUsername}`,
      icon: MessageCircle,
      className: 'bg-[#0866FF] text-white',
    },
    contact.telegram && {
      label: t('Telegram'),
      href: `https://t.me/${/^\d/.test(contact.telegram) ? toE164(contact.telegram) : contact.telegram}`,
      icon: Send,
      className: 'bg-[#0B6FA4] text-white',
    },
  ].filter(Boolean) as { label: string; href: string; icon: typeof Phone; className: string }[]

  if (actions.length === 0) {
    return <p className="text-xs text-muted-foreground">{t('{0} has not saved a contact number. Use Message here in the app.', name.split(' ')[0])}</p>
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-success/30 bg-success-soft p-3">
      <p className="text-xs font-semibold text-success-ink">
        {t('Coordinate with {0}', name.split(' ')[0])}
        {contact.phoneNumber ? <span className="font-normal">{` · ${contact.phoneNumber}`}</span> : null}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
        {actions.map(({ label, href, icon: Icon, className }) => (
          <a
            key={label}
            href={href}
            target={href.startsWith('http') ? '_blank' : undefined}
            rel={href.startsWith('http') ? 'noreferrer' : undefined}
            className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-80 ${className}`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </a>
        ))}
      </div>
    </div>
  )
}
