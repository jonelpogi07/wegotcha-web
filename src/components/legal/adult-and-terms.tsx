import { Link } from 'react-router'
import { t } from '@/lib/t'

/** The one tick every new account needs. */
export function AdultAndTerms({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm text-muted-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-[var(--accent-primary)]"
        required
      />
      <span>
        {t('I am 18 or older and I agree to the')}{' '}
        <Link to="/terms" className="font-semibold text-foreground underline">{t('Terms')}</Link>{' '}{t('and')}{' '}
        <Link to="/privacy" className="font-semibold text-foreground underline">{t('Privacy Policy')}</Link>{t(', and I have read the')}{' '}
        <Link to="/guidelines" className="font-semibold text-foreground underline">{t('Guidelines')}</Link>.
      </span>
    </label>
  )
}
