import { t } from '@/lib/t'
import { useEffect } from 'react'

const DEFAULT_TITLE = t('For everything you need, wegotcha!')

export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    const previousTitle = document.title
    const newTitle = title ? `${title} | wegotcha` : DEFAULT_TITLE
    document.title = newTitle
    return () => {
      document.title = previousTitle
    }
  }, [title])
}

export function useJobDocumentTitle(jobTitle: string | null | undefined, isLoading: boolean) {
  useEffect(() => {
    if (isLoading) return
    const previousTitle = document.title
    const newTitle = jobTitle ? `${jobTitle} | wegotcha` : DEFAULT_TITLE
    document.title = newTitle
    return () => {
      document.title = previousTitle
    }
  }, [jobTitle, isLoading])
}