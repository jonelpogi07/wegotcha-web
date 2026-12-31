import { t } from '@/lib/t'
import { BrandLoader } from '@/components/brand-loader'
import { Button } from '@/components/ui/button'
import { useWalletHistory } from '@/hooks/use-api'
import { coinsText, requestDate } from '@/lib/wallet-history'
import { cn } from '@/lib/utils'

/** Every GigCoin added or taken, newest first. Same list as the phone app's Wallet. */
export function WalletHistory() {
  const history = useWalletHistory()
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="wallet-history">
      <h3 id="wallet-history" className="text-sm font-semibold">{t('History')}</h3>
      {history.isLoading ? (
        <div className="flex justify-center py-6"><BrandLoader /></div>
      ) : history.error && history.entries.length === 0 ? (
        <div className="mt-2 flex flex-col items-start gap-2">
          <p role="alert" className="text-sm text-destructive">{t('Could not load your history.')}</p>
          <Button variant="outline" size="sm" onClick={() => void history.mutate()}>{t('Try again')}</Button>
        </div>
      ) : history.entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('No GigCoin activity yet.')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {history.entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{entry.description || (entry.amount < 0 ? t('GigCoins deducted') : t('GigCoins added'))}</p>
                <p className="text-xs text-muted-foreground">{`${requestDate(entry.createdAt)}${entry.balanceAfter != null ? ' ' + t('· Balance {0}', entry.balanceAfter) : ''}`}</p>
              </div>
              <span className={cn('shrink-0 text-sm font-bold tabular-nums', entry.amount < 0 ? 'text-destructive' : 'text-success-ink')}>{coinsText(entry.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {history.hasMore ? (
        <Button variant="outline" className="mt-2 h-11 w-full" disabled={history.isValidating} onClick={history.loadMore}>
          {history.isValidating ? t('Loading...') : t('Load more')}
        </Button>
      ) : null}
    </section>
  )
}
