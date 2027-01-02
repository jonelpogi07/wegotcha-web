import { ChatPhoto } from '@/components/chat-photo'
import type { AdminReportDTO } from '@/types'

/** The recent messages and photos saved with a report. */
export function ReportExcerpt({ report }: { report: AdminReportDTO }) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold uppercase tracking-wide">Captured chat excerpt</p>
      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-sunken p-2 text-xs text-foreground">
        {report.chatSnapshot || 'No messages were available when this report was filed.'}
      </pre>
      {report.chatPhotos?.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {report.chatPhotos.map((url, i) => (
            <li key={url}><ChatPhoto url={url} alt={`Chat photo ${i + 1}`} className="size-20 rounded-xl" /></li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
