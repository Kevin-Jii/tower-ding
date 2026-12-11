import { withGlobalLoading } from './http'

export type PaginatedList<T> = {
  list?: T[]
  total?: number
  page?: number
  page_size?: number
  page_num?: number
}

export const MAX_PAGE_SIZE = 100

export function unwrapList<T>(payload: T[] | PaginatedList<T> | Record<string, any> | null | undefined): T[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray((payload as PaginatedList<T>)?.list)) return (payload as PaginatedList<T>).list || []
  if (Array.isArray((payload as any)?.items)) return (payload as any).items
  if (Array.isArray((payload as any)?.rows)) return (payload as any).rows
  return []
}

export async function collectPagedList<T>(
  loadPage: (params: { page: number; page_size: number }) => Promise<T[]>,
  maxPages = 50,
  showLoading = true
) {
  return withGlobalLoading(async () => {
    const rows: T[] = []
    for (let page = 1; page <= maxPages; page += 1) {
      const pageRows = await loadPage({ page, page_size: MAX_PAGE_SIZE })
      rows.push(...pageRows)
      if (pageRows.length < MAX_PAGE_SIZE) break
    }
    return rows
  }, showLoading)
}
