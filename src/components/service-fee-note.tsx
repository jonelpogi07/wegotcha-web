import { t } from '@/lib/t'

/** Tells the client about the fee before they choose anything. */
export function ServiceFeeNote({ percent }: { percent?: number | null }) {
  const fee = percent ?? 10
  return fee > 0 ? <p className="text-xs text-muted-foreground">{t('A {0}% service fee is added to these prices.', fee)}</p> : null
}
