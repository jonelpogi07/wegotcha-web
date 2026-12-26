import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'
import { reportCrash } from '@/lib/crash-report'

/** Shown instead of a blank screen when a page breaks. */
export function CrashPage() {
  const error = useRouteError()
  useEffect(() => reportCrash(error), [error])
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <h1 className="text-xl font-extrabold">Something went wrong</h1>
      <p className="max-w-xs text-sm text-muted-foreground">This page hit a problem. We were told about it. Reload to keep going.</p>
      <Button className="h-12 px-6" onClick={() => window.location.reload()}>Reload</Button>
      <a href="/explore" className="flex min-h-11 items-center text-sm font-semibold underline">Go to Explore</a>
    </div>
  )
}
